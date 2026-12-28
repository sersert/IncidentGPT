import { useLocale } from '@/i18n/LocaleProvider'

export function LanguageSwitcher() {
  const { language, setLanguage } = useLocale()
  return (
    <div
      role="group"
      aria-label={language === 'en' ? 'Language' : 'Язык'}
      className="inline-flex shrink-0 rounded-lg border border-border-default bg-surface-primary p-0.5"
    >
      {(['ru', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={code === 'en' ? 'English' : 'Русский'}
          aria-pressed={language === code}
          onClick={() => setLanguage(code)}
          className="min-h-7 min-w-8 rounded-md text-[11px] font-semibold text-text-muted hover:text-text-primary aria-pressed:bg-accent/10 aria-pressed:text-accent sm:min-w-9"
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
