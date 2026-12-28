import type { Language, Translation } from "../i18n/types";
import {
  buildRoute,
  pagePath,
  routes,
  sourceFile,
  type PageId,
} from "./navigation";

export type Section = { id: string; label: string; body: string };
export type Guide = { title: string; description: string; sections: Section[] };

// The invisible comment after each heading keeps shared URLs stable across translations.
function parseGuide(markdown: string): Guide {
  const [intro, ...parts] = markdown
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/^## (.+?)[ \n]<!-- ([\w-]+) -->$/m);
  const [title, ...description] = intro.replace(/^# /, "").split("\n");
  const sections: Section[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    sections.push({
      label: parts[i],
      id: parts[i + 1],
      body: parts[i + 2].trim(),
    });
  }
  return { title, description: description.join(" ").trim(), sections };
}

const sources = import.meta.glob<string>("../../docs/*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
const guides = new Map(
  Object.entries(sources).map(([name, source]) => [
    name.replace("../../docs/", "").replace(/\.md$/, ""),
    parseGuide(source),
  ]),
);

export function getGuide(language: Language, page: PageId) {
  return guides.get(`${language}/${pagePath(page)}`);
}

export function guideLink(href: string, language: Language) {
  // Keep links to interactive Pages tools on this build, including fork previews.
  const site = "https://sersert.github.io/IncidentGPT/";
  if (href.startsWith(site + "#/")) return href.slice(site.length);
  const [file, section] = href.split("#", 2);
  const page = routes.find((item) => file === `${item.path}.md`);
  if (page) return buildRoute(language, page.path, section);
  if (href.startsWith("../../../docs/"))
    return sourceFile(href.slice("../../../".length));
  return href;
}

export function referenceSections(page: PageId, t: Translation): Section[] {
  if (page === "architecture") {
    const a = t.architecture.headings;
    return [
      { id: "system-map", label: a.systemMap, body: "" },
      {
        id: "alert-flow",
        label: a.alertFlow,
        body: t.architecture.alertFlowSteps.join(" "),
      },
      { id: "sequence", label: a.sequence, body: "" },
      {
        id: "correlation",
        label: a.correlation,
        body: "CORR_SETTLE CORR_WINDOW Redis",
      },
      {
        id: "sanitization",
        label: a.sanitization,
        body: t.architecture.sanitizationParagraphs.join(" "),
      },
      {
        id: "failures",
        label: a.failures,
        body: t.architecture.failures.map((f) => f.component).join(" "),
      },
    ];
  }
  if (page === "configuration") {
    const c = t.configuration;
    return [
      {
        id: "generator",
        label: t.generator.title,
        body: Object.values(t.generator.fields).join(" "),
      },
      {
        id: "enricher-env",
        label: c.headings.enricherEnv,
        body: Object.keys(c.env.enricher).join(" "),
      },
      {
        id: "ai-worker-env",
        label: c.headings.aiWorkerEnv,
        body: Object.keys(c.env.aiWorker).join(" "),
      },
      {
        id: "backend-env",
        label: c.headings.backendEnv,
        body: Object.keys(c.env.backend).join(" "),
      },
      { id: "promql", label: c.headings.promql, body: c.promqlIntro },
      { id: "runbooks", label: c.headings.runbooks, body: c.runbooksIntro },
      {
        id: "upgrade-0-2-0",
        label: c.headings.upgrade,
        body: c.upgradeCallout.body,
      },
    ];
  }
  return [];
}
