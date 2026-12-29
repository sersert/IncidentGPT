package main

import (
	"bytes"
	"encoding/json"
	"log"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func setupDelivery(t *testing.T, sanitize, receive http.HandlerFunc) {
	t.Helper()
	oldCfg, oldClient, oldCallback := appCfg, sanitizerClient, analysisCallbackURL
	t.Cleanup(func() {
		appCfg, sanitizerClient, analysisCallbackURL = oldCfg, oldClient, oldCallback
	})
	s := httptest.NewServer(sanitize)
	t.Cleanup(s.Close)
	dst := httptest.NewServer(receive)
	t.Cleanup(dst.Close)
	appCfg = Config{TGAPIBaseURL: dst.URL, TGBotToken: "fixture-bot-token", TGChannelID: "test-chat", TGParseMode: "Markdown"}
	analysisCallbackURL = dst.URL + "/callback?source=worker"
	sanitizerClient = newSanitizerClient(s.URL, "fixture-only", time.Second)
}

func TestTelegramChecksEntireReplyBeforeSplitting(t *testing.T) {
	// The credential starts in one message and ends in the next.
	const credential = "Bearer syntheticTestToken"
	raw := strings.Repeat("я", 3992) + " " + credential + " " + strings.Repeat("x", 90)
	clean := strings.ReplaceAll(raw, credential, "[REDACTED_TOKEN]")
	var checks, sends atomic.Int32
	setupDelivery(t, func(w http.ResponseWriter, r *http.Request) {
		checks.Add(1)
		var req sanitizerTextRequest
		if json.NewDecoder(r.Body).Decode(&req) != nil || req.Destination != "telegram" || req.Text != raw {
			t.Error("expected one check of the complete reply")
		}
		writeJSON(w, 200, sanitizerTextResponse{RequestID: req.RequestID, Status: "sanitized", Text: clean})
	}, func(w http.ResponseWriter, r *http.Request) {
		var msg struct {
			Text  string `json:"text"`
			Reply int64  `json:"reply_to_message_id"`
		}
		n := int(sends.Add(1))
		if err := json.NewDecoder(r.Body).Decode(&msg); err != nil {
			t.Error(err)
		}
		start := (n - 1) * 4000
		runes := []rune(clean)
		if start >= len(runes) || msg.Text != escapeMarkdown(string(runes[start:min(start+4000, len(runes))])) || msg.Reply != int64(40+n) {
			t.Errorf("incorrect sanitized text or reply target for message %d", n)
		}
		writeJSON(w, 200, map[string]any{"ok": true, "result": map[string]int{"message_id": 41 + n}})
	})
	if err := sendTelegramChunked(t.Context(), raw, 41); err != nil {
		t.Fatal(err)
	}
	if checks.Load() != 1 || sends.Load() != 2 {
		t.Fatal("expected one sanitizer request and two chained messages")
	}
}

func TestCallbackDerivesFieldsFromWebhookCopy(t *testing.T) {
	const group = "group + & name"
	const input = "Root Cause: unfiltered-value from model\nDiscarded\n`noise` unfiltered-value"
	var sent atomic.Bool
	setupDelivery(t, func(w http.ResponseWriter, r *http.Request) {
		var req sanitizerTextRequest
		if json.NewDecoder(r.Body).Decode(&req) != nil || req.Destination != "webhook" || req.Text != input {
			t.Error("missing webhook check for original response")
		}
		writeJSON(w, 200, sanitizerTextResponse{RequestID: req.RequestID, Status: "sanitized", Text: strings.ReplaceAll(req.Text, "unfiltered-value", "[MASKED]")})
	}, func(w http.ResponseWriter, r *http.Request) {
		var a analysisPayload
		if json.NewDecoder(r.Body).Decode(&a) != nil || r.URL.Query().Get("group_key") != group || r.URL.Query().Get("source") != "worker" || a.GroupKey != group {
			t.Error("callback routing changed")
		}
		b, _ := json.Marshal(a)
		if bytes.Contains(b, []byte("unfiltered-value")) || !strings.Contains(a.Summary, "[MASKED]") ||
			!strings.Contains(a.Raw, "[MASKED]") || a.RootCause != a.Raw ||
			len(a.DiscardedNoise) != 1 || !strings.Contains(a.DiscardedNoise[0].Reason, "[MASKED]") {
			t.Error("callback should contain only the webhook copy and its excerpts")
		}
		sent.Store(true)
	})
	postAnalysis(group, input)
	if !sent.Load() {
		t.Fatal("missing callback")
	}
}

func TestCompleteModelReplyFitsSanitizerTextResponse(t *testing.T) {
	// The model content limit is 64 KiB before JSON escaping and metadata.
	text := strings.Repeat("<", 64<<10)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req sanitizerTextRequest
		_ = json.NewDecoder(r.Body).Decode(&req)
		writeJSON(w, 200, sanitizerTextResponse{RequestID: req.RequestID, Status: "sanitized", Text: req.Text})
	}))
	defer server.Close()
	client := newSanitizerClient(server.URL, "fixture-only", time.Second)
	safe, err := client.SanitizeText(t.Context(), "ai-worker", "telegram", text)
	if err != nil || safe.String() != text {
		t.Fatalf("expected the complete model reply, got %d bytes and error %v", len(safe.String()), err)
	}
}

func TestDeliveryClientsRejectRedirects(t *testing.T) {
	var forwarded atomic.Int32
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/other" {
			forwarded.Add(1)
			return
		}
		http.Redirect(w, r, "/other", http.StatusTemporaryRedirect)
	}))
	defer s.Close()
	for _, client := range []*http.Client{httpClient, analysisHTTP} {
		resp, err := client.Post(s.URL, "application/json", strings.NewReader("{}"))
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
		if resp.StatusCode != http.StatusTemporaryRedirect || forwarded.Load() != 0 {
			t.Fatal("delivery client followed a redirect")
		}
	}
}

func TestInvalidSanitizerResponseStopsDelivery(t *testing.T) {
	for _, mode := range []string{"denied", "mismatched-id", "missing-data", "redirect", "oversized", "read-error"} {
		t.Run(mode, func(t *testing.T) {
			var calls atomic.Int32
			setupDelivery(t, func(w http.ResponseWriter, r *http.Request) {
				if r.URL.Path == "/redirect" {
					t.Error("sanitizer request followed a redirect")
					return
				}
				calls.Add(1)
				var req sanitizerPayloadRequest
				if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
					t.Error(err)
					return
				}
				response := map[string]any{"status": "sanitized", "request_id": req.RequestID, "text": "clean", "payload": map[string]string{"status": "firing"}}
				switch mode {
				case "denied":
					response["status"] = "denied"
				case "mismatched-id":
					response["request_id"] = "another-request"
				case "missing-data":
					response["payload"] = nil
					delete(response, "text")
				case "redirect":
					http.Redirect(w, r, "/redirect", http.StatusTemporaryRedirect)
					return
				case "oversized":
					response["padding"] = strings.Repeat("a", maxTextResponse)
				case "read-error":
					w.Header().Set("Content-Length", "5000")
				}
				writeJSON(w, 200, response)
			}, func(http.ResponseWriter, *http.Request) { t.Error("unexpected outbound delivery") })
			if err := sendTelegramChunked(t.Context(), strings.Repeat("x", 4200), 0); err == nil {
				t.Error("unchecked Telegram reply accepted")
			}
			postAnalysis("group", "model reply")
			if _, err := sanitizeAlertForLLM(t.Context(), EnrichedAlert{Status: "firing"}); err == nil {
				t.Error("unchecked model input accepted")
			}
			if calls.Load() != 3 {
				t.Errorf("unexpected number of checks: %d", calls.Load())
			}
		})
	}
}

func TestTelegramFailuresAndDebugLogsOmitSensitiveData(t *testing.T) {
	t.Setenv("DEBUG_ENRICHED", "1")
	var logs bytes.Buffer
	old := log.Writer()
	log.SetOutput(&logs)
	t.Cleanup(func() { log.SetOutput(old) })
	setupDelivery(t, func(w http.ResponseWriter, r *http.Request) {
		var req sanitizerTextRequest
		_ = json.NewDecoder(r.Body).Decode(&req)
		writeJSON(w, 200, sanitizerTextResponse{RequestID: req.RequestID, Status: "sanitized", Text: "safe"})
	}, func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "private-upstream-echo", 400)
	})
	incident := `{"status":"resolved","labels":{"alertname":"private-name"},"annotations":{"summary":"private-summary"},"recent_logs":["private-log"]}`
	closed := httptest.NewServer(http.NotFoundHandler())
	closed.Close()
	for _, endpoint := range []string{appCfg.TGAPIBaseURL, "http://[invalid", closed.URL} {
		appCfg.TGAPIBaseURL = endpoint
		w := httptest.NewRecorder()
		incidentHandler(w, httptest.NewRequest(http.MethodPost, "/incident", strings.NewReader(incident)))
		if w.Code != http.StatusBadGateway || !strings.Contains(w.Body.String(), "telegram_error") {
			t.Fatal("delivery failure should be visible")
		}
		output := logs.String() + w.Body.String()
		if strings.Contains(output, "private-") || strings.Contains(output, appCfg.TGBotToken) {
			t.Error("sensitive data in logs or error response")
		}
	}
	if !strings.Contains(logs.String(), "annotations=1") {
		t.Error("expected safe debug counters")
	}
}
