import { Fragment, isValidElement } from "react";
import Markdown, { type Components } from "react-markdown";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTable } from "micromark-extension-gfm-table";
import type { Processor } from "unified";
import type {} from "remark-parse";
import { CodeBlock } from "../components/CodeBlock";
import { MotionDiagram } from "../components/MotionDiagram";
import { SanitizerExample } from "../components/SanitizerExample";
import { SanitizerPlayground } from "../components/SanitizerPlayground";
import { guideLink, type Guide } from "../data/guides";
import type { Language, Translation } from "../i18n/types";

type CodeProps = { children: string; className?: string };

// The guides need tables only. The full GFM autolinker uses RegExp
// lookbehind, which throws when a guide opens in Safari before 16.4.
function remarkTables(this: Processor) {
  const data = this.data();
  (data.micromarkExtensions ??= []).push(gfmTable());
  (data.fromMarkdownExtensions ??= []).push(gfmTableFromMarkdown());
}

export function GuidePage({
  guide,
  language,
  t,
}: {
  guide: Guide;
  language: Language;
  t: Translation;
}) {
  const components: Components = {
    a: ({ href = "", children }) => (
      <a href={guideLink(href, language)}>{children}</a>
    ),
    table: ({ children }) => (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    ),
    img: ({ src, alt }) => {
      if (src === "../../public/images/grouping.svg")
        return <MotionDiagram kind="grouping" labels={t.motion} alt={alt} />;
      if (src === "../../public/images/log-excerpt.svg")
        return <MotionDiagram kind="logs" labels={t.motion} alt={alt} />;
      if (src === "../../public/images/sanitizer.svg")
        return <MotionDiagram kind="sanitizer" labels={t.motion} alt={alt} />;
      const url = String(src).replace(
        "../../public/",
        import.meta.env.BASE_URL,
      );
      return (
        <a className="screenshot" href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={alt} width={1920} height={1074} loading="lazy" />
        </a>
      );
    },
    pre: ({ children }) => {
      if (!isValidElement<CodeProps>(children)) return <pre>{children}</pre>;
      return (
        <CodeBlock
          code={children.props.children.trimEnd()}
          language={children.props.className?.replace(/^language-/, "")}
          copyLabel={t.common.copy}
          copiedLabel={t.common.copied}
        />
      );
    },
  };
  const exampleComponents: Components = {
    ...components,
    table: ({ children }) => (
      <SanitizerExample labels={t.sanitizerExample}>
        <div className="table-wrap">
          <table>{children}</table>
        </div>
      </SanitizerExample>
    ),
  };
  return (
    <article className="doc-page">
      {guide.sections.map(({ id, label, body }) => (
        <section id={id} key={id}>
          <h2>
            {label.split(/(?=[A-Z])/).map((part, index, parts) => (
              <Fragment key={index}>
                {index > 0 && /[a-z]$/.test(parts[index - 1]) && <wbr />}
                {part}
              </Fragment>
            ))}
          </h2>
          {id === "playground" ? (
            <SanitizerPlayground t={t} />
          ) : (
            <Markdown
              remarkPlugins={[remarkTables]}
              components={id === "sanitizer-example" ? exampleComponents : components}
            >
              {body}
            </Markdown>
          )}
        </section>
      ))}
    </article>
  );
}
