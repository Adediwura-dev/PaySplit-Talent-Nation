import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { dashboardApi } from '@/api/dashboard'
import { notificationsApi } from '@/api/notifications'
import { setupApi } from '@/api/setup'
import { transactionsApi, type Transaction } from '@/api/transactions'
import type { Paginated } from '@/api/types'
import { walletsApi } from '@/api/wallets'
import { kobo } from '@/lib/money'
import { authedState, renderRoutes } from '@/test/render'
import {
  cashFlowFixture,
  emptySummaryFixture,
  notificationFixture,
  summaryFixture,
  transactionFixture,
  walletFixture,
} from '../dashboardFixtures'
import { Component as DashboardPage } from './DashboardPage'

vi.mock('@/api/dashboard', () => ({ dashboardApi: { summary: vi.fn(), cashFlow: vi.fn() } }))
vi.mock('@/api/setup', () => ({
  setupApi: { income: vi.fn(), upsertIncome: vi.fn(), progress: vi.fn() },
}))
vi.mock('@/api/salaryAccount', () => ({
  salaryAccountApi: { get: vi.fn(), simulateCredit: vi.fn() },
}))
vi.mock('@/api/transactions', () => ({ transactionsApi: { list: vi.fn(), get: vi.fn() } }))
vi.mock('@/api/wallets', () => ({
  walletsApi: { list: vi.fn(), accentColors: vi.fn().mockResolvedValue([]) },
}))
vi.mock('@/api/categories', () => ({ categoriesApi: { list: vi.fn().mockResolvedValue([]) } }))
vi.mock('@/api/banks', () => ({ banksApi: { list: vi.fn().mockResolvedValue([]) } }))
vi.mock('@/api/notifications', () => ({ notificationsApi: { list: vi.fn() } }))

const routes: RouteObject[] = [
  { path: '/dashboard', element: <DashboardPage /> },
  { path: '/kyc', element: <h1>KYC</h1> },
]

const emptyPage: Paginated<Transaction> = {
  data: [],
  pagination: { total: 0, page: 1, limit: 5, pages: 0 },
}

function setup({
  summary = summaryFixture(),
  transactions = emptyPage,
  wallets = [] as ReturnType<typeof walletFixture>[],
} = {}) {
  vi.mocked(dashboardApi.summary).mockResolvedValue(summary)
  vi.mocked(dashboardApi.cashFlow).mockResolvedValue(cashFlowFixture())
  vi.mocked(transactionsApi.list).mockResolvedValue(transactions)
  vi.mocked(walletsApi.list).mockResolvedValue(wallets)
  vi.mocked(notificationsApi.list).mockResolvedValue({
    ...emptyPage,
    data: [notificationFixture()],
    unreadCount: 1,
  })
  return renderRoutes(routes, { initialEntries: ['/dashboard'], preloadedState: authedState() })
}

// Multi-step form flows share jsdom workers; under full-suite load they exceed the 5 s default.
vi.setConfig({ testTimeout: 15_000 })

describe('DashboardPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the empty new-user dashboard with the onboarding banner', async () => {
    setup({ summary: emptySummaryFixture() })
    expect(await screen.findByRole('heading', { name: 'Complete Onboarding' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Complete Onboarding/ })).toHaveAttribute(
      'href',
      '/kyc',
    )
    expect(screen.getByText('₦0.00')).toBeInTheDocument()
    expect(screen.getByText('No set rule')).toBeInTheDocument()
    expect(screen.getByText('No wallet created')).toBeInTheDocument()
    expect(await screen.findByText('No activity yet')).toBeInTheDocument()
    expect(await screen.findByText('No wallet yet')).toBeInTheDocument()
    // no setup modal for a user who has not passed KYC
    expect(
      screen.queryByRole('dialog', { name: 'Configure your Salary Partitions' }),
    ).not.toBeInTheDocument()
  })

  it('shows balance, stats, activity and wallets for a populated account, with the balance hidden on demand', async () => {
    const user = userEvent.setup()
    setup({
      transactions: {
        ...emptyPage,
        data: [transactionFixture()],
        pagination: { ...emptyPage.pagination, total: 1 },
      },
      wallets: [walletFixture({ balance: kobo(2_500_000) })],
    })
    expect(await screen.findByText('₦850,000.00')).toBeInTheDocument()
    expect(screen.getByText('******6789 Ada Okafor')).toBeInTheDocument()
    expect(screen.getByText('1 active wallet')).toBeInTheDocument()
    expect(screen.getByText('Dec 28, 2026')).toBeInTheDocument()
    expect(screen.getByText('Unavailable')).toBeInTheDocument()

    const table = await screen.findByRole('table', { name: 'Most recent transactions' })
    expect(within(table).getByText('Salary Account')).toBeInTheDocument()
    expect(within(table).getByText('+₦850,000')).toBeInTheDocument()
    expect(within(table).getByText('Success')).toBeInTheDocument()

    expect(await screen.findByRole('link', { name: /Dec Trip Fund/ })).toHaveTextContent('₦25,000')

    await user.click(screen.getByRole('button', { name: 'Hide balance' }))
    expect(screen.queryByText('₦850,000.00')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show balance' })).toBeInTheDocument()
  })

  it('opens the setup modal for verified users and saves income in kobo', async () => {
    const user = userEvent.setup()
    const summary = summaryFixture({ income: null, onboarding: summaryFixture().onboarding })
    summary.onboarding.setupChecklist.salaryDateSet = false
    vi.mocked(setupApi.upsertIncome).mockResolvedValue({
      income: summaryFixture().income!,
      onboarding: summaryFixture().onboarding,
    })
    setup({ summary })

    const dialog = await screen.findByRole('dialog', { name: 'Configure your Salary Partitions' })
    expect(within(dialog).getByRole('listitem', { current: 'step' })).toHaveTextContent('Income')
    await user.type(within(dialog).getByLabelText(/Employer/), 'Talent Nation')
    await user.type(within(dialog).getByLabelText(/Monthly Salary Amount/), '850,000')
    await user.selectOptions(within(dialog).getByLabelText(/Expected Payday/), '28')
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))

    await waitFor(() =>
      expect(setupApi.upsertIncome).toHaveBeenCalledWith({
        employerName: 'Talent Nation',
        monthlyAmount: 85_000_000,
        paydayDay: 28,
      }),
    )
    expect(
      await within(dialog).findByRole('heading', { name: 'Create First Wallet' }),
    ).toBeInTheDocument()
  })

  it('shows an error state with retry when the summary fails', async () => {
    vi.mocked(dashboardApi.summary).mockRejectedValueOnce({
      status: 500,
      code: 'HTTP_500',
      message: 'Server error',
      network: false,
      offline: false,
    })
    setup()
    expect(await screen.findByText("Couldn't load your dashboard")).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Try again/i }))
    expect(await screen.findByText('₦850,000.00')).toBeInTheDocument()
  })

  it('switches the activity tab and re-queries by type', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByText('No activity yet')
    await user.click(screen.getByRole('tab', { name: 'Wallets' }))
    await waitFor(() =>
      expect(transactionsApi.list).toHaveBeenLastCalledWith({ limit: 5, page: 1, type: 'wallet' }),
    )
  })
})
