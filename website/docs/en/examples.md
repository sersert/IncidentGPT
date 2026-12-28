# Send a test alert

Use your Helm test cluster and a private test channel. Each test can send Telegram messages and trigger a billable model request.

## Send one webhook <!-- direct-enricher -->

After the [Helm installation](installation.md), forward the enricher port and leave the terminal open.

```bash
kubectl -n incidentgpt port-forward service/incidentgpt-enricher 9099:9099
```

Run this in another terminal. It uses the current time so that the metrics window covers the test.

```bash
curl --fail-with-body -sS http://127.0.0.1:9099/alert \
  -H 'Content-Type: application/json' --data-binary @- <<JSON
{
  "receiver": "preview",
  "status": "firing",
  "alerts": [{
    "status": "firing",
    "labels": {
      "alertname": "IncidentGPTPreview",
      "namespace": "incidentgpt",
      "severity": "warning"
    },
    "annotations": {"summary": "Test webhook"},
    "startsAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "endsAt": "0001-01-01T00:00:00Z"
  }]
}
JSON
```

Wait for the initial Telegram notification, then look for `IncidentGPTPreview` in the [web UI](web-ui.md). The chart waits 40 seconds to collect related alerts. The model may take longer. A synthetic alert has no real pod, so its Kubernetes context may be empty.

## Check grouping <!-- cascade -->

The first alert starts a 40-second timer with the default Helm settings. In the diagram, two more alerts arrive after 12 and 29 seconds. Neither restarts the timer.

![The enricher sends three alerts from the payments namespace together 40 seconds after the first arrival.](../../public/images/grouping.svg)

The loop sends all three alerts for `payment-svc` back to back. You can run it without waiting between alerts.

```bash
for name in KubePodCrashLooping KubeDeploymentReplicasMismatch HTTP5xxRateHigh; do
  curl --fail-with-body -sS http://127.0.0.1:9099/alert \
    -H 'Content-Type: application/json' --data-binary @- <<JSON
{"status":"firing","alerts":[{
  "status":"firing","fingerprint":"preview-$name",
  "labels":{"namespace":"payments","service":"payment-svc",
            "alertname":"$name","severity":"warning"},
  "startsAt":"$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}]}
JSON
done
```

If all three arrive within `CORR_SETTLE`, expect one incident with three alerts. If they appear separately, check the [Redis connection and timing](troubleshooting.md).

## Connect Alertmanager <!-- alertmanager -->

The direct tests bypass Alertmanager. For a separate routing test, merge the following entries into the existing kube-prometheus-stack configuration. Keep the root receiver and existing routes. Helm replaces lists, so preserve their entries and place the test route before any matching route that stops processing.

```yaml
alertmanager:
  config:
    route:
      routes:
        - receiver: incident-enricher
          matchers:
            - 'alertname="IncidentGPTPreview"'
          continue: true
    receivers:
      - name: incident-enricher
        webhook_configs:
          - url: http://incidentgpt-enricher.incidentgpt.svc:9099/alert
            send_resolved: true
```

The chart allows webhook traffic from the `monitoring` namespace. If you run Alertmanager elsewhere, review the enricher NetworkPolicy.

## Test a Prometheus rule <!-- prometheusrule -->

For Prometheus Operator, match the namespace and `release` label to your selectors. Save this temporary rule as `preview-rule.yaml` in the test cluster’s working directory.

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: incidentgpt-preview
  namespace: monitoring
  labels:
    release: kps
spec:
  groups:
    - name: incidentgpt.preview
      rules:
        - alert: IncidentGPTPreview
          expr: vector(1)
          labels:
            severity: warning
            namespace: incidentgpt
```

```bash
kubectl apply -f preview-rule.yaml
```

Verify that the rule fires in Prometheus and reaches the test receiver in Alertmanager. Wait for the test alert to appear in IncidentGPT. Repeated alerts with the same fingerprint can be suppressed in the raw feed for two minutes. Remove the rule when finished.

```bash
kubectl delete -f preview-rule.yaml
```

## Read the result <!-- telegram-mock -->

The first message identifies the alert and its labels. The group summary lists the alerts that arrived together. The worker posts a separate analysis when the model responds. A missing draft can indicate a paused worker or a provider error. [Check the delivery path](troubleshooting.md).
