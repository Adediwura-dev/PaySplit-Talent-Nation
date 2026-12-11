import { dashboardApi } from '@/api/dashboard'
import { salaryAccountApi } from '@/api/salaryAccount'
import { splitRulesApi } from '@/api/splitRules'
import { splitRunsApi } from '@/api/splitRuns'
import { walletsApi } from '@/api/wallets'
import { beneficiariesApi } from '@/api/beneficiaries'
import { transactionsApi } from '@/api/transactions'
import { makeStore } from '@/app/store'
import { onboardingFixture } from '@/features/dashboard/dashboardFixtures'
import { kobo } from '@/lib/money'
import { authedState } from '@/test/render'
import { ruleFixture, runFixture, summaryFixture } from './rulesFixtures'
import {
  createRule,
  deleteRule,
  fetchRuleDestinations,
  fetchRules,
  fetchRulesSummary,
  runSplitNow,
  selectRuleDestinations,
  selectRuleList,
  selectRuleMutation,
  selectRulesSummary,
  selectRun,
  updateRule,
} from './rulesSlice'

vi.mock('@/api/splitRules', () => ({
  splitRulesApi: {
    list: vi.fn(),
    get: vi.fn(),
    summary: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}))
vi.mock('@/api/splitRuns', () => ({
  splitRunsApi: { list: vi.fn(), get: vi.fn(), runNow: vi.fn() },
}))
vi.mock('@/api/salaryAccount', () => ({
  salaryAccountApi: { get: vi.fn(), simulateCredit: vi.fn() },
}))
vi.mock('@/api/wallets', () => ({ walletsApi: { list: vi.fn() } }))
vi.mock('@/api/beneficiaries', () => ({ beneficiariesApi: { list: vi.fn() } }))
vi.mock('@/api/dashboard', () => ({
  dashboardApi: { summary: vi.fn(), cashFlow: vi.fn() },
}))
vi.mock('@/api/transactions', () => ({ transactionsApi: { list: vi.fn() } }))
vi.mock('@/api/setup', () => ({ setupApi: { progress: vi.fn() } }))

const apiError = (status: number, code: string, details?: Record<string, unknown>) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: {
      status,
      data: { statusCode: status, error: 'Error', message: code, code, ...details },
    },
  })

const page = (rules = [ruleFixture()]) => ({
  data: rules,
  pagination: { total: rules.length, page: 1, limit: 10, pages: 1 },
})

describe('rulesSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(splitRulesApi.summary).mockResolvedValue(summaryFixture())
    vi.mocked(splitRulesApi.list).mockResolvedValue(page())
    vi.mocked(walletsApi.list).mockResolvedValue([])
    vi.mocked(beneficiariesApi.list).mockResolvedValue(page([]) as never)
    vi.mocked(salaryAccountApi.get).mockResolvedValue({ balance: kobo(85_000_000) } as never)
    vi.mocked(dashboardApi.summary).mockResolvedValue({} as never)
    vi.mocked(transactionsApi.list).mockResolvedValue(page([]) as never)
  })

  it('loads the list, the summary and the destinations', async () => {
    const store = makeStore()
    await store.dispatch(fetchRules({ page: 1 }))
    await store.dispatch(fetchRulesSummary())
    await store.dispatch(fetchRuleDestinations())
    expect(selectRuleList(store.getState()).data?.data).toHaveLength(1)
    expect(selectRulesSummary(store.getState()).data?.baselineSalary).toBe(100_000_000)
    expect(selectRuleDestinations(store.getState()).data?.rules).toHaveLength(1)
    expect(splitRulesApi.list).toHaveBeenLastCalledWith({ limit: 100, status: 'all' })
  })

  it('creating a rule appends it, applies the returned onboarding and refreshes the summary', async () => {
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(fetchRules({ page: 1 }))
    const created = ruleFixture({ id: 'r2', name: 'Rent', priority: 2 })
    vi.mocked(splitRulesApi.create).mockResolvedValue({
      rule: created,
      onboarding: onboardingFixture({
        setupChecklist: {
          salaryDateSet: true,
          hasWallet: true,
          hasBeneficiary: true,
          hasSplitRule: true,
          completed: true,
        },
      }),
    })
    const result = await store.dispatch(
      createRule({
        name: 'Rent',
        priority: 2,
        destinationType: 'wallet',
        walletId: 'w2',
        method: 'fixed',
        value: 20_000_000,
      }),
    )
    expect(createRule.fulfilled.match(result)).toBe(true)
    expect(selectRuleList(store.getState()).data?.data.map((r) => r.id)).toEqual(['r1', 'r2'])
    expect(store.getState().auth.onboarding?.setupChecklist.hasSplitRule).toBe(true)
    expect(splitRulesApi.summary).toHaveBeenCalled()
  })

  it('keeps the ALLOCATION_EXCEEDS_SALARY details for the form', async () => {
    const store = makeStore()
    vi.mocked(splitRulesApi.create).mockRejectedValue(
      apiError(422, 'ALLOCATION_EXCEEDS_SALARY', { unallocatedAmount: 61_670_000 }),
    )
    const result = await store.dispatch(
      createRule({
        name: 'Too much',
        priority: 5,
        destinationType: 'wallet',
        walletId: 'w2',
        method: 'fixed',
        value: 200_000_000,
      }),
    )
    expect(createRule.rejected.match(result)).toBe(true)
    expect(selectRuleMutation(store.getState()).error).toMatchObject({
      status: 422,
      code: 'ALLOCATION_EXCEEDS_SALARY',
      details: { unallocatedAmount: 61_670_000 },
    })
  })

  it('pausing updates the row in place and deleting removes it', async () => {
    const store = makeStore()
    await store.dispatch(fetchRules({ page: 1 }))
    vi.mocked(splitRulesApi.update).mockResolvedValue(ruleFixture({ status: 'paused' }))
    await store.dispatch(updateRule({ id: 'r1', input: { status: 'paused' } }))
    expect(selectRuleList(store.getState()).data?.data[0]?.status).toBe('paused')
    vi.mocked(splitRulesApi.remove).mockResolvedValue({ message: 'Split rule deleted' })
    await store.dispatch(deleteRule('r1'))
    expect(selectRuleList(store.getState()).data?.data).toHaveLength(0)
    expect(selectRuleList(store.getState()).data?.pagination.total).toBe(0)
  })

  it('Run Now stores the run and refreshes rules, summary, balance and the dashboard', async () => {
    const store = makeStore()
    vi.mocked(splitRunsApi.runNow).mockResolvedValue(runFixture())
    const result = await store.dispatch(runSplitNow())
    expect(runSplitNow.fulfilled.match(result)).toBe(true)
    expect(selectRun(store.getState())).toMatchObject({ status: 'succeeded', last: { id: 'run1' } })
    expect(splitRulesApi.summary).toHaveBeenCalled()
    expect(salaryAccountApi.get).toHaveBeenCalled()
    expect(dashboardApi.summary).toHaveBeenCalled()
    expect(walletsApi.list).toHaveBeenCalled()
  })

  it('Run Now keeps the API code so the modal can explain NOTHING_TO_SPLIT and NO_ACTIVE_RULES', async () => {
    const store = makeStore()
    vi.mocked(splitRunsApi.runNow).mockRejectedValueOnce(apiError(422, 'NOTHING_TO_SPLIT'))
    await store.dispatch(runSplitNow())
    expect(selectRun(store.getState())).toMatchObject({
      status: 'failed',
      error: { code: 'NOTHING_TO_SPLIT' },
      last: null,
    })
    vi.mocked(splitRunsApi.runNow).mockRejectedValueOnce(apiError(422, 'NO_ACTIVE_RULES'))
    await store.dispatch(runSplitNow())
    expect(selectRun(store.getState()).error?.code).toBe('NO_ACTIVE_RULES')
  })
})
