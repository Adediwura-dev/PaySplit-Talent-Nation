import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Transaction } from './transactions'
import type { Category, Paginated, PageQuery } from './types'

export type BeneficiaryStatus = 'active' | 'paused'

/** docs/api-samples/beneficiaries.list.json (list rows). */
export interface Beneficiary {
  id: string
  accountName: string
  bankCode: string
  bankName: string
  maskedAccountNumber: string
  category: Category
  status: BeneficiaryStatus
  nextSplitDate: string | null
  createdAt: string
}

/** Provisional until a rule is linked on the sandbox (Phase 6); both detail samples show `null`. */
export interface LinkedRule {
  id: string
  name: string
  method: 'fixed' | 'percentage'
  value: number
  status?: 'active' | 'paused'
  updatedAt?: string
}

/** docs/api-samples/beneficiaries.get.json / beneficiaries.create.json. */
export interface BeneficiaryDetail extends Beneficiary {
  accountNumber: string
  narration: string | null
  totalAllocated: Kobo
  linkedRule: LinkedRule | null
}

/** docs/api-samples/beneficiaries.resolve.json. */
export interface ResolvedAccount {
  bankCode: string
  bankName: string
  accountNumber: string
  accountName: string
}

export interface ResolveAccountInput {
  bankCode: string
  accountNumber: string
}

export interface CreateBeneficiaryInput {
  bankCode: string
  accountNumber: string
  categoryId: string
  narration?: string
}

export interface UpdateBeneficiaryInput {
  categoryId?: string
  narration?: string
  status?: BeneficiaryStatus
}

export interface BeneficiariesQuery extends PageQuery {
  status?: 'all' | BeneficiaryStatus
  search?: string | undefined
}

export const beneficiariesApi = {
  list: (query: BeneficiariesQuery = {}) =>
    client.get<Paginated<Beneficiary>>('/beneficiaries', { params: query }).then((r) => r.data),
  get: (id: string) => client.get<BeneficiaryDetail>(`/beneficiaries/${id}`).then((r) => r.data),
  /** 422 ACCOUNT_NOT_FOUND / UNKNOWN_BANK, 503 BANK_LOOKUP_UNAVAILABLE. */
  resolve: (input: ResolveAccountInput) =>
    client.post<ResolvedAccount>('/beneficiaries/resolve', input).then((r) => r.data),
  /** 409 BENEFICIARY_EXISTS, 422 ACCOUNT_NOT_FOUND / UNKNOWN_BANK / INVALID_CATEGORY. */
  create: (input: CreateBeneficiaryInput) =>
    client.post<BeneficiaryDetail>('/beneficiaries', input).then((r) => r.data),
  update: (id: string, input: UpdateBeneficiaryInput) =>
    client.patch<BeneficiaryDetail>(`/beneficiaries/${id}`, input).then((r) => r.data),
  /** Deletes the linked split rule too. */
  remove: (id: string) => client.delete<void>(`/beneficiaries/${id}`).then(() => undefined),
  transactions: (id: string, query: PageQuery & { search?: string | undefined } = {}) =>
    client
      .get<Paginated<Transaction>>(`/beneficiaries/${id}/transactions`, { params: query })
      .then((r) => r.data),
}
