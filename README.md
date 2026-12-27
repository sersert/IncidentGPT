# IncidentGPT

IncidentGPT adds Prometheus metrics and Kubernetes events to alerts from Alertmanager. It groups alerts into incidents and asks a model to suggest a cause and checks to run. Review the draft in the web UI or follow the incident in Telegram.

[English docs](https://sersert.github.io/IncidentGPT/#/en) · [Документация на русском](https://sersert.github.io/IncidentGPT/#/ru) · [Helm installation](website/docs/en/installation.md) · [Troubleshooting](website/docs/en/troubleshooting.md)

![Alertmanager sends a webhook to the enricher. The backend stores the group for the web UI and the worker sends notifications to Telegram.](website/public/images/flow.svg)

## Try the web UI locally

Use Docker Compose to try sign-in and explore the dashboard without a Kubernetes cluster or an API key.

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml up -d --build
```

Open [127.0.0.1:8186](http://127.0.0.1:8186) and sign in as `preview-operator` with `preview-only-password`. This local preview runs the UI, backend and Redis. The queue starts empty and model requests are off.

Stop the preview when you finish.

```bash
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml down
```

## Investigate an alert

Suppose a container restarts, the deployment loses two replicas and HTTP 5xx responses increase. With the default Helm settings, alerts received in the same namespace within 40 seconds of the first alert appear together.

Check the container’s last termination reason and memory use before accepting the suggested cause. IncidentGPT does not run the suggested commands.

![Example incident with three alerts for payment-svc beside a draft analysis and a suggested memory check](website/public/images/incident.webp)

*The operator UI is in Russian. This screenshot uses sample data.*

## Set up a test cluster

1. [Build the images and install with Helm](website/docs/en/installation.md). Use a test [Telegram channel](docs/telegram-setup.en.md) and a separate provider key.
2. [Send a test alert](website/docs/en/examples.md). Check the incident in the UI and the notification in Telegram before routing real alerts.
3. [Attach log excerpts](website/docs/en/logs.md) if you run OpenSearch or Elasticsearch. Review [what the sanitizer masks](docs/security/data-sanitizer-en.md) before sending data outside the cluster.

## Reference

| Topic | Guides |
| --- | --- |
| On call | [Web UI](website/docs/en/web-ui.md) · [Troubleshooting](website/docs/en/troubleshooting.md) · [Component health and AI pause (RU)](docs/operations.md) |
| Deployment | [Architecture](https://sersert.github.io/IncidentGPT/#/en/architecture) · [Helm values](deploy/incidentgpt/values.yaml) · [Limitations](website/docs/en/limitations.md) |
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
