import { describe, expect, it, vi } from "vitest";
import { getGuide, guideLink } from "../data/guides";
import { groups, parseRouteHash, routes, sourceFile } from "../data/navigation";
import { translations } from "../i18n";
import { searchDocs, searchIndex } from "../lib/search";

describe("bilingual guides", () => {
  it("lists every article once in reading order", () => {
    expect(groups.flatMap((group) => group.pages)).toEqual(
      routes.slice(1).map((route) => route.id),
    );
  });

  for (const { id } of routes.filter(
    (route) =>
      !["overview", "architecture", "configuration"].includes(route.id),
  )) {
    it(`keeps the same section links and commands in both versions of ${id}`, () => {
      const en = getGuide("en", id)!;
      const ru = getGuide("ru", id)!;
      expect(en.title).not.toEqual(ru.title);
      const ids = en.sections.map((section) => section.id);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ru.sections.map((section) => section.id)).toEqual(ids);
      for (const [index, section] of en.sections.entries()) {
        const commands = (text: string) =>
          text
            .replace("/#/ru/runbooks", "/#/en/runbooks")
            .replaceAll("runbooks.ru.yaml", "runbooks.en.yaml")
            .match(/```[\s\S]*?```/g);
        expect(commands(section.body)).toEqual(
          commands(ru.sections[index].body),
        );
      }
    });
  }

  it("keeps local links in the reader’s language and resolves repository files", () => {
    expect(guideLink("web-ui.md", "ru")).toBe("#/ru/web-ui");
    expect(guideLink("../../../docs/examples/values-preview.yaml", "en")).toBe(
      "https://github.com/sersert/IncidentGPT/blob/main/docs/examples/values-preview.yaml",
    );
    expect(parseRouteHash("#/ru/installation?s=alertmanager", "en")).toEqual({
      language: "ru",
      path: "examples",
      section: "alertmanager",
    });
  });

  it("links preview guides and samples to the deployed revision", () => {
    const root = "https://github.com/example/IncidentGPT/blob/abc1234";
    vi.stubEnv("VITE_DOCS_SOURCE", root);
    try {
      expect(sourceFile("website/docs/en/quickstart.md")).toBe(
        `${root}/website/docs/en/quickstart.md`,
      );
      expect(guideLink("../../../docs/examples/runbooks.ru.yaml", "ru")).toBe(
        `${root}/docs/examples/runbooks.ru.yaml`,
      );
      expect(guideLink("runbooks.md", "ru")).toBe("#/ru/runbooks");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  for (const lang of ["en", "ru"] as const) {
    it(`links every ${lang} runbook from the enricher base URL`, () => {
      const guide = getGuide(lang, "runbooks")!;
      const recipe = getGuide(lang, "cookbook")!.sections.find(
        (s) => s.id === "links",
      )!;
      const base = recipe.body.match(/runbookBaseUrl: "(.+)"/)![1];
      expect(base).toBe(
        `https://sersert.github.io/IncidentGPT/#/${lang}/runbooks`,
      );
      for (const { label, id } of guide.sections) {
        const url = new URL(`${base}/${label.toLowerCase()}`);
        expect(parseRouteHash(url.hash, "en")).toEqual({
          language: lang,
          path: "runbooks",
          section: id,
        });
        expect(guideLink(`runbooks.md#${id}`, lang)).toBe(
          `#/${lang}/runbooks?s=${id}`,
        );
      }
    });
  }

  it("searches section content and ranks headings first", () => {
    const index = searchIndex("en", translations.en);
    expect(searchDocs(index, "Redis")[0].title).toMatch(/Redis/);
    expect(searchDocs(index, "OPENROUTER_MAX_TOKENS")[0].section).toBe(
      "ai-worker-env",
    );
    expect(
      searchDocs(index, "OOMKilled").map((entry) => entry.section),
    ).toEqual(["alerts-vs-incidents", "kubepodcrashlooping"]);
    expect(
      searchDocs(searchIndex("ru", translations.ru), "алерты приходят")[0]
        .section,
    ).toBe("redis");
  });
});
