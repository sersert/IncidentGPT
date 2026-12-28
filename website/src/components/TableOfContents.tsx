import { buildRoute } from "../data/navigation";
import type { Language } from "../i18n/types";
export type TocItem = { id: string; label: string };
export function TableOfContents({
  items,
  language,
  path,
  label,
  active,
}: {
  items: TocItem[];
  language: Language;
  path: string;
  label: string;
  active: string;
}) {
  return (
    <nav className="toc" aria-label={label}>
      <strong>{label}</strong>
      {items.map((item) => (
        <a
          key={item.id}
          aria-current={item.id === active ? "location" : undefined}
          href={buildRoute(language, path, item.id)}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
