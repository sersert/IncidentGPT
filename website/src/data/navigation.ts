import type { Language } from "../i18n/types";

export type PageId =
  | "overview"
  | "quickstart"
  | "architecture"
  | "installation"
  | "configuration"
  | "webUi"
  | "logs"
  | "examples"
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
  { id: "webUi", path: "web-ui" },
  { id: "logs", path: "logs" },
  { id: "troubleshooting", path: "troubleshooting" },
  { id: "architecture", path: "architecture" },
  { id: "configuration", path: "configuration" },
  { id: "limitations", path: "limitations" },
];

export const groups = [
  { id: "start", pages: ["quickstart", "installation", "examples"] },
  { id: "operate", pages: ["webUi", "logs", "troubleshooting"] },
  { id: "reference", pages: ["architecture", "configuration", "limitations"] },
] as const;

export const repo = "https://github.com/sersert/IncidentGPT";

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
