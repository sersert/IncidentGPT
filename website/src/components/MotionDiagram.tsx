import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import grouping from "/images/grouping.svg?raw";
import logs from "/images/log-excerpt.svg?raw";
import sanitizer from "/images/sanitizer.svg?raw";
import type { Translation } from "../i18n/types";
import "../styles/motion.css";

// Only inline these assets. Keep the objects stable so pausing preserves the SVG timeline.
const diagrams = {
  grouping: { __html: grouping },
  logs: { __html: logs },
  sanitizer: { __html: sanitizer },
};

export function MotionDiagram({
  kind,
  labels,
  alt,
}: {
  kind: keyof typeof diagrams;
  labels: Translation["motion"];
  alt?: string;
}) {
  const frame = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
    });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  const Toggle = paused ? Play : Pause;
  return (
    <span className="motion" ref={frame} data-kind={kind} data-playing={visible && !paused}>
      <span
        className="motion-picture"
        role="img"
        aria-label={alt || (kind === "grouping" ? labels.groupingAlt : labels[kind])}
      >
        <span
          className="motion-art"
          key={replay}
          aria-hidden="true"
          dangerouslySetInnerHTML={diagrams[kind]}
        />
      </span>
      <span className="motion-caption">
        <span>{labels[kind]}</span>
        <span className="motion-buttons">
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            title={paused ? labels.play : labels.pause}
            aria-label={paused ? labels.play : labels.pause}
          >
            <Toggle size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setReplay(replay + 1);
              setPaused(false);
            }}
            title={labels.replay}
            aria-label={labels.replay}
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        </span>
      </span>
    </span>
  );
}
