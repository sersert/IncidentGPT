import { useState, type ReactNode } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import type { Translation } from "../i18n/types";
import "../styles/sanitizer.css";

// Fixed outputs for the sample in docs/security/examples/check-sanitizer.py.
// No user payload, signing key or connection to a sanitizer is needed.
const sample = { password: "demo", owner: "oncall@example.org", ip: "192.0.2.42" };
const addresses = { none: sample.ip, partial: "192.0.x.x", full: "[REDACTED_IP]" };
const modes = ["none", "partial", "full"] as const;
const destinations = ["ai-worker", "llm", "telegram", "webhook", "logs", "debug"];

export function SanitizerExample({
  labels,
  children,
}: {
  labels: Translation["sanitizerExample"];
  children: ReactNode;
}) {
  const [destination, setDestination] = useState("llm");
  const [mode, setMode] = useState<(typeof modes)[number]>("none");
  const internal = destination === "ai-worker";
  const partialOnly = ["webhook", "logs", "debug"].includes(destination);
  const ip = partialOnly || (!internal && mode === "none") ? "partial" : mode;
  const result = {
    password: "[REDACTED_SECRET]",
    owner: internal ? sample.owner : "o*****@example.org",
    ip: addresses[ip],
  };
  const keys = Object.keys(sample) as (keyof typeof sample)[];
  const count = keys.filter((key) => result[key] !== sample[key]).length;

  return (
    <div className="mask-example">
      <div className="mask-controls">
        <label>
          {labels.destination}
          <select value={destination} onChange={(e) => setDestination(e.target.value)}>
            {destinations.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <div role="group" aria-label="SANITIZER_IP_MODE">
          SANITIZER_IP_MODE
          <div className="tabs">
            {modes.map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={mode === value}
                className={mode === value ? "selected" : ""}
                onClick={() => setMode(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mask-panels" aria-live="polite">
        {[sample, result].map((data, index) => (
          <div key={index}>
            <strong>
              {index ? <ShieldCheck aria-hidden="true" size={17} /> : <ArrowRight aria-hidden="true" size={17} />}
              {index ? labels.output : labels.input}
              {index === 1 && <small>{labels.count} · {count}</small>}
            </strong>
            <dl>
              {keys.map((key) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd data-changed={data[key] !== sample[key]}>{data[key]}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      {partialOnly && <p role="status">{labels.note}</p>}
      <details>
        <summary>{labels.defaults}</summary>
        {children}
      </details>
    </div>
  );
}
