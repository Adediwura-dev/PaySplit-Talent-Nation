/**
 * Client-side model of how the API runs split rules, so the rule builder can preview a run and
 * explain the summary card. Every number here was verified against the sandbox on 2026-12-11
 * (docs/api-notes.md, "Split rules and runs"); `split.test.ts` replays those experiments.
 *
 * Observed behaviour, in short:
 * - A run takes the salary-account balance at the start of the run as its base amount.
 * - Rules execute in priority order (lower first; ties by creation time). A fixed rule moves its
 *   value; a percentage rule moves `percent` of the BASE amount (not of what is left after
 *   earlier rules, and not of the expected salary), with fractional kobo rounded DOWN.
 * - A rule whose amount exceeds what is still left is skipped whole (`insufficient_funds`);
 *   later rules still run. Whatever is left stays in the salary account.
 * - Paused rules are ignored by runs and by the summary.
 * - The summary card (`GET /split-rules/summary`) is a different calculation: it plans every
 *   active rule against the EXPECTED MONTHLY SALARY, and the API rejects a create / update that
 *   would plan more than 100% of that salary (`ALLOCATION_EXCEEDS_SALARY`).
 */
import { kobo, percentOfKobo, subKobo, sumKobo, type Kobo, ZERO_KOBO } from './money'

export type RuleMethod = 'fixed' | 'percentage'
export type RuleStatus = 'active' | 'paused'

export interface SplitRuleInput {
  id: string
  name: string
  priority: number
  method: RuleMethod
  /** Kobo for `fixed`; percent with up to 2 decimals for `percentage`. */
  value: number
  status: RuleStatus
  /** ISO timestamp; breaks priority ties the way the API orders them. */
  createdAt?: string
}

/** Rule limits enforced by the API (400 / 422 `INVALID_RULE_VALUE`), mirrored client-side. */
export const RULE_LIMITS = {
  priority: { min: 1, max: 100 },
  percentage: { min: 0.01, max: 100, decimals: 2 },
  /** Fixed amounts are whole kobo of at least ₦1.00. */
  fixedMinKobo: kobo(100),
  nameMaxLength: 80,
} as const

/** API error copy for a rule value, or null when valid. Same wording as the sandbox. */
export function ruleValueError(method: RuleMethod, value: number): string | null {
  if (!Number.isFinite(value)) return 'Enter a value'
  if (method === 'percentage') {
    const { min, max } = RULE_LIMITS.percentage
    if (value < min || value > max) return 'A percentage must be between 0.01 and 100.'
    if (Math.round(value * 100) !== value * 100) return 'Use at most 2 decimal places.'
    return null
  }
  if (!Number.isInteger(value) || value < RULE_LIMITS.fixedMinKobo)
    return 'A fixed amount must be a whole number of kobo of at least ₦1.00.'
  return null
}

/** The amount a rule asks for against a given base (salary for the plan, balance for a run). */
export function ruleAmount(rule: Pick<SplitRuleInput, 'method' | 'value'>, base: Kobo): Kobo {
  return rule.method === 'fixed' ? kobo(rule.value) : percentOfKobo(base, rule.value)
}

/** Active rules in execution order: priority ascending, then creation time ascending. */
export function orderRules<T extends SplitRuleInput>(rules: readonly T[]): T[] {
  return rules
    .filter((r) => r.status === 'active')
    .slice()
    .sort((a, b) => a.priority - b.priority || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
}

export interface PlannedRule {
  rule: SplitRuleInput
  /** What the rule plans against the expected salary (`plannedAmount` in the API). */
  amount: Kobo
  /** Share of the salary, 2 decimals. */
  percent: number
}

export interface AllocationPlan {
  baselineSalary: Kobo
  rules: PlannedRule[]
  totalAllocated: Kobo
  /** Percent of salary allocated, 2 decimals. */
  allocatedPercent: number
  /** Salary minus allocations; negative never happens through the API (it rejects first). */
  remainder: Kobo
  overAllocated: boolean
}

/**
 * The summary-card calculation: every ACTIVE rule planned against the expected monthly salary.
 * Mirrors `GET /split-rules/summary` (`totalAllocated`, `remainder`, `segments`).
 */
export function planAllocation(rules: readonly SplitRuleInput[], salary: Kobo): AllocationPlan {
  const planned = orderRules(rules).map((rule) => {
    const amount = ruleAmount(rule, salary)
    return { rule, amount, percent: sharePercent(amount, salary) }
  })
  const totalAllocated = sumKobo(planned.map((p) => p.amount))
  return {
    baselineSalary: salary,
    rules: planned,
    totalAllocated,
    allocatedPercent: sharePercent(totalAllocated, salary),
    remainder: kobo(salary - totalAllocated),
    overAllocated: totalAllocated > salary,
  }
}

/**
 * Would adding / changing a rule push the plan past 100% of the salary? Returns the room left
 * (what the API reports as `unallocatedAmount`) when it would, so the form can say by how much.
 */
export function allocationRoom(
  existing: readonly SplitRuleInput[],
  candidate: SplitRuleInput,
  salary: Kobo,
): { fits: boolean; unallocatedAmount: Kobo; candidateAmount: Kobo } {
  const others = existing.filter((r) => r.id !== candidate.id)
  const plan = planAllocation(others, salary)
  const candidateAmount = candidate.status === 'active' ? ruleAmount(candidate, salary) : ZERO_KOBO
  return {
    fits: candidateAmount <= plan.remainder,
    unallocatedAmount: plan.remainder,
    candidateAmount,
  }
}

export type SkipReason = 'insufficient_funds'

export interface RunLine<T extends SplitRuleInput = SplitRuleInput> {
  rule: T
  /** What the rule asked for against the run's base amount. */
  amount: Kobo
  /** Set when the rule did not fit in what was left; the amount above was still requested. */
  skipped: SkipReason | null
}

export interface RunPreview<T extends SplitRuleInput = SplitRuleInput> {
  baseAmount: Kobo
  lines: RunLine<T>[]
  allocated: Kobo
  skipped: RunLine<T>[]
  /** What stays in the salary account after the run. */
  remainder: Kobo
  status: 'completed' | 'partial' | 'nothing'
}

/**
 * Simulate `POST /split-runs` on a balance: priority order, percentages of the base, floor
 * rounding, whole-rule skips when the amount exceeds what is left, paused rules ignored.
 */
export function previewRun<T extends SplitRuleInput>(
  rules: readonly T[],
  baseAmount: Kobo,
): RunPreview<T> {
  let remaining = baseAmount
  const lines: RunLine<T>[] = []
  for (const rule of orderRules(rules)) {
    const amount = ruleAmount(rule, baseAmount)
    if (amount > remaining) {
      lines.push({ rule, amount, skipped: 'insufficient_funds' })
      continue
    }
    remaining = subKobo(remaining, amount)
    lines.push({ rule, amount, skipped: null })
  }
  const skipped = lines.filter((l) => l.skipped)
  const allocated = sumKobo(lines.filter((l) => !l.skipped).map((l) => l.amount))
  return {
    baseAmount,
    lines,
    allocated,
    skipped,
    remainder: remaining,
    status:
      lines.length === 0 || allocated === 0 ? 'nothing' : skipped.length ? 'partial' : 'completed',
  }
}

function sharePercent(part: Kobo, whole: Kobo): number {
  if (whole === 0) return 0
  return Math.round((part / whole) * 10_000) / 100
}
