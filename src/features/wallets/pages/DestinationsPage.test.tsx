import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { banksApi } from '@/api/banks'
import { beneficiariesApi, type Beneficiary } from '@/api/beneficiaries'
import { categoriesApi } from '@/api/categories'
import type { Transaction } from '@/api/transactions'
import type { Paginated } from '@/api/types'
import { walletsApi } from '@/api/wallets'
import { kobo } from '@/lib/money'
import { transactionFixture, walletFixture } from '@/features/dashboard/dashboardFixtures'
import { authedState, renderRoutes } from '@/test/render'
import { Component as DestinationsPage } from './DestinationsPage'

vi.mock('@/api/wallets', () => ({
  walletsApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
    activity: vi.fn(),
    transactions: vi.fn(),
    accentColors: vi.fn(),
  },
}))
vi.mock('@/api/beneficiaries', () => ({
  beneficiariesApi: {
    list: vi.fn(),
    get: vi.fn(),
    resolve: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    transactions: vi.fn(),
  },
}))
vi.mock('@/api/banks', () => ({ banksApi: { list: vi.fn() } }))
vi.mock('@/api/categories', () => ({ categoriesApi: { list: vi.fn() } }))
vi.mock('@/api/setup', () => ({ setupApi: { progress: vi.fn().mockResolvedValue(null) } }))

const routes: RouteObject[] = [
  { path: '/destinations', element: <DestinationsPage /> },
  { path: '/destinations/wallets/:id', element: <h1>Wallet detail stub</h1> },
  { path: '/destinations/beneficiaries/:id', element: <h1>Beneficiary detail stub</h1> },
  { path: '/transactions/:id', element: <h1>Transaction stub</h1> },
  { path: '/split-rules', element: <h1>Split rules stub</h1> },
]

const approved = () =>
  authedState({
    user: { ...authedState().auth.user!, kycStatus: 'approved' },
  })

const emptyPage = <T,>(): Paginated<T> => ({
  data: [],
  pagination: { total: 0, page: 1, limit: 10, pages: 0 },
})

const activityPage: Paginated<Transaction> = {
  data: [
    transactionFixture({
      id: 't9',
      title: 'Dec Trip Fund',
      type: 'wallet_allocation',
      direction: 'out',
      amount: kobo(5_000_000),
      signedAmount: kobo(-5_000_000),
      destination: { type: 'wallet', id: 'w1', name: 'Dec Trip Fund' },
      category: { id: 'c1', name: 'Vacation', slug: 'vacation' },
    } as Partial<Transaction>),
  ],
  pagination: { total: 2045, page: 1, limit: 10, pages: 205 },
}

const beneficiary: Beneficiary = {
  id: 'b1',
  accountName: 'ADA OKAFOR',
  bankCode: '044',
  bankName: 'Access Bank',
  maskedAccountNumber: '*****6789',
  category: { id: 'c7', name: 'Family Support', slug: 'family-support' },
  status: 'active',
  nextSplitDate: '2026-12-28T00:00:00.000Z',
  createdAt: '2026-12-11T10:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(walletsApi.activity).mockResolvedValue(emptyPage())
  vi.mocked(walletsApi.accentColors).mockResolvedValue([{ key: 'green', hex: '#22A447' }])
  vi.mocked(categoriesApi.list).mockResolvedValue([
    { id: 'c1', name: 'Vacation', slug: 'vacation' },
    { id: 'c7', name: 'Family Support', slug: 'family-support' },
  ])
  vi.mocked(banksApi.list).mockResolvedValue([{ code: '044', name: 'Access Bank' }])
  vi.mocked(beneficiariesApi.list).mockResolvedValue(emptyPage())
})

describe('DestinationsPage', () => {
  it('gates the page behind KYC', async () => {
    renderRoutes(routes, { preloadedState: authedState(), initialEntries: ['/destinations'] })
    expect(
      await screen.findByRole('heading', { name: 'Complete verification' }),
    ).toBeInTheDocument()
    expect(walletsApi.list).not.toHaveBeenCalled()
  })

  it('shows wallet cards, masked activity and pagination', async () => {
    vi.mocked(walletsApi.list).mockResolvedValue([
      walletFixture({ balance: kobo(5_000_000), progressPercent: 3 }),
    ])
    vi.mocked(walletsApi.activity).mockResolvedValue(activityPage)
    renderRoutes(routes, { preloadedState: approved(), initialEntries: ['/destinations'] })
    expect(await screen.findByRole('heading', { name: 'Dec Trip Fund' })).toBeInTheDocument()
    expect(screen.getByText('Target: ₦1,500,000')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'Dec Trip Fund target progress' }),
    ).toHaveAttribute('aria-valuenow', '3')
    const table = await screen.findByRole('table', { name: 'All wallet activity' })
    expect(within(table).getByText('−₦50,000')).toBeInTheDocument()
    expect(screen.getByText('Showing 10 of 2,045 activity entries')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 205' })).toBeInTheDocument()
  })

  it('shows the empty state and retries after a failure', async () => {
    const user = userEvent.setup()
    vi.mocked(walletsApi.list).mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce([])
    renderRoutes(routes, { preloadedState: approved(), initialEntries: ['/destinations'] })
    expect(await screen.findByText("Couldn't load wallets")).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Try again|Retry/ }))
    expect(await screen.findByText('No wallet yet')).toBeInTheDocument()
  })

  it('creates a wallet from the modal with the target in kobo', async () => {
    const user = userEvent.setup()
    vi.mocked(walletsApi.list).mockResolvedValue([])
    vi.mocked(walletsApi.create).mockResolvedValue(walletFixture({ id: 'w2', name: 'Rent' }))
    renderRoutes(routes, { preloadedState: approved(), initialEntries: ['/destinations'] })
    await screen.findByText('No wallet yet')
    await user.click(screen.getAllByRole('button', { name: 'Create Wallet' })[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Create New Wallet' })
    await user.type(within(dialog).getByLabelText('Wallet Name'), 'Rent')
    await user.selectOptions(within(dialog).getByLabelText('Select Category'), 'c1')
    await user.type(within(dialog).getByLabelText('Budget Target Amount'), '250000')
    await user.click(within(dialog).getByRole('button', { name: 'Create Wallet' }))
    await waitFor(() =>
      expect(walletsApi.create).toHaveBeenCalledWith({
        name: 'Rent',
        categoryId: 'c1',
        accentColor: 'green',
        targetAmount: kobo(25_000_000),
      }),
    )
    expect(await screen.findByRole('heading', { name: 'Rent' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Create New Wallet' })).not.toBeInTheDocument()
  })

  it('"Save and create split rule" creates the wallet, then opens Split Rules for it', async () => {
    const user = userEvent.setup()
    vi.mocked(walletsApi.list).mockResolvedValue([])
    vi.mocked(walletsApi.create).mockResolvedValue(walletFixture({ id: 'w2', name: 'Rent' }))
    const { router } = renderRoutes(routes, {
      preloadedState: approved(),
      initialEntries: ['/destinations'],
    })
    await screen.findByText('No wallet yet')
    await user.click(screen.getAllByRole('button', { name: 'Create Wallet' })[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Create New Wallet' })
    await user.type(within(dialog).getByLabelText('Wallet Name'), 'Rent')
    await user.selectOptions(within(dialog).getByLabelText('Select Category'), 'c1')
    await user.type(within(dialog).getByLabelText('Budget Target Amount'), '250000')
    await user.click(within(dialog).getByRole('button', { name: 'Save and create split rule' }))
    await waitFor(() => expect(walletsApi.create).toHaveBeenCalled())
    expect(await screen.findByRole('heading', { name: 'Split rules stub' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?destination=wallet:w2')
  })

  it('looks the account name up on the 10th digit and adds a beneficiary', async () => {
    const user = userEvent.setup()
    vi.mocked(walletsApi.list).mockResolvedValue([])
    vi.mocked(beneficiariesApi.resolve).mockResolvedValue({
      bankCode: '044',
      bankName: 'Access Bank',
      accountNumber: '0123456789',
      accountName: 'ADA OKAFOR',
    })
    vi.mocked(beneficiariesApi.create).mockResolvedValue({
      ...beneficiary,
      accountNumber: '0123456789',
      narration: null,
      totalAllocated: kobo(0),
      linkedRule: null,
    })
    renderRoutes(routes, {
      preloadedState: approved(),
      initialEntries: ['/destinations?tab=beneficiaries'],
    })
    expect(await screen.findByText('No beneficiary yet')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Add beneficiary' })[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Add Recipient/Beneficiary' })
    await user.selectOptions(
      await within(dialog)
        .findByRole('option', { name: 'Access Bank' })
        .then((o) => o.closest('select')!),
      '044',
    )
    await user.type(within(dialog).getByLabelText('Account Number (10 Digits)'), '012345678')
    expect(beneficiariesApi.resolve).not.toHaveBeenCalled()
    await user.type(within(dialog).getByLabelText('Account Number (10 Digits)'), '9')
    await waitFor(() =>
      expect(beneficiariesApi.resolve).toHaveBeenCalledWith({
        bankCode: '044',
        accountNumber: '0123456789',
      }),
    )
    expect(await within(dialog).findByText('ADA OKAFOR')).toBeInTheDocument()
    await user.selectOptions(within(dialog).getByLabelText('Select Category'), 'c7')
    await user.click(within(dialog).getByRole('button', { name: 'Add beneficiary' }))
    await waitFor(() =>
      expect(beneficiariesApi.create).toHaveBeenCalledWith({
        bankCode: '044',
        accountNumber: '0123456789',
        categoryId: 'c7',
      }),
    )
    const table = await screen.findByRole('table', { name: 'Beneficiaries' })
    expect(within(table).getByText('*****6789')).toBeInTheDocument()
    expect(within(table).queryByText('0123456789')).not.toBeInTheDocument()
  })

  it('"Save and create split rule" adds the beneficiary, then opens Split Rules for it', async () => {
    const user = userEvent.setup()
    vi.mocked(walletsApi.list).mockResolvedValue([])
    vi.mocked(beneficiariesApi.resolve).mockResolvedValue({
      bankCode: '044',
      bankName: 'Access Bank',
      accountNumber: '0123456789',
      accountName: 'ADA OKAFOR',
    })
    vi.mocked(beneficiariesApi.create).mockResolvedValue({
      ...beneficiary,
      accountNumber: '0123456789',
      narration: null,
      totalAllocated: kobo(0),
      linkedRule: null,
    })
    const { router } = renderRoutes(routes, {
      preloadedState: approved(),
      initialEntries: ['/destinations?tab=beneficiaries'],
    })
    await screen.findByText('No beneficiary yet')
    await user.click(screen.getAllByRole('button', { name: 'Add beneficiary' })[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Add Recipient/Beneficiary' })
    await user.selectOptions(
      await within(dialog)
        .findByRole('option', { name: 'Access Bank' })
        .then((o) => o.closest('select')!),
      '044',
    )
    await user.type(within(dialog).getByLabelText('Account Number (10 Digits)'), '0123456789')
    expect(await within(dialog).findByText('ADA OKAFOR')).toBeInTheDocument()
    await user.selectOptions(within(dialog).getByLabelText('Select Category'), 'c7')
    await user.click(within(dialog).getByRole('button', { name: 'Save and create split rule' }))
    await waitFor(() => expect(beneficiariesApi.create).toHaveBeenCalled())
    expect(await screen.findByRole('heading', { name: 'Split rules stub' })).toBeInTheDocument()
    expect(router.state.location.search).toBe(`?destination=beneficiary:${beneficiary.id}`)
  })
})
