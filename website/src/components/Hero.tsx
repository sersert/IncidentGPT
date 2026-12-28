import { ArrowRight, Terminal } from "lucide-react";
import type { Language, Translation } from "../i18n/types";
import { buildRoute } from "../data/navigation";

type HeroProps = { t: Translation; language: Language };

export function Hero({ t, language }: HeroProps) {
  return (
    <section className="hero-section">
      <div className="hero-copy">
        <p className="eyebrow">{t.common.breadcrumbsHome}</p>
        <h1>IncidentGPT</h1>
        <p className="hero-description">{t.hero.description}</p>
        <div className="hero-actions">
          <a
            className="button primary"
            href={buildRoute(language, "quickstart")}
          >
            <Terminal size={18} />
            {t.hero.local}
          </a>
          <a className="button" href={buildRoute(language, "installation")}>
            {t.hero.helm}
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
      <img
        className="hero-illustration"
        src={`${import.meta.env.BASE_URL}images/cluster.svg`}
        alt=""
        width="600"
        height="380"
      />
    </section>
  );
}
