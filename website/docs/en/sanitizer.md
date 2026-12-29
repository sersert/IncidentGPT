# Data sanitizer

Follow one alert from the enricher to the model and Telegram. Compare which fields survive each step, then test the rules on your machine.

## Try your own JSON <!-- playground -->

[Open the browser preview](https://sersert.github.io/IncidentGPT/#/en/sanitizer?s=playground). Paste up to 64 KiB of test JSON. The site runs the Go sanitizer in this tab using WebAssembly. It never uploads or saves the input. Use sample values and avoid real secrets.

For a single worker alert with `labels` or `annotations`, compare the user prompt and the first Telegram notification before Markdown escaping. The worker includes `recent_logs` only in the prompt. For other JSON, the preview applies the `llm` and `telegram` JSON policies directly. Their default results match.

## What changes in an alert <!-- sanitizer-example -->

The same address can appear in full in the incident and partly hidden in the model input. The caller chooses the rules by setting `destination`. The sanitizer returns the result to the caller, which decides where to send it.

Compare the same test payload across destinations. The chart defaults to `SANITIZER_IP_MODE=none`. Every policy replaces `password` with `[REDACTED_SECRET]`.

| Destination | `owner` | `ip` | Replacements |
| --- | --- | --- | --- |
| Input | `oncall@example.org` | `192.0.2.42` | 0 |
| `ai-worker` | `oncall@example.org` | `192.0.2.42` | 1 |
| `llm`, `telegram` | `o*****@example.org` | `192.0.x.x` | 3 |
| `webhook`, `logs`, `debug` | `o*****@example.org` | `192.0.x.x` | 3 |

## Where the checks run <!-- flow -->

Compare the `annotations` from one test alert with the same fields in the model prompt and the first Telegram notification. The worker builds that notification directly from the alert, before the model replies.

![The password becomes a redaction marker, oncall@example.org becomes o*****@example.org and 192.0.2.42 becomes 192.0.x.x. Both outputs keep DB timeout.](../../public/images/sanitizer.svg)

1. **Enricher** collects metrics, events and optional [log excerpts](logs.md). In the default grouping mode, Redis holds enriched alerts **before** the group is sanitized. Protect that storage separately.
2. **Before delivery**, the enricher sends the single alert or group to `POST /v1/sanitize` with `destination: ai-worker`. This also applies to groups sent to the backend. The destination names a policy, even when the receiving service has a different name.
3. **Before inference**, the worker requests `llm` for the alert or group. It builds the prompt from the returned JSON. If the check fails, it skips that model call.
4. **Before Telegram**, the worker checks the entire notification or reply with `telegram` at `POST /v1/sanitize/text`. Only then does it split a long reply and escape Markdown. If the check fails, it sends no part of the reply.
5. **Before the web UI callback**, the worker checks the model’s answer separately with `webhook`. It builds the summary and the list of discarded alerts from that copy. If this check fails, the worker skips the callback and increments `incidentgpt_callback_sanitization_failures_total`.

The backend uses `webhook` for data such as reports and runbooks. The optional knowledge service applies it to search queries and results. A policy named `logs` does not filter application logs automatically. Only data passed to the service is processed.

The clients stop the affected send on error. The server logs a warning when `SANITIZER_FAIL_CLOSED=false`. Changing the flag does not make clients forward the original data.

## How the rules run <!-- rules -->

The service walks objects and arrays. A matching field name takes precedence over the value. For example, a field named `token` is replaced as a whole, even if it contains an object. For a Kubernetes object with `kind: Secret`, each of `data`, `stringData` and `binaryData` becomes `[REDACTED_SECRET_DATA]` when present.

For regular strings the service first looks for private key blocks, Bearer and Basic credentials, JWTs, connection strings, HTTP credentials and session cookies. Then it handles email, phone numbers and IP addresses according to the destination. Custom patterns run last.

| Input | What can still be visible |
| --- | --- |
| PostgreSQL connection string | Username, host, port and database. The password is replaced. |
| Email or phone under `llm` | First letter and domain, or the last two digits. |
| `pod` or `namespace` | Original names unless resource aliases are enabled. |
| Free text | Unrecognized formats and names embedded in prose can survive. |

Key matching uses substrings. A harmless field like `author` matches `auth`. Plain text has no JSON keys, so check the actual format you send. The current detector does not apply a certificate rule, even with `SANITIZER_REDACT_CERTIFICATES=true`. Remove certificate material at the source.

## Try it locally <!-- local -->

The standalone sanitizer requires Go 1.24 or later. Start it from the repository root. The example key is public and only for this loopback test. No cluster, provider account or Telegram bot is required.

```bash
cd sanitizer
SANITIZER_LISTEN_ADDRESS=127.0.0.1:18080 \
SANITIZER_AUTH_SHARED_SECRET=loopback-demo-only \
go run ./cmd/sanitizer
```

In a second terminal at the repository root, run the [Python 3 example](../../../docs/security/examples/check-sanitizer.py). It signs fixed test data and connects only to `127.0.0.1:18080`.

```bash
curl -fsS http://127.0.0.1:18080/readyz
python3 docs/security/examples/check-sanitizer.py
```

Look for `ready`, then `sanitizer-response.json OK` and replacement counts `1, 3, 3, 3`. Compare the [request](../../../docs/security/examples/sanitizer-request.json) with the [expected response](../../../docs/security/examples/sanitizer-response.json). Stop the server with Ctrl+C.

**Why three findings but only two replacements?** Inspection sees the authorization field, credentials in the database URL and an email-like substring inside that URL. During sanitization the password is replaced first. The email rule no longer matches that substring.

## Select an API method <!-- api -->

All three endpoints take a signed JSON envelope with `request_id`, `source` and `destination`. The client signs the exact body bytes. Use a fresh header ID for each attempt.

| POST path | Add to the envelope | Read from the response |
| --- | --- | --- |
| `/v1/inspect` | `payload`, `text` or both | `contains_sensitive_data` and findings with rule, path and action. No cleaned content. |
| `/v1/sanitize` | `payload` and `content_type: application/json` | `payload` and `summary` |
| `/v1/sanitize/text` | A string in `text` | `text` and `summary` |

Use the returned content only after a successful HTTP response with `status: sanitized`. A zero count means no rule matched. Test unfamiliar formats with synthetic samples before routing them outside the cluster.

The [API reference](../../../docs/security/data-sanitizer-en.md) describes signing, field matching, aliases and error codes.

## Configure Helm <!-- helm -->

Start with the files from [Install with Helm](installation.md). The chart defaults to two replicas and an internal ClusterIP on TCP 8080.

- Give every caller the same `SANITIZER_AUTH_SHARED_SECRET` as the sanitizer. Only the sanitizer needs `SANITIZER_HASH_KEY` for resource aliases.
- To mask email addresses and phones for `ai-worker` as well, set `SANITIZER_REDACT_EMAILS` and `SANITIZER_REDACT_PHONES` to `"true"`.
- Check `SANITIZER_URL` in each caller if you install outside the `incidentgpt` namespace.

Save this override as `sanitizer-preview.yaml`. It masks the JSON field `username`, requests full IP masking and replaces customer IDs in text.

```yaml
incidentgpt-sanitizer:
  env:
    SANITIZER_REDACT_USERNAMES: "true"
    SANITIZER_IP_MODE: "full"
    SANITIZER_CUSTOM_PATTERNS: >-
      [{"name":"customer","pattern":"customer-[0-9]{8}","replacement":"[CUSTOMER]"}]
```

With `full`, all six policies replace recognized IP addresses with `[REDACTED_IP]`. With `none`, only `ai-worker` preserves the original address. These rules describe the source build. Check the running image before relying on full masking.

Validate the chart before applying it in the isolated test namespace. The second command updates the test release.

```bash
helm lint deploy/incidentgpt -f values-local.yaml -f sanitizer-preview.yaml
helm upgrade incidentgpt deploy/incidentgpt -n incidentgpt \
  -f values-local.yaml -f sanitizer-preview.yaml \
  --wait --timeout 5m
kubectl -n incidentgpt rollout status deployment/incidentgpt-sanitizer
```

Try the rule locally first. Stop the original test process, then start it with the following settings from the repository root. Rerun the Python example in the other terminal.

```bash
cd sanitizer
SANITIZER_LISTEN_ADDRESS=127.0.0.1:18080 \
SANITIZER_AUTH_SHARED_SECRET=loopback-demo-only \
SANITIZER_IP_MODE=full \
SANITIZER_REDACT_USERNAMES=true \
SANITIZER_CUSTOM_PATTERNS='[{"name":"customer","pattern":"customer-[0-9]{8}","replacement":"[CUSTOMER]"}]' \
go run ./cmd/sanitizer
```

The last line should read `text [CUSTOMER] o*****@example.org`. The audit rule is `custom_customer`. To undo the Helm change, repeat the upgrade with the original two values files and omit `sanitizer-preview.yaml`. Check readiness and repeat a test alert.

## Resource aliases <!-- aliases -->

Set `SANITIZER_REDACT_RESOURCE_NAMES: "true"` only after supplying `hash-key`. A field like `pod: payment-svc-7f8b9c` becomes `pod-` followed by six hexadecimal characters. Identical inputs of the same type produce the same alias with the same key. A key rotation changes the mapping.

The service only recognizes specific field names. A pod name in a log line may still be present. Passing an alias through the rule again can change it. Verify grouping and dashboard links across the entire path. Keep the real resource ID for joins inside your trusted system.

## Diagnose a failed check <!-- troubleshooting -->

Check the pods and endpoints before inspecting a failed delivery. Forward the port locally, then run the HTTP checks in a second terminal.

```bash
kubectl -n incidentgpt get pods -l app.kubernetes.io/component=sanitizer
kubectl -n incidentgpt port-forward service/incidentgpt-sanitizer 18081:8080
```

```bash
curl -fsS http://127.0.0.1:18081/healthz
curl -fsS http://127.0.0.1:18081/readyz
curl -fsS http://127.0.0.1:18081/metrics | grep incidentgpt_sanitizer_
```

| Symptom | First check |
| --- | --- |
| `/healthz` returns `ok` but `/readyz` returns 503 | Check the startup log, signing key, alias key and pattern syntax. |
| 401 | Compare Secret references and clock settings. Check the signed path, exact bytes and header ID. |
| 413 | Check the entire request size and nesting. Reduce the log sample before raising limits. |
| 415 or 422 | Check `content_type` in the envelope, the destination and the shape of `payload`. |
| The worker rejects an HTTP 200 response | Check the echoed `request_id`, the `sanitized` status and the response size. The worker accepts up to 64 KiB for JSON payload responses and 1 MiB for text responses, including metadata. |

Look for `AUDIT:` with the body’s `request_id`. Check `decision`, `rules` and `redaction_count` without printing the incident. Metrics appear after traffic. Use the [metrics and retry reference](../../../docs/security/data-sanitizer-en.md) to distinguish a failed check from a delivery error.
