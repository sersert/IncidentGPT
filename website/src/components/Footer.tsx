import { Github } from "lucide-react";
import { BrandMark } from "./BrandMark";
import type { Language, Translation } from "../i18n/types";
import { buildRoute, repo } from "../data/navigation";

export function Footer({
  t,
  language,
}: {
  t: Translation;
  language: Language;
}) {
  return (
    <footer className="site-footer">
      <a className="brand" href={buildRoute(language, "")}>
        <BrandMark /> IncidentGPT
      </a>
      <nav aria-label={t.common.navigation}>
        <a href={`${repo}/blob/main/LICENSE`}>MIT</a>
        <a href={repo}>
          <Github size={16} /> GitHub
        </a>
      </nav>
    </footer>
  );
}
