import { useLocale } from '@/i18n/LocaleProvider'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { get, put } from '@/api/client'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
type Lifecycle = {revision: number; first_known_symptom?: string; alert_received_at?: string; acknowledged_at?: string; analysis_started_at?: string; analysis_completed_at?: string; verified_recovery_at?: string; administratively_closed_at?: string; recovery_actor?: string}
export function IncidentLifecycle({incidentId}: {incidentId: string}) {
 const { t, formatDate } = useLocale()
 const [at, setAt] = useState('');const [evidence, setEvidence] = useState('');const qc = useQueryClient()
 const path = `/incidents/${encodeURIComponent(incidentId)}`
 const life = useQuery({queryKey: ['lifecycle', incidentId], queryFn: () => get<Lifecycle>(`${path}/lifecycle`), refetchInterval: 5000, retry: false})
 const analyses = useQuery({queryKey: ['lifecycle-evidence', incidentId], queryFn: () => get<{items: {input_evidence_ids: string[] | null}[]}>(`${path}/analyses`), retry: false})
 const ids = [...new Set(analyses.data?.items.flatMap(a => a.input_evidence_ids || []) || [])]
 const verify = useMutation({mutationFn: () => put(`${path}/lifecycle`, {revision: life.data!.revision, verified_recovery_at: new Date(at).toISOString(), evidence_ids: [evidence]}), onSuccess: () => qc.invalidateQueries({queryKey: ['lifecycle', incidentId]})})
 return <Card className="mt-3.5" title={t('События жизненного цикла')}>
 {life.isPending ? <p>{t('Загрузка событий…')}</p> : life.isError ? <p role="alert">{t('События недоступны или доступ запрещён.')}</p> : <dl className="space-y-1 text-xs">{([[t('Первый известный симптом'), 'first_known_symptom'], [t('Получение алерта'), 'alert_received_at'], [t('Принят в работу'), 'acknowledged_at'], [t('Начало AI-анализа'), 'analysis_started_at'], [t('Конец AI-анализа'), 'analysis_completed_at'], [t('Проверенное восстановление'), 'verified_recovery_at'], [t('Административное закрытие'), 'administratively_closed_at']] as const).map(([label, key]) => <div key={key} className="flex justify-between gap-2"><dt>{label}</dt><dd>{life.data?.[key] ? formatDate(life.data[key]!) : t('неизвестно')}</dd></div>)}</dl>}
 <p className="mt-3 text-xs text-text-muted">{t('Resolved от источника — сигнал, а не доказательство восстановления. Подтвердите время по проверенным evidence; действие записывает ваше имя и время ввода.')}</p>
 <input type="datetime-local" aria-label={t('Проверенное время восстановления')} className="mt-2 bg-surface-tertiary p-2 text-xs" value={at} onChange={e => setAt(e.target.value)}/><select aria-label={t('Evidence восстановления')} className="mt-2 max-w-full bg-surface-tertiary p-2 text-xs" value={evidence} onChange={e => setEvidence(e.target.value)}><option value="">{t('Выберите evidence успешной проверки')}</option>{ids.map(id => <option key={id} value={id}>{id}</option>)}</select>
 <Button className="mt-2" size="sm" disabled={!life.data || !at || !evidence || verify.isPending} onClick={() => verify.mutate()}>{t('Подтвердить восстановление')}</Button>
 {verify.isError && <p role="alert" className="mt-2 text-xs">{verify.error.message}</p>}{analyses.isError && <p className="text-xs">{t('Evidence недоступно.')}</p>}
 </Card>
}
