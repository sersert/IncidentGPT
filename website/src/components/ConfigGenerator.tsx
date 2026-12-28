import { Download, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import type { Translation } from "../i18n/types";
import { buildRoute } from "../data/navigation";
import {
  basicAuthRelease,
  defaultGeneratorValues,
  generateAlertmanagerSnippet,
  generateUmbrellaValues,
  type GeneratorValues,
} from "../lib/generator";
import { CodeBlock } from "./CodeBlock";

type ConfigGeneratorProps = {
  t: Translation;
  language: "en" | "ru";
};

type OutputKind = "umbrella" | "alertmanager";

export function ConfigGenerator({ t, language }: ConfigGeneratorProps) {
  const [values, setValues] = useState<GeneratorValues>(defaultGeneratorValues);
  const [kind, setKind] = useState<OutputKind>("umbrella");
  const [sessions, setSessions] = useState(false);
  const release = values.imageVersion === basicAuthRelease;
  const authMode = !release && sessions ? "session" : "basic";
  const output = useMemo(() => {
    if (kind === "umbrella") {
      return generateUmbrellaValues(values, authMode);
    }
    return generateAlertmanagerSnippet();
  }, [kind, values, authMode]);

  function updateField(key: keyof GeneratorValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function download() {
    const filename =
      kind === "umbrella"
        ? "values-incidentgpt.yaml"
        : "alertmanager-incidentgpt.yaml";
    const blob = new Blob([output], { type: "text/yaml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <section className="generator" id="generator">
      <div className="section-heading">
        <h2>{t.generator.title}</h2>
        <p>{t.generator.description}</p>
        <details>
          <summary>{t.generator.secretKeys}</summary>
          <ul>
            <li>
              <code>incidentgpt-reader</code> · username, password
            </li>
            {authMode === "basic" && (
              <li><code>incidentgpt-ui-auth</code> · htpasswd</li>
            )}
            <li>
              <code>incidentgpt-sanitizer</code> · auth-shared-secret, hash-key
            </li>
            <li>
              <code>incidentgpt-ai-worker</code> · OPENROUTER_API_KEY,
              TELEGRAM_BOT_TOKEN, auth-shared-secret
            </li>
          </ul>
          <a href={buildRoute(language, "installation", "secrets")}>{t.generator.createSecrets}</a>
        </details>
      </div>
      <div className="generator-grid">
        <form className="generator-form">
          {(
            Object.keys(defaultGeneratorValues) as (keyof GeneratorValues)[]
          ).map((key) => (
            <label key={key}>
              <span>{t.generator.fields[key]}</span>
              <input
                value={values[key]}
                onChange={(event) => updateField(key, event.target.value)}
              />
            </label>
          ))}
          <label>
            <span>{t.generator.authMode}</span>
            <select
              value={authMode}
              disabled={release}
              onChange={(event) => setSessions(event.target.value === "session")}
            >
              <option value="basic">Basic (htpasswd)</option>
              <option value="session">Session</option>
            </select>
          </label>
        </form>
        <div>
          <div className="tabs">
            <button
              type="button"
              className={kind === "umbrella" ? "selected" : ""}
              onClick={() => setKind("umbrella")}
            >
              {t.generator.umbrella}
            </button>
            <button
              type="button"
              className={kind === "alertmanager" ? "selected" : ""}
              onClick={() => setKind("alertmanager")}
            >
              {t.generator.alertmanager}
            </button>
          </div>
          {kind === "alertmanager" && <p>{t.generator.routing}</p>}
          <div className="generator-actions">
            <button className="icon-text" type="button" onClick={download}>
              <Download size={16} />
              {t.common.download}
            </button>
            <button
              className="icon-text"
              type="button"
              onClick={() => {
                setValues(defaultGeneratorValues);
                setSessions(false);
              }}
            >
              <RotateCcw size={16} />
              {t.common.reset}
            </button>
          </div>
          <CodeBlock
            code={output}
            language="yaml"
            copyLabel={t.common.copy}
            copiedLabel={t.common.copied}
          />
        </div>
      </div>
    </section>
  );
}
