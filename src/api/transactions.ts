import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Category, Paginated, PageQuery } from './types'

export type TransactionType =
  'salary_credit' | 'wallet_allocation' | 'beneficiary_transfer' | 'wallet_move_back' | string
export type TransactionStatus = 'pending' | 'success' | 'failed' | 'reversed'
export type TransactionDirection = 'in' | 'out'

/** docs/api-samples/transactions.list.json */
export interface Transaction {
  id: string
  reference: string
  type: TransactionType
  status: TransactionStatus
  title: string
  direction: TransactionDirection
  amount: Kobo
  /** Negative for money leaving the salary account. */
  signedAmount: Kobo
  fee: Kobo
  currency: string
  category: Category | null
  destination: {
    type: 'salary_account' | 'wallet' | 'beneficiary' | string
    id: string | null
    name: string
  }
  narration: string | null
  createdAt: string
  completedAt: string | null
}

/** docs/api-samples/transactions.get.json adds the recipient and references. */
export interface TransactionDetail extends Transaction {
  recipient: {
    name: string
    type: string
    bankName: string | null
    maskedAccountNumber: string | null
  }
  settlementReference: string | null
  providerReference: string | null
  splitRuleId: string | null
}

export interface TransactionsQuery extends PageQuery {
  type?: 'all' | 'wallet' | 'beneficiary' | 'salary'
  direction?: 'all' | 'in' | 'out'
  status?: TransactionStatus
  search?: string
  from?: string
  to?: string
}

export const transactionsApi = {
  list: (query: TransactionsQuery = {}) =>
    client.get<Paginated<Transaction>>('/transactions', { params: query }).then((r) => r.data),
  get: (id: string) => client.get<TransactionDetail>(`/transactions/${id}`).then((r) => r.data),
}
