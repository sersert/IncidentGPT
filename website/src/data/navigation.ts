import type { Language } from "../i18n/types";

export type PageId =
  | "overview"
  | "quickstart"
  | "architecture"
  | "installation"
  | "configuration"
  | "sanitizer"
  | "webUi"
  | "logs"
  | "examples"
  | "cookbook"
  | "runbooks"
  | "troubleshooting"
  | "limitations";

export type Route = {
  id: PageId;
  path: string;
};

export const routes: Route[] = [
  { id: "overview", path: "" },
  { id: "quickstart", path: "quickstart" },
  { id: "installation", path: "installation" },
  { id: "examples", path: "examples" },
  { id: "cookbook", path: "cookbook" },
  { id: "webUi", path: "web-ui" },
  { id: "runbooks", path: "runbooks" },
  { id: "logs", path: "logs" },
  { id: "troubleshooting", path: "troubleshooting" },
  { id: "architecture", path: "architecture" },
  { id: "configuration", path: "configuration" },
  { id: "sanitizer", path: "sanitizer" },
  { id: "limitations", path: "limitations" },
];

export const groups = [
  {
    id: "start",
    pages: ["quickstart", "installation", "examples", "cookbook"],
  },
  { id: "operate", pages: ["webUi", "runbooks", "logs", "troubleshooting"] },
  { id: "reference", pages: ["architecture", "configuration", "sanitizer", "limitations"] },
] as const;

export const repo = "https://github.com/sersert/IncidentGPT";

export function sourceFile(path: string) {
  const root = import.meta.env.VITE_DOCS_SOURCE || `${repo}/blob/main`;
  return `${root}/${path}`;
}

export function pagePath(id: PageId) {
  return routes.find((route) => route.id === id)!.path;
}

export function buildRoute(
  language: Language,
  path: string,
  section?: string,
): string {
  return `#/${language}${path ? `/${path}` : ""}${section ? `?s=${encodeURIComponent(section)}` : ""}`;
}

export function parseRouteHash(hash: string, fallbackLanguage: Language) {
  const raw = hash.replace(/^#\/?/, "");
  const [route, query = ""] = raw.split("?", 2);
  const [first = "", ...rest] = route.split("/").filter(Boolean);
  const language: Language =
    first === "ru" || first === "en" ? first : fallbackLanguage;
  const path = first === "ru" || first === "en" ? rest.join("/") : route;
  const section = new URLSearchParams(query).get("s") ?? "";
  // The enricher appends /<lowercase alertname> to RUNBOOK_BASE_URL.
  const runbook = /^runbooks\/([a-z0-9_:-]+)$/i.exec(path);
  if (runbook)
    return { language, path: "runbooks", section: runbook[1].toLowerCase() };
  // Preserve links shared before the walkthroughs were split into tasks.
  if (path === "installation" && section === "alertmanager")
    return { language, path: "examples", section };
  if (path === "installation" && ["telegram", "openrouter"].includes(section))
    return { language, path, section: "prerequisites" };
  if (path === "examples" && section === "production")
    return { language, path: "limitations", section: "security" };
  return { language, path, section };
}

export function getRouteByPath(path: string): Route {
  return routes.find((route) => route.path === path) ?? routes[0];
}
