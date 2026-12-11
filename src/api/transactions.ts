import { client } from './client'
import { filenameFromDisposition } from '@/lib/download'
import { toIsoDate } from '@/lib/format'
import type { Kobo } from '@/lib/money'
import type { Category, Paginated, PageQuery } from './types'

/**
 * Types seen on the sandbox (docs/api-samples/transactions.list.*.json): `salary_credit`,
 * `wallet_allocation` (a split to a wallet), `wallet_withdrawal` (money moved back to the salary
 * account) and, per the contract, `beneficiary_transfer`. Kept open for new ones.
 */
export type TransactionType =
  'salary_credit' | 'wallet_allocation' | 'beneficiary_transfer' | 'wallet_withdrawal' | string
/** Contract enum. Only `success` was observed on the sandbox (wallet moves settle at once). */
export type TransactionStatus = 'pending' | 'success' | 'failed' | 'reversed'
export type TransactionDirection = 'in' | 'out'

/** docs/api-samples/transactions.list.populated.json */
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

/**
 * docs/api-samples/transactions.get.*.json adds the recipient and references. `splitRuleId` is
 * set on split allocations; there is no split-run id on a transaction.
 */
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
  /** `salary` = incoming credits only. */
  type?: 'all' | 'wallet' | 'beneficiary' | 'salary'
  direction?: 'all' | 'in' | 'out'
  status?: TransactionStatus
  /** Matches reference, destination, narration or category. */
  search?: string
  /** YYYY-MM-DD, Lagos time, inclusive. `from` after `to` is a 400 INVALID_DATE_RANGE. */
  from?: string
  to?: string
}

/** The export returns at most this many rows (contract summary). */
export const EXPORT_ROW_LIMIT = 5_000

export interface StatementFile {
  blob: Blob
  filename: string
}

export const transactionsApi = {
  list: (query: TransactionsQuery = {}) =>
    client.get<Paginated<Transaction>>('/transactions', { params: query }).then((r) => r.data),
  /** 404 TRANSACTION_NOT_FOUND; a non-UUID id is a 400 (docs/api-samples/errors.404-transaction.json). */
  get: (id: string) => client.get<TransactionDetail>(`/transactions/${id}`).then((r) => r.data),
  /**
   * "Export Statement CSV" (docs/api-samples/transactions.export*.json): `text/csv` with a
   * `content-disposition` filename, CRLF rows, header row only when nothing matches. The file is
   * passed through untouched; the bearer token means it must come through the client, not a link.
   */
  export: async (query: Omit<TransactionsQuery, 'page' | 'limit'> = {}): Promise<StatementFile> => {
    const res = await client.get<Blob>('/transactions/export', {
      params: query,
      responseType: 'blob',
      headers: { Accept: 'text/csv' },
    })
    const header = res.headers['content-disposition']
    return {
      blob: res.data,
      filename:
        filenameFromDisposition(typeof header === 'string' ? header : undefined) ??
        `paysplit-statement-${toIsoDate(new Date()).replace(/-/g, '')}.csv`,
    }
  },
}
