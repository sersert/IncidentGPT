import type { Language } from '@/i18n/LocaleProvider'

/**
 * Русское склонение по числу: 1 алерт, 2 алерта, 5 алертов.
 * Без него интерфейс пишет «3 алертов», и это сразу видно.
 */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

/** Число вместе со склонённым словом: «3 алерта». */
export function count(n: number, one: string, few: string, many: string): string {
  return `${n} ${plural(n, one, few, many)}`
}

export const words = {
  alert: ['алерт', 'алерта', 'алертов', 'alert', 'alerts'],
  linkedAlert: ['связанный алерт', 'связанных алерта', 'связанных алертов', 'linked alert', 'linked alerts'],
  incident: ['инцидент', 'инцидента', 'инцидентов', 'incident', 'incidents'],
  resource: ['ресурс', 'ресурса', 'ресурсов', 'resource', 'resources'],
  critical: ['критический', 'критических', 'критических', 'critical', 'critical'],
  active: ['активный', 'активных', 'активных', 'active', 'active'],
  analysis: ['разбор', 'разбора', 'разборов', 'analysis', 'analyses'],
} as const

export function countOf(n: number, w: typeof words[keyof typeof words], language: Language): string {
  return language === 'en' ? `${n} ${n === 1 ? w[3] : w[4]}` : count(n, w[0], w[1], w[2])
}
