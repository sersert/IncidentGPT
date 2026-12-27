# Troubleshooting

Start with the first step that failed. These commands assume the Helm release runs in the incidentgpt namespace. Remove private data before sharing logs.

## A pod is pending <!-- pods -->

```bash
kubectl -n incidentgpt get pods,pvc
kubectl -n incidentgpt get events --sort-by=.lastTimestamp
```

For `ImagePullBackOff`, check the image tag, node architecture and registry credentials. For an unbound Redis claim, check the default StorageClass and available capacity.

## Sign-in returns 401 or 403 <!-- access -->

A 401 on `/api/v1/auth/session` before sign-in is expected in session mode. If it persists, check that the backend reader Secret contains `username` and `password`. Session mode requires both `authMode: session` and `browserSessions.enabled: true`. A secure session cookie requires HTTPS outside the local preview.

For a 403, check the request Origin and proxy Host. A viewer account can read incidents but cannot assign or close them.

## The dashboard returns 502 <!-- gateway -->

```bash
kubectl -n incidentgpt get service,endpoints incidentgpt-backend
kubectl -n incidentgpt logs deploy/incidentgpt-ui --tail=40
```

```bash
kubectl -n kube-system get service kube-dns
```

Compare the DNS service IP with `incidentgpt-ui.dnsResolver`. Verify that `backendURL` points to the right namespace and port 8080. An empty endpoint list usually means no backend pods are ready.

## Alertmanager sends no alerts <!-- alertmanager -->

```bash
kubectl -n incidentgpt get service,endpoints incidentgpt-enricher
kubectl -n incidentgpt logs deploy/incidentgpt-enricher --tail=100
```

Try a [direct webhook](examples.md). If it works, check the PrometheusRule selectors, alert expression and duration. Then check the Alertmanager receiver, `/alert` path, port 9099 and the NetworkPolicy for the source namespace.

## Metrics or pod events are missing <!-- enrichment -->

Check whether the PromQL query returns samples around `startsAt`. Verify `PROMETHEUS_URL` from the enricher’s network. For Kubernetes events, check the enricher ServiceAccount, ClusterRoleBinding and `ENRICH_K8S_CONTEXT`. Synthetic pod names may have no matching events.

## Alerts arrive separately <!-- redis -->

```bash
kubectl -n incidentgpt get service,endpoints incidentgpt-redis
kubectl -n incidentgpt logs deploy/incidentgpt-backend --tail=60
```

Check `REDIS_ADDR` in both services and the Redis service endpoints. Compare the alerts’ namespaces and arrival times. The default group closes 40 seconds after the first alert. Repeated fingerprints update the existing entry.

## Telegram or the model fails <!-- worker -->

```bash
kubectl -n incidentgpt logs deploy/ai-worker --tail=60
kubectl -n incidentgpt logs deploy/incidentgpt-sanitizer --tail=60
```

Check that the bot can post to the selected channel. For an OpenRouter 401, verify the provider URL and Secret keys. If the sanitizer rejects requests, check the shared key and clock on all three services. Keep fail-closed mode enabled.

If operations monitoring is enabled, check `/operations`. A newly configured AI control starts paused. While paused, the worker can still deliver individual alerts.

## Analysis appears only in Telegram <!-- callback -->

```bash
kubectl -n incidentgpt get deploy ai-worker -o jsonpath='{.spec.template.spec.containers[0].env[?(@.name=="ANALYSIS_CALLBACK_URL")].value}'
```

In the default mode, the callback must reach `/api/v1/incidents/by-group/analysis`. Check `GROUP_BACKEND_URL` for `/api/v1/ingest` and `AI_WORKER_URL` for `/incident-group`. For durable analysis, inspect the job queue and service tokens instead.

## Log excerpts are empty <!-- logs -->

Check `LOGS_STORE_URL` and `LOGS_STORE_INDEX` for both services. Verify that documents fall within the search window and that namespace and pod fields have the expected [index mapping](logs.md).
