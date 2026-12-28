import { buildRoute, groups, pagePath, type PageId } from "../data/navigation";
import type { Language, Translation } from "../i18n/types";

type DocsSidebarProps = {
  t: Translation;
  language: Language;
  activePage: PageId;
};

export function DocsSidebar({ t, language, activePage }: DocsSidebarProps) {
  return (
    <nav className="docs-sidebar" aria-label={t.common.breadcrumbsHome}>
      {groups.map(({ id, pages }) => (
        <div key={id}>
          <strong>{t.home[id]}</strong>
          {pages.map((page) => (
            <a
              key={page}
              href={buildRoute(language, pagePath(page))}
              aria-current={activePage === page ? "page" : undefined}
              className={activePage === page ? "active" : ""}
            >
              {t.navigation[page]}
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}
