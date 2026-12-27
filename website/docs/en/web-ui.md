# Investigate an incident

Follow a container restart from the on-call dashboard to the incident record. The screenshots use sample data.

The UI opens in Russian if your browser’s preferred language is Russian and in English otherwise. Use **RU** or **EN** in the header to save a different preference. Switching languages keeps your filters and unsaved drafts. Incident text, logs and model responses stay in their original language.

## Find the incident <!-- components -->

The dashboard shows up to ten active incidents. Open the full queue at `/incidents` to search by title or analysis and filter by severity. The URL keeps your filters when you share it.

![Dashboard showing two active incidents, including a critical payment-svc alert](../../public/images/dashboard-en.webp)

Open `KubePodCrashLooping · payment-svc`. If you’re taking the incident, select **Acknowledge**. Use **Assign** to record the owner.

## Check the alerts <!-- alerts-vs-incidents -->

In this example, the container restarted, only one of three replicas was ready and HTTP 5xx responses increased. The left panel lists the alerts. The right panel shows the model’s explanation.

![Incident with three alerts and a suggested check for a container memory limit](../../public/images/incident-en.webp)

Check the pod’s last termination reason. If it says `OOMKilled`, compare memory usage with the container limit just before the restart. A restart alone cannot tell you whether the process leaked memory.

Follow the [restart checks](runbooks.md#kubepodcrashlooping) to distinguish a memory limit from a probe failure.

## Hand off the investigation <!-- screens -->

| View | What to do |
| --- | --- |
| Overview and analysis | Compare the draft with alerts, events and logs. |
| Investigation | Check deployment times and run the permitted read-only diagnostics. |
| Resolutions and runbooks | Compare previous resolutions with the current version and environment. |
| Reports and handoff | Save a handoff with the impact, next check and owner. |

Investigation tools and reports require separate configuration. Save edits before reloading. You can share a view by copying its URL.

## Configure sign-in <!-- access -->

By default nginx uses Basic authentication. For the sign-in form, install compatible UI and backend images, create a Secret with `username` and `password`, then enable both session settings.

```yaml
incidentgpt-ui:
  authMode: session
incidentgpt-backend:
  browserSessions:
    enabled: true
  readerAuth:
    existingSecret: incidentgpt-reader
```

The [test install](installation.md) uses `incidentgpt-preview-reader`. A separate `viewerAuth.existingSecret` gives a second account read-only access to the same incidents. For Basic authentication, also add the viewer to the nginx password file with matching credentials.

## Trace a missing analysis <!-- wiring -->

The enricher posts groups to `/api/v1/ingest`. The backend saves an incident and forwards the group to `/incident-group`. The worker posts the draft back to `ANALYSIS_CALLBACK_URL`. If the result appears only in Telegram, [check the callback](troubleshooting.md). Durable analysis uses a separate job queue.

## Use an external Redis <!-- storage -->

For a separate Redis instance, disable the bundled subchart and set the address in both clients.

```yaml
incidentgpt-redis:
  enabled: false
incidentgpt-backend:
  env:
    REDIS_ADDR: "redis-master.infra.svc.cluster.local:6379"
incidentgpt-enricher:
  env:
    redisAddr: "redis-master.infra.svc.cluster.local:6379"
```

Back up the store before moving incident history. The enricher uses Redis for grouping and the backend uses it for storage.

## Data sources <!-- data-sources -->

Choose the metrics or log API under Integrations. Point the Prometheus integration at a compatible HTTP endpoint. Zabbix and Loki have separate settings. The [log excerpt guide](logs.md) uses OpenSearch.

Verify that the incident actually contains observations after saving the settings. Kubernetes access comes from the pod’s service account. Configure Telegram on the worker.
