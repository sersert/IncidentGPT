import { useLocale } from '@/i18n/LocaleProvider'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from './ThemeProvider'

export function ThemeToggle() {
  const { t } = useLocale()
  const { theme, setTheme } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? t('Включить светлую тему') : t('Включить тёмную тему')
  const Icon = dark ? Moon : Sun
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={dark}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="flex min-h-10 shrink-0 items-center gap-2 rounded-md px-3 text-xs text-text-secondary hover:bg-surface-tertiary hover:text-text-primary"
    >
      <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
      <span className="hidden md:inline">{dark ? t('Тёмная') : t('Светлая')}</span>
    </button>
  )
}
