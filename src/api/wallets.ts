import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { LinkedRule } from './beneficiaries'
import type { Transaction } from './transactions'
import type { Category, Paginated, PageQuery } from './types'

export type AccentColor =
  'green' | 'orange' | 'purple' | 'blue' | 'red' | 'yellow' | 'teal' | 'pink'

/** docs/api-samples/wallets.list.json, wallets.create.json. Bare array, not paginated. */
export interface Wallet {
  id: string
  name: string
  category: Category
  accentColor: AccentColor
  accentHex: string
  targetAmount: Kobo | null
  balance: Kobo
  progressPercent: number | null
  currency: string
  createdAt: string
  updatedAt: string
}

/** docs/api-samples/wallets.get.json. */
export interface WalletDetail extends Wallet {
  stats: { availableBalance: Kobo; totalAllocated: Kobo; totalMovedBack: Kobo }
  linkedRule: LinkedRule | null
}

/** docs/api-samples/wallets.accent-colors.json. */
export interface AccentColorOption {
  key: AccentColor
  hex: string
}

export interface CreateWalletInput {
  name: string
  categoryId: string
  accentColor: AccentColor
  /** Kobo; null = "No targeted amount". */
  targetAmount: Kobo | null
}

export type UpdateWalletInput = Partial<CreateWalletInput>

export interface WalletActivityQuery extends PageQuery {
  direction?: 'all' | 'in' | 'out'
  search?: string | undefined
}

export interface WalletTransactionsQuery extends PageQuery {
  filter?: 'all' | 'allocated' | 'moved'
  search?: string | undefined
}

/** Shape not yet observed (only the 422 INSUFFICIENT_BALANCE case ran); the detail is refetched after success. */
export interface MoveFundsResponse {
  transaction?: Transaction
  wallet?: WalletDetail
}

export const walletsApi = {
  list: () => client.get<Wallet[]>('/wallets').then((r) => r.data),
  get: (id: string) => client.get<WalletDetail>(`/wallets/${id}`).then((r) => r.data),
  accentColors: () => client.get<AccentColorOption[]>('/wallets/accent-colors').then((r) => r.data),
  /** 409 WALLET_NAME_TAKEN, 422 INVALID_CATEGORY. */
  create: (input: CreateWalletInput) => client.post<Wallet>('/wallets', input).then((r) => r.data),
  update: (id: string, input: UpdateWalletInput) =>
    client.patch<Wallet>(`/wallets/${id}`, input).then((r) => r.data),
  /** 409 WALLET_NOT_EMPTY. Deletes the linked split rule too. */
  remove: (id: string) => client.delete<void>(`/wallets/${id}`).then(() => undefined),
  /** 422 INSUFFICIENT_BALANCE (error `details.available` = kobo in the wallet). */
  move: (id: string, amount: Kobo) =>
    client.post<MoveFundsResponse>(`/wallets/${id}/move`, { amount }).then((r) => r.data),
  activity: (query: WalletActivityQuery = {}) =>
    client.get<Paginated<Transaction>>('/wallets/activity', { params: query }).then((r) => r.data),
  transactions: (id: string, query: WalletTransactionsQuery = {}) =>
    client
      .get<Paginated<Transaction>>(`/wallets/${id}/transactions`, { params: query })
      .then((r) => r.data),
}
