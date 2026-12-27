# Helm cookbook

Try one change at a time on the test release. Each recipe uses a small override file, a check you can run and the same steps to undo the change.

## How to apply a recipe <!-- apply -->

Start with the [Helm test installation](installation.md) and its original `values-local.yaml` and `values-secret.yaml`. Save **one** YAML example below as `recipe.yaml` and complete its prerequisites. Run these commands from the repository root. Check the context before the upgrade.

```bash
kubectl config current-context
helm -n incidentgpt history incidentgpt
helm lint deploy/incidentgpt \
  -f values-local.yaml -f values-secret.yaml -f recipe.yaml
helm upgrade incidentgpt deploy/incidentgpt -n incidentgpt \
  -f values-local.yaml -f values-secret.yaml -f recipe.yaml \
  --wait --timeout 5m
```

Note the deployed revision before applying the change. If lint fails, stop and check the key names. After the upgrade, follow the check in your recipe. Restore the baseline before trying another one.

## Link alerts to runbooks <!-- links -->

Use the English runbooks or replace `/en/` with `/ru/` for Russian. Keep the quotes around the URL.

```yaml
incidentgpt-enricher:
  env:
    runbookBaseUrl: "https://sersert.github.io/IncidentGPT/#/en/runbooks"
```

The enricher appends the lowercase alert name to `RUNBOOK_BASE_URL`. An existing `runbook_url` annotation takes precedence. The [runbooks](runbooks.md) page handles all three alerts in the [grouping test](examples.md). Other names open the list.

```bash
kubectl -n incidentgpt get deploy incidentgpt-enricher \
  -o jsonpath='{.spec.template.spec.containers[0].env[?(@.name=="RUNBOOK_BASE_URL")].value}{"\n"}'
```

**Check.** Append `/kubepodcrashlooping` to the printed URL and open it. You should land on the restart checks. For an internal wiki, use its base address and create the same lowercase paths there.

## Show runbooks in the incident <!-- inline -->

To read the checks inside IncidentGPT, mount the [sample ConfigMap](../../../docs/examples/runbooks.en.yaml). It contains three short Markdown files. Use the same operator password and sanitizer key as in the [test installation](installation.md). Generate a separate change token with `openssl rand -hex 32`. Save the following keys in a private `.env.runbooks` file.

```text
timeline-read-password=<operator-password>
auth-shared-secret=<sanitizer-shared-key>
change-ingest-token=<new-random-token>
```

```bash
chmod 600 .env.runbooks
kubectl -n incidentgpt create secret generic incidentgpt-preview-knowledge \
  --from-env-file=.env.runbooks
kubectl -n incidentgpt create -f docs/examples/runbooks.en.yaml
```

The chart accepts one source for reader credentials. Clear `readerAuth.existingSecret` in the override and set `TIMELINE_READ_USER` to the username in `.env.reader`. The backend reads the password and sanitizer key from the new Secret.

```yaml
incidentgpt-backend:
  readerAuth:
    existingSecret: ""
  changes:
    existingSecret: incidentgpt-preview-knowledge
  env:
    TIMELINE_READ_USER: operator
    RUNBOOK_DIRECTORY: /etc/incidentgpt/runbooks
  runbooks:
    existingConfigMap: incidentgpt-preview-runbooks
```

**Check.** Open a test incident with a known cluster ID. Under **Решения и runbooks**, expand a title and compare the text with the ConfigMap. If the list is empty, check the cluster ID and mount path. For `partial` or `unavailable`, check the sanitizer connection and [file limits](../../../docs/roadmap/confirmed-memory.md).

## Group alerts that arrive a minute apart <!-- grouping -->

If a restart and a later 5xx alert land in different incidents, compare their namespaces and arrival times. For alerts in the same namespace, extend the default 40-second wait to 90 seconds. The incident will also appear later.

```yaml
incidentgpt-enricher:
  env:
    corrSettle: "90s"
    corrWindow: "10m"
    rawDedupTtl: "2m"
```

`corrSettle` starts with the first alert in the default grouping mode. `corrWindow` sets the lifetime of the Redis group. `rawDedupTtl` limits repeat notifications with the same fingerprint in the individual alert feed.

```bash
kubectl -n incidentgpt port-forward service/incidentgpt-enricher 9099:9099
```

**Check.** In another terminal, inspect the live configuration. Look for `redis.reachable` set to `true` and `redis.settle` equal to `1m30s`. Stop the port forward with Ctrl+C.

```bash
curl -fsS http://127.0.0.1:9099/status
```

## Give a teammate read-only access <!-- viewer -->

Use session mode from the test installation. Create a local `.env.viewer` file with two lines, `username=observer` and `password=…`. Use a new password and a username different from the operator’s. Keep the file private.

```bash
chmod 600 .env.viewer
kubectl -n incidentgpt create secret generic incidentgpt-preview-viewer \
  --from-env-file=.env.viewer
```

```yaml
incidentgpt-backend:
  viewerAuth:
    existingSecret: incidentgpt-preview-viewer
```

**Check.** Sign in as `observer` in a private window. The header should show **Только просмотр** (read only). Open the incident queue. The account can read the same incidents as the operator and cannot change them. Basic authentication also requires an nginx password entry.

## Scrape the enricher with Prometheus <!-- metrics -->

Use this recipe with Prometheus Operator. Match `release` to the ServiceMonitor selector and make sure Prometheus watches the `incidentgpt` namespace. The default NetworkPolicy allows scrapes from `monitoring`.

```yaml
incidentgpt-enricher:
  serviceMonitor:
    enabled: true
    interval: 30s
    additionalLabels:
      release: kps
```

```bash
kubectl -n incidentgpt get servicemonitor incidentgpt-enricher
```

**Check.** In Prometheus, find the enricher in **Targets** and confirm that it is UP. Query `incidentgpt_alerts_received_total`. A zero value is expected before the first alert. If the target is missing, compare the selectors. If it is down, check port 9099 and the network policy.

## Undo the change <!-- rollback -->

Check the history again. If another operator updated the release, coordinate with them first. Otherwise use the revision you recorded before the test. Replace `PREVIOUS_REVISION` with that number.

```bash
helm -n incidentgpt history incidentgpt
REVISION=PREVIOUS_REVISION
helm -n incidentgpt rollback incidentgpt "$REVISION" --wait --timeout 5m
helm -n incidentgpt status incidentgpt
```

Confirm the release is `deployed` and repeat the relevant check with the original settings. Helm leaves manually created Secrets and ConfigMaps in place. Remove only test resources that no workload uses.
