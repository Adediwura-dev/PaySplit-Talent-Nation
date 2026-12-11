import { dashboardApi } from '@/api/dashboard'
import { salaryAccountApi } from '@/api/salaryAccount'
import { setupApi } from '@/api/setup'
import { transactionsApi } from '@/api/transactions'
import { makeStore } from '@/app/store'
import { kobo } from '@/lib/money'
import { authedState } from '@/test/render'
import { cashFlowFixture, summaryFixture, transactionFixture } from './dashboardFixtures'
import {
  fetchActivity,
  fetchCashFlow,
  fetchSummary,
  rangeToQuery,
  saveIncome,
  setActivityTab,
  simulateCredit,
} from './dashboardSlice'

vi.mock('@/api/dashboard', () => ({ dashboardApi: { summary: vi.fn(), cashFlow: vi.fn() } }))
vi.mock('@/api/setup', () => ({
  setupApi: { income: vi.fn(), upsertIncome: vi.fn(), progress: vi.fn() },
}))
vi.mock('@/api/salaryAccount', () => ({
  salaryAccountApi: { get: vi.fn(), simulateCredit: vi.fn() },
}))
vi.mock('@/api/transactions', () => ({ transactionsApi: { list: vi.fn(), get: vi.fn() } }))
vi.mock('@/api/wallets', () => ({ walletsApi: { list: vi.fn() } }))
vi.mock('@/api/notifications', () => ({ notificationsApi: { list: vi.fn() } }))

describe('dashboardSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads the summary and feeds onboarding into auth', async () => {
    vi.mocked(dashboardApi.summary).mockResolvedValue(summaryFixture())
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(fetchSummary())
    expect(store.getState().dashboard.summary.status).toBe('succeeded')
    expect(store.getState().dashboard.summary.data?.salaryAccount.balance).toBe(85_000_000)
    expect(store.getState().auth.onboarding?.nextStep).toBe('setup')
  })

  it('stores a normalised error on failure', async () => {
    vi.mocked(dashboardApi.summary).mockRejectedValue(new Error('boom'))
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(fetchSummary())
    expect(store.getState().dashboard.summary.status).toBe('failed')
    expect(store.getState().dashboard.summary.error?.message).toBeTruthy()
  })

  it('maps range presets to from/to query dates', () => {
    const now = new Date(2026, 11, 11)
    expect(rangeToQuery('9m', now)).toEqual({})
    expect(rangeToQuery('3m', now)).toEqual({ from: '2026-10-01', to: '2026-12-11' })
    expect(rangeToQuery('month', now)).toEqual({ from: '2026-12-01', to: '2026-12-11' })
  })

  it('passes the range through to the cash-flow API', async () => {
    vi.mocked(dashboardApi.cashFlow).mockResolvedValue(cashFlowFixture())
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(fetchCashFlow('9m'))
    expect(dashboardApi.cashFlow).toHaveBeenCalledWith({})
    expect(store.getState().dashboard.cashFlow.data?.buckets).toHaveLength(3)
  })

  it('ignores an activity response for a tab the user has already left', async () => {
    const page = {
      data: [transactionFixture()],
      pagination: { total: 1, page: 1, limit: 5, pages: 1 },
    }
    vi.mocked(transactionsApi.list).mockResolvedValue(page)
    const store = makeStore({ preloadedState: authedState() })
    const request = store.dispatch(fetchActivity('all'))
    store.dispatch(setActivityTab('wallet'))
    await request
    expect(store.getState().dashboard.activity.data).toBeNull()
    expect(transactionsApi.list).toHaveBeenCalledWith({ limit: 5, page: 1 })
  })

  it('saves income in kobo and updates the summary + onboarding', async () => {
    const summary = summaryFixture()
    vi.mocked(setupApi.upsertIncome).mockResolvedValue({
      income: { ...summary.income!, monthlyAmount: kobo(90_000_000) },
      onboarding: summary.onboarding,
    })
    const store = makeStore({
      preloadedState: {
        ...authedState(),
        dashboard: {
          ...(await import('./dashboardSlice')).initialDashboardState,
          summary: { data: summary, status: 'succeeded', error: null },
        },
      },
    })
    await store.dispatch(
      saveIncome({ employerName: 'Talent Nation', monthlyAmount: kobo(90_000_000), paydayDay: 28 }),
    )
    expect(setupApi.upsertIncome).toHaveBeenCalledWith({
      employerName: 'Talent Nation',
      monthlyAmount: 90_000_000,
      paydayDay: 28,
    })
    expect(store.getState().dashboard.summary.data?.income?.monthlyAmount).toBe(90_000_000)
    expect(store.getState().auth.onboarding?.setupChecklist.salaryDateSet).toBe(true)
  })

  it('keeps the simulate-credit error code so the UI can explain 403s', async () => {
    vi.mocked(salaryAccountApi.simulateCredit).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 403,
        data: { statusCode: 403, message: 'Simulation disabled', code: 'SIMULATION_DISABLED' },
      },
    })
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(simulateCredit({ amount: kobo(1_000) }))
    expect(store.getState().dashboard.simulate.status).toBe('failed')
    expect(store.getState().dashboard.simulate.error?.code).toBe('SIMULATION_DISABLED')
  })
})
