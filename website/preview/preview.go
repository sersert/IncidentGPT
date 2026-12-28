// The Pages demo imports the same masking engine and single-alert renderers as
// the services. It has no transport, provider configuration or signing keys.
package main

import (
	"bytes"
	"encoding/json"
	"errors"

	"ai-worker/alertfmt"
	"incidentgpt-sanitizer/internal/config"
	"incidentgpt-sanitizer/internal/detector"
	"incidentgpt-sanitizer/internal/masking"
	"incidentgpt-sanitizer/internal/policy"
	"incidentgpt-sanitizer/internal/pseudonymizer"
)

type result struct {
	mode, llm, telegram, problem string
	line                         int
}

func newEngine() *masking.Engine {
	// The browser has no environment variables. Use the chart defaults only.
	cfg := config.Config{IPMode: "none", MaxDepth: 20}
	d, _ := detector.New(nil)
	return masking.NewEngine(cfg, d, policy.NewEngine(cfg), pseudonymizer.New(""))
}

func preview(engine *masking.Engine, raw []byte) result {
	if len(raw) > 64*1024 {
		return result{problem: "size"}
	}
	input, _, err := engine.SanitizePayload("ai-worker", raw)
	if err != nil {
		var syntax *json.SyntaxError
		if errors.As(err, &syntax) {
			line := 1 + bytes.Count(raw[:syntax.Offset], []byte("\n"))
			return result{problem: "invalid", line: line}
		}
		if err.Error() == "max depth exceeded" {
			return result{problem: "depth"}
		}
		return result{problem: "invalid"}
	}

	// Never silently discard arbitrary fields by decoding them as an alert.
	if fields, ok := input.(map[string]any); ok && (fields["labels"] != nil || fields["annotations"] != nil) {
		data, _ := json.Marshal(input)
		var alert alertfmt.EnrichedAlert
		dec := json.NewDecoder(bytes.NewReader(data))
		dec.DisallowUnknownFields()
		if dec.Decode(&alert) == nil {
			return singleAlert(engine, alert)
		}
	}

	// No worker template exists for arbitrary JSON. Compare the two JSON
	// policies directly, without suggesting that a message would be sent.
	out := result{mode: "json"}
	for dest, target := range map[string]*string{"llm": &out.llm, "telegram": &out.telegram} {
		v, _, err := engine.SanitizePayload(dest, raw)
		if err != nil {
			return result{problem: "invalid"}
		}
		b, _ := json.MarshalIndent(v, "", "  ")
		*target = string(b)
	}
	return out
}

func singleAlert(engine *masking.Engine, alert alertfmt.EnrichedAlert) result {
	payload, _ := json.Marshal(alert)
	safe, _, err := engine.SanitizePayload("llm", payload)
	if err != nil {
		return result{problem: "invalid"}
	}
	data, _ := json.Marshal(safe)
	var model alertfmt.EnrichedAlert
	if json.Unmarshal(data, &model) != nil {
		return result{problem: "invalid"}
	}
	text, _, err := engine.SanitizeText("telegram", alertfmt.Telegram(alert))
	if err != nil {
		return result{problem: "invalid"}
	}
	return result{mode: "alert", llm: alertfmt.Prompt(model), telegram: text}
}
