import type { Language, Translation } from "../i18n/types";
import { buildRoute } from "../data/navigation";
import { AlertFlow } from "../components/AlertFlow";
import { ArchitectureDiagram } from "../components/ArchitectureDiagram";
import { Callout } from "../components/Callout";
import { CodeBlock } from "../components/CodeBlock";
import { MotionDiagram } from "../components/MotionDiagram";

type PageProps = { t: Translation; language: Language };

const architectureChart = `flowchart TD
    Alertmanager -->|POST /alert| Enricher
    Enricher -->|/incident-raw| Worker[ai-worker]
    Enricher -->|/api/v1/ingest| Backend
    Backend -->|/incident-group| Worker
    Backend --> Redis[(Redis)]
    UI[Web UI] --> Backend
    Enricher --> Sanitizer
    Backend --> Sanitizer
    Worker --> Sanitizer
    Worker --> Telegram
    Worker --> OpenRouter
    classDef primary fill:#2c57ca,color:#fff,stroke:#2647ad
    class Enricher,Backend,Worker primary`;

const sequenceChart = `sequenceDiagram
    participant E as Enricher
    participant R as Redis
    participant B as Backend
    participant W as ai-worker
    participant T as Telegram
    E->>R: HSET grp:{namespace}
    E->>W: POST /incident-raw
    W->>T: sendMessage
    Note over E,R: CORR_SETTLE
    E->>R: HGETALL
    E->>B: POST /api/v1/ingest
    B->>R: SET
    B->>W: POST /incident-group
    W->>T: sendMessage
    W->>B: ANALYSIS_CALLBACK_URL`;

const pseudoCode = `key := "grp:" + alert.Namespace

redis.HSet(ctx, key, alert.Fingerprint, payload)
redis.Expire(ctx, key, corrWindow)

if firstAlertInGroup {
    scheduleFlush(key, corrSettle)
}`;

export function ArchitecturePage({ t, language }: PageProps) {
  const page = t.architecture;
  return (
    <article className="doc-page">
      <section id="system-map">
        <h2>{page.headings.systemMap}</h2>
        <ArchitectureDiagram
          chart={architectureChart}
          fallbackTitle={page.diagramTitles.system}
          copyLabel={t.common.copy}
          copiedLabel={t.common.copied}
        />
      </section>
      <section id="alert-flow">
        <h2>{page.headings.alertFlow}</h2>
        <ol className="steps">
          {page.alertFlowSteps.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
        <AlertFlow t={t} />
      </section>
      <section id="sequence">
        <h2>{page.headings.sequence}</h2>
        <ArchitectureDiagram
          chart={sequenceChart}
          fallbackTitle={page.diagramTitles.sequence}
          copyLabel={t.common.copy}
          copiedLabel={t.common.copied}
        />
      </section>
      <section id="correlation">
        <h2>{page.headings.correlation}</h2>
        <MotionDiagram kind="grouping" labels={t.motion} />
        <div className="fact-grid">
          {page.correlationFacts.map((fact) => (
            <div key={fact.term}>
              <strong>{fact.term}</strong>
              <span>{fact.value}</span>
            </div>
          ))}
        </div>
        <CodeBlock
          code={pseudoCode}
          language="go"
          copyLabel={t.common.copy}
          copiedLabel={t.common.copied}
        />
        <Callout title={page.correlationCallout.title} tone="warning">
          <p>{page.correlationCallout.body}</p>
        </Callout>
      </section>
      <section id="sanitization">
        <h2>{page.headings.sanitization}</h2>
        {page.sanitizationParagraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <a href={buildRoute(language, "sanitizer")}>{t.navigation.sanitizer}</a>
      </section>
      <section id="failures">
        <h2>{page.headings.failures}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{page.failureHeaders.component}</th>
                <th>{page.failureHeaders.behavior}</th>
              </tr>
            </thead>
            <tbody>
              {page.failures.map((row) => (
                <tr key={row.component}>
                  <td>{row.component}</td>
                  <td>{row.behavior}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}
