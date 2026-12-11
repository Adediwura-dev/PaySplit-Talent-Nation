import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Onboarding } from './types'
import type { SalaryAccount } from './salaryAccount'
import type { Income } from './setup'

/** docs/api-samples/dashboard.summary.json */
export interface DashboardSummary {
  firstName: string
  tier: number
  salaryAccount: SalaryAccount
  income: Income | null
  splitAllocation: { amount: Kobo; activeRules: number; percentOfSalary: number }
  /** `total` is the money in wallets (kobo); the counts are wallets. */
  wallets: { total: Kobo; activeCount: number; withTargetCount: number }
  nextSplitRun: { date: string | null; fundStatus: 'available' | 'unavailable' | string }
  partition: {
    baselineSalary: Kobo | null
    toWallets: Kobo
    toBeneficiaries: Kobo
    remaining: Kobo
    remainingPercent: number
  }
  unreadNotifications: number
  onboarding: Onboarding
}

export interface CashFlowBucket {
  /** "2026-12" (month) or "2026-12-05" (day). */
  period: string
  inflow: Kobo
  toWallets: Kobo
  toBeneficiaries: Kobo
  movedBack: Kobo
}

/** docs/api-samples/dashboard.cash-flow.json */
export interface CashFlow {
  from: string
  to: string
  granularity: 'month' | 'day'
  buckets: CashFlowBucket[]
  totals: { inflow: Kobo; toWallets: Kobo; toBeneficiaries: Kobo; movedBack: Kobo }
  monthOverMonth: { current: Kobo; previous: Kobo; changePercent: number | null }
}

export interface CashFlowQuery {
  from?: string
  to?: string
}

export const dashboardApi = {
  summary: () => client.get<DashboardSummary>('/dashboard/summary').then((r) => r.data),
  cashFlow: (query: CashFlowQuery = {}) =>
    client.get<CashFlow>('/dashboard/cash-flow', { params: query }).then((r) => r.data),
}
