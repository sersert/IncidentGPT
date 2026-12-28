import { ArrowRight, BookOpen, Compass, LifeBuoy } from "lucide-react";
import type { Language, Translation } from "../i18n/types";
import { buildRoute, groups, pagePath } from "../data/navigation";
import { Hero } from "../components/Hero";
import { IncidentPreview } from "../components/IncidentPreview";
import { MotionDiagram } from "../components/MotionDiagram";

const icons = { start: Compass, operate: LifeBuoy, reference: BookOpen };

export function HomePage({
  t,
  language,
}: {
  t: Translation;
  language: Language;
}) {
  return (
    <>
      <Hero t={t} language={language} />
      <nav
        className="guide-index"
        id="quick-start"
        aria-label={t.common.navigation}
      >
        {groups.map(({ id, pages }) => {
          const Icon = icons[id];
          return (
            <div key={id}>
              <h2>
                <Icon size={22} strokeWidth={1.8} />
                {t.home[id]}
              </h2>
              {pages.map((page) => (
                <a key={page} href={buildRoute(language, pagePath(page))}>
                  {t.navigation[page]} <ArrowRight size={16} />
                </a>
              ))}
              {id === "reference" && (
                <a href={buildRoute(language, "configuration", "generator")}>
                  {t.generator.title} <ArrowRight size={16} />
                </a>
              )}
            </div>
          );
        })}
      </nav>
      <section className="example-section" id="features">
        <div>
          <p className="eyebrow">{t.demo.label}</p>
          <h2>{t.home.example}</h2>
          <p>{t.home.exampleBody}</p>
          <MotionDiagram kind="grouping" labels={t.motion} />
          <a className="text-link" href={buildRoute(language, "web-ui")}>
            {t.home.walkthrough}
            <ArrowRight size={16} />
          </a>
        </div>
        <IncidentPreview t={t} language={language} />
      </section>
    </>
  );
}
