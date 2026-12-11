import {
  formatDate,
  formatDateTime,
  formatLongDate,
  formatPercent,
  formatRelativeTime,
  formatPeriod,
  greetingFor,
  maskAccountNumber,
  ordinal,
} from './format'

describe('format helpers', () => {
  it('ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '31st',
    ])
  })
  it('dates in Lagos time, design wording', () => {
    expect(formatDate('2026-12-28')).toBe('Dec 28, 2026')
    expect(formatDateTime('2026-12-11T23:30:00Z')).toBe('Dec 12, 2026 · 00:30')
    expect(formatLongDate('2025-12-25T12:00:00Z')).toBe('Thursday, December 25th, 2025')
  })
  it('chart period labels', () => {
    expect(formatPeriod('2026-12')).toBe('Dec 26')
    expect(formatPeriod('2026-12-05')).toBe('Dec 5')
  })
  it('greeting by Lagos hour', () => {
    expect(greetingFor(new Date('2026-12-11T06:00:00Z'))).toBe('Good Morning') // 07:00 Lagos
    expect(greetingFor(new Date('2026-12-11T13:00:00Z'))).toBe('Good Afternoon')
    expect(greetingFor(new Date('2026-12-11T18:00:00Z'))).toBe('Good Evening')
  })
  it('percent and masking', () => {
    expect(formatPercent(12.5)).toBe('12.5%')
    expect(formatPercent(18, { signed: true })).toBe('+18%')
    expect(formatPercent(null)).toBe('–')
    expect(maskAccountNumber('0123456789')).toBe('******6789')
    expect(maskAccountNumber(null)).toBe('')
  })
})

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-11T12:00:00.000Z')
  it('reads naturally up to a week, then shows the date', () => {
    expect(formatRelativeTime('2026-12-11T11:59:40.000Z', now)).toBe('Just now')
    expect(formatRelativeTime('2026-12-11T11:55:00.000Z', now)).toBe('5 min ago')
    expect(formatRelativeTime('2026-12-11T09:00:00.000Z', now)).toBe('3 hours ago')
    expect(formatRelativeTime('2026-12-11T11:00:00.000Z', now)).toBe('1 hour ago')
    expect(formatRelativeTime('2026-12-10T12:00:00.000Z', now)).toBe('Yesterday')
    expect(formatRelativeTime('2026-12-07T12:00:00.000Z', now)).toBe('4 days ago')
    expect(formatRelativeTime('2026-11-20T12:00:00.000Z', now)).toBe('Nov 20, 2026')
  })
})
