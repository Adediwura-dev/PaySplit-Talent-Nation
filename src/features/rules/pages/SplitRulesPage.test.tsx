import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { beneficiariesApi } from '@/api/beneficiaries'
import { dashboardApi } from '@/api/dashboard'
import { salaryAccountApi } from '@/api/salaryAccount'
import { splitRulesApi } from '@/api/splitRules'
import { splitRunsApi } from '@/api/splitRuns'
import { transactionsApi } from '@/api/transactions'
import { walletsApi } from '@/api/wallets'
import {
  onboardingFixture,
  transactionFixture,
  walletFixture,
} from '@/features/dashboard/dashboardFixtures'
import { kobo } from '@/lib/money'
import { authedState, renderRoutes } from '@/test/render'
import { ruleFixture, runFixture, summaryFixture } from '../rulesFixtures'
import { Component as SplitRulesPage } from './SplitRulesPage'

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
vi.mock('@/api/dashboard', () => ({ dashboardApi: { summary: vi.fn(), cashFlow: vi.fn() } }))
vi.mock('@/api/transactions', () => ({ transactionsApi: { list: vi.fn() } }))
vi.mock('@/api/setup', () => ({ setupApi: { progress: vi.fn() } }))

const routes: RouteObject[] = [
  { path: '/split-rules', element: <SplitRulesPage /> },
  { path: '/dashboard', element: <h1>Dashboard stub</h1> },
  { path: '/destinations', element: <h1>Destinations stub</h1> },
  { path: '/transactions/:id', element: <h1>Transaction stub</h1> },
]

const approved = () => authedState({ user: { ...authedState().auth.user!, kycStatus: 'approved' } })

const page = <T,>(rows: T[]) => ({
  data: rows,
  pagination: { total: rows.length, page: 1, limit: 10, pages: rows.length ? 1 : 0 },
})

const apiError = (status: number, code: string, details?: Record<string, unknown>) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: {
      status,
      data: { statusCode: status, error: 'Error', message: code, code, ...details },
    },
  })

/** Salary ₦1,000,000, balance ₦850,000, one 10% rule on wallet w1; wallet w2 is free. */
function seed(rules = [ruleFixture()]) {
  vi.mocked(splitRulesApi.list).mockResolvedValue(page(rules))
  vi.mocked(splitRulesApi.summary).mockResolvedValue(
    summaryFixture(
      rules.length
        ? {}
        : {
            totalAllocated: kobo(0),
            remainder: kobo(100_000_000),
            allocatedPercent: 0,
            activeRules: 0,
            segments: [],
          },
    ),
  )
  vi.mocked(salaryAccountApi.get).mockResolvedValue({ balance: kobo(85_000_000) } as never)
  vi.mocked(walletsApi.list).mockResolvedValue([
    walletFixture({ id: 'w1', name: 'Dec Trip Fund', balance: kobo(0) }),
    walletFixture({ id: 'w2', name: 'Rent & Housing', balance: kobo(0) }),
  ])
  vi.mocked(beneficiariesApi.list).mockResolvedValue(page([]) as never)
  vi.mocked(dashboardApi.summary).mockResolvedValue({} as never)
  vi.mocked(transactionsApi.list).mockResolvedValue(page([]) as never)
}

// Multi-step form flows share jsdom workers; under full-suite load they exceed the 5 s default.
vi.setConfig({ testTimeout: 15_000 })

describe('SplitRulesPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('gates the page behind KYC', () => {
    seed()
    renderRoutes(routes, {
      initialEntries: ['/split-rules'],
      preloadedState: authedState({ onboarding: onboardingFixture({ kycStatus: 'not_started' }) }),
    })
    expect(screen.getByRole('heading', { level: 1, name: 'Split Rules' })).toBeInTheDocument()
    expect(screen.getByText(/verify your account/i)).toBeInTheDocument()
    expect(splitRulesApi.list).not.toHaveBeenCalled()
    expect(splitRulesApi.summary).not.toHaveBeenCalled()
  })

  it('shows the planned split, the "if split now" estimate and the rules table', async () => {
    seed()
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    expect(await screen.findByText('₦1,000,000')).toBeInTheDocument() // baseline salary
    expect(screen.getByText(/Planned split/)).toBeInTheDocument()
    expect(screen.getByText('10% of Salary')).toBeInTheDocument()
    // the estimate uses the balance: 10% of ₦850,000 = ₦85,000
    const preview = screen.getByRole('region', { name: /If split now/ })
    expect(await within(preview).findAllByText('₦85,000.00')).toHaveLength(2) // line + "Moves out"
    expect(within(preview).getByText('₦765,000.00')).toBeInTheDocument()
    expect(within(preview).getByText('10% of the amount being split')).toBeInTheDocument()
    const table = screen.getByRole('table', { name: /split rules/i })
    expect(within(table).getByText('Emergency Fund')).toBeInTheDocument()
    expect(within(table).getByText('Dec Trip Fund (wallet)')).toBeInTheDocument()
    expect(within(table).getByText('10%')).toBeInTheDocument()
  })

  it('shows the empty state with a prompt, and an error with retry', async () => {
    seed([])
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    expect(await screen.findByText('No split rules yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create your first rule' })).toBeInTheDocument()
    expect(screen.getByText(/No active rules, so nothing would move/)).toBeInTheDocument()

    vi.mocked(splitRulesApi.list).mockRejectedValueOnce(new Error('Network down'))
    await userEvent.click(screen.getByRole('tab', { name: 'Paused' }))
    expect(await screen.findByText("Couldn't load your rules")).toBeInTheDocument()
    vi.mocked(splitRulesApi.list).mockResolvedValueOnce(page([ruleFixture({ status: 'paused' })]))
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))
    const table = await screen.findByRole('table', { name: /split rules/i })
    expect(within(table).getByText('Paused')).toBeInTheDocument()
  })

  it('creates a rule: free priority, taken wallets hidden, salary cap enforced, success toast', async () => {
    seed()
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    await screen.findByText('₦1,000,000')
    await userEvent.click(screen.getByRole('button', { name: 'Add New Rule' }))
    const dialog = await screen.findByRole('dialog', { name: 'Create Split Rule' })
    const priority = within(dialog).getByLabelText('Priority') as HTMLSelectElement
    await waitFor(() => expect(priority.value).toBe('2')) // 1 is taken by Emergency Fund
    expect(within(priority).getByRole('option', { name: '1 (in use)' })).toBeDisabled()
    const wallet = within(dialog).getByLabelText(/Select Wallet/) as HTMLSelectElement
    expect(within(wallet).queryByRole('option', { name: /Dec Trip Fund/ })).not.toBeInTheDocument()
    await userEvent.type(within(dialog).getByLabelText(/Rule Name/), 'Rent')
    await userEvent.selectOptions(wallet, 'w2')

    // ₦950,000 fixed + the existing 10% (₦100,000) exceeds the ₦1,000,000 salary by ₦50,000
    await userEvent.type(within(dialog).getByLabelText('Amount'), '950000')
    expect(
      await within(dialog).findByText('This rule would exceed your salary by ₦50,000'),
    ).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Activate Split Rule' }))
    expect(splitRulesApi.create).not.toHaveBeenCalled()

    // ₦900,000 fits the salary but not today's ₦850,000 balance: warn, don't block
    await userEvent.clear(within(dialog).getByLabelText('Amount'))
    await userEvent.type(within(dialog).getByLabelText('Amount'), '900000')
    expect(await within(dialog).findByText(/would be skipped if you split now/)).toBeInTheDocument()
    vi.mocked(splitRulesApi.create).mockResolvedValue({
      rule: ruleFixture({
        id: 'r2',
        name: 'Rent',
        priority: 2,
        method: 'fixed',
        value: 90_000_000,
        displayValue: '₦900,000.00',
        destination: {
          ...ruleFixture().destination,
          id: 'w2',
          name: 'Rent & Housing',
          label: 'Rent & Housing (wallet)',
        },
      }),
      onboarding: null as never,
    })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Activate Split Rule' }))
    await waitFor(() =>
      expect(splitRulesApi.create).toHaveBeenCalledWith({
        name: 'Rent',
        priority: 2,
        destinationType: 'wallet',
        walletId: 'w2',
        method: 'fixed',
        value: 90_000_000,
      }),
    )
    expect(await screen.findByText('Split rule activated')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Create Split Rule' })).not.toBeInTheDocument()
  })

  it('opens the create modal with the destination preselected from ?destination=', async () => {
    seed()
    const { router } = renderRoutes(routes, {
      initialEntries: ['/split-rules?destination=wallet:w2'],
      preloadedState: approved(),
    })
    const dialog = await screen.findByRole('dialog', { name: 'Create Split Rule' })
    const wallet = within(dialog).getByLabelText(/Select Wallet/) as HTMLSelectElement
    await waitFor(() => expect(wallet.value).toBe('w2'))
    // consumed once: a reload or Back must not reopen the modal
    expect(router.state.location.search).toBe('')
  })

  it('opens the existing rule for editing when the destination already has one', async () => {
    seed()
    renderRoutes(routes, {
      initialEntries: ['/split-rules?destination=wallet:w1'],
      preloadedState: approved(),
    })
    const dialog = await screen.findByRole('dialog', { name: 'Edit Split Rule' })
    expect(within(dialog).getByLabelText(/Rule Name/)).toHaveValue('Emergency Fund')
    expect(screen.queryByRole('dialog', { name: 'Create Split Rule' })).not.toBeInTheDocument()
  })

  it('maps a stale-list 409 DESTINATION_HAS_RULE onto the destination field', async () => {
    seed()
    vi.mocked(splitRulesApi.create).mockRejectedValue(apiError(409, 'DESTINATION_HAS_RULE'))
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    await screen.findByText('₦1,000,000')
    await userEvent.click(screen.getByRole('button', { name: 'Add New Rule' }))
    const dialog = await screen.findByRole('dialog', { name: 'Create Split Rule' })
    await waitFor(() =>
      expect((within(dialog).getByLabelText('Priority') as HTMLSelectElement).value).toBe('2'),
    )
    await userEvent.type(within(dialog).getByLabelText(/Rule Name/), 'Rent')
    await userEvent.selectOptions(within(dialog).getByLabelText(/Select Wallet/), 'w2')
    await userEvent.type(within(dialog).getByLabelText('Amount'), '1000')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Activate Split Rule' }))
    expect(
      await within(dialog).findByText(
        'This destination already has a split rule. Edit that rule instead.',
      ),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/Select Wallet/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('Run Now: previews, blocks double submit, then shows the result with skipped rules', async () => {
    seed([
      ruleFixture({
        id: 'r1',
        name: 'Big fixed',
        priority: 1,
        method: 'fixed',
        value: 90_000_000,
        displayValue: '₦900,000.00',
      }),
      ruleFixture({ id: 'r2', name: 'Ten percent', priority: 2 }),
    ])
    let resolveRun!: (run: ReturnType<typeof runFixture>) => void
    vi.mocked(splitRunsApi.runNow).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRun = resolve
        }),
    )
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    await screen.findByText('₦1,000,000')
    await userEvent.click(screen.getByRole('button', { name: 'Run split now' }))
    const dialog = await screen.findByRole('dialog', { name: 'Split your salary account now?' })
    expect(within(dialog).getByText('Would be skipped')).toBeInTheDocument()
    expect(within(dialog).getByText(/Needs ₦900,000 but only ₦850,000/)).toBeInTheDocument()
    const confirm = within(dialog).getByRole('button', { name: 'Split ₦850,000 now' })
    await userEvent.click(confirm)
    await waitFor(() => expect(splitRunsApi.runNow).toHaveBeenCalledTimes(1))
    expect(confirm).toBeDisabled()
    await userEvent.click(confirm)
    expect(splitRunsApi.runNow).toHaveBeenCalledTimes(1)

    resolveRun(
      runFixture({
        status: 'partial',
        toWallets: kobo(8_500_000),
        skipped: [
          {
            ruleId: 'r1',
            ruleName: 'Big fixed',
            amount: kobo(90_000_000),
            reason: 'insufficient_funds',
          },
        ],
        transactions: [
          transactionFixture({
            id: 't1',
            title: 'Dec Trip Fund',
            amount: kobo(8_500_000),
            signedAmount: kobo(-8_500_000),
            direction: 'out',
          }),
        ],
      }),
    )
    expect(await screen.findByRole('dialog', { name: 'Split run finished' })).toBeInTheDocument()
    expect(screen.getByText('Partial: some rules skipped')).toBeInTheDocument()
    expect(screen.getByText(/Big fixed: needed ₦900,000/)).toBeInTheDocument()
    expect(dashboardApi.summary).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Run Now explains NOTHING_TO_SPLIT, NO_ACTIVE_RULES and a 409', async () => {
    seed()
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    await screen.findByText('₦1,000,000')
    await userEvent.click(screen.getByRole('button', { name: 'Run split now' }))
    const dialog = await screen.findByRole('dialog', { name: 'Split your salary account now?' })
    for (const [code, status, text] of [
      ['NOTHING_TO_SPLIT', 422, /salary account is empty/],
      ['NO_ACTIVE_RULES', 422, /Add or resume a split rule first/],
      ['SALARY_ACCOUNT_NOT_ACTIVE', 409, /not active yet/],
    ] as const) {
      vi.mocked(splitRunsApi.runNow).mockRejectedValueOnce(apiError(status, code))
      await userEvent.click(within(dialog).getByRole('button', { name: 'Split ₦850,000 now' }))
      expect(await within(dialog).findByText(text)).toBeInTheDocument()
    }
  })

  it('shows the over-allocated plan when the salary was lowered below the rules', async () => {
    seed()
    vi.mocked(splitRulesApi.summary).mockResolvedValue(
      summaryFixture({
        baselineSalary: kobo(50_000_000),
        totalAllocated: kobo(100_000_003),
        allocatedPercent: 200,
        remainder: kobo(0),
        remainderPercent: 0,
        overAllocated: true,
      }),
    )
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    expect(
      await screen.findByText(/Your rules plan ₦500,000.03 more than your expected salary/),
    ).toBeInTheDocument()
  })

  it('pauses a rule from the table', async () => {
    seed()
    vi.mocked(splitRulesApi.update).mockResolvedValue(ruleFixture({ status: 'paused' }))
    renderRoutes(routes, { initialEntries: ['/split-rules'], preloadedState: approved() })
    await screen.findByText('₦1,000,000')
    await userEvent.click(await screen.findByRole('button', { name: 'Pause Emergency Fund' }))
    expect(await screen.findByText('Emergency Fund paused')).toBeInTheDocument()
    expect(splitRulesApi.update).toHaveBeenCalledWith('r1', { status: 'paused' })
    expect(screen.getByRole('button', { name: 'Resume Emergency Fund' })).toBeInTheDocument()
  })
})
