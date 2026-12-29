# Sanitizer API and masking rules

[Run the local example](../../website/docs/en/sanitizer.md) · [Russian reference](data-sanitizer-ru.md) · [Service code](../../sanitizer/internal/)

The sanitizer accepts a signed HTTP request and returns a transformed copy or a list of findings. The caller handles delivery and chooses a policy with `destination`. The `source` field identifies the caller in audit events and metrics.

## Request path

The [HTTP handlers](../../sanitizer/internal/api/server.go) check the method and body size, verify the signature and parse the JSON envelope. The [policy engine](../../sanitizer/internal/policy/policy.go) selects rules. The [walker](../../sanitizer/internal/masking/masking.go) visits JSON values and calls the [text detector](../../sanitizer/internal/detector/detector.go) or the [alias generator](../../sanitizer/internal/pseudonymizer/pseudonymizer.go). The client uses the returned copy.

```mermaid
sequenceDiagram
    participant E as Enricher
    participant S as Sanitizer
    participant W as AI worker
    participant M as Model
    participant T as Telegram
    E->>S: JSON, ai-worker
    S-->>E: payload
    E->>W: Single alert
    W->>S: JSON, llm
    S-->>W: payload
    W->>M: Prompt
    M-->>W: Draft
    W->>S: Text, telegram
    S-->>W: text
    W->>T: Reply
```

This diagram follows one draft reply. The initial notification has its own Telegram check. In [group mode](../../enricher/correlation.go) Redis can hold the enriched input before sanitization. The backend can store the group before the worker requests `llm` rules. A later check does not change those earlier copies.

The [worker](../../ai-worker/sanitizer_flow.go) checks alert data before building a prompt. [Structured analysis](../../ai-worker/structured.go) also checks the model output with `webhook`. The [backend](../../backend/reports.go) uses that policy for reports, and [knowledge-mcp](../../knowledge-mcp/main.go) uses it for search queries and results. Avoid putting sensitive values into logs, field names or identifiers. Sanitization does not validate model instructions.

The worker checks the full Telegram reply before splitting it. For the [group callback](../../ai-worker/analysis_callback.go), the worker checks the model text with `webhook` before extracting a summary or discarded alerts. A failed callback check increments `incidentgpt_callback_sanitization_failures_total` and leaves the previously sent Telegram message in place.

## Signed requests

Send `Content-Type: application/json` to the internal service on port 8080. Use [the Python example](examples/check-sanitizer.py) with a local instance or see the [Go client](../../ai-worker/sanitizer_client.go).

| Header | Value |
| --- | --- |
| `X-IncidentGPT-Timestamp` | RFC 3339 timestamp, UTC recommended. The default allowed difference is 60 seconds in either direction. |
| `X-IncidentGPT-Request-ID` | Fresh ID for each HTTP attempt. Each verifier keeps recently seen IDs in memory on that replica. |
| `X-IncidentGPT-Signature` | Hex-encoded HMAC-SHA256 with `SANITIZER_AUTH_SHARED_SECRET` over the following five lines. |

Use one LF between lines and no trailing LF. Use the exact path without the query string. The digest is the lowercase hexadecimal SHA-256 of the bytes sent, including whitespace.

```text
<timestamp>
<header request ID>
POST
/v1/sanitize
<hex SHA-256 of the body>
```

Use the actual endpoint in line four. The [verifier](../../sanitizer/internal/auth/hmac.go) reads the ID in the header. Responses and audit events use `request_id` from the body. These may differ when a client retries. The shared key authenticates the message. Protect transport and control who can read the key.

| POST path | Body beyond `request_id`, `source`, `destination` | Successful response |
| --- | --- | --- |
| `/v1/sanitize` | JSON in `payload`. The envelope’s `content_type` can be omitted or set to `application/json`. | `status: sanitized`, transformed `payload`, `summary` |
| `/v1/sanitize/text` | A string in `text` | `status: sanitized`, transformed `text`, `summary` |
| `/v1/inspect` | `payload` and/or `text` | `contains_sensitive_data` and `findings` containing `rule`, `path` and `action` |

[Example request](examples/sanitizer-request.json) → [expected response](examples/sanitizer-response.json). Inspection reports paths such as `$.annotations.authorization`. The text path is `$.text`. Findings describe rules on the original input. Replacements are counted on successive transformations. Treat a null findings list as empty.

## Which values change

The worker builds the prompt from sanitized JSON. For Telegram it checks the notification text. Both examples show the same four annotations with default settings.

![The password is redacted in both outputs. The email becomes o*****@example.org, the address becomes 192.0.x.x and DB timeout stays visible.](../../website/public/images/sanitizer.svg)

The destination overrides the defaults in [config.go](../../sanitizer/internal/config/config.go). Key and built-in credential rules apply to all six destinations.

| Policy | Email and phone | IP mode |
| --- | --- | --- |
| `ai-worker` | Configured flags, initially off | Configured value, initially `none` |
| `llm`, `telegram`, `logs`, `webhook`, `debug` | Always on | `none` becomes `partial`. `full` is preserved. |

1. **Keys.** Case-insensitive substrings such as `password`, `token`, `auth`, `api_key`, `secret`, `session` and `cookie` replace the entire value. Tokens use `[REDACTED_TOKEN]` and sessions use `[REDACTED_SESSION]`. `SANITIZER_REDACT_USERNAMES=true` adds `user` and keys containing `username` or `user_name`.
2. **Kubernetes Secrets.** When `kind` is `Secret`, the service replaces `data`, `stringData` and `binaryData` as whole fields without decoding them. Other fields follow the normal rules.
3. **Resource names.** With `SANITIZER_REDACT_RESOURCE_NAMES=true`, the service replaces strings under `namespace`, `pod`, `deployment`, `statefulset`, `daemonset`, `service`, `node`, `container` and `cluster`. The additional keys are `pod_name`, `deployment_name`, `service_name`, `node_name` and `cluster_name`. It leaves object keys intact.
4. **Other strings.** The detector handles private keys, Bearer and Basic credentials, JWTs, known connection strings, HTTP credentials and cookie patterns. Then it applies email, phone and IP rules, followed by custom patterns. A standalone number in JSON does not go through string detection.

Emails keep the first letter and domain. Phone matches retain two final digits. Partial IP masking normally leaves the first two IPv4 octets or the first two IPv6 groups. A PEM private key rule exists, but `SANITIZER_REDACT_CERTIFICATES` has no corresponding certificate rule in the detector.

Aliases combine the resource type and the first six hex digits of `HMAC-SHA256(hashKey, type + ":" + trimmedValue)`. Different inputs can share an alias. A second pass can change it again. Use aliases for display. Keep a separate unique identifier.

## Custom patterns

[Example patterns](examples/custom-patterns.json) are a JSON array in `SANITIZER_CUSTOM_PATTERNS`. The defaults allow 50 patterns and 500 bytes per expression. Names match `^[a-zA-Z][a-zA-Z0-9_-]{0,63}$`. A pattern must compile with Go regexp and must not match the empty string. A replacement must be nonblank and single-line. Prefer a fixed placeholder because [Go expands capture references in replacements](https://pkg.go.dev/regexp#Regexp.ReplaceAllString).

Results appear in `summary.applied_rules` under `custom_<name>`. Test positive cases and near misses. Test the output a second time if more than one component will process it.

## Configuration reference

| Setting | Default | Effect |
| --- | --- | --- |
| `SANITIZER_AUTH_SHARED_SECRET` | Required | Signs requests. The chart reads `auth-shared-secret` from a Secret. |
| `SANITIZER_AUTH_MAX_CLOCK_SKEW` | `60s` | Accepted timestamp difference. |
| `SANITIZER_REDACT_EMAILS`, `SANITIZER_REDACT_PHONES` | `false` | Enable these rules for `ai-worker` too. |
| `SANITIZER_IP_MODE` | `none` | Base setting for IP masking. See destination overrides above. |
| `SANITIZER_REDACT_USERNAMES`, `SANITIZER_REDACT_RESOURCE_NAMES` | `false` | Replace user fields or assign aliases to resource fields. Aliases require `SANITIZER_HASH_KEY`. |
| `SANITIZER_MAX_CUSTOM_PATTERNS`, `SANITIZER_MAX_PATTERN_LENGTH` | `50`, `500` | Maximum number of patterns and bytes per expression. |
| `SANITIZER_LISTEN_ADDRESS` | `:8080` | The HTTP server also exposes metrics here. `SANITIZER_METRICS_ADDRESS` does not create a second listener. |
| `SANITIZER_SHUTDOWN_TIMEOUT` | `10s` | Time allowed for graceful shutdown. |

Set `SANITIZER_URL` on callers. A namespace other than `incidentgpt` may need a different service DNS name. Check each caller’s timeout. The sanitizer HTTP handler does not enforce a per-request deadline from `SANITIZER_REQUEST_TIMEOUT`.

## Troubleshooting by status

| Status | Interpretation |
| --- | --- |
| 400 or 405 | Invalid JSON envelope or wrong method. Use POST for all three operations. |
| 401 | Missing or invalid signature, timestamp outside `SANITIZER_AUTH_MAX_CLOCK_SKEW` or a reused header ID. Check key references, exact bytes and clocks. |
| 413 | `PAYLOAD_TOO_LARGE` applies to the entire body above `SANITIZER_MAX_INPUT_BYTES` (1,048,576 by default). `MAX_DEPTH_EXCEEDED` applies to JSON sanitization beyond `SANITIZER_MAX_DEPTH` (20 by default, root at zero). |
| 415 | The JSON sanitize envelope specifies an unsupported `content_type`. |
| 422 | Check `error.code`. Unknown destinations return `POLICY_REJECTED` on sanitize calls. Inspection can return `SANITIZATION_FAILED` for a policy or depth error. |
| 503 on `/readyz` | Validation failed. Check startup logs for invalid patterns, missing keys or an invalid IP mode. |

The [AI worker](../../ai-worker/sanitizer_client.go) requires HTTP 200, `status: sanitized` and the original body’s `request_id`. It rejects redirects, incomplete responses, null payloads and blank text. The limit for the entire response, including the summary, is 64 KiB for `/v1/sanitize` and 1 MiB for `/v1/sanitize/text`. The larger text allowance covers a full model reply with JSON escaping.

The client makes up to three attempts for timeouts, connection resets and HTTP 502, 503 or 504. After five consecutive failed calls, that client instance stops issuing requests for 15 seconds. Some paths create a new client per call. The breaker state is local to the instance.

Failed checks stop the corresponding delivery. The current server reads `SANITIZER_FAIL_CLOSED` and warns when false. The clients enforce the stop on error. Changing this flag does not enable a fallback that sends the original message.

## Deployment and observability

The [chart](../../sanitizer/chart/values.yaml) runs two replicas by default with a disruption budget of one available pod. Keep the service internal. Its [NetworkPolicy](../../sanitizer/chart/templates/networkpolicy.yaml) permits the selected enricher, worker, backend and knowledge pods in the release namespace, plus pods in `monitoring` on TCP 8080. This includes the API port. Check the network plugin and [all policies that select these pods](https://kubernetes.io/docs/concepts/services-networking/network-policies/).

- `secrets.existingSecret` selects a Secret for the sanitizer. The default keys are `auth-shared-secret` for request signing and `hash-key` for aliases. Give clients only the signing key. Configure their Secret references separately.
- Coordinate signing key changes across callers and replicas. The server accepts a single active signing key. [Restart consumers of Secret-backed environment variables](https://kubernetes.io/docs/tasks/inject-data-application/distribute-credentials-secure/) and check a signed request. Rotating the alias key changes subsequent aliases.
- `GET /healthz` checks the HTTP process. `GET /readyz` checks configuration. `GET /version` reports build metadata. The process serves `GET /metrics` on the same listener, normally `:8080`.
- `AUDIT:` lines record the body ID, client, destination, decision, rule names, count and policy version. The audit record excludes the payload. Keep those metadata fields free of user data. Successful inspection has no sanitization audit event.

The [metrics implementation](../../sanitizer/internal/metrics/metrics.go) creates series on demand. All names below use the `incidentgpt_sanitizer_` prefix.

| Suffix | What to check |
| --- | --- |
| `requests_total`, `redactions_total` | Successful sanitize calls and replacements by source and destination. One call may replace many values. |
| `auth_failures_total` | Signature, timestamp and ID errors, counted separately from policy failures. |
| `failures_total`, `denied_total` | Handler failures and policy rejections. Early request rejections such as a body over the byte limit do not go through these counters. |
| `input_bytes_total`, `output_bytes_total` | Payload volume for the sanitization endpoints, including envelopes. |
| `request_duration_seconds_sum`, `request_duration_seconds_count` | Divide the rates to calculate mean duration. There are no percentile buckets. |

Before enabling external delivery, verify the exact image revision, test synthetic secrets in every configured destination, check logs and audit fields, restrict access to Redis and the signing key, and confirm that a failed check stops the affected send. Record who owns key rotation and alerts.
