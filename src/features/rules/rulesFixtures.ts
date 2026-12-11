import type { SplitRule, SplitRulesSummary } from '@/api/splitRules'
import type { SplitRun } from '@/api/splitRuns'
import { kobo } from '@/lib/money'

/** Shapes from docs/api-samples/split-rules.*.json and split-runs.run-now.*.json. */
export function ruleFixture(overrides: Partial<SplitRule> = {}): SplitRule {
  return {
    id: 'r1',
    name: 'Emergency Fund',
    priority: 1,
    status: 'active',
    destinationType: 'wallet',
    destination: {
      type: 'wallet',
      id: 'w1',
      name: 'Dec Trip Fund',
      label: 'Dec Trip Fund (wallet)',
      color: '#22A447',
      paused: false,
    },
    method: 'percentage',
    value: 10,
    displayValue: '10%',
    plannedAmount: kobo(10_000_000),
    allocatedThisMonth: kobo(0),
    createdAt: '2026-12-11T19:56:27.189Z',
    updatedAt: '2026-12-11T19:56:27.189Z',
    ...overrides,
  }
}

export function summaryFixture(overrides: Partial<SplitRulesSummary> = {}): SplitRulesSummary {
  return {
    baselineSalary: kobo(100_000_000),
    totalAllocated: kobo(10_000_000),
    allocatedPercent: 10,
    remainder: kobo(90_000_000),
    remainderPercent: 90,
    overAllocated: false,
    activeRules: 1,
    toWallets: kobo(10_000_000),
    toBeneficiaries: kobo(0),
    segments: [
      {
        ruleId: 'r1',
        name: 'Emergency Fund',
        destinationName: 'Dec Trip Fund',
        destinationType: 'wallet',
        color: '#22A447',
        amount: kobo(10_000_000),
        percent: 10,
      },
    ],
    ...overrides,
  }
}

export function runFixture(overrides: Partial<SplitRun> = {}): SplitRun {
  return {
    id: 'run1',
    trigger: 'manual',
    status: 'completed',
    baseAmount: kobo(85_000_000),
    availableAmount: kobo(85_000_000),
    toWallets: kobo(8_500_000),
    toBeneficiaries: kobo(0),
    fees: kobo(0),
    skipped: [],
    creditTransactionId: null,
    createdAt: '2026-12-11T19:56:31.059Z',
    completedAt: '2026-12-11T19:56:32.132Z',
    transactions: [],
    ...overrides,
  }
}
