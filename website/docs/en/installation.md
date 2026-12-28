# Install with Helm

Deploy to an isolated Kubernetes cluster. This guide uses the release name and namespace incidentgpt, a separate Redis volume and local port forwarding.

## Before you start <!-- prerequisites -->

You need Helm, kubectl 1.23+, OpenSSL, Prometheus and a default StorageClass for the 2 GiB Redis volume. Source builds also need Docker Buildx and a registry your cluster can pull from. Check the context before creating resources.

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
kubectl config current-context
kubectl -n kube-system get service kube-dns
```

Set up a [test Telegram channel](../../../docs/telegram-setup.en.md) and a provider key for OpenRouter. The first alert can send messages to that channel and incur model charges.

## Choose your images <!-- images -->

**Published release.** The [Helm generator](https://sersert.github.io/IncidentGPT/#/en/configuration?s=generator) uses the five `ghcr.io/sersert/incidentgpt-*` images tagged `0.2.0` for Linux amd64. This UI uses Basic authentication and expects cluster DNS at `10.96.0.10`. Set the host, Prometheus URL and Telegram IDs. Save the download as `values-local.yaml`. Configure TLS for ingress or turn ingress off for local testing. Skip ahead to [creating Secrets](https://sersert.github.io/IncidentGPT/#/en/installation?s=secrets), including the `htpasswd` step.

**Source build.** Choose this option for a different DNS address or session sign-in. Set your registry and node architecture. Build all five images from the same commit.

```bash
export REGISTRY=registry.example.com/your-project
export TAG="$(git rev-parse --short=12 HEAD)"
for component in ai-worker enricher sanitizer backend ui; do
  docker buildx build --platform linux/amd64 \
    --tag "$REGISTRY/incidentgpt-$component:$TAG" \
    --push "./$component"
done
```

## Set the chart values <!-- values -->

For a source build, copy the [preview values](../../../docs/examples/values-preview.yaml) and look up your cluster DNS address.

```bash
cp docs/examples/values-preview.yaml values-local.yaml
kubectl -n kube-system get service kube-dns -o jsonpath='{.spec.clusterIP}{"\n"}'
```

Set the five repositories and tags to your images. Paste the printed ClusterIP into `incidentgpt-ui.dnsResolver`. Set `incidentgpt-enricher.env.prometheusUrl` and the Telegram IDs under `ai-worker.env`. Configure pull secrets for private images.

Keep ingress disabled for the local session test. This example allows HTTP cookies over loopback. Restore `BROWSER_SESSION_SECURE: "true"` and configure TLS before exposing the UI.

## Create the Secrets <!-- secrets -->

The chart reads credentials through `existingSecret`. Create the Secrets in the same namespace as the release. Use private files outside version control. In a new test checkout, run `umask 077` before creating them.

Save the test provider and bot credentials in `.env.worker`.

```text
OPENROUTER_API_KEY=<provider-key>
TELEGRAM_BOT_TOKEN=<test-bot-token>
```

Save the operator credentials in `.env.reader`.

```text
username=operator
password=<unique-preview-password>
```

For a fresh namespace, generate two independent keys. The enricher and worker use the same `auth-shared-secret` as the [sanitizer](sanitizer.md). Only the sanitizer reads `hash-key` for resource aliases. Reuse the existing keys on upgrades.

```bash
umask 077
chmod 600 .env.worker .env.reader
openssl rand -hex 32 | sed 's/^/auth-shared-secret=/' > .env.shared
openssl rand -hex 32 | sed 's/^/hash-key=/' > .env.hash
kubectl create namespace incidentgpt
kubectl -n incidentgpt create secret generic incidentgpt-sanitizer \
  --from-env-file=.env.shared --from-env-file=.env.hash
kubectl -n incidentgpt create secret generic incidentgpt-ai-worker \
  --from-env-file=.env.worker --from-env-file=.env.shared
kubectl -n incidentgpt create secret generic incidentgpt-reader \
  --from-env-file=.env.reader
```

**Basic authentication only.** For `0.2.0`, use `htpasswd` to create one more Secret. Enter the password from `.env.reader` at the prompt. Skip this step for session sign-in.

```bash
htpasswd -cB .env.htpasswd operator
kubectl -n incidentgpt create secret generic incidentgpt-ui-auth \
  --from-file=htpasswd=.env.htpasswd
```

## Deploy the chart <!-- helm -->

```bash
helm dependency build --skip-refresh deploy/incidentgpt
helm lint deploy/incidentgpt -f values-local.yaml
helm upgrade --install incidentgpt deploy/incidentgpt \
  -n incidentgpt -f values-local.yaml \
  --wait --timeout 5m
kubectl -n incidentgpt get pods,pvc,svc
```

Check that the Redis claim is `Bound` and the pods are ready. If a pod is waiting, [check its events](troubleshooting.md) before continuing.

## Open the dashboard <!-- verify -->

```bash
kubectl -n incidentgpt port-forward service/incidentgpt-ui 8088:80
```

Sign in at [http://127.0.0.1:8088](http://127.0.0.1:8088) with the credentials from `.env.reader`. In the browser’s network panel, check that `/api/v1/dashboard/stats` returns HTTP 200. The UI’s `/healthz` endpoint only checks nginx.

Keep this terminal open. In a second terminal, [send a test alert](examples.md) before connecting Alertmanager.
