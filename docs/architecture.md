# IncidentGPT Architecture

IncidentGPT consists of four Go components and a React UI:

- `enricher`: receives Alertmanager webhooks, enriches alerts with Prometheus and Kubernetes context, buffers related alerts in Redis and sends groups to the backend by default.
- `backend`: persists incidents/evidence/knowledge in Redis and serves authenticated investigation/report workflows.
- [Sanitizer](../website/docs/en/sanitizer.md) checks JSON or text when a client requests it. The client forwards the returned data. The Redis grouping buffer can already contain the original enriched alert.
- `ui`: React pages served by nginx with Basic authentication by default or optional browser sessions.
- `ai-worker`: posts raw alerts to Telegram, calls an OpenAI-compatible chat completions endpoint and publishes an engineering draft analysis.

IncidentGPT does not make autonomous remediation decisions. It creates a draft for engineers; a human makes the final decision.

## HTTP Endpoints

### Enricher

- `GET /healthz`: returns `ok`.
- `GET /readyz`: validates local readiness checks.
- `GET /status`: returns configured service/dependency status.
- `GET /metrics`: exposes application metrics.
- `POST /alert`: accepts either an Alertmanager webhook object with `alerts` or a raw `[]AMAlert`.

Default listen address: `:9099`.

### AI Worker

- `GET /healthz`: returns `ok`.
- `GET /readyz`: validates required config and provider URL.
- `GET /status`: returns OpenRouter, Telegram and runtime status.
- `GET /metrics`: exposes application metrics.
- `POST /incident`: single enriched alert; posts raw alert, returns, then starts asynchronous LLM analysis.
- `POST /incident-raw`: raw/live alert path used while a Redis group is still settling.
- `POST /incident-group`: grouped incident path used after Enricher flushes a Redis group.

Default listen address: `:8080`.

## Legacy payload flow (default)

1. Prometheus evaluates alert rules.
2. Alertmanager sends a webhook to Enricher `POST /alert`.
3. Enricher creates `EnrichedAlert` with labels, annotations, severity, fingerprint and timestamps.
4. Enricher queries Prometheus `/api/v1/query_range`.
5. Enricher reads Kubernetes pods, nodes, namespaces and events when in-cluster credentials are available.
6. Enricher writes firing alerts to a Redis hash for their cluster and namespace.
7. The first alert starts a local debounce timer for `CORR_SETTLE`.
8. On flush, Enricher reads `HGETALL`, posts to `GROUP_BACKEND_URL` and deletes the key after successful delivery.
9. AI Worker posts raw alerts and group summaries to Telegram.
10. AI Worker calls OpenRouter or another OpenAI-compatible endpoint.
11. The model response is posted as an engineering draft.

## Redis Keys

With the Helm default, the first alert starts a 40-second timer. New fingerprints join the group without extending that deadline. The key in this example has no cluster prefix.

![Alerts arrive at 0, 12 and 29 seconds. At 40 seconds the enricher sends the payments group to the backend.](../website/public/images/grouping.svg)

- The key is `grp:{cluster}/{namespace}` when the cluster is known and `grp:{namespace}` otherwise. A missing namespace becomes `_nolabel`.
- Each field uses the alert fingerprint as its name and stores an `EnrichedAlert` as JSON. A repeat alert updates the existing field.
- `CORR_WINDOW` controls key expiry. The separate `CORR_SETTLE` timer triggers delivery.

Resolved alerts are removed from the group and sent individually.

## Prometheus Requests

Enricher uses `GET /api/v1/query_range` with:

- `query`: primary alert expression from `generatorURL` or annotations, plus configured metric templates.
- `start`: `startsAt - PROM_RANGE_BEFORE`.
- `end`: `startsAt + PROM_RANGE_AFTER`.
- `step`: approximately one sixtieth of the range, with a minimum of 15 seconds.

Configured metric templates are rendered with Go `text/template` placeholders such as `{{ .Namespace }}`, `{{ .Cluster }}`, `{{ .Service }}`, `{{ .Node }}` and `{{ .Instance }}`.

## Kubernetes Permissions

The Enricher chart creates a ServiceAccount, ClusterRole and ClusterRoleBinding. The ClusterRole grants:

- core API: `pods`, `namespaces`, `nodes`, `events` with `get`, `list`, `watch`;
- apps API: `deployments`, `replicasets` with `get`, `list`.

The code uses in-cluster config. If Kubernetes client initialization or reads fail, Enricher logs warnings and continues without Kubernetes context.

## Telegram Flow

AI Worker uses Telegram `sendMessage` through `https://api.telegram.org/bot<TOKEN>/sendMessage`.

Current code posts replies to `TELEGRAM_CHANNEL_ID`; Telegram shows comments in the linked discussion group when the channel is configured that way.

## LLM Flow

AI Worker posts a chat completions request to `OPENROUTER_BASE_URL` with:

- `model`;
- `max_tokens`;
- `messages` with system and user prompts.

The default endpoint is `https://openrouter.ai/api/v1/chat/completions`.

## Failure Scenarios

- Redis unavailable: Enricher falls back to direct single-alert sends.
- Prometheus unavailable: query warnings are logged and remaining context is still used.
- Kubernetes API unavailable: Enricher continues without Kubernetes context.
- Telegram unavailable: synchronous sends return `telegram_error`; asynchronous failures are logged.
- LLM unavailable: raw alert remains available; analysis is skipped and the error is logged.

## Known Limitations

- Correlation is namespace plus time window, not a dependency graph.
- Debounce timers are local to each Enricher process.
- There is no durable queue between Enricher and AI Worker.
- There is no full idempotency contract for webhook redelivery.
- LLM output can be wrong and must be verified by humans.

## Optional durable investigation flow

```mermaid
flowchart LR
  AM[Alertmanager] --> E[Enricher]
  E -->|independent raw path| W[AI worker]
  E -->|leased Redis batch and Bearer ingest| B[Backend]
  B <--> R[(Redis)]
  B -->|immutable evidence and leased request| W
  W --> L[Configured LLM]
  W --> T[Telegram]
  U[Authenticated UI] --> B
  B -->|typed read-only diagnostics| E
  B --> S[Sanitizer]
  E --> S
  W --> S
```

The diagram shows logical calls; external payloads cross sanitizer boundaries before
LLM/Telegram. Durable mode replaces process-local batch deadlines with persisted
due sets, atomic pending snapshots, leases, bounded retries and explicit acknowledgement.
Arrivals during handoff remain in a separate pending hash. Backend schedules jobs
with immutable input/evidence and only the requested analysis version can become
current. Leased collectors append fresh evidence once; cancellation fences publication.
Legacy callbacks by group are rejected when durable mode is active. Telegram remains
best effort/at least once, not exactly once. Basic visibility does not require an LLM.

See [evidence contracts and delivery retries](roadmap/evidence-and-delivery.md) and [guided diagnostics](roadmap/guided-diagnostics.md) for the API details.
Key families include `igpt:change:*`, indexed change windows; `igpt:corr:*`, pending
and delivery batches; `igpt:job:*`, due/ownership state; `igpt:evidence:*` and immutable
analysis histories; `igpt:resolution:*`, authoritative confirmed-memory indices;
`igpt:graph:*`, typed topology/provenance; `igpt:regroup:*`, composition audit and
manual binding; `igpt:lifecycle:*`, distinct source/receipt/human verification events;
and `igpt:report:*`/`igpt:reports:*`, reviewed revisions and retained snapshots.

Публикация postmortem атомарно пишет `igpt:incident:postmortem:{id}=1` вместе с
результатом job, не пересериализуя incident JSON. Ключ без TTL, как сам incident;
при удалении инцидента оператор удаляет и этот ключ. Старый `has_postmortem` внутри
JSON также читается. Reader совместим с пустыми `recommendations`/`similar_incidents`,
которые старый Lua cjson превращал в `{}`; остальные ошибки чтения не скрываются.
Запись lifecycle включают durable/reports либо `LIFECYCLE_ENABLED=true`. Неизменные
факты не создают ревизий. `LIFECYCLE_HISTORY_RETENTION_DAYS=0` сохраняет историю до
архивирования оператором; положительное значение задаёт TTL только новых ревизий,
не текущего состояния и не уже существующих ключей. Старые ревизии архивируются
и удаляются отдельно согласно политике оператора.
Метрики старых dashboard/analytics работают также из памяти с `persistent:false`,
соблюдая период и лимит 1000 инцидентов. Неизвестные измерения остаются `null`;
статус resolved и старое analysis.generated_at не заменяют фактические события.

Graph ownership, placement and declared application dependencies remain separate.
Correlation uses one fresh declared dependency at most and never infers service
health or cause. Human moves retain old source pages and invalidate current analysis
composition. Report jobs reuse the queue but generate deterministic cited Markdown
from a sanitized snapshot, without an additional LLM call or notification.

New reads use finite indexed candidates; some original incident/alert/volume/source
list handlers still scan old records. New features require Redis rather than hiding
persistence failure behind the legacy in-memory fallback. The shipped single Redis
node is not HA; enable persistence/AOF, monitor queues/coverage, back up records and
plan retention for non-expiring incident/job/audit histories. Multi-key Lua assumes
one primary and is not compatible with Redis Cluster key-slot sharding.

Deploy additive readers/contracts first; drain legacy groups before switching
producers. Roll back in reverse workflow order: stop reports/diagnostics, drain
analysis and durable correlation, disable topology/change collectors, then revert
consumers. Preserve additive records and acknowledge documented AOF/disk loss windows.
No historical timestamps or collector coverage are fabricated during migration.

## Поиск документации через MCP

При настройке MCP AI worker предлагает модели один read-only инструмент `search_knowledge`. Модель выбирает момент поиска; worker выполняет до двух запросов на попытку разбора через MCP Go SDK и возвращает санитизированные результаты как untrusted reference material. Отдельный `knowledge-mcp` читает только явно заданные Confluence spaces либо каталоги GitHub/GitLab. Запрос и результат проходят Sanitizer; содержимое повторно проверяется перед внешним LLM. Команды и записи в источники отсутствуют.

Structured analysis сохраняет additive `knowledge` со статусом, provenance и excerpts; гипотезы связываются с документацией через `knowledge_reference_ids`, отдельно от evidence наблюдений. Старые версии без metadata остаются совместимыми. Конфигурация, установка и ограничения: [mcp-knowledge.md](mcp-knowledge.md).
