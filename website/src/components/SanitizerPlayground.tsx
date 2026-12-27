import { useEffect, useRef, useState } from "react";
import { Box, Braces, LockKeyhole, RotateCcw, Send, Trash2 } from "lucide-react";
import { CopyButton } from "./CopyButton";
import type { Translation } from "../i18n/types";
import "../styles/sanitizer.css";

const example = `{
  "status": "firing",
  "labels": { "alertname": "SlowDB" },
  "annotations": {
    "summary": "DB timeout",
    "password": "demo",
    "owner": "oncall@example.org",
    "ip": "192.0.2.42"
  },
  "recent_logs": ["Timeout from 192.0.2.42"]
}`;

// Highlight the engine's output markers as plain text, including inside JSON.
const markers = /(\[REDACTED_[A-Z_]+\]|\*{5}@|\b\d{1,3}\.\d{1,3}\.x\.x|:x:x|\+\*{3} \*{3} \*{3}-\*\*-\d{2})/g;

type Result = {
  id: number;
  mode: "alert" | "json";
  llm: string;
  telegram: string;
  problem: "" | "size" | "depth" | "invalid";
  line: number;
};

export function SanitizerPlayground({ t }: { t: Translation }) {
  const labels = t.playground;
  const worker = useRef<Worker | null>(null);
  const revision = useRef(0);
  const [json, setJson] = useState(example);
  const [phase, setPhase] = useState<"loading" | "ready" | "unavailable">("loading");
  const [result, setResult] = useState<Result>();
  const blank = !json.trim();
  const oversized = json.length > 65536 || new TextEncoder().encode(json).length > 65536;

  function edit(value: string) {
    if (value === json) return;
    revision.current++;
    setResult(undefined);
    setJson(value);
  }

  useEffect(() => {
    // Only static scripts and the WASM binary load over HTTP. User input
    // travels via postMessage to this dedicated worker, never in a URL.
    let local: Worker;
    try {
      local = new Worker(`${import.meta.env.BASE_URL}sanitizer-worker.js`);
    } catch {
      setPhase("unavailable");
      return;
    }
    worker.current = local;
    local.onerror = () => setPhase("unavailable");
    local.onmessage = ({ data }: MessageEvent<"ready" | "unavailable" | Result>) => {
      if (typeof data === "string") setPhase(data);
      else if (data.id === revision.current) setResult(data);
    };
    return () => {
      local.terminate();
      worker.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== "ready" || blank || oversized) return;
    const id = revision.current;
    const timer = window.setTimeout(() => worker.current?.postMessage({ id, json }), 160);
    return () => window.clearTimeout(timer);
  }, [json, phase, blank, oversized]);

  const problem = oversized ? "size" : result?.problem;
  const notice = phase !== "ready" ? labels[phase]
    : problem ? labels[problem] + (result?.line ? ` ${labels.line} ${result.line}.` : "")
    : blank ? labels.empty : result ? labels[result.mode] : labels.checking;

  return (
    <div className="mask-lab">
      <p>{labels.intro}</p>
      <div className="mask-editor">
        <div className="mask-bar">
          <label htmlFor="alert-json"><Braces size={17} aria-hidden="true" />{labels.input}</label>
          <button type="button" onClick={() => edit(example)}>
            <RotateCcw size={15} aria-hidden="true" />{labels.sample}
          </button>
          <button type="button" onClick={() => edit("")} disabled={!json}>
            <Trash2 size={15} aria-hidden="true" />{labels.clear}
          </button>
        </div>
        <textarea
          id="alert-json"
          value={json}
          rows={11}
          placeholder={labels.empty}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          translate="no"
          aria-describedby="mask-privacy mask-status"
          aria-invalid={!!problem}
          onChange={(event) => edit(event.target.value)}
        />
        <div id="mask-privacy">
          <LockKeyhole size={15} aria-hidden="true" />
          <span>{labels.privacy}</span>
        </div>
      </div>
      <p id="mask-status" role="status" data-error={!!problem || phase === "unavailable"}>
        {notice}
      </p>
      {result && !problem && phase === "ready" && (
        <div className="mask-results">
          {(["llm", "telegram"] as const).map((key) => {
            const Icon = key === "llm" ? Box : Send;
            const name = key === "llm" ? "LLM" : "Telegram";
            return (
              <figure className="code-block" key={key} data-output={key}>
                <figcaption>
                  <strong><Icon size={17} aria-hidden="true" />{name}</strong>
                  <CopyButton value={result[key]} copyLabel={t.common.copy} copiedLabel={t.common.copied} />
                </figcaption>
                <pre tabIndex={0} aria-label={name}>
                  <code translate="no">
                    {result[key].split(markers).map((part, i) =>
                      i % 2 ? <mark key={i}>{part}</mark> : part,
                    )}
                  </code>
                </pre>
              </figure>
            );
          })}
        </div>
      )}
    </div>
  );
}
