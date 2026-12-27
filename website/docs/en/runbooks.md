# Alert runbooks

Use the alert labels and start time from the incident. The examples assume a deployment and service called payment-svc in the payments namespace. Replace those names with yours. The commands only read cluster state.

## KubePodCrashLooping
<!-- kubepodcrashlooping -->

**Find the container that keeps restarting.** Check the cluster context and match the pod name to the alert. In a pod with several containers, the failing container may be a sidecar.

```bash
kubectl config current-context
kubectl -n payments get pods -o wide
```

Replace both names below. Check the last exit reason, restart count and events before the pod gets replaced. The previous logs can contain private data.

```bash
POD=payment-svc-79d6d94d6c-x2v7k
CONTAINER=api
kubectl -n payments describe pod "$POD"
kubectl -n payments logs "$POD" -c "$CONTAINER" --previous --tail=80
```

| Evidence | Next check |
| --- | --- |
| `Last State` shows `OOMKilled` | Compare memory usage just before the exit with the container limit. Check the node for memory pressure. |
| `Liveness probe failed` followed by `Killing` | Compare startup time with the probe settings and the last working revision. |
| The process exits with an application error | Give the service owner the first error, image tag and timestamp. Redact credentials. |

**Recovery.** The affected replicas are Ready and their restart counters stay flat for a full alert evaluation window. If the pod has already gone, look up the old pod name in [stored logs](logs.md).

## KubeDeploymentReplicasMismatch
<!-- kubedeploymentreplicasmismatch -->

**Find where the rollout stopped.** Compare `READY`, `UP-TO-DATE` and `AVAILABLE` with the desired count. In the deployment events, look for the name of the new ReplicaSet.

```bash
kubectl -n payments get deployment payment-svc
kubectl -n payments describe deployment payment-svc
kubectl -n payments get rs,pods -o wide
kubectl -n payments rollout history deployment/payment-svc
```

- For `FailedCreate`, inspect the new ReplicaSet’s events for quota or admission errors. Pass the exact rejection to the platform team.
- For `Pending` pods, check scheduling events and volume claims. For running pods that stay unready, check the readiness probe and its dependencies.
- If only the new revision fails, give the release owner both image tags and the first failing timestamp. Check [container restarts](runbooks.md#kubepodcrashlooping) before deciding on a rollback.

```bash
kubectl -n payments rollout status deployment/payment-svc --timeout=60s
kubectl -n payments get deployment payment-svc
```

**Recovery.** The rollout completes and the available count reaches the desired count. On timeout, kubectl stops waiting while the rollout can continue. Recheck the events.

## HTTP5xxRateHigh
<!-- http5xxratehigh -->

**Check the error rate and traffic together.** Run this query in Prometheus for the affected cluster. It returns the percentage of 5xx responses over five minutes. Match the metric and labels to your alert rule.

```promql
100 *
  sum(rate(http_requests_total{namespace="payments",service="payment-svc",code=~"5.."}[5m]))
/
  sum(rate(http_requests_total{namespace="payments",service="payment-svc"}[5m]))
```

Run the denominator separately. If it is zero or missing, check the scrape target and request count at the ingress. An empty graph cannot confirm recovery.

```bash
kubectl -n payments get service payment-svc
kubectl -n payments get endpointslices \
  -l kubernetes.io/service-name=payment-svc -o yaml
```

If no endpoints are ready, compare the Service selector with the pod labels and check [replica readiness](runbooks.md#kubedeploymentreplicasmismatch). If the endpoints are ready, compare ingress and application 5xx counts for the same minute. Send the owner of the failing component a request ID and the affected route.

**Recovery.** Confirm that traffic has returned and the error rate stays below the rule threshold for a full window. Record the time in the [incident handoff](web-ui.md). To open these instructions from an alert, [configure runbook links](cookbook.md).
