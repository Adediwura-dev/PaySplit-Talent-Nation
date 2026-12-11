const LAGOS = 'Africa/Lagos'
/** Date wording follows the design frames ("Nov 21, 2025"); money stays en-NG. */
const DATE_LOCALE = 'en-US'

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}

/** "Nov 21, 2025" */
export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: LAGOS,
  }).format(toDate(value))
}

/** "Nov 21, 2025 · 09:41" */
export function formatDateTime(value: string | Date): string {
  const d = toDate(value)
  const date = formatDate(d)
  const time = new Intl.DateTimeFormat(DATE_LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: LAGOS,
  }).format(d)
  return `${date} · ${time}`
}

/** "Oct 25, 2026 at 09:00 AM" (receipt frame) */
export function formatTimestamp(value: string | Date): string {
  const d = toDate(value)
  const time = new Intl.DateTimeFormat(DATE_LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: LAGOS,
  }).format(d)
  return `${formatDate(d)} at ${time}`
}

/** "Saturday, December 25th, 2025" */
export function formatLongDate(value: string | Date): string {
  const d = toDate(value)
  const weekday = new Intl.DateTimeFormat(DATE_LOCALE, { weekday: 'long', timeZone: LAGOS }).format(
    d,
  )
  const month = new Intl.DateTimeFormat(DATE_LOCALE, { month: 'long', timeZone: LAGOS }).format(d)
  const day = Number(
    new Intl.DateTimeFormat(DATE_LOCALE, { day: 'numeric', timeZone: LAGOS }).format(d),
  )
  const year = new Intl.DateTimeFormat(DATE_LOCALE, { year: 'numeric', timeZone: LAGOS }).format(d)
  return `${weekday}, ${month} ${ordinal(day)}, ${year}`
}

export function ordinal(n: number): string {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'
  return `${n}${suffix}`
}

/**
 * "Just now", "5 min ago", "3 hours ago", "Yesterday", "4 days ago"; older than a week falls
 * back to the full date. Pair it with <time dateTime> so the exact moment stays available.
 */
export function formatRelativeTime(value: string | Date, now: Date = new Date()): string {
  const diffMs = now.getTime() - toDate(value).getTime()
  const minutes = Math.round(diffMs / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return formatDate(value)
}

/** "2026-12" -> "Dec 26"; "2026-12-05" -> "Dec 5" */
export function formatPeriod(period: string): string {
  const [y, m, d] = period.split('-').map(Number)
  if (!y || !m) return period
  const date = new Date(Date.UTC(y, m - 1, d ?? 1))
  if (d)
    return new Intl.DateTimeFormat(DATE_LOCALE, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(date)
  const month = new Intl.DateTimeFormat(DATE_LOCALE, { month: 'short', timeZone: 'UTC' }).format(
    date,
  )
  return `${month} ${String(y).slice(-2)}`
}

/** "2026-12-05" from a Date, in Lagos time. */
export function toIsoDate(value: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: LAGOS,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value)
  return parts
}

export function greetingFor(date: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat(DATE_LOCALE, {
      hour: 'numeric',
      hour12: false,
      timeZone: LAGOS,
    }).format(date),
  )
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}

/** 12.5 -> "12.5%", 20 -> "20%" */
export function formatPercent(value: number | null | undefined, { signed = false } = {}): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–'
  const rounded = Math.round(value * 100) / 100
  const sign = rounded > 0 && signed ? '+' : ''
  return `${sign}${rounded}%`
}

/** Mask everything but the last 4 characters: "*****4732". */
export function maskAccountNumber(value: string | null | undefined, visible = 4): string {
  if (!value) return ''
  const tail = value.slice(-visible)
  return `${'*'.repeat(Math.max(0, value.length - visible))}${tail}`
}
