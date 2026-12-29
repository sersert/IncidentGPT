import type { Translation } from "./types";

export const en = {
  meta: {
    title: "IncidentGPT documentation",
    description:
      "Install IncidentGPT, test Alertmanager delivery and investigate Kubernetes incidents.",
  },
  navigation: {
    overview: "Documentation",
    quickstart: "Local preview",
    installation: "Helm installation",
    examples: "Test alerts",
    cookbook: "Helm cookbook",
    webUi: "Incident review",
    runbooks: "Alert runbooks",
    logs: "Log excerpts",
    troubleshooting: "Troubleshooting",
    architecture: "Architecture",
    configuration: "Configuration",
    sanitizer: "Data sanitizer",
    limitations: "Limitations",
  },
  common: {
    tableOfContents: "On this page",
    mobileNavigation: "Navigation",
    signIn: "Sign in",
    navigation: "Navigation",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    skip: "Skip to content",

    copy: "Copy",
    copied: "Copied",
    download: "Download",
    reset: "Reset",
    top: "Back to top",
    github: "GitHub",
    search: "Search documentation",
    noResults: "No results",
    breadcrumbsHome: "Documentation",
    language: "Language",
    theme: "Theme",
    dark: "Dark",
    light: "Light",
    system: "System",
    source: "View source",
    next: "Next",
  },
  playground: {
    intro: "Edit the example or paste up to 64 KiB of test JSON. The preview updates as you type using the default rules. Avoid real secrets.",
    input: "Input JSON",
    sample: "Example",
    clear: "Clear",
    privacy: "Runs in this tab. The site never uploads or saves your JSON.",
    loading: "Loading the local sanitizer…",
    unavailable: "Could not load the sanitizer. Check that WebAssembly is enabled and reload the page.",
    checking: "Checking JSON…",
    empty: "Paste JSON or load the example.",
    invalid: "Check the JSON syntax.",
    line: "Line",
    size: "The preview accepts up to 64 KiB. Try a smaller sample.",
    depth: "The JSON exceeds the default limit of 20 nesting levels.",
    alert: "Single alert. Compare the user prompt with the first Telegram message, before Markdown escaping. Only the prompt includes recent logs.",
    json: "Custom JSON. These are the two JSON policies, which match by default. To preview actual messages, load the example and edit labels or annotations.",
  },
  sanitizerExample: {
    destination: "Destination",
    input: "Input",
    output: "Result",
    count: "Replacements",
    defaults: "Compare all destinations at the default settings",
    note: "Only the ai-worker policy allows unmasked IP addresses. This destination uses partial masking even when you select none.",
  },
  motion: {
    grouping: "Three alerts in one 40-second window",
    groupingAlt:
      "The first alert starts the timer. Two more arrive after 12 and 29 seconds. At 40 seconds the enricher sends the group to the backend.",
    logs: "Five log lines become two groups",
    sanitizer: "Alert annotations in the LLM prompt and Telegram message",
    pause: "Pause animation",
    play: "Resume animation",
    replay: "Replay from the start",
  },
  hero: {
    description:
      "IncidentGPT groups Alertmanager alerts into incidents. Compare the model’s suggested cause with Prometheus metrics and Kubernetes events in the same view.",
    local: "Try it locally",
    helm: "Install with Helm",
    demoNote:
      "Sample data. Diagnostics and reports require separate configuration.",
  },
  demo: {
    label: "Interactive example",
    queue: "Incident queue",
    severity: "Critical",
    status: "Investigating",
    title: "KubePodCrashLooping",
    summary: "3 related alerts · payments",
    tabsLabel: "Example incident views",
    tabs: ["Overview", "Investigation", "Runbooks", "Handoff"],
    evidence: "Example evidence",
    footer: "Open the full incident for timestamps and pod details.",
    panels: [
      {
        title: "Working hypothesis",
        body: "The container reached its memory limit. Check whether the restarts left too few replicas to handle traffic.",
        items: [
          "KubePodCrashLooping · firing",
          "KubeDeploymentReplicasMismatch · 1 of 3 ready",
          "HTTP5xxRateHigh · above 5%",
        ],
      },
      {
        title: "Build the timeline",
        body: "The restart came five minutes after the deployment. Compare memory use before and after the version change.",
        items: [
          "14:10 · payment-svc v2.4.0 deployed",
          "14:15 · container terminated with OOMKilled",
          "14:22 · error rate exceeded 5%",
        ],
      },
      {
        title: "Check the memory runbook",
        body: "A previous incident involved a lower limit. Compare the limits and request volume before reusing that fix.",
        items: [
          "Container memory limit · 512 MiB",
          "Last termination reason · OOMKilled",
          "Open check · traffic at the time of failure",
        ],
      },
      {
        title: "Prepare the next shift",
        body: "Record the impact and what still needs checking. Save the draft before you leave the incident.",
        items: [
          "Impact · elevated HTTP 5xx rate",
          "Observed · two replicas unavailable",
          "Next check · compare memory with request volume",
        ],
      },
    ],
  },
  home: {
    start: "Get started",
    operate: "On call",
    reference: "Reference",
    example: "Why did errors spike?",
    exampleBody:
      "A payment service lost two replicas after a deployment. Switch tabs to compare the alert times and see what the next shift needs to know.",
    walkthrough: "Review an incident in the web UI",
  },
  pages: {
    architecture: {
      title: "How an alert travels",
      description:
        "Follow an Alertmanager webhook through the default deployment to a Telegram notification and an incident in the web UI.",
    },
    configuration: {
      title: "Configuration",
      description:
        "Generate a Helm values file or look up a service variable. The tables show the defaults for the umbrella chart.",
    },
  },
  architecture: {
    headings: {
      systemMap: "System map",
      alertFlow: "Alert flow",
      sequence: "Request sequence",
      correlation: "Correlation",
      sanitization: "Sanitization boundary",
      failures: "Failure scenarios",
    },
    diagramTitles: {
      system: "Architecture diagram",
      sequence: "Sequence diagram",
    },
    alertFlowSteps: [
      "Alertmanager posts to /alert. The enricher queries Prometheus and Kubernetes for data around the start of the alert.",
      "The worker sends an individual notification to Telegram while the enricher groups alerts in Redis.",
      "The backend stores the group and requests an analysis. The worker posts the draft to Telegram and returns it to the incident record.",
    ],
    flowLabels: {
      input: "Input",
      action: "Action",
      output: "Output",
      dependency: "Dependency",
      error: "Possible error",
    },
    flowSteps: [
      {
        title: "Alert",
        input: "Alertmanager webhook payload",
        action: "Validate and normalize alerts",
        output: "EnrichedAlert candidate",
        dependency: "Alertmanager route and service DNS",
        error: "Bad JSON or empty alerts",
      },
      {
        title: "Enrichment",
        input: "Labels, annotations, startsAt, generatorURL",
        action:
          "Run Prometheus range queries, Kubernetes API reads and a log store search",
        output:
          "PromSample, K8sContext, collapsed log excerpt, notes and hints",
        dependency: "Prometheus API, ServiceAccount RBAC, optional log store",
        error: "Partial context with warnings in Enricher logs",
      },
      {
        title: "Correlation",
        input: "Enriched alert with namespace and fingerprint",
        action: "HSet into grp:{namespace}; wait CORR_SETTLE",
        output:
          "One group payload for backend, or for ai-worker when backend is disabled",
        dependency: "Redis",
        error: "Fallback to direct single-alert send",
      },
      {
        title: "Raw notification",
        input: "Enriched alert",
        action: "POST /incident-raw and Telegram sendMessage",
        output: "Raw alert visible in channel",
        dependency: "Telegram bot and channel permissions",
        error: "telegram_error response and ai-worker log entry",
      },
      {
        title: "LLM analysis",
        input: "Prometheus, Kubernetes and log context",
        action: "The worker builds the model request from sanitized data.",
        output: "Probable root cause, fix steps and confidence",
        dependency: "OpenRouter/OpenAI-compatible API",
        error: "Raw alert remains, analysis is skipped",
      },
      {
        title: "Final message",
        input: "Model answer",
        action:
          "Telegram reply or separate message, plus a callback to backend",
        output: "Draft analysis in Telegram and the web UI",
        dependency: "Telegram API, ANALYSIS_CALLBACK_URL for the web UI",
        error: "Check the worker logs for delivery errors",
      },
    ],
    correlationFacts: [
      { term: "Redis key", value: "grp:{namespace}" },
      { term: "Hash field", value: "Alert fingerprint" },
      { term: "CORR_SETTLE", value: "40 seconds until the group is sent" },
      { term: "CORR_WINDOW", value: "10 minutes until the key expires" },
    ],
    correlationCallout: {
      title: "Check the group members",
      body: "Two independent failures in one namespace can end up in the same incident. Durable delivery, dependency rules and manual regrouping are optional.",
    },
    sanitizationParagraphs: [
      "The enricher checks alerts and groups before forwarding them. The worker checks model input and Telegram text separately. The destination determines how much of an address remains visible.",
      "In the default grouping mode, Redis buffers enriched alerts before the group check. Restrict access to the buffer separately.",
    ],
    failureHeaders: {
      component: "Component unavailable",
      behavior: "Effect on delivery",
    },
    failures: [
      {
        component: "OpenRouter or LLM",
        behavior:
          "The worker logs the error. The individual alert can still reach Telegram.",
      },
      {
        component: "Redis",
        behavior:
          "The default path can send alerts individually. Durable jobs wait for Redis to recover.",
      },
      {
        component: "Prometheus API",
        behavior:
          "Metric query warnings are logged; enrichment continues with remaining context.",
      },
      {
        component: "Kubernetes API",
        behavior:
          "Client init or reads can fail; Enricher continues without K8s context.",
      },
      {
        component: "Log store",
        behavior:
          "The enrichment step is skipped silently; the alert travels without a log excerpt.",
      },
      {
        component: "Sanitizer",
        behavior:
          "The worker skips the affected model call or Telegram message if the check fails.",
      },
      {
        component: "Telegram",
        behavior:
          "ai-worker returns telegram_error for sync sends and logs async send failures.",
      },
      {
        component: "Enricher",
        behavior: "Alertmanager cannot deliver to IncidentGPT.",
      },
      {
        component: "Backend",
        behavior:
          "The group path breaks: no incident in the web UI, and the body is not forwarded to ai-worker.",
      },
      {
        component: "AI Worker",
        behavior:
          "Enricher or backend cannot post the prepared incident; the failure is logged.",
      },
      {
        component: "Web UI",
        behavior:
          "Only the interface is lost; alerts and analysis keep flowing to Telegram.",
      },
    ],
  },
  configuration: {
    headings: {
      upgrade: "Upgrading from 0.1.0",
      enricherEnv: "Enricher environment",
      aiWorkerEnv: "AI Worker environment",
      backendEnv: "Backend environment",
      promql: "Prometheus metrics configuration",
      runbooks: "Runbooks",
      generator: "Helm values generator",
    },
    tableHeaders: {
      variable: "Variable",
      default: "Helm chart default",
      example: "Example",
      purpose: "Purpose",
    },
    upgradeCallout: {
      title: "Log store settings",
      body: "Replace ELASTICSEARCH_* with LOGS_STORE_*. In Helm values, rename elasticsearchUrl to logsStoreUrl and the elasticsearch block to logsStore. The old names are ignored.",
    },
    backendIntro:
      "If you disable the backend and UI, point groupBackendUrl at the worker’s /incident-group endpoint.",
    promqlIntro:
      "Use {{ .Namespace }} or {{ .Pod }} in the query template to limit results to the relevant namespace or pod.",
    runbooksIntro:
      "The enricher adds the lowercase alert name to RUNBOOK_BASE_URL. If the rule already sets runbook_url, the enricher keeps it.",
    metricLabels: {
      unit: "Unit",
      trend: "Trend",
      series: "Series",
      cardinality: "Cardinality",
    },
    env: {
      enricher: {
        PROMETHEUS_URL: {
          description:
            "Prometheus HTTP API base URL. Enricher calls /api/v1/query_range.",
        },
        PYTHON_BACKEND_URL: {
          description:
            "Single-alert fallback endpoint used when Redis correlation is disabled or fails.",
          note: "The code name is legacy; Helm points it to ai-worker.",
        },
        GROUP_BACKEND_URL: {
          description: "Endpoint for a flushed Redis group.",
          note: "Since 0.2.0 the umbrella chart points it at backend, which stores the incident and forwards the body to ai-worker. With backend disabled, point it back at /incident-group.",
        },
        RAW_BACKEND_URL: {
          description:
            "Endpoint used for immediate raw alert delivery while the group window is still open.",
        },
        CLUSTER_NAME: {
          description:
            "Cluster label included in enriched payloads and metric templates.",
        },
        ENVIRONMENT: {
          description: "Environment label added to the incident context.",
        },
        REDIS_ADDR: {
          description: "Redis address for namespace-window correlation.",
          note: "For an external Redis, update the backend address too.",
        },
        REDIS_PASSWORD: {
          description:
            "Redis password. The chart renders it as a plain env value.",
          note: "Do not commit credentials to Git.",
        },
        CORR_WINDOW: { description: "Redis TTL for grp:{namespace}." },
        CORR_SETTLE: {
          description: "Time from the first alert until the group is sent.",
          note: "Alerts received after the deadline start a new group.",
        },
        RAW_DEDUP_TTL: {
          description:
            "TTL for Redis SetNX based raw-alert deduplication by fingerprint. 0s disables the dedup key.",
        },
        PROM_RANGE_BEFORE: {
          description: "Metrics window before alert startsAt.",
        },
        PROM_RANGE_AFTER: {
          description: "Metrics window after alert startsAt.",
        },
        LOGS_STORE_URL: {
          description:
            "Search API of the log store. Empty value silently skips the log enrichment step.",
          note: "Renamed from ELASTICSEARCH_URL in 0.2.0. The old names are not read, and there are no aliases.",
        },
        LOGS_STORE_USER: {
          description:
            "Log store user. The password comes from LOGS_STORE_PASSWORD via logsStore.existingSecret.",
        },
        LOGS_STORE_INDEX: {
          description: "Index pattern searched for alert-related log lines.",
        },
        LOGS_RANGE_BEFORE: {
          description: "How far before the alert log lines are collected.",
        },
        LOGS_RANGE_AFTER: {
          description: "How far after the alert log lines are collected.",
        },
        LOGS_MAX_LINES: {
          description:
            "How many collapsed log groups are placed into the prompt.",
        },
        LOGS_BASE_URL: {
          description:
            "Base for a human-facing log UI link added to the alert.",
          note: "Not the same as LOGS_STORE_URL: this one is only a link for an engineer, not an API the enricher calls.",
        },
        SANITIZER_URL: {
          description:
            "Sanitizer service that masks secrets and personal data before the payload leaves the cluster.",
        },
        SANITIZER_AUTH_SHARED_SECRET: {
          description:
            "HMAC key for requests to Sanitizer. Must match the key configured in sanitizer and ai-worker.",
        },
        RUNBOOK_BASE_URL: {
          description:
            "Base URL used to create runbook_url as base/lowercase-alertname.",
        },
        ENRICH_CLUSTER_CONTEXT: {
          description: "Enables cluster-level PromQL templates.",
        },
        ENRICH_NODE_CONTEXT: {
          description: "Enables node-level PromQL templates.",
        },
        ENRICH_WORKLOAD_CONTEXT: {
          description: "Enables workload-level PromQL templates.",
        },
        ENRICH_EXTERNAL_CONTEXT: {
          description: "Enables external dependency PromQL templates.",
        },
        ENRICH_K8S_CONTEXT: {
          description: "Enables in-cluster Kubernetes API enrichment.",
        },
      },
      aiWorker: {
        LISTEN_ADDR: {
          description:
            "HTTP listen address for /healthz, /incident, /incident-raw and /incident-group.",
        },
        OPENROUTER_API_KEY: {
          description:
            "Required. API key for OpenRouter or another OpenAI-compatible chat completions endpoint.",
        },
        OPENROUTER_BASE_URL: { description: "Chat completions endpoint." },
        OPENROUTER_MODEL: {
          description: "Model sent in the chat completions payload.",
        },
        OPENROUTER_TIMEOUT_SECONDS: {
          description: "HTTP timeout for the LLM request.",
          note: "The older values key REQUEST_TIMEOUT_SECONDS is not read by the Go code.",
        },
        OPENROUTER_MAX_TOKENS: {
          description: "Maximum model response tokens.",
          note: "Reasoning tokens may count toward the limit.",
        },
        TELEGRAM_BOT_TOKEN: {
          description: "Required. Bot token from @BotFather.",
        },
        TELEGRAM_CHANNEL_ID: {
          description:
            "Required. Channel receiving raw alerts, summaries and analysis messages.",
        },
        TELEGRAM_THREAD_CHAT_ID: {
          description:
            "The chart leaves this empty. The worker falls back to TELEGRAM_CHANNEL_ID. Replies to the channel post appear in the linked discussion group.",
        },
        TELEGRAM_PARSE_MODE: {
          description: "Telegram parse mode used for sendMessage.",
        },
        ANALYSIS_CALLBACK_URL: {
          description:
            "Where the finished analysis is posted back so the web UI can show it.",
          note: "New in 0.2.0. Without it the analysis goes to Telegram only and the incident stays in the waiting state in the web UI.",
        },
        SANITIZER_URL: {
          description:
            "The worker checks the input before building a prompt and checks each message before Telegram delivery.",
        },
        SANITIZER_AUTH_SHARED_SECRET: {
          description:
            "HMAC key shared with sanitizer and enricher. All three components must carry the same value.",
          note: "Every client of this service needs the same signing key. Resource aliases use a separate key.",
        },
      },
      backend: {
        LISTEN_ADDR: {
          description:
            "HTTP listen address for the incident API consumed by the UI.",
        },
        AI_WORKER_URL: {
          description:
            "Where the group body is forwarded after the incident is stored.",
          note: "Include the /incident-group path to avoid HTTP 404.",
        },
        FORWARD_TO_AI_WORKER: {
          description:
            "Keeps the Telegram path working: backend passes the group body through unchanged.",
        },
        REDIS_ADDR: {
          description:
            "Incident storage. Without Redis the service keeps state in memory and any pod restart wipes the history.",
          note: "Helm values ship incidentgpt-redis:6379.",
        },
        PROMETHEUS_URL: {
          description:
            "Metrics source for the dashboard and per-node forecasts. Without an override, the backend uses http://kps-kube-prometheus-stack-prometheus.monitoring:9090.",
        },
        LOGS_STORE_URL: {
          description:
            "Log store for the Logs tab of an incident. Empty value leaves the tab unfilled.",
        },
        LOGS_STORE_INDEX: {
          description: "Index pattern used by the Logs tab.",
        },
      },
    },
    metrics: {
      workload_cpu_usage: {
        description: "CPU usage around the alert start time.",
        unit: "CPU cores",
        series: "One or more series per namespace/pod after aggregation.",
        trend:
          "rising means the second half of the sampled range is at least 15% above the first half.",
        risk: "High cardinality if pod/container labels are not aggregated before storage in the alert context.",
      },
      workload_memory_working_set: {
        description: "Working set memory for pods in the alert namespace.",
        unit: "bytes",
        series: "Usually one series per pod after sum by pod.",
        trend:
          "falling means the later samples are at least 15% lower than the earlier samples.",
        risk: "Memory metrics can be noisy during pod churn; keep namespace scoped.",
      },
      workload_pod_restarts: {
        description: "Recent container restarts in the namespace.",
        unit: "restart count",
        series: "One series per pod/container unless aggregated.",
        trend:
          "spike is detected when the last point is more than twice the average.",
        risk: "Container-level output can be large in busy namespaces; aggregate when possible.",
      },
    },
  },
  generator: {
    title: "Helm values generator",
    description:
      "The five 0.2.0 images use Basic authentication. The UI expects cluster DNS at 10.96.0.10. For another DNS address or session sign-in, build from source. Set your own host, Prometheus URL and Telegram IDs.",
    secretKeys: "Required Secret keys",
    createSecrets: "Create the Secrets",
    authMode: "Web sign-in",
    routing:
      "Merge the test route into your existing lists. Keep the root receiver and other routes.",
    umbrella: "values-incidentgpt.yaml",
    alertmanager: "Alertmanager snippet",
    fields: {
      clusterName: "Cluster name",
      prometheusUrl: "Prometheus URL",
      redisAddress: "Redis address",
      corrWindow: "Redis group lifetime",
      corrSettle: "Wait before sending a group",
      openRouterModel: "OpenRouter model",
      telegramChannelId: "Telegram channel ID",
      telegramThreadChatId: "Telegram discussion group ID",
      logsStoreUrl: "Log store URL",
      uiHost: "Web UI hostname",
      registry: "Container registry",
      imageVersion: "Image version",
    },
  },
} as const satisfies Translation;
