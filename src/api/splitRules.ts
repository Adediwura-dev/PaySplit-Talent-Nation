import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Onboarding, Paginated, PageQuery } from './types'

export type RuleMethod = 'fixed' | 'percentage'
export type RuleStatus = 'active' | 'paused'
export type RuleDestinationType = 'wallet' | 'beneficiary'

/** docs/api-samples/split-rules.create.json (`destination.paused` is the destination's own flag). */
export interface RuleDestination {
  type: RuleDestinationType
  id: string
  name: string
  /** "TEST A (wallet)" / "ADA OKAFOR (GTBank)" as the frames show it. */
  label: string
  color: string | null
  paused: boolean
}

/** docs/api-samples/split-rules.list.populated.json */
export interface SplitRule {
  id: string
  name: string
  priority: number
  status: RuleStatus
  destinationType: RuleDestinationType
  destination: RuleDestination
  method: RuleMethod
  /** Kobo for `fixed`, percent (≤ 2 decimals) for `percentage`. */
  value: number
  /** "10%" / "₦200,000.00" */
  displayValue: string
  /** What the rule plans against the expected salary (floor for percentages). */
  plannedAmount: Kobo
  allocatedThisMonth: Kobo
  createdAt: string
  updatedAt: string
}

export interface CreateSplitRuleInput {
  name: string
  priority: number
  destinationType: RuleDestinationType
  walletId?: string
  beneficiaryId?: string
  method: RuleMethod
  value: number
  status?: RuleStatus
}

/** Send `method` and `value` together when changing the allocation. */
export type UpdateSplitRuleInput = Partial<CreateSplitRuleInput>

export interface SplitRulesQuery extends PageQuery {
  status?: 'all' | RuleStatus
  search?: string | undefined
}

/** docs/api-samples/split-rules.summary.populated.json; `percent` values carry 1 decimal. */
export interface AllocationSegment {
  ruleId: string
  name: string
  destinationName: string
  destinationType: RuleDestinationType
  color: string | null
  amount: Kobo
  percent: number
}

export interface SplitRulesSummary {
  /** `null` until income is set. */
  baselineSalary: Kobo | null
  totalAllocated: Kobo
  allocatedPercent: number
  /** Clamped to 0 when over-allocated (split-rules.summary.over-allocated.json). */
  remainder: Kobo
  remainderPercent: number
  overAllocated: boolean
  activeRules: number
  toWallets: Kobo
  toBeneficiaries: Kobo
  segments: AllocationSegment[]
}

/**
 * Split rules. Errors observed on the sandbox (docs/api-notes.md): 409 `DESTINATION_HAS_RULE`
 * (one rule per wallet / beneficiary), 422 `ALLOCATION_EXCEEDS_SALARY` with
 * `unallocatedAmount` / `unallocatedPercent`, 422 `INVALID_RULE_VALUE`, 422 `DESTINATION_NOT_FOUND`.
 */
export const splitRulesApi = {
  list: (query: SplitRulesQuery = {}) =>
    client.get<Paginated<SplitRule>>('/split-rules', { params: query }).then((r) => r.data),
  get: (id: string) => client.get<SplitRule>(`/split-rules/${id}`).then((r) => r.data),
  summary: () => client.get<SplitRulesSummary>('/split-rules/summary').then((r) => r.data),
  create: (input: CreateSplitRuleInput) =>
    client
      .post<{ rule: SplitRule; onboarding: Onboarding }>('/split-rules', input)
      .then((r) => r.data),
  update: (id: string, input: UpdateSplitRuleInput) =>
    client.patch<SplitRule>(`/split-rules/${id}`, input).then((r) => r.data),
  remove: (id: string) =>
    client.delete<{ message: string }>(`/split-rules/${id}`).then((r) => r.data),
}
