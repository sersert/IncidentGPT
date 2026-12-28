import { describe, expect, it } from "vitest";
import { buildBasePath } from "../lib/basePath";
import {
  defaultGeneratorValues,
  generateAlertmanagerSnippet,
  generateUmbrellaValues,
} from "../lib/generator";
import { searchDocs } from "../lib/search";

describe("configuration generator", () => {
  it("references existingSecret without requesting real secrets", () => {
    const yaml = generateUmbrellaValues(defaultGeneratorValues);
    expect(yaml).toContain("existingSecret: incidentgpt-ai-worker");
    expect(yaml).toContain("OPENROUTER_TIMEOUT_SECONDS");
    expect(yaml).not.toContain("replace-me");
    expect(yaml).toContain(
      "readerAuth:\n    existingSecret: incidentgpt-reader",
    );
    expect(yaml).not.toContain("secretValues:");
    expect(yaml).toContain("auth:\n    existingSecret: incidentgpt-ui-auth");
    expect(yaml).toContain("authMode: basic");
    expect(yaml).toContain("browserSessions:\n    enabled: false");
    expect(yaml).toContain("sanitizerAuthSharedSecretKey: auth-shared-secret");
  });

  it("uses all five published GHCR images without edits", () => {
    const yaml = generateUmbrellaValues(defaultGeneratorValues);
    for (const component of ["enricher", "ai-worker", "sanitizer", "backend", "ui"]) {
      expect(yaml).toContain(`repository: ghcr.io/sersert/incidentgpt-${component}\n    tag: "0.2.0"`);
    }
  });

  it("wires the group path and the analysis callback through backend", () => {
    const yaml = generateUmbrellaValues(defaultGeneratorValues);
    expect(yaml).toContain('corrSettle: "40s"');
    expect(yaml).toContain("http://incidentgpt-backend:8080/api/v1/ingest");
    expect(yaml).toContain(
      "http://incidentgpt-backend:8080/api/v1/incidents/by-group/analysis",
    );
  });

  it("keeps every image on the same release tag", () => {
    const yaml = generateUmbrellaValues({
      ...defaultGeneratorValues,
      registry: "registry.example.com/team",
      imageVersion: "build-123",
    }, "session");
    expect(yaml).toContain("authMode: session");
    expect(yaml).toContain("browserSessions:\n    enabled: true");
    expect(yaml).not.toContain("incidentgpt-ui-auth");
    const components = ["enricher", "ai-worker", "sanitizer", "backend", "ui"];
    for (const component of components) {
      expect(yaml).toContain(
        `repository: registry.example.com/team/incidentgpt-${component}`,
      );
    }
    expect(yaml.match(/tag: "build-123"/g)).toHaveLength(components.length);
  });

  it("builds the Alertmanager receiver snippet", () => {
    expect(generateAlertmanagerSnippet()).toContain(
      'alertname="IncidentGPTPreview"',
    );
    expect(generateAlertmanagerSnippet()).toContain(
      "http://incidentgpt-enricher.incidentgpt.svc:9099/alert",
    );
  });
});

describe("base path", () => {
  it("uses repository name on GitHub Actions", () => {
    expect(buildBasePath("sersert/IncidentGPT", true)).toBe("/IncidentGPT/");
  });

  it("uses root locally", () => {
    expect(buildBasePath("sersert/IncidentGPT", false)).toBe("/");
  });
});

describe("local search", () => {
  it("finds entries by title and description", () => {
    const results = searchDocs(
      [
        {
          id: "installation",
          title: "Installation",
          description: "Telegram and Redis",
          anchors: [],
        },
        {
          id: "limitations",
          title: "Limitations",
          description: "Correlation limits",
          anchors: [],
        },
      ],
      "redis",
    );
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("installation");
  });
});
