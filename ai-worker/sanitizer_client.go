package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/rand"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

type SanitizedText struct {
	value string
}

const (
	maxPayloadResponse = 64 << 10
	// A full 64 KiB model reply can expand during JSON escaping and masking.
	maxTextResponse = 1 << 20
)

func (t SanitizedText) String() string {
	return t.value
}

type SanitizerClient struct {
	baseURL string
	secret  string
	client  *http.Client

	mu          sync.Mutex
	failures    int
	circuitOpen time.Time
}

type sanitizerPayloadRequest struct {
	RequestID   string          `json:"request_id"`
	Source      string          `json:"source"`
	Destination string          `json:"destination"`
	ContentType string          `json:"content_type"`
	Payload     json.RawMessage `json:"payload"`
}

type sanitizerPayloadResponse struct {
	RequestID string          `json:"request_id"`
	Status    string          `json:"status"`
	Payload   json.RawMessage `json:"payload"`
}

type sanitizerTextRequest struct {
	RequestID   string `json:"request_id"`
	Source      string `json:"source"`
	Destination string `json:"destination"`
	Text        string `json:"text"`
}

type sanitizerTextResponse struct {
	RequestID string `json:"request_id"`
	Status    string `json:"status"`
	Text      string `json:"text"`
}

func newSanitizerClient(baseURL, secret string, timeout time.Duration) *SanitizerClient {
	return &SanitizerClient{
		baseURL: strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		secret:  strings.TrimSpace(secret),
		client:  &http.Client{Timeout: timeout, CheckRedirect: rejectRedirect},
	}
}

func (c *SanitizerClient) SanitizePayload(ctx context.Context, source, destination string, payload any) (json.RawMessage, error) {
	if c.baseURL == "" || c.secret == "" {
		return nil, fmt.Errorf("sanitizer is not configured")
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal payload for sanitizer: %w", err)
	}
	id := requestID()
	reqBody, err := json.Marshal(sanitizerPayloadRequest{
		RequestID:   id,
		Source:      source,
		Destination: destination,
		ContentType: "application/json",
		Payload:     raw,
	})
	if err != nil {
		return nil, err
	}
	body, err := c.do(ctx, "/v1/sanitize", reqBody, maxPayloadResponse)
	if err != nil {
		return nil, err
	}
	var resp sanitizerPayloadResponse
	if json.Unmarshal(body, &resp) != nil || resp.RequestID != id || resp.Status != "sanitized" ||
		len(resp.Payload) == 0 || bytes.Equal(resp.Payload, []byte("null")) {
		c.recordFailure()
		return nil, fmt.Errorf("invalid sanitizer payload response")
	}
	c.recordSuccess()
	return resp.Payload, nil
}

func (c *SanitizerClient) SanitizeText(ctx context.Context, source, destination, text string) (SanitizedText, error) {
	if c.baseURL == "" || c.secret == "" {
		return SanitizedText{}, fmt.Errorf("sanitizer is not configured")
	}
	id := requestID()
	reqBody, err := json.Marshal(sanitizerTextRequest{
		RequestID:   id,
		Source:      source,
		Destination: destination,
		Text:        text,
	})
	if err != nil {
		return SanitizedText{}, err
	}
	body, err := c.do(ctx, "/v1/sanitize/text", reqBody, maxTextResponse)
	if err != nil {
		return SanitizedText{}, err
	}
	var resp sanitizerTextResponse
	if json.Unmarshal(body, &resp) != nil || resp.RequestID != id || resp.Status != "sanitized" ||
		strings.TrimSpace(resp.Text) == "" {
		c.recordFailure()
		return SanitizedText{}, fmt.Errorf("invalid sanitizer text response")
	}
	c.recordSuccess()
	return SanitizedText{value: resp.Text}, nil
}

func (c *SanitizerClient) do(ctx context.Context, path string, body []byte, limit int64) ([]byte, error) {
	if err := c.beforeRequest(); err != nil {
		return nil, err
	}
	var lastErr error
	for attempt := 0; attempt < 3; attempt++ {
		if attempt > 0 {
			time.Sleep(backoff(attempt))
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+path, bytes.NewReader(body))
		if err != nil {
			return nil, fmt.Errorf("invalid sanitizer endpoint")
		}
		signSanitizerRequest(req, []byte(c.secret), body)
		req.Header.Set("Content-Type", "application/json")
		resp, err := c.client.Do(req)
		if err != nil {
			lastErr = fmt.Errorf("sanitizer request failed")
			if retryableError(err) {
				continue
			}
			break
		}
		if resp.StatusCode == http.StatusOK {
			respBody, readErr := io.ReadAll(io.LimitReader(resp.Body, limit+1))
			resp.Body.Close()
			if readErr != nil || int64(len(respBody)) > limit {
				lastErr = fmt.Errorf("incomplete or oversized sanitizer response")
				break
			}
			return respBody, nil
		}
		resp.Body.Close()
		lastErr = fmt.Errorf("sanitizer HTTP %d", resp.StatusCode)
		if resp.StatusCode == http.StatusBadGateway || resp.StatusCode == http.StatusServiceUnavailable || resp.StatusCode == http.StatusGatewayTimeout {
			continue
		}
		break
	}
	c.recordFailure()
	return nil, lastErr
}

func (c *SanitizerClient) beforeRequest() error {
	c.mu.Lock()
	defer c.mu.Unlock()
	if time.Now().Before(c.circuitOpen) {
		return fmt.Errorf("sanitizer circuit breaker is open")
	}
	return nil
}

func (c *SanitizerClient) recordSuccess() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.failures = 0
	c.circuitOpen = time.Time{}
}

func (c *SanitizerClient) recordFailure() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.failures++
	if c.failures >= 5 {
		c.circuitOpen = time.Now().Add(15 * time.Second)
	}
}

func signSanitizerRequest(req *http.Request, secret []byte, body []byte) {
	ts := time.Now().UTC().Format(time.RFC3339)
	id := requestID()
	bodyHash := sha256.Sum256(body)
	var b bytes.Buffer
	b.WriteString(ts)
	b.WriteByte('\n')
	b.WriteString(id)
	b.WriteByte('\n')
	b.WriteString(req.Method)
	b.WriteByte('\n')
	b.WriteString(req.URL.Path)
	b.WriteByte('\n')
	b.WriteString(hex.EncodeToString(bodyHash[:]))
	mac := hmac.New(sha256.New, secret)
	_, _ = mac.Write(b.Bytes())
	req.Header.Set("X-IncidentGPT-Timestamp", ts)
	req.Header.Set("X-IncidentGPT-Request-ID", id)
	req.Header.Set("X-IncidentGPT-Signature", hex.EncodeToString(mac.Sum(nil)))
}

func retryableError(err error) bool {
	var netErr net.Error
	return strings.Contains(err.Error(), "connection reset") || (errors.As(err, &netErr) && netErr.Timeout())
}

func backoff(attempt int) time.Duration {
	base := time.Duration(100*(1<<attempt)) * time.Millisecond
	return base + time.Duration(rand.Intn(75))*time.Millisecond
}

func requestID() string {
	return fmt.Sprintf("%d-%d", time.Now().UnixNano(), rand.Int63())
}
