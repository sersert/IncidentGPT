import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime.js'
import 'dayjs/locale/ru.js'
import type { Language } from '@/i18n/LocaleProvider'

dayjs.extend(relativeTime)

export function timeAgo(date: string, language: Language): string {
  return dayjs(date).locale(language).fromNow()
}

export function formatDate(date: string, language: Language): string {
  return dayjs(date).locale(language).format('D MMM YYYY, HH:mm')
}

export function formatTime(date: string): string {
  return dayjs(date).format('HH:mm')
}

export function formatDuration(seconds: number, language: Language): string {
  const [sec, min, hr, day] = language === 'en' ? ['s', 'min', 'h', 'd'] : ['с', 'мин', 'ч', 'д']
  if (seconds < 60) return `${Math.round(seconds)} ${sec}`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} ${min}`
  if (seconds < 86400) {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    return m > 0 ? `${h} ${hr} ${m} ${min}` : `${h} ${hr}`
  }
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  return h > 0 ? `${d} ${day} ${h} ${hr}` : `${d} ${day}`
}
