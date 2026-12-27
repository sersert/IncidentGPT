import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { countOf } from '@/lib/plural'
import { formatDate, formatDuration, timeAgo } from '@/lib/time'
import { en, type Message } from './en'
import { metadata } from './metadata'

export type Language = 'ru' | 'en'
const storageKey = 'incidentgpt-language'

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'ru' || saved === 'en') return saved
  } catch {
    // Browsers that block storage can still report their preferred language.
  }
  return /^ru(?:-|$)/i.test(navigator.language) ? 'ru' : 'en'
}

function createLocale(language: Language, setLanguage: (value: Language) => void) {
  return {
    language,
    setLanguage,
    t(key: Message, ...values: unknown[]): string {
      const message = language === 'en' ? en[key] : key
      return values.length ? message.replace(/\{(\d+)\}/g, (_, i) => String(values[i])) : message
    },
    // Only use this for fixed API labels. Never rewrite an incident, log or model output.
    apiLabel: (label: string) => (language === 'en' ? (metadata.get(label) ?? label) : label),
    timeAgo: (date: string) => timeAgo(date, language),
    formatDate: (date: string) => formatDate(date, language),
    formatDuration: (seconds: number) => formatDuration(seconds, language),
    countOf: (n: number, word: Parameters<typeof countOf>[1]) => countOf(n, word, language),
  }
}

const LocaleContext = createContext<ReturnType<typeof createLocale> | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(initialLanguage)
  const locale = useMemo(
    () =>
      createLocale(language, (value) => {
        setLanguage(value)
        try {
          localStorage.setItem(storageKey, value)
        } catch {
          // The in-memory choice still works without persistent storage.
        }
      }),
    [language],
  )

  useLayoutEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const locale = useContext(LocaleContext)
  if (!locale) throw new Error('useLocale requires LocaleProvider')
  return locale
}
