# IncidentGPT

[Читать на русском](README.ru.md) · [Русская документация](https://sersert.github.io/IncidentGPT/#/ru)

IncidentGPT adds Prometheus metrics and Kubernetes events to alerts from Alertmanager. It groups alerts into incidents and asks a model to suggest a cause and checks to run. Review the draft in the web UI or follow the incident in Telegram.

[English Docs](https://sersert.github.io/IncidentGPT/#/en) · [Helm cookbook](website/docs/en/cookbook.md) · [Alert runbooks](website/docs/en/runbooks.md)

![The enricher sends individual alerts to the worker for Telegram. The backend stores each group and receives the worker’s draft analysis.](website/public/images/flow.svg)

The worker can notify Telegram about a single alert while the enricher waits for related alerts. With the default Helm settings, the group closes 40 seconds after the first alert in a namespace.

## Try the web UI locally

Use Docker Compose to try sign-in and explore the dashboard without a Kubernetes cluster or an API key.

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml up -d --build
```

Open [127.0.0.1:8186](http://127.0.0.1:8186) and sign in as `preview-operator` with `preview-only-password`. The UI opens in Russian if your browser’s preferred language is Russian and in English otherwise. Use **RU** or **EN** in the header to override it.

This local preview runs the UI, backend and Redis. The queue starts empty and model requests are off.

Stop the preview when you finish.

```bash
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml down
```

## Investigate an alert

A container restarts, the deployment loses two replicas and HTTP 5xx responses increase. In this example the first alert starts a 40-second timer. The next two alerts join the group without restarting the timer.

![Three alerts in payments arrive at 0, 12 and 29 seconds. The enricher sends the group at 40 seconds.](website/public/images/grouping.svg)

Start with the [container’s last exit reason](website/docs/en/runbooks.md#kubepodcrashlooping). Then check [replica readiness](website/docs/en/runbooks.md#kubedeploymentreplicasmismatch) and [the error rate under load](website/docs/en/runbooks.md#http5xxratehigh). IncidentGPT does not run the suggested commands.

![Example incident with three alerts for payment-svc beside a draft analysis and a suggested memory check](website/public/images/incident-en.webp)

*Sample incident in the English UI. [View the same incident in Russian](website/public/images/incident.webp).*

[Link alerts to runbooks or show the instructions in the incident](website/docs/en/cookbook.md). The sample ConfigMaps include all three checks in [English](docs/examples/runbooks.en.yaml) and [Russian](docs/examples/runbooks.ru.yaml).

## What the model and Telegram receive

The [sanitizer](website/docs/en/sanitizer.md) replaces the password before the alert reaches the worker. The worker checks the model input and Telegram message separately. With the default settings, both keep the email domain, the first two parts of the IP address and the error summary.

![The alert contains a demo password, oncall@example.org and 192.0.2.42. The prompt and notification show a redacted password, o*****@example.org and 192.0.x.x. Both keep DB timeout.](website/public/images/sanitizer.svg)

[Try your own JSON](https://sersert.github.io/IncidentGPT/#/en/sanitizer?s=playground) · [Проверить свой JSON](https://sersert.github.io/IncidentGPT/#/ru/sanitizer?s=playground). The preview runs the Go sanitizer in your browser. Use test values.

## Set up a test cluster

1. [Build the images and install with Helm](website/docs/en/installation.md). Use a test [Telegram channel](docs/telegram-setup.en.md) and a separate provider key.
2. [Send a test alert](website/docs/en/examples.md). Check the incident in the UI and the notification in Telegram before routing real alerts.
3. [Check the sanitizer locally](website/docs/en/sanitizer.md) before sending data outside the cluster. Compare what the worker, model and Telegram receive. If you use OpenSearch or Elasticsearch, [attach log excerpts](website/docs/en/logs.md).

With log collection enabled, the enricher skips `INFO` and groups repeated messages from the same pod. Here, `×3` counts three log entries for a database timeout.

![Five log lines from one pod become two groups. Three errors share a sample, the warning stays separate and the INFO line drops out.](website/public/images/log-excerpt.svg)

## [Documentation](https://sersert.github.io/IncidentGPT/)

| [English Docs](https://sersert.github.io/IncidentGPT/#/en) | [Russian Docs](https://sersert.github.io/IncidentGPT/#/ru) |
| :---: | :---: |
| [![English documentation in light mode](docs/images/site-en.webp)](https://sersert.github.io/IncidentGPT/#/en) | [![Russian documentation in dark mode](docs/images/site-ru.webp)](https://sersert.github.io/IncidentGPT/#/ru) |

| Topic | Guides |
| --- | --- |
| On call | [Web UI](website/docs/en/web-ui.md) · [Troubleshooting](website/docs/en/troubleshooting.md) · [Component health and AI pause (RU)](docs/operations.md) |
| Deployment | [Architecture](https://sersert.github.io/IncidentGPT/#/en/architecture) · [Helm values](deploy/incidentgpt/values.yaml) · [Limitations](website/docs/en/limitations.md) |
| Data sanitizer | [English guide](website/docs/en/sanitizer.md) · [Руководство на русском](website/docs/ru/sanitizer.md) · [API and masking rules](docs/security/data-sanitizer-en.md) |
| Development | [HTTP endpoints and Redis keys](docs/architecture.md) · [UI tests (RU)](ui/README.md) · [Documentation site](website/README.md) |

<details>
<summary>Optional investigation features</summary>

Enable these features separately with matching component versions.

- [Deployment changes](docs/roadmap/change-timeline.md) and [service dependencies](docs/roadmap/dependency-correlation.md)
- [Evidence and delivery retries](docs/roadmap/evidence-and-delivery.md)
- [Read-only diagnostics](docs/roadmap/guided-diagnostics.md)
- [Confirmed resolutions and runbooks](docs/roadmap/confirmed-memory.md) and [MCP documentation search (RU)](docs/mcp-knowledge.md)
- [Postmortems and handoffs](docs/roadmap/postmortem-and-handoff.md)
- [Model evaluation](docs/model-evaluation.md) on saved test cases

</details>

[MIT license](LICENSE)
