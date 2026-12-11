/**
 * Each case replays a sandbox experiment from 2026-12-11 (docs/api-notes.md, "Split rules and
 * runs") with the real numbers the API returned, so the preview can never drift from the backend.
 */
import { kobo } from './money'
import {
  allocationRoom,
  orderRules,
  planAllocation,
  previewRun,
  ruleValueError,
  type SplitRuleInput,
} from './split'

const SALARY = kobo(100_000_000) // ₦1,000,000 set in /setup/income

function rule(partial: Partial<SplitRuleInput> & Pick<SplitRuleInput, 'method' | 'value'>) {
  return {
    id: partial.id ?? `${partial.method}-${partial.value}-${partial.priority ?? 10}`,
    name: partial.name ?? 'rule',
    priority: partial.priority ?? 10,
    status: partial.status ?? 'active',
    createdAt: partial.createdAt ?? '2026-12-11T19:00:00.000Z',
    ...partial,
  } satisfies SplitRuleInput
}

describe('previewRun (POST /split-runs)', () => {
  it('Q1: a percentage rule takes its share of the balance, not of the expected salary', () => {
    // split-runs.run-now.percentage-base.json: salary ₦1,000,000, balance ₦850,000, one 10% rule
    const run = previewRun([rule({ method: 'percentage', value: 10 })], kobo(85_000_000))
    expect(run.lines[0]?.amount).toBe(8_500_000)
    expect(run.allocated).toBe(8_500_000)
    expect(run.remainder).toBe(76_500_000)
    expect(run.status).toBe('completed')
  })

  it('Q2: percentages apply to the base amount, not to what is left after a fixed rule', () => {
    // split-runs.run-now.running-balance.json
    const run = previewRun(
      [
        rule({ name: 'fixed 200k', method: 'fixed', value: 20_000_000, priority: 1 }),
        rule({ name: '10% #1', method: 'percentage', value: 10, priority: 2 }),
        rule({ name: '10% #2', method: 'percentage', value: 10, priority: 3 }),
      ],
      kobo(85_000_000),
    )
    expect(run.lines.map((l) => [l.rule.name, l.amount])).toEqual([
      ['fixed 200k', 20_000_000],
      ['10% #1', 8_500_000],
      ['10% #2', 8_500_000],
    ])
    expect(run.allocated).toBe(37_000_000)
    expect(run.remainder).toBe(48_000_000)
  })

  it('Q3: fractional kobo are rounded down and the leftover kobo stay in the salary account', () => {
    // split-runs.run-now.rounding.json: base 100,000,003 kobo
    const run = previewRun(
      [
        rule({ method: 'percentage', value: 33.33, priority: 2 }), // 33,330,000.9999
        rule({ method: 'percentage', value: 12.5, priority: 3 }), // 12,500,000.375
      ],
      kobo(100_000_003),
    )
    expect(run.lines.map((l) => l.amount)).toEqual([33_330_000, 12_500_000])
    expect(run.remainder).toBe(54_170_003)
  })

  it('Q5/Q7: a rule that does not fit is skipped whole, later rules still run, paused rules are ignored', () => {
    // split-runs.run-now.skipped.json: base 54,170,003
    const rules = [
      rule({ name: 'fixed 600k', method: 'fixed', value: 60_000_000, priority: 1 }),
      rule({ name: '33.33%', method: 'percentage', value: 33.33, priority: 2 }), // 18,054,861.9999
      rule({ name: '5%', method: 'percentage', value: 5, priority: 3 }), // 2,708,500.15
      rule({ name: 'paused 1%', method: 'percentage', value: 1, priority: 3, status: 'paused' }),
    ]
    const run = previewRun(rules, kobo(54_170_003))
    expect(run.status).toBe('partial')
    expect(run.skipped.map((l) => [l.rule.name, l.amount, l.skipped])).toEqual([
      ['fixed 600k', 60_000_000, 'insufficient_funds'],
    ])
    expect(run.lines.filter((l) => !l.skipped).map((l) => [l.rule.name, l.amount])).toEqual([
      ['33.33%', 18_054_861],
      ['5%', 2_708_500],
    ])
    expect(run.allocated).toBe(20_763_361)
    expect(run.remainder).toBe(33_406_642)

    // Q9: running again splits the remainder again (split-runs.run-now.second.json)
    const again = previewRun(rules, run.remainder)
    expect(again.lines.filter((l) => !l.skipped).map((l) => l.amount)).toEqual([
      11_134_433, 1_670_332,
    ])
    expect(again.allocated).toBe(12_804_765)
    expect(again.remainder).toBe(20_601_877)
  })

  it('Q5: a percentage rule can be skipped after a fixed rule ate the balance; priority order holds', () => {
    // split-runs.run-now.percentage-skipped.json: base 20,601,877
    const run = previewRun(
      [
        rule({ name: 'fixed 150k', method: 'fixed', value: 15_000_000, priority: 1 }),
        rule({ name: '40%', method: 'percentage', value: 40, priority: 2 }), // 8,240,750.8 > 5,601,877 left
        rule({ name: '5%', method: 'percentage', value: 5, priority: 3 }), // 1,030,093.85
      ],
      kobo(20_601_877),
    )
    expect(run.lines.map((l) => [l.rule.name, l.amount, l.skipped])).toEqual([
      ['fixed 150k', 15_000_000, null],
      ['40%', 8_240_750, 'insufficient_funds'],
      ['5%', 1_030_093, null],
    ])
    expect(run.allocated).toBe(16_030_093)
    expect(run.remainder).toBe(4_571_784)
  })

  it('reports nothing to split when no active rule fits or no rule is active', () => {
    expect(previewRun([], kobo(1_000)).status).toBe('nothing')
    expect(
      previewRun([rule({ method: 'fixed', value: 5_000, status: 'paused' })], kobo(1_000)).status,
    ).toBe('nothing')
    const run = previewRun([rule({ method: 'fixed', value: 5_000 })], kobo(1_000))
    expect(run.status).toBe('nothing')
    expect(run.skipped).toHaveLength(1)
  })
})

describe('orderRules (Q6)', () => {
  it('orders by priority, then by creation time for duplicate priorities', () => {
    // split-rules.list.populated.json / split-rules.create.duplicate-priority.json
    const ordered = orderRules([
      rule({
        name: 'AAA dup priority',
        method: 'percentage',
        value: 1,
        priority: 3,
        createdAt: '2026-12-11T19:59:45.985Z',
      }),
      rule({
        name: 'fixed',
        method: 'fixed',
        value: 60_000_000,
        priority: 1,
        createdAt: '2026-12-11T19:59:43.789Z',
      }),
      rule({
        name: 'first at 3',
        method: 'percentage',
        value: 5,
        priority: 3,
        createdAt: '2026-12-11T19:57:02.342Z',
      }),
      rule({
        name: 'p2',
        method: 'percentage',
        value: 33.33,
        priority: 2,
        createdAt: '2026-12-11T19:56:27.189Z',
      }),
    ])
    expect(ordered.map((r) => r.name)).toEqual(['fixed', 'p2', 'first at 3', 'AAA dup priority'])
  })
})

describe('planAllocation (GET /split-rules/summary, Q8)', () => {
  it('plans every active rule against the expected salary, whatever the balance is', () => {
    // split-rules.summary.populated.json: 10% rule, salary ₦1,000,000, balance ₦850,000
    const plan = planAllocation([rule({ method: 'percentage', value: 10 })], SALARY)
    expect(plan.totalAllocated).toBe(10_000_000)
    expect(plan.allocatedPercent).toBe(10)
    expect(plan.remainder).toBe(90_000_000)
    expect(plan.overAllocated).toBe(false)
  })

  it('mixes fixed and percentage rules and excludes paused ones', () => {
    // split-rules.summary.with-paused.json: 60M fixed + 33.33% + 5% active, 1% paused
    const plan = planAllocation(
      [
        rule({ method: 'fixed', value: 60_000_000, priority: 1 }),
        rule({ method: 'percentage', value: 33.33, priority: 2 }),
        rule({ method: 'percentage', value: 5, priority: 3 }),
        rule({ method: 'percentage', value: 1, priority: 3, status: 'paused' }),
      ],
      SALARY,
    )
    expect(plan.rules.map((p) => [p.amount, p.percent])).toEqual([
      [60_000_000, 60],
      [33_330_000, 33.33],
      [5_000_000, 5],
    ])
    expect(plan.totalAllocated).toBe(98_330_000)
    expect(plan.remainder).toBe(1_670_000)
  })

  it('allows exactly 100% (split-rules.summary.fully-allocated.json)', () => {
    const plan = planAllocation(
      [
        rule({ method: 'fixed', value: 15_000_000, priority: 1 }),
        rule({ method: 'percentage', value: 40, priority: 2 }),
        rule({ method: 'percentage', value: 5, priority: 3 }),
        rule({ method: 'fixed', value: 40_000_000, priority: 50 }),
      ],
      SALARY,
    )
    expect(plan.totalAllocated).toBe(100_000_000)
    expect(plan.remainder).toBe(0)
    expect(plan.allocatedPercent).toBe(100)
    expect(plan.overAllocated).toBe(false)
  })
})

describe('allocationRoom (Q4: ALLOCATION_EXCEEDS_SALARY is checked at create / update time)', () => {
  // errors.422-allocation-exceeds-salary*.json: 33.33% + 5% exist → 61,670,000 kobo of room
  const existing = [
    rule({ id: 'a', method: 'percentage', value: 33.33, priority: 2 }),
    rule({ id: 'c', method: 'percentage', value: 5, priority: 3 }),
  ]

  it('rejects a fixed rule above the salary, a percentage over the room and a fixed over the room', () => {
    for (const candidate of [
      rule({ id: 'n', method: 'fixed', value: 200_000_000 }),
      rule({ id: 'n', method: 'percentage', value: 70 }),
      rule({ id: 'n', method: 'fixed', value: 70_000_000 }),
    ]) {
      const room = allocationRoom(existing, candidate, SALARY)
      expect(room.fits).toBe(false)
      expect(room.unallocatedAmount).toBe(61_670_000)
    }
  })

  it('accepts a fixed rule above the current balance as long as it fits the salary', () => {
    // split-rules.create.fixed-above-balance.json: ₦600,000 created while the balance was ₦541,700
    const room = allocationRoom(
      existing,
      rule({ id: 'n', method: 'fixed', value: 60_000_000 }),
      SALARY,
    )
    expect(room.fits).toBe(true)
    expect(room.candidateAmount).toBe(60_000_000)
  })

  it('ignores the rule being edited and paused candidates', () => {
    // errors.422-allocation-exceeds-salary.patch.json: 33.33% → 41% with 15M + 5% + 40M others
    const all = [
      rule({ id: 'd', method: 'fixed', value: 15_000_000, priority: 1 }),
      rule({ id: 'a', method: 'percentage', value: 40, priority: 2 }),
      rule({ id: 'c', method: 'percentage', value: 5, priority: 3 }),
      rule({ id: 'f', method: 'fixed', value: 40_000_000, priority: 50 }),
    ]
    expect(
      allocationRoom(all, rule({ id: 'a', method: 'percentage', value: 41 }), SALARY).fits,
    ).toBe(false)
    expect(
      allocationRoom(all, rule({ id: 'a', method: 'percentage', value: 40 }), SALARY).fits,
    ).toBe(true)
    expect(
      allocationRoom(
        all,
        rule({ id: 'n', method: 'fixed', value: 1_000, status: 'paused' }),
        SALARY,
      ).fits,
    ).toBe(true)
  })
})

describe('ruleValueError (INVALID_RULE_VALUE)', () => {
  it('mirrors the API limits', () => {
    expect(ruleValueError('percentage', 100.01)).toMatch(/between 0.01 and 100/)
    expect(ruleValueError('percentage', 0)).toMatch(/between 0.01 and 100/)
    expect(ruleValueError('percentage', 12.555)).toMatch(/2 decimal/)
    expect(ruleValueError('percentage', 12.5)).toBeNull()
    expect(ruleValueError('percentage', 100)).toBeNull()
    expect(ruleValueError('fixed', 100.5)).toMatch(/whole number of kobo/)
    expect(ruleValueError('fixed', 1)).toMatch(/at least ₦1.00/)
    expect(ruleValueError('fixed', 100)).toBeNull()
  })
})
