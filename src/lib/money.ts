/**
 * All money is an integer number of kobo (₦1 = 100 kobo). `Kobo` is a branded number so that
 * raw arithmetic (`a + b` yields `number`, not `Kobo`) has to go through these helpers, which
 * keep results integral. Formatting to ₦ happens only at render time, via this module.
 */
export type Kobo = number & { readonly __brand: 'Kobo' }

export const KOBO_PER_NAIRA = 100

export function isKobo(value: unknown): value is Kobo {
  return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value)
}

/** Brand an integer as kobo. Throws on non-integers so float bugs fail loudly, not silently. */
export function kobo(value: number): Kobo {
  if (!isKobo(value)) throw new RangeError(`Not an integer kobo amount: ${String(value)}`)
  return value
}

export const ZERO_KOBO = 0 as Kobo

export function addKobo(a: Kobo, b: Kobo): Kobo {
  return kobo(a + b)
}

export function subKobo(a: Kobo, b: Kobo): Kobo {
  return kobo(a - b)
}

export function sumKobo(values: readonly Kobo[]): Kobo {
  return values.reduce<Kobo>((acc, v) => addKobo(acc, v), ZERO_KOBO)
}

export function minKobo(a: Kobo, b: Kobo): Kobo {
  return a < b ? a : b
}

export function maxKobo(a: Kobo, b: Kobo): Kobo {
  return a > b ? a : b
}

/**
 * `percent` of an amount, where percent has at most 2 decimals (e.g. 12.5). Computed in
 * integer basis points so there is no float arithmetic; fractional kobo are rounded DOWN, which
 * is what the API does (verified on the sandbox 2026-12-11: 33.33% of 100,000,003 kobo →
 * 33,330,000; see docs/api-notes.md).
 */
export function percentOfKobo(amount: Kobo, percent: number): Kobo {
  if (!Number.isFinite(percent) || percent < 0) throw new RangeError(`Invalid percent: ${percent}`)
  const basisPoints = Math.round(percent * 100)
  return kobo(Math.floor((amount * basisPoints) / 10_000))
}

/** What share (0–100, 2 decimals) `part` is of `whole`; 0 when whole is 0. */
export function percentageOf(part: Kobo, whole: Kobo): number {
  if (whole === 0) return 0
  return Math.round((part / whole) * 10_000) / 100
}

/**
 * Parse user input in naira ("850,000", "1500.5", "₦ 2,000.00") into kobo.
 * Returns null for anything that is not a non-negative amount with at most 2 decimals.
 * Parsing is done on the string, never via floating point.
 */
export function parseNaira(input: string | number): Kobo | null {
  const raw = String(input).replace(/[₦\s,]/g, '')
  if (!/^\d*(\.\d{0,2})?$/.test(raw) || raw === '' || raw === '.') return null
  const [whole = '0', fraction = ''] = raw.split('.')
  const wholeKobo = Number(whole || '0') * KOBO_PER_NAIRA
  const fractionKobo = Number((fraction + '00').slice(0, 2))
  if (!Number.isSafeInteger(wholeKobo + fractionKobo)) return null
  return kobo(wholeKobo + fractionKobo)
}

const nairaFormatter = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 })
const nairaWithKoboFormatter = new Intl.NumberFormat('en-NG', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export interface FormatNairaOptions {
  /** Always show kobo (".00"). Default: only when the amount has non-zero kobo. */
  showKobo?: boolean | 'auto'
  /** Prefix "+" / "−" by sign. */
  signed?: boolean
}

/** ₦850,000 / ₦1,234.56 / −₦5,000. Input is kobo. */
export function formatNaira(
  amount: Kobo,
  { showKobo = 'auto', signed = false }: FormatNairaOptions = {},
): string {
  const abs = Math.abs(amount)
  const naira = abs / KOBO_PER_NAIRA
  const hasKobo = abs % KOBO_PER_NAIRA !== 0
  const body =
    showKobo === true || (showKobo === 'auto' && hasKobo)
      ? nairaWithKoboFormatter.format(naira)
      : nairaFormatter.format(Math.trunc(naira))
  const sign = amount < 0 ? '−' : signed && amount > 0 ? '+' : ''
  return `${sign}₦${body}`
}

/** Short axis / badge form: ₦65k, ₦1.2m, ₦850. */
export function formatNairaCompact(amount: Kobo): string {
  const naira = Math.abs(amount) / KOBO_PER_NAIRA
  const sign = amount < 0 ? '−' : ''
  if (naira >= 1_000_000) return `${sign}₦${trimZero((naira / 1_000_000).toFixed(1))}m`
  if (naira >= 1_000) return `${sign}₦${trimZero((naira / 1_000).toFixed(1))}k`
  return `${sign}₦${nairaFormatter.format(Math.trunc(naira))}`
}

function trimZero(s: string) {
  return s.replace(/\.0$/, '')
}

/** Naira string for editing an existing amount in a form ("850000" or "1500.50"). */
export function toNairaInputValue(amount: Kobo | null | undefined): string {
  if (amount === null || amount === undefined) return ''
  const whole = Math.trunc(amount / KOBO_PER_NAIRA)
  const fraction = Math.abs(amount % KOBO_PER_NAIRA)
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, '0')}`
}
