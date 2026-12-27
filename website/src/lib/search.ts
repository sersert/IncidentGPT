import { getGuide, referenceSections } from "../data/guides";
import { routes, type PageId } from "../data/navigation";
import type { Language, Translation } from "../i18n/types";

export type SearchEntry = {
  id: PageId;
  section?: string;
  title: string;
  description: string;
  anchors: string[];
};

export function searchIndex(language: Language, t: Translation): SearchEntry[] {
  return routes.flatMap(({ id }) => {
    const sections =
      getGuide(language, id)?.sections ?? referenceSections(id, t);
    return sections.map((section) => ({
      id,
      section: section.id,
      title: section.label,
      description: t.navigation[id],
      anchors: [section.body],
    }));
  });
}

export function searchDocs(
  entries: SearchEntry[],
  query: string,
): SearchEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const score = (entry: SearchEntry) => {
    if (entry.title.toLowerCase().includes(needle)) return 3;
    if (entry.description.toLowerCase().includes(needle)) return 2;
    return entry.anchors.some((text) => text.toLowerCase().includes(needle))
      ? 1
      : 0;
  };
  return entries.filter(score).sort((a, b) => score(b) - score(a));
}
