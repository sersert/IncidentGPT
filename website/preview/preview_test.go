package main

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestSingleAlert(t *testing.T) {
	got := preview(newEngine(), []byte(`{
      "labels":{"alertname":"SlowDB","severity":"warning","private.key":"sample"},
      "status":"resolved","annotations":{"password":"demo","summary":"DB timeout",
      "ip":"192.0.2.42","owner":"oncall@example.org"},
      "recent_logs":["Bearer abcdefghijkl on 203.0.113.5"]
    }`))
	if got.problem != "" || got.mode != "alert" {
		t.Fatalf("unexpected mode %q, error %q", got.mode, got.problem)
	}
	for _, text := range []string{got.llm, got.telegram} {
		for _, value := range []string{"demo", "sample", "abcdefghijkl", "192.0.2.42", "oncall@example.org", "203.0.113.5"} {
			if strings.Contains(text, value) {
				t.Errorf("unmasked %s", value)
			}
		}
		for _, value := range []string{"DB timeout", "[REDACTED_SECRET]", "192.0.x.x", "o*****@example.org"} {
			if !strings.Contains(text, value) {
				t.Errorf("missing %s", value)
			}
		}
	}
	if !strings.Contains(got.llm, "Bearer [REDACTED_TOKEN] on 203.0.x.x") || strings.Contains(got.telegram, "Bearer") {
		t.Error("logs belong only in the prompt")
	}
	if !strings.HasPrefix(got.telegram, "✅ [RESOLVED] SlowDB (warning)") || !strings.Contains(got.telegram, "- private.key = [REDACTED_KEY]") {
		t.Error("incorrect Telegram notification")
	}
}

func TestPolicyPreview(t *testing.T) {
	engine := newEngine()
	for _, input := range []string{
		`[{"kind":"Secret","data":{"key":"demo"}},{"session":"demo"}]`,
		`{"annotations":{"summary":"visible"},"extra":{"token":"demo"}}`,
		`{"labels":{"malformed":true},"password":"demo","owner":"a@example.org"}`,
		`{"message":"Bearer abcdefghijkl","ip":"2001:db8::1"}`,
		`true`, `null`, `"hello"`,
	} {
		out := preview(engine, []byte(input))
		if out.mode != "json" || out.llm != out.telegram || !json.Valid([]byte(out.llm)) || strings.Contains(out.llm, "demo") {
			t.Fatalf("unexpected policy preview for %s", input)
		}
		if strings.Contains(input, "extra") && !strings.Contains(out.llm, "[REDACTED_TOKEN]") {
			t.Error("dropped extra field")
		}
	}
}

func TestInvalidInput(t *testing.T) {
	engine := newEngine()
	for problem, input := range map[string]string{
		"invalid": "{\n  \"password\": example}",
		"size":    strings.Repeat(" ", 65536) + "{}",
		"depth":   strings.Repeat("[", 21) + "1" + strings.Repeat("]", 21),
	} {
		out := preview(engine, []byte(input))
		if out.problem != problem || out.llm != "" || out.telegram != "" || (problem == "invalid" && out.line != 2) {
			t.Fatalf("expected %s with no output, got %+v", problem, out)
		}
	}
}
