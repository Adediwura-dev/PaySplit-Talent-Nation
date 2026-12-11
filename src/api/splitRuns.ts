import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Paginated, PageQuery } from './types'
import type { Transaction } from './transactions'

/** A rule the run could not pay (docs/api-samples/split-runs.run-now.skipped.json). */
export interface SkippedRule {
  ruleId: string
  ruleName: string
  /** What the rule asked for (fixed value, or floor(percent × base)). */
  amount: Kobo
  reason: 'insufficient_funds' | string
}

/**
 * docs/api-samples/split-runs.get.json and split-runs.run-now.*.json. `baseAmount` is the
 * salary-account balance when the run started; `partial` means at least one rule was skipped.
 */
export interface SplitRun {
  id: string
  trigger: 'auto' | 'manual' | string
  status: 'pending' | 'processing' | 'completed' | 'partial' | 'failed' | string
  baseAmount: Kobo
  availableAmount: Kobo
  toWallets: Kobo
  toBeneficiaries: Kobo
  fees: Kobo
  skipped: SkippedRule[]
  creditTransactionId: string | null
  createdAt: string
  completedAt: string | null
  transactions: Transaction[]
}

export const splitRunsApi = {
  list: (query: PageQuery = {}) =>
    client.get<Paginated<SplitRun>>('/split-runs', { params: query }).then((r) => r.data),
  get: (id: string) => client.get<SplitRun>(`/split-runs/${id}`).then((r) => r.data),
  /**
   * "Run Now": 200 with the run. 409 `SALARY_ACCOUNT_NOT_ACTIVE`; 422 `NO_ACTIVE_RULES` ("Add or
   * resume a split rule first.") or `NOTHING_TO_SPLIT` ("Your salary account is empty.").
   */
  runNow: () => client.post<SplitRun>('/split-runs').then((r) => r.data),
}
