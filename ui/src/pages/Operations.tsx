import { useLocale } from '@/i18n/LocaleProvider'
import type { Message } from '@/i18n/en'
import { useEffect } from 'react'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ApiError, post, put } from '@/api/client'
import { useOperations } from '@/hooks/useOperations'
import type { AIControl, ComponentStatus } from '@/hooks/useOperations'

const labels: Record<string, Message> = { healthy: 'Доступен', unhealthy: 'Ошибка', unknown: 'Не проверен', not_configured: 'Не настроен', disabled: 'Выключен' }
const colors: Record<string, string> = { healthy: 'bg-status-resolved', unhealthy: 'bg-severity-critical', unknown: 'bg-text-muted', not_configured: 'bg-text-muted', disabled: 'bg-text-muted' }
function ComponentLamp({ component, failed }: { component: ComponentStatus; failed: boolean }) {
  const { t, formatDate, apiLabel } = useLocale()
  const age = Date.now() - Date.parse(component.checked_at)
  const stale = !Number.isFinite(age) || age < -60_000 || age > (component.id === 'model' ? 300_000 : 90_000)
  const state = failed || stale ? 'unknown' : component.status
  return <article className="min-w-0 rounded-lg border border-border-default bg-surface-secondary p-4">
    <h2 className="break-words text-sm font-semibold">{apiLabel(component.name)}</h2>
    <p className="mt-2 flex items-center gap-2 text-xs"><span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${colors[state] ?? colors.unknown}`} />{t(labels[state] ?? labels.unknown)}</p>
    <p className="mt-2 break-words text-xs text-text-secondary">{failed ? t('Не удалось обновить состояние; прошлый результат не подтверждает доступность.') : stale ? t('Результат устарел; доступность неизвестна.') : apiLabel(component.detail)}</p>
    <p className="mt-2 break-words text-[11px] text-text-muted">{component.checked_at && !component.checked_at.startsWith('0001') ? formatDate(component.checked_at) : t('Проверки ещё не было')}{component.latency_ms > 0 ? ' ' + t('· {0} мс', component.latency_ms) : ''}</p>
  </article>
}
const actionStyle = 'rounded-md border border-border-default px-3 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed'
export function Operations() {
  const { t } = useLocale()
  const query = useOperations()
  const qc = useQueryClient()
  useEffect(() => {
    document.title = `${t('Состояние системы')} · IncidentGPT`
  }, [t])
  const header = (
    <header className="flex items-center justify-between gap-3">
      <Link to="/" className="text-xs text-accent underline">← IncidentGPT</Link>
      <LanguageSwitcher />
    </header>
  )
  const control = query.data?.control
  const change = useMutation({ mutationFn: () => put<AIControl>('/operations/ai-control', { enabled: !control!.enabled, revision: control!.revision }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['operations'] }); qc.invalidateQueries({ queryKey: ['ai-control'] }) }, onError: () => qc.invalidateQueries({ queryKey: ['operations'] }) })
  const probe = useMutation({ mutationFn: () => post<{ success: boolean; latency_ms: number }>('/operations/model-probe', {}), onSuccess: () => { qc.invalidateQueries({ queryKey: ['operations'] }) } })
  if (!query.data) return <main className="mx-auto max-w-[1320px] space-y-4 p-4 sm:p-8">{header}<h1 className="text-2xl font-semibold">{t('Состояние системы')}</h1>{query.isPending ? <p>{t('Проверяем компоненты…')}</p> : <p role="alert">{query.error instanceof ApiError && query.error.status === 404 ? t('Мониторинг ещё не включён администратором.') : t('Состояние недоступно. Проверьте доступ и повторите запрос.')}</p>}<button className={actionStyle} onClick={() => query.refetch()}>{t('Обновить')}</button></main>
  const managed = query.data.worker?.managed === true
  const canChange = !query.isError && query.data.control_available && control && (control.enabled || managed)
  const applied = managed && control && query.data.worker?.control_known && query.data.worker?.control?.revision === control.revision && query.data.worker?.control?.enabled === control.enabled
  return <main className="mx-auto max-w-[1320px] min-w-0 space-y-5 p-4 sm:p-8">
    {header}
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="break-words text-2xl font-semibold">{t('Состояние системы')}</h1><p className="mt-2 text-xs text-text-muted">{t('Автообновление без генерации текста моделью. Цвет дополняется подписью.')}</p></div><button className={actionStyle} disabled={query.isFetching} onClick={() => query.refetch()}>{t('Обновить')}</button></div>
    {query.isError && <p role="alert" className="text-sm text-severity-critical">{t('Обновление не удалось. Доступность компонентов неизвестна.')}</p>}
    <section aria-label={t('Управление AI')} className="rounded-lg border border-border-default bg-surface-secondary p-4">
      <h2 className="text-base font-semibold">{t('AI-анализ')}</h2>
      <p className="mt-2 text-sm">{query.isError || !query.data.control_available ? t('Управление недоступно: нет подтверждённого хранилища.') : control?.enabled ? t('Новые обращения к модели разрешены.') : t('Запрошена пауза обращений к модели.')}</p>
      {!query.isError && control && <p className="mt-2 text-xs text-text-muted">{applied ? t('Опрошенный worker подтвердил состояние.') : t('Ожидаем подтверждение worker; применение состояния пока не подтверждено.')} {t('Активных запросов на опрошенном worker:')} {query.data.worker?.active_provider_requests ?? t('неизвестно')}.</p>}
      <p className="mt-2 text-xs text-text-secondary">{t('Алерты, инциденты и обычные уведомления продолжают поступать. Уже принятый провайдером запрос может потратить токены. Очередь durable-анализов продолжит работу после включения.')}</p>
      <div className="mt-4 flex flex-wrap gap-2"><button className={actionStyle} disabled={!canChange || change.isPending} onClick={() => change.mutate()}>{change.isPending ? t('Сохраняем…') : control?.enabled ? t('Выключить AI') : t('Включить AI')}</button><button className={actionStyle} disabled={!canChange || !managed || !control?.enabled || probe.isPending || change.isPending} onClick={() => probe.mutate()}>{probe.isPending ? t('Проверяем…') : t('Проверить модель · до 8 токенов')}</button></div>
      <p className="mt-2 text-[11px] text-text-muted">{t('Ручная проверка вызывает провайдера и может быть платной; не чаще одного раза в минуту. Лимит 8 токенов относится к ответу, входной текст оплачивается отдельно.')}</p>
      {change.isError && <p role="alert" className="mt-3 text-xs text-severity-critical">{t('Изменение не сохранено. Обновите состояние и повторите.')}</p>}
      {probe.isError && <p role="alert" className="mt-3 text-xs text-severity-critical">{t('Проверка не удалась или временно ограничена. Автоматического платного повтора нет.')}</p>}
      {probe.data && <p role="status" className="mt-3 text-xs">{probe.data.success ? t('Модель ответила за {0} мс', probe.data.latency_ms) : t('Проверка модели не удалась')}</p>}
    </section>
    <section aria-label={t('Доступность компонентов')} className="grid min-w-0 gap-3 lg:grid-cols-2 xl:grid-cols-3">{query.data.components.map(component => <ComponentLamp key={component.id} component={component} failed={query.isError} />)}</section>
    <Link className="inline-block text-xs text-accent underline" to="/incidents">{t('К инцидентам')}</Link>
  </main>
}
