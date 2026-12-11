import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Paginated, PageQuery } from './types'
import type { Transaction } from './transactions'

/** docs/api-samples/split-runs.get.json */
export interface SplitRun {
  id: string
  trigger: 'auto' | 'manual' | string
  status: 'pending' | 'processing' | 'completed' | 'failed' | string
  baseAmount: Kobo
  availableAmount: Kobo
  toWallets: Kobo
  toBeneficiaries: Kobo
  fees: Kobo
  /** Rules that did not fit; shape to be confirmed once a run skips one. */
  skipped: Array<{ ruleId?: string; ruleName?: string; reason?: string; [key: string]: unknown }>
  creditTransactionId: string | null
  createdAt: string
  completedAt: string | null
  transactions: Transaction[]
}

export const splitRunsApi = {
  list: (query: PageQuery = {}) =>
    client.get<Paginated<SplitRun>>('/split-runs', { params: query }).then((r) => r.data),
  get: (id: string) => client.get<SplitRun>(`/split-runs/${id}`).then((r) => r.data),
  runNow: () => client.post<SplitRun>('/split-runs').then((r) => r.data),
}
