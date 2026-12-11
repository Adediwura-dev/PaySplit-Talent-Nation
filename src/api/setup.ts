import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Onboarding } from './types'

/** docs/api-samples/setup.income.put.json */
export interface Income {
  employerName: string
  monthlyAmount: Kobo
  currency: string
  paydayDay: number
  paydayLabel: string
  nextPayday: string
  updatedAt: string
}

export interface UpsertIncomeInput {
  employerName: string
  monthlyAmount: Kobo
  paydayDay: number
}

export const setupApi = {
  income: () => client.get<{ income: Income | null }>('/setup/income').then((r) => r.data.income),
  upsertIncome: (input: UpsertIncomeInput) =>
    client
      .put<{ income: Income; onboarding: Onboarding }>('/setup/income', input)
      .then((r) => r.data),
  progress: () =>
    client.get<{ onboarding: Onboarding }>('/setup/progress').then((r) => r.data.onboarding),
}
