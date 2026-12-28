import { useLocale } from '@/i18n/LocaleProvider'
import { BrandMark } from './BrandMark'
import { NavLink } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  LayoutDashboard,
  BarChart3,
  TrendingUp,
  Plug,
  Activity,
  Settings,
  BookOpen,
  FlaskConical,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface Item {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  count?: number
}
interface SidebarProps {
  activeIncidents?: number
  warnings?: number
  mobile?: boolean
  onNavigate?: () => void
}

export function Sidebar({ activeIncidents, warnings, mobile = false, onNavigate }: SidebarProps) {
  const { t } = useLocale()
  const groups: { title: string; items: Item[] }[] = [
    {
      title: t('Мониторинг'),
      items: [
        { to: '/', label: t('Обзор'), icon: LayoutDashboard, end: true },
        { to: '/incidents', label: t('Инциденты'), icon: AlertTriangle, count: activeIncidents },
        { to: '/alerts', label: t('Алерты'), icon: Bell },
        { to: '/analytics', label: t('Аналитика'), icon: BarChart3 },
        { to: '/predictions', label: t('Прогнозы'), icon: TrendingUp, count: warnings },
      ],
    },
    {
      title: t('Настройки'),
      items: [
        { to: '/operations', label: t('Состояние системы'), icon: Activity },
        { to: '/settings/integrations', label: t('Интеграции'), icon: Plug },
        { to: '/settings/llm', label: t('Модель'), icon: Settings },
        { to: '/evaluation', label: t('Тестирование моделей'), icon: FlaskConical },
      ],
    },
  ]
  return (
    <aside
      className={
        mobile
          ? 'flex min-h-full flex-col bg-surface-secondary p-5'
          : 'sticky top-0 hidden h-dvh w-[220px] shrink-0 flex-col border-r border-border-default bg-surface-secondary px-4 py-5 lg:flex'
      }
    >
      <NavLink
        to="/"
        onClick={onNavigate}
        className="mb-10 flex items-center gap-2.5 px-2 text-[19px] font-semibold tracking-[-.04em]"
      >
        <BrandMark size={26} />
        IncidentGPT
      </NavLink>
      <nav aria-label={t('Основная навигация')} className="min-h-0 space-y-8 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-medium text-text-muted">{group.title}</p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex min-h-10 items-center gap-3 rounded-md px-3 text-[13px] transition-colors ${isActive ? 'bg-surface-tertiary font-semibold text-text-primary' : 'text-text-secondary hover:bg-surface-primary hover:text-text-primary'}`
                  }
                >
                  <item.icon size={16} strokeWidth={1.6} aria-hidden="true" />
                  {item.label}
                  {item.count != null && item.count > 0 && (
                    <span className="tnum ml-auto text-[11px] font-medium text-text-muted">{item.count}</span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <NavLink
        to="/help"
        onClick={onNavigate}
        className={({ isActive }) =>
          `mt-auto flex min-h-11 items-center gap-3 rounded-md px-3 text-[13px] ${isActive ? 'bg-surface-tertiary font-medium text-text-primary' : 'text-text-secondary hover:bg-surface-primary'}`
        }
      >
        <BookOpen size={16} strokeWidth={1.6} />
        {t('Руководство')}
      </NavLink>
    </aside>
  )
}
