export type GeneratorValues = {
  clusterName: string;
  prometheusUrl: string;
  redisAddress: string;
  corrWindow: string;
  corrSettle: string;
  openRouterModel: string;
  telegramChannelId: string;
  telegramThreadChatId: string;
  logsStoreUrl: string;
  uiHost: string;
  registry: string;
  imageVersion: string;
};

// This release ships an nginx config with htpasswd authentication only.
export const basicAuthRelease = "0.2.0";

export const defaultGeneratorValues: GeneratorValues = {
  clusterName: "demo-cluster",
  prometheusUrl: "http://kube-prometheus-stack-prometheus.monitoring:9090",
  redisAddress: "incidentgpt-redis:6379",
  corrWindow: "10m",
  corrSettle: "40s",
  openRouterModel: "google/gemini-2.5-flash",
  telegramChannelId: "-1001234567890",
  telegramThreadChatId: "-1009876543210",
  logsStoreUrl: "",
  uiHost: "incidentgpt.example.com",
  registry: "ghcr.io/sersert",
  imageVersion: basicAuthRelease,
};

export function generateUmbrellaValues(
  values: GeneratorValues,
  authMode: "basic" | "session" = "basic",
): string {
  return `incidentgpt-enricher:
  image:
    repository: ${values.registry}/incidentgpt-enricher
    tag: "${values.imageVersion}"
  env:
    prometheusUrl: "${values.prometheusUrl}"
    clusterName: "${values.clusterName}"
    redisAddr: "${values.redisAddress}"
    corrWindow: "${values.corrWindow}"
    corrSettle: "${values.corrSettle}"
    runbookBaseUrl: ""
    logsStoreUrl: "${values.logsStoreUrl}"
    logsStoreIndex: "logs-*"
    groupBackendUrl: "http://incidentgpt-backend:8080/api/v1/ingest"
  secrets:
    existingSecret: incidentgpt-sanitizer
    sanitizerAuthSharedSecretKey: auth-shared-secret

ai-worker:
  image:
    repository: ${values.registry}/incidentgpt-ai-worker
    tag: "${values.imageVersion}"
  env:
    OPENROUTER_MODEL: "${values.openRouterModel}"
    OPENROUTER_MAX_TOKENS: "2000"
    OPENROUTER_TIMEOUT_SECONDS: "300"
    TELEGRAM_CHANNEL_ID: "${values.telegramChannelId}"
    TELEGRAM_THREAD_CHAT_ID: "${values.telegramThreadChatId}"
    ANALYSIS_CALLBACK_URL: "http://incidentgpt-backend:8080/api/v1/incidents/by-group/analysis"
  secrets:
    existingSecret: incidentgpt-ai-worker
    openRouterApiKeyKey: OPENROUTER_API_KEY
    telegramBotTokenKey: TELEGRAM_BOT_TOKEN
    sanitizerAuthSharedSecretKey: auth-shared-secret

incidentgpt-sanitizer:
  image:
    repository: ${values.registry}/incidentgpt-sanitizer
    tag: "${values.imageVersion}"
  secrets:
    existingSecret: incidentgpt-sanitizer

incidentgpt-backend:
  enabled: true
  browserSessions:
    enabled: ${authMode === "session"}
  readerAuth:
    existingSecret: incidentgpt-reader
  image:
    repository: ${values.registry}/incidentgpt-backend
    tag: "${values.imageVersion}"
  env:
    LEGACY_API_AUTH_REQUIRED: "true"
    AI_WORKER_URL: "http://ai-worker.incidentgpt.svc:8080/incident-group"
    FORWARD_TO_AI_WORKER: "true"
    REDIS_ADDR: "${values.redisAddress}"
    LOGS_STORE_URL: "${values.logsStoreUrl}"
    LOGS_STORE_INDEX: "logs-*"

incidentgpt-ui:
  enabled: true
  authMode: ${authMode}${authMode === "basic" ? `
  auth:
    existingSecret: incidentgpt-ui-auth` : ""}
  image:
    repository: ${values.registry}/incidentgpt-ui
    tag: "${values.imageVersion}"
  ingress:
    enabled: true
    className: nginx
    host: ${values.uiHost}

incidentgpt-redis:
  enabled: true
  persistence:
    enabled: true
    size: 2Gi
`;
}

export function generateAlertmanagerSnippet(): string {
  return `alertmanager:
  config:
    route:
      routes:
        - receiver: incident-enricher
          matchers:
            - 'alertname="IncidentGPTPreview"'
          continue: true
    receivers:
      - name: incident-enricher
        webhook_configs:
          - url: http://incidentgpt-enricher.incidentgpt.svc:9099/alert
            send_resolved: true
`;
}
