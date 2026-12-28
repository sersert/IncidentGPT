// Package alertfmt renders single alerts without any network or delivery code.
package alertfmt

import (
	"fmt"
	"sort"
	"strings"
	"time"
)

// EnrichedAlert — то, что присылает Data Enricher.
type EnrichedAlert struct {
	Source       string            `json:"source"`
	Status       string            `json:"status"`
	Labels       map[string]string `json:"labels"`
	Annotations  map[string]string `json:"annotations"`
	StartsAt     time.Time         `json:"starts_at"`
	EndsAt       time.Time         `json:"ends_at"`
	Severity     string            `json:"severity,omitempty"`
	Fingerprint  string            `json:"fingerprint,omitempty"`
	GeneratorURL string            `json:"generator_url,omitempty"`

	PromSample map[string]string `json:"prom_sample,omitempty"`
	K8sContext map[string]string `json:"k8s_context,omitempty"`

	GrafanaLinks  []string `json:"grafana_links,omitempty"`
	ExtraNotes    []string `json:"extra_notes,omitempty"`
	IncidentHints []string `json:"incident_hints,omitempty"`

	// Выжимка логов от enricher: повторы схлопнуты, счётчик показывает масштаб.
	RecentLogs []string `json:"recent_logs,omitempty"`

	Enriched      bool   `json:"enriched,omitempty"`
	EnrichedAt    string `json:"enriched_at,omitempty"`
	EnricherVer   string `json:"enricher_version,omitempty"`
	ClusterName   string `json:"cluster_name,omitempty"`
	Environment   string `json:"environment,omitempty"`
	MetricsWindow string `json:"metrics_window,omitempty"`
	MetricsAnchor string `json:"metrics_anchor,omitempty"`
	MetricsBefore string `json:"metrics_before,omitempty"`
	MetricsAfter  string `json:"metrics_after,omitempty"`
	Owner         string `json:"owner,omitempty"`

	PrimaryMetric  string `json:"primary_metric,omitempty"`
	PrimarySummary string `json:"primary_summary,omitempty"`
}

func (a EnrichedAlert) DisplaySeverity() string {
	return firstNonEmpty(a.Labels["severity"], a.Severity)
}

// Telegram рендерит СЫРОЙ алерт максимально близко к тому, что отдаёт
// Alertmanager: заголовок [STATUS] alertname (severity), затем все labels и
// annotations списком, плюс время старта и generatorURL. Никакого обогащения —
// это «до» в связке до/после (обогащённый разбор уходит отдельным AI-реплаем).
func Telegram(a EnrichedAlert) string {
	var b strings.Builder

	status := strings.ToUpper(a.Status)
	if status == "" {
		status = "FIRING"
	}
	emoji := "🔥"
	if strings.EqualFold(a.Status, "resolved") {
		emoji = "✅"
	}
	name := a.Labels["alertname"]
	if name == "" {
		name = "UnknownAlert"
	}
	if severity := a.DisplaySeverity(); severity != "" {
		fmt.Fprintf(&b, "%s [%s] %s (%s)\n", emoji, status, name, severity)
	} else {
		fmt.Fprintf(&b, "%s [%s] %s\n", emoji, status, name)
	}

	if len(a.Labels) > 0 {
		b.WriteString("\nLabels:\n")
		keys := make([]string, 0, len(a.Labels))
		for k := range a.Labels {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			fmt.Fprintf(&b, " - %s = %s\n", k, a.Labels[k])
		}
	}

	if len(a.Annotations) > 0 {
		b.WriteString("\nAnnotations:\n")
		keys := make([]string, 0, len(a.Annotations))
		for k := range a.Annotations {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			fmt.Fprintf(&b, " - %s = %s\n", k, a.Annotations[k])
		}
	}

	if a.StartsAt.Unix() > 0 {
		fmt.Fprintf(&b, "\nStarts: %s\n", a.StartsAt.UTC().Format(time.RFC3339))
	}
	if a.GeneratorURL != "" {
		fmt.Fprintf(&b, "Source: %s\n", a.GeneratorURL)
	}

	return b.String()
}

// Prompt builds the user message for a single sanitized alert.
func Prompt(a EnrichedAlert) string {
	var b strings.Builder

	fmt.Fprintf(&b, "Enriched Kubernetes alert. Analyze using all data below.\n\n")

	// === Alert identity ===
	fmt.Fprintf(&b, "=== Alert ===\n")
	fmt.Fprintf(&b, "alertname: %s\n", a.Labels["alertname"])
	fmt.Fprintf(&b, "severity: %s\n", a.DisplaySeverity())
	fmt.Fprintf(&b, "status: %s\n", a.Status)
	fmt.Fprintf(&b, "cluster: %s\n", a.ClusterName)
	fmt.Fprintf(&b, "environment: %s\n", a.Environment)
	if a.StartsAt.Unix() > 0 {
		fmt.Fprintf(&b, "starts_at: %s\n", a.StartsAt.UTC().Format(time.RFC3339))
	}
	if a.EndsAt.Unix() > 0 {
		fmt.Fprintf(&b, "ends_at: %s\n", a.EndsAt.UTC().Format(time.RFC3339))
	}
	if a.Owner != "" {
		fmt.Fprintf(&b, "owner: %s\n", a.Owner)
	}
	fmt.Fprintf(&b, "\n")

	// === Annotations ===
	if len(a.Annotations) > 0 {
		fmt.Fprintf(&b, "=== Annotations ===\n")
		for k, v := range a.Annotations {
			fmt.Fprintf(&b, "%s: %s\n", k, v)
		}
		fmt.Fprintf(&b, "\n")
	}

	// === K8s Context (full map from enricher) ===
	if len(a.K8sContext) > 0 {
		fmt.Fprintf(&b, "=== Kubernetes Context ===\n")
		// Сортируем ключи для детерминированного вывода
		keys := make([]string, 0, len(a.K8sContext))
		for k := range a.K8sContext {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			if v := a.K8sContext[k]; v != "" {
				fmt.Fprintf(&b, "%s: %s\n", k, v)
			}
		}
		fmt.Fprintf(&b, "\n")
	} else {
		// Fallback: берём из labels если K8sContext пустой
		ns := a.Labels["namespace"]
		pod := a.Labels["pod"]
		node := firstNonEmpty(a.Labels["node"], a.Labels["instance"])
		if ns != "" || pod != "" || node != "" {
			fmt.Fprintf(&b, "=== Kubernetes Context (from labels) ===\n")
			if ns != "" {
				fmt.Fprintf(&b, "namespace: %s\n", ns)
			}
			if pod != "" {
				fmt.Fprintf(&b, "pod: %s\n", pod)
			}
			if c := a.Labels["container"]; c != "" {
				fmt.Fprintf(&b, "container: %s\n", c)
			}
			if node != "" {
				fmt.Fprintf(&b, "node: %s\n", node)
			}
			fmt.Fprintf(&b, "\n")
		}
	}

	// === Prometheus Metrics ===
	if len(a.PromSample) > 0 {
		fmt.Fprintf(&b, "=== Prometheus Metrics ===\n")
		if a.PrimaryMetric != "" {
			fmt.Fprintf(&b, "primary_metric: %s\n", a.PrimaryMetric)
		}
		if a.PrimarySummary != "" {
			fmt.Fprintf(&b, "primary_summary: %s\n", a.PrimarySummary)
		}
		keys := make([]string, 0, len(a.PromSample))
		for k := range a.PromSample {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		for _, k := range keys {
			if v := a.PromSample[k]; v != "" {
				fmt.Fprintf(&b, "%s: %s\n", k, v)
			}
		}
		fmt.Fprintf(&b, "\n")
	}

	// === Grafana Links ===
	if len(a.GrafanaLinks) > 0 {
		fmt.Fprintf(&b, "=== Grafana ===\n")
		for _, link := range a.GrafanaLinks {
			fmt.Fprintf(&b, "- %s\n", link)
		}
		fmt.Fprintf(&b, "\n")
	}

	// === Extra Notes / Hints ===
	if len(a.ExtraNotes) > 0 {
		fmt.Fprintf(&b, "=== Notes ===\n")
		for _, n := range a.ExtraNotes {
			fmt.Fprintf(&b, "- %s\n", n)
		}
		fmt.Fprintf(&b, "\n")
	}

	// Логи идут перед подсказками: это фактура, на которой строится вывод.
	if len(a.RecentLogs) > 0 {
		fmt.Fprintf(&b, "=== Recent Logs (errors and warnings, repeats collapsed) ===\n")
		for _, l := range a.RecentLogs {
			fmt.Fprintf(&b, "%s\n", l)
		}
		fmt.Fprintf(&b, "\n")
	}

	if len(a.IncidentHints) > 0 {
		fmt.Fprintf(&b, "=== Diagnostic Hints ===\n")
		for _, h := range a.IncidentHints {
			fmt.Fprintf(&b, "- %s\n", h)
		}
		fmt.Fprintf(&b, "\n")
	}

	fmt.Fprintf(&b, "Provide a structured incident analysis per the system prompt instructions.\n")

	return b.String()
}

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}
