import {
  addKobo,
  formatNaira,
  formatNairaCompact,
  kobo,
  parseNaira,
  percentOfKobo,
  percentageOf,
  subKobo,
  sumKobo,
  toNairaInputValue,
  ZERO_KOBO,
} from './money'

describe('kobo arithmetic', () => {
  it('only accepts integers', () => {
    expect(kobo(100)).toBe(100)
    expect(() => kobo(1.5)).toThrow(RangeError)
    expect(() => kobo(Number.NaN)).toThrow(RangeError)
  })
  it('adds, subtracts and sums without float drift', () => {
    expect(addKobo(kobo(10), kobo(20))).toBe(30)
    expect(subKobo(kobo(10), kobo(20))).toBe(-10)
    expect(sumKobo([kobo(1), kobo(2), kobo(3)])).toBe(6)
    expect(sumKobo([])).toBe(ZERO_KOBO)
  })
  it('takes percentages in basis points and rounds fractional kobo down', () => {
    expect(percentOfKobo(kobo(85_000_000), 20)).toBe(17_000_000)
    expect(percentOfKobo(kobo(85_000_000), 12.5)).toBe(10_625_000)
    expect(percentOfKobo(kobo(1_001), 33.33)).toBe(333) // 333.63 -> 333
    expect(percentOfKobo(kobo(1), 0.01)).toBe(0)
    expect(percentOfKobo(kobo(100), 100)).toBe(100)
    expect(() => percentOfKobo(kobo(1), -1)).toThrow(RangeError)
  })
  it('computes a share with two decimals', () => {
    expect(percentageOf(kobo(17_000_000), kobo(85_000_000))).toBe(20)
    expect(percentageOf(kobo(1), kobo(3))).toBe(33.33)
    expect(percentageOf(kobo(5), ZERO_KOBO)).toBe(0)
  })
})

describe('parseNaira', () => {
  it('parses naira strings into integer kobo without floats', () => {
    expect(parseNaira('850,000')).toBe(85_000_000)
    expect(parseNaira('₦ 1,500.5')).toBe(150_050)
    expect(parseNaira('0.1')).toBe(10)
    expect(parseNaira('0.07')).toBe(7)
    expect(parseNaira('19.99')).toBe(1_999)
    expect(parseNaira(12)).toBe(1_200)
  })
  it('rejects invalid or over-precise input', () => {
    expect(parseNaira('')).toBeNull()
    expect(parseNaira('abc')).toBeNull()
    expect(parseNaira('-5')).toBeNull()
    expect(parseNaira('1.234')).toBeNull()
    expect(parseNaira('.')).toBeNull()
  })
})

describe('formatting', () => {
  it('formats naira at render time only, with kobo only when present', () => {
    expect(formatNaira(kobo(85_000_000))).toBe('₦850,000')
    expect(formatNaira(kobo(123_456))).toBe('₦1,234.56')
    expect(formatNaira(kobo(85_000_000), { showKobo: true })).toBe('₦850,000.00')
    expect(formatNaira(kobo(-500_000))).toBe('−₦5,000')
    expect(formatNaira(kobo(500_000), { signed: true })).toBe('+₦5,000')
    expect(formatNaira(ZERO_KOBO, { signed: true })).toBe('₦0')
  })
  it('formats compact axis labels', () => {
    expect(formatNairaCompact(kobo(6_500_000))).toBe('₦65k')
    expect(formatNairaCompact(kobo(161_000_000))).toBe('₦1.6m')
    expect(formatNairaCompact(kobo(85_000))).toBe('₦850')
    expect(formatNairaCompact(kobo(-2_500_000))).toBe('−₦25k')
  })
  it('round-trips form values', () => {
    expect(toNairaInputValue(kobo(85_000_000))).toBe('850000')
    expect(toNairaInputValue(kobo(150_050))).toBe('1500.50')
    expect(toNairaInputValue(null)).toBe('')
    expect(parseNaira(toNairaInputValue(kobo(1_999)))).toBe(1_999)
  })
})
