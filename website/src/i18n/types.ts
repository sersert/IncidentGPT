import type {
  AiWorkerEnvName,
  BackendEnvName,
  EnricherEnvName,
  MetricName,
} from "../data/configuration";

export type Language = "ru" | "en";
export type ThemeMode = "system" | "dark" | "light";

export type EnvText = {
  description: string;
  note?: string;
};

export type FlowStepText = {
  title: string;
  input: string;
  action: string;
  output: string;
  dependency: string;
  error: string;
};

export type Translation = {
  meta: {
    title: string;
    description: string;
  };
  navigation: Record<import("../data/navigation").PageId, string>;
  common: {
    signIn: string;
    mobileNavigation: string;
    tableOfContents: string;
    navigation: string;
    openMenu: string;
    closeMenu: string;
    skip: string;
    copy: string;
    copied: string;
    download: string;
    reset: string;
    top: string;
    github: string;
    search: string;
    noResults: string;
    breadcrumbsHome: string;
    language: string;
    theme: string;
    dark: string;
    light: string;
    system: string;
    source: string;
    next: string;
  };
  playground: {
    intro: string;
    input: string;
    sample: string;
    clear: string;
    privacy: string;
    loading: string;
    unavailable: string;
    checking: string;
    empty: string;
    invalid: string;
    line: string;
    size: string;
    depth: string;
    alert: string;
    json: string;
  };
  sanitizerExample: {
    destination: string;
    input: string;
    output: string;
    count: string;
    defaults: string;
    note: string;
  };
  motion: {
    grouping: string;
    groupingAlt: string;
    logs: string;
    sanitizer: string;
    pause: string;
    play: string;
    replay: string;
  };
  hero: {
    description: string;
    local: string;
    helm: string;
    demoNote: string;
  };
  demo: {
    label: string;
    queue: string;
    severity: string;
    status: string;
    title: string;
    summary: string;
    tabsLabel: string;
    tabs: readonly string[];
    evidence: string;
    footer: string;
    panels: readonly {
      title: string;
      body: string;
      items: readonly string[];
    }[];
  };
  home: {
    start: string;
    operate: string;
    reference: string;
    example: string;
    exampleBody: string;
    walkthrough: string;
  };
  pages: Record<
    "architecture" | "configuration",
    { title: string; description: string }
  >;
  architecture: {
    headings: Record<
      | "systemMap"
      | "alertFlow"
      | "sequence"
      | "correlation"
      | "sanitization"
      | "failures",
      string
    >;
    diagramTitles: { system: string; sequence: string };
    alertFlowSteps: readonly string[];
    flowLabels: Record<
      "input" | "action" | "output" | "dependency" | "error",
      string
    >;
    flowSteps: readonly FlowStepText[];
    correlationFacts: readonly { term: string; value: string }[];
    correlationCallout: { title: string; body: string };
    sanitizationParagraphs: readonly string[];
    failureHeaders: { component: string; behavior: string };
    failures: readonly { component: string; behavior: string }[];
  };
  configuration: {
    headings: Record<
      | "upgrade"
      | "enricherEnv"
      | "aiWorkerEnv"
      | "backendEnv"
      | "promql"
      | "runbooks"
      | "generator",
      string
    >;
    tableHeaders: Record<
      "variable" | "default" | "example" | "purpose",
      string
    >;
    upgradeCallout: { title: string; body: string };
    backendIntro: string;
    promqlIntro: string;
    runbooksIntro: string;
    metricLabels: Record<"unit" | "trend" | "series" | "cardinality", string>;
    env: {
      enricher: Record<EnricherEnvName, EnvText>;
      aiWorker: Record<AiWorkerEnvName, EnvText>;
      backend: Record<BackendEnvName, EnvText>;
    };
    metrics: Record<
      MetricName,
      {
        description: string;
        unit: string;
        series: string;
        trend: string;
        risk: string;
      }
    >;
  };
  generator: {
    title: string;
    secretKeys: string;
    createSecrets: string;
    authMode: string;
    routing: string;
    description: string;
    umbrella: string;
    alertmanager: string;
    fields: Record<keyof import("../lib/generator").GeneratorValues, string>;
  };
};
