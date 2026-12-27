"""Exercise the local sanitizer with fixed, synthetic data. Python 3.9+."""

import hashlib
import hmac
import http.client
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEMO_KEY = b"loopback-demo-only"


def post(path, data):
    # Sign the exact bytes sent. Each attempt gets a new header ID.
    body = json.dumps(data, separators=(",", ":")).encode()
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    request_id = uuid.uuid4().hex
    digest = hashlib.sha256(body).hexdigest()
    message = "\n".join([timestamp, request_id, "POST", path, digest])
    headers = {
        "Content-Type": "application/json",
        "X-IncidentGPT-Timestamp": timestamp,
        "X-IncidentGPT-Request-ID": request_id,
        "X-IncidentGPT-Signature": hmac.new(
            DEMO_KEY, message.encode(), "sha256"
        ).hexdigest(),
    }
    conn = http.client.HTTPConnection("127.0.0.1", 18080, timeout=5)
    try:
        conn.request("POST", path, body, headers)
        response = conn.getresponse()
        result = json.load(response)
        if response.status != 200:
            raise SystemExit(f"{path} HTTP {response.status} {result['error']['code']}")
        return result
    finally:
        conn.close()


def main():
    example = json.loads((HERE / "sanitizer-request.json").read_text())
    expected = json.loads((HERE / "sanitizer-response.json").read_text())
    inspection = post("/v1/inspect", example)
    for finding in sorted(inspection["findings"], key=lambda item: item["path"]):
        print(finding["path"], finding["rule"], finding["action"])

    if post("/v1/sanitize", example) != expected:
        raise SystemExit("Unexpected JSON result. Compare with sanitizer-response.json.")
    print("sanitizer-response.json OK")

    sample = {"password": "demo", "owner": "oncall@example.org", "ip": "192.0.2.42"}
    for destination in ("ai-worker", "llm", "telegram", "webhook"):
        data = dict(example, destination=destination, payload=sample)
        result = post("/v1/sanitize", data)
        print(destination, result["payload"], result["summary"]["redaction_count"])

    message = {
        "request_id": "example-text",
        "source": "ai-worker",
        "destination": "telegram",
        "text": "customer-12345678 oncall@example.org",
    }
    print("text", post("/v1/sanitize/text", message)["text"])


if __name__ == "__main__":
    main()
