import { nextFreePriority, ruleSchema, ruleValueFromForm } from './ruleSchemas'

const base = {
  name: 'Rent',
  priority: '1',
  destinationType: 'wallet' as const,
  destinationId: 'w1',
  method: 'fixed' as const,
  value: '30,000',
}

describe('ruleSchema', () => {
  it('converts naira text to kobo and rejects amounts under ₦1', () => {
    expect(ruleSchema.safeParse(base).success).toBe(true)
    expect(ruleValueFromForm(base)).toBe(3_000_000)
    const tooSmall = ruleSchema.safeParse({ ...base, value: '0.50' })
    expect(tooSmall.success).toBe(false)
    expect(ruleSchema.safeParse({ ...base, value: '0' }).error?.issues[0]?.message).toBe(
      'Enter an amount greater than ₦0',
    )
  })

  it('accepts percentages with up to 2 decimals between 0.01 and 100', () => {
    const pct = { ...base, method: 'percentage' as const }
    expect(ruleSchema.safeParse({ ...pct, value: '12.5' }).success).toBe(true)
    expect(ruleValueFromForm({ method: 'percentage', value: '12.5' })).toBe(12.5)
    expect(ruleSchema.safeParse({ ...pct, value: '100' }).success).toBe(true)
    expect(ruleSchema.safeParse({ ...pct, value: '12.555' }).error?.issues[0]?.message).toBe(
      'Use at most 2 decimal places',
    )
    expect(ruleSchema.safeParse({ ...pct, value: '100.01' }).error?.issues[0]?.message).toMatch(
      /between 0.01 and 100/,
    )
    expect(ruleSchema.safeParse({ ...pct, value: '0' }).success).toBe(false)
    expect(ruleSchema.safeParse({ ...pct, value: '' }).success).toBe(false)
  })

  it('requires a name under 80 characters, a destination and a priority from 1 to 100', () => {
    expect(ruleSchema.safeParse({ ...base, name: ' ' }).success).toBe(false)
    expect(ruleSchema.safeParse({ ...base, name: 'x'.repeat(81) }).success).toBe(false)
    expect(ruleSchema.safeParse({ ...base, destinationId: '' }).success).toBe(false)
    expect(ruleSchema.safeParse({ ...base, priority: '0' }).success).toBe(false)
    expect(ruleSchema.safeParse({ ...base, priority: '101' }).success).toBe(false)
    expect(ruleSchema.safeParse({ ...base, priority: '100' }).success).toBe(true)
  })
})

describe('nextFreePriority', () => {
  it('picks the lowest unused priority so new rules never duplicate one', () => {
    expect(nextFreePriority([])).toBe(1)
    expect(nextFreePriority([1, 2, 3])).toBe(4)
    expect(nextFreePriority([1, 3])).toBe(2)
    expect(nextFreePriority(Array.from({ length: 100 }, (_, i) => i + 1))).toBe(100)
  })
})
