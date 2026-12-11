import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Transaction } from './transactions'
import type { SplitRun } from './splitRuns'

export type SalaryAccountStatus = 'not_issued' | 'pending' | 'active' | 'failed' | 'closed'

/** docs/api-samples/salary-account.get.json */
export interface SalaryAccount {
  status: SalaryAccountStatus
  accountNumber: string | null
  maskedAccountNumber: string | null
  bankName: string | null
  accounts: Array<{ bankName: string; accountNumber: string; accountName: string }>
  actionRequired: 'add_bvn_or_nin' | string | null
  balance: Kobo
  currency: string
  accountName: string | null
}

export interface SimulateCreditInput {
  amount: Kobo
  senderName?: string
  narration?: string
}

/** docs/api-samples/salary-account.simulate-credit.json */
export interface SimulateCreditResponse {
  transaction: Transaction
  autoSplit: boolean
  splitRun: SplitRun | null
}

export const salaryAccountApi = {
  get: () => client.get<SalaryAccount>('/salary-account').then((r) => r.data),
  /** Sandbox only (PAYMENTS_SIMULATION=true on the backend, VITE_ENABLE_SIMULATION in the UI). */
  simulateCredit: (input: SimulateCreditInput) =>
    client
      .post<SimulateCreditResponse>('/salary-account/simulate-credit', input)
      .then((r) => r.data),
}
