import { readPreference, savePreference } from "../lib/preferences";
import { en } from "./en";
import { ru } from "./ru";
import type { Language, Translation } from "./types";

export const translations: Record<Language, Translation> = { ru, en };

// The old key also cached automatic choices and languages from shared URLs.
// Only an explicit selection in the docs language switcher belongs here.
const languageKey = "incidentgpt-docs-language";

export function detectInitialLanguage(): Language {
  const stored = readPreference(languageKey);
  if (stored === "ru" || stored === "en") {
    return stored;
  }
  return /^ru(?:-|$)/i.test(navigator.language) ? "ru" : "en";
}

export function saveLanguagePreference(language: Language) {
  savePreference(languageKey, language);
}
