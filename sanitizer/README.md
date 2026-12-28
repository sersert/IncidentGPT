# IncidentGPT sanitizer

The enricher, AI worker, backend and knowledge service send signed JSON or text to the sanitizer. The caller selects a policy, receives a filtered copy and handles delivery. For example, the default policy for model input masks `192.0.2.42` as `192.0.x.x`. The default `ai-worker` policy preserves the address.

[English guide](../website/docs/en/sanitizer.md) · [Руководство на русском](../website/docs/ru/sanitizer.md) · [API reference](../docs/security/data-sanitizer-en.md) · [Справочник API](../docs/security/data-sanitizer-ru.md)

![One alert before and after sanitization. Both the LLM prompt and Telegram notification hide the password, mask the email and IP address, and keep DB timeout.](../website/public/images/sanitizer.svg)

## Run a local check

The standalone service requires Go 1.24 or later, as specified in [go.mod](go.mod). To build the browser preview too, use the [Pages toolchain](../website/preview/go.mod). The preview also imports the AI worker.

Start in the repository root. Use this public test key only on the loopback interface.

```bash
cd sanitizer
go test ./...
SANITIZER_LISTEN_ADDRESS=127.0.0.1:18080 \
SANITIZER_AUTH_SHARED_SECRET=loopback-demo-only \
go run ./cmd/sanitizer
```

In another terminal, from the repository root, run the signed example with Python 3.9 or later. It only uses the standard library.

```bash
curl -fsS http://127.0.0.1:18080/readyz
python3 docs/security/examples/check-sanitizer.py
```

Look for `sanitizer-response.json OK`. The four JSON cases should report 1, 3, 3 and 3 replacements with default settings. Stop the service with Ctrl+C.

## Follow a request in the code

| Stage | Files |
| --- | --- |
| Load configuration, check readiness and start the HTTP listener | [main.go](cmd/sanitizer/main.go), [config.go](internal/config/config.go) |
| Check method, size, HMAC signature and request ID | [server.go](internal/api/server.go), [hmac.go](internal/auth/hmac.go) |
| Select a destination and walk JSON fields | [policy.go](internal/policy/policy.go), [masking.go](internal/masking/masking.go) |
| Replace text or issue stable aliases for resource fields | [detector.go](internal/detector/detector.go), [pseudonymizer.go](internal/pseudonymizer/pseudonymizer.go) |
| Record decisions and counters | [audit.go](internal/audit/audit.go), [metrics.go](internal/metrics/metrics.go) |

## Deploy

Use the [chart values](chart/values.yaml) and [Helm guide](../website/docs/en/installation.md). Keep the ClusterIP service internal. The chart sends readiness checks to `/readyz` and liveness checks to `/healthz`. Metrics and version information use the same port.

Configure `SANITIZER_AUTH_SHARED_SECRET` on the service and all callers. Set `SANITIZER_HASH_KEY` separately if you enable resource aliases. The [masking tests](internal/masking/masking_test.go) and [HTTP tests](internal/api/server_test.go) are good places to add a regression case for a new rule.
