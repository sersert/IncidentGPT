import { SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { buildRoute, pagePath } from "../data/navigation";
import type { Language, Translation } from "../i18n/types";
import { searchDocs, searchIndex } from "../lib/search";

type SearchProps = {
  t: Translation;
  language: Language;
  onNavigate?: () => void;
};

export function Search({ t, language, onNavigate }: SearchProps) {
  const [query, setQuery] = useState("");
  const entries = useMemo(() => searchIndex(language, t), [language, t]);
  const results = searchDocs(entries, query);

  return (
    <div
      className="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setQuery("");
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && query) {
          event.preventDefault();
          setQuery("");
        }
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          const firstResult = event.currentTarget.querySelector("a");
          if (firstResult) {
            // Closing the mobile dialog restores focus to its trigger.
            // Do not let the same Enter key activate the trigger again.
            event.preventDefault();
            firstResult.click();
          }
        }
      }}
    >
      <label>
        <SearchIcon size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.common.search}
          aria-label={t.common.search}
        />
      </label>
      {query.trim() && (
        <div className="search-results">
          {results.length ? (
            results.map((entry) => (
              <a
                key={`${entry.id}/${entry.section}`}
                href={buildRoute(language, pagePath(entry.id), entry.section)}
                onClick={() => {
                  setQuery("");
                  onNavigate?.();
                }}
              >
                <strong>{entry.title}</strong>
                <span>{entry.description}</span>
              </a>
            ))
          ) : (
            <span className="empty">{t.common.noResults}</span>
          )}
        </div>
      )}
    </div>
  );
}
