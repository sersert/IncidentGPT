# Install with Helm

Deploy to an isolated Kubernetes cluster. This guide uses the release name and namespace incidentgpt, a separate Redis volume and local port forwarding.

## Before you start <!-- prerequisites -->

You need Helm, kubectl, Docker Buildx, a registry your cluster can pull from, Prometheus and a default StorageClass for the 2 GiB Redis volume. Check the context before creating resources.

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
kubectl config current-context
kubectl -n kube-system get service kube-dns
```

Set up a [test Telegram channel](../../../docs/telegram-setup.en.md) and a provider key for OpenRouter. The first alert can send messages to that channel and incur model charges.

## Build the images <!-- images -->

Replace the registry path and pick the platform of your nodes. Build all five images from the same commit. The chart’s `0.2.0` images predate browser sessions.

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

```bash
umask 077
cp docs/examples/values-preview.yaml values-local.yaml
```

In [the copied file](../../../docs/examples/values-preview.yaml), replace all five repository paths and tags with the images you just pushed. Set `prometheusUrl` to the in-cluster URL and `dnsResolver` to the ClusterIP of `kube-dns`. Configure pull secrets for private images.

Keep ingress disabled. This example allows the session cookie over HTTP for loopback testing only. Restore `BROWSER_SESSION_SECURE: "true"` and configure TLS before exposing the UI.

## Create the credentials <!-- secrets -->

The [sanitizer guide](sanitizer.md) explains which clients share the signing key and how to check the rules with synthetic data.

Save the following in `values-secret.yaml`. Generate two values with `openssl rand -hex 32`. Put the first in all three `<shared-key>` fields and the second in `hashKey`. Fill in the bot token, chat IDs and provider key.

```yaml
incidentgpt-enricher:
  secretValues:
    sanitizerAuthSharedSecret: "<shared-key>"
ai-worker:
  secretValues:
    sanitizerAuthSharedSecret: "<shared-key>"
    openrouterApiKey: "<provider-key>"
    telegramBotToken: "<test-bot-token>"
  env:
    TELEGRAM_CHANNEL_ID: "<channel-id>"
    TELEGRAM_THREAD_CHAT_ID: "<discussion-group-id>"
incidentgpt-sanitizer:
  secretValues:
    authSharedSecret: "<shared-key>"
    hashKey: "<separate-hash-key>"
```

Save a username and a new password in `.env.reader`. The backend uses these credentials for browser sign-in. Keep the local files and rendered Secrets private.

```text
username=operator
password=<unique-preview-password>
```

```bash
chmod 600 .env.reader values-secret.yaml values-local.yaml
kubectl create namespace incidentgpt
kubectl -n incidentgpt create secret generic incidentgpt-preview-reader \
  --from-env-file=.env.reader
```

## Deploy the chart <!-- helm -->

```bash
helm dependency build --skip-refresh deploy/incidentgpt
helm lint deploy/incidentgpt -f values-local.yaml -f values-secret.yaml
helm upgrade --install incidentgpt deploy/incidentgpt \
  -n incidentgpt -f values-local.yaml -f values-secret.yaml \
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
