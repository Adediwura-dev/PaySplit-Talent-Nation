import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { transactionsApi, type TransactionDetail } from '@/api/transactions'
import { transactionFixture } from '@/features/dashboard/dashboardFixtures'
import * as download from '@/lib/download'
import { kobo } from '@/lib/money'
import { authedState, renderRoutes } from '@/test/render'
import { Component as TransactionsPage } from './TransactionsPage'

vi.mock('@/api/transactions', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
  ...(await importOriginal()),
  transactionsApi: { list: vi.fn(), get: vi.fn(), export: vi.fn() },
}))

// Multi-step filter flows share jsdom workers; under full-suite load they exceed the 5 s default.
vi.setConfig({ testTimeout: 15_000 })

const routes: RouteObject[] = [
  { path: '/transactions', element: <TransactionsPage /> },
  { path: '/transactions/:id', element: <TransactionsPage /> },
  { path: '/split-rules', element: <h1>Split Rules stub</h1> },
]

const page = (rows = [transactionFixture()], total = rows.length) => ({
  data: rows,
  pagination: { total, page: 1, limit: 10, pages: Math.max(1, Math.ceil(total / 10)) },
})

const detailFixture = (overrides: Partial<TransactionDetail> = {}): TransactionDetail => ({
  ...transactionFixture({
    id: 'tx-wallet',
    type: 'wallet_allocation',
    title: 'Dec Trip Fund Wallet',
    direction: 'out',
    amount: kobo(15_000_000),
    signedAmount: kobo(-15_000_000),
    destination: { type: 'wallet', id: 'w1', name: 'Dec Trip Fund' },
    narration: 'Emergency Buffer <b>rule</b>',
    completedAt: '2026-10-25T08:00:00.000Z',
  }),
  recipient: {
    name: 'Emergency Buffer',
    type: 'wallet',
    bankName: null,
    maskedAccountNumber: null,
  },
  settlementReference: 'PAY-20261025-9901',
  providerReference: null,
  splitRuleId: 'r1',
  ...overrides,
})

const apiError = (status: number, code: string) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: { status, data: { statusCode: status, error: 'Error', message: code, code } },
  })

const open = (entry = '/transactions') =>
  renderRoutes(routes, { initialEntries: [entry], preloadedState: authedState() })

describe('TransactionsPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads filters from the URL, requests them, and writes changes back', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(page())
    const { router } = open('/transactions?tab=wallet&status=pending&from=2026-12-01&page=2')
    await waitFor(() =>
      expect(transactionsApi.list).toHaveBeenLastCalledWith({
        type: 'wallet',
        status: 'pending',
        from: '2026-12-01',
        page: 2,
        limit: 10,
      }),
    )
    expect(screen.getByRole('tab', { name: 'Wallet' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByLabelText('Status')).toHaveValue('pending')

    await userEvent.selectOptions(screen.getByLabelText('Direction'), 'out')
    expect(router.state.location.search).toBe(
      '?tab=wallet&direction=out&status=pending&from=2026-12-01',
    )
    await userEvent.type(screen.getByLabelText('Search'), 'rent')
    await waitFor(() => expect(router.state.location.search).toContain('q=rent'))
    await waitFor(() =>
      expect(transactionsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'rent', direction: 'out', page: 1 }),
      ),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(router.state.location.search).toBe('')
    expect(screen.getByLabelText('Search')).toHaveValue('')
  })

  it('blocks an inverted date range client-side instead of sending it', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(page())
    open('/transactions?from=2026-12-12&to=2026-12-01')
    expect(screen.getByText('The end date must be on or after the start date.')).toBeInTheDocument()
    expect(screen.getByLabelText('To')).toHaveAttribute('aria-invalid', 'true')
    expect(transactionsApi.list).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Export Statement CSV' })).toBeDisabled()
  })

  it('shows loading, then the rows, the result count and a processing banner that refreshes', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(
      page(
        [
          transactionFixture(),
          transactionFixture({ id: 't2', status: 'pending', title: 'Transfer to Glory' }),
        ],
        26,
      ),
    )
    open()
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument()
    const table = await screen.findByRole('table', { name: 'Transaction and splits history' })
    expect(within(table).getAllByText('+₦850,000')).toHaveLength(2)
    expect(screen.getByText('26 transactions found, showing 2.')).toBeInTheDocument()
    expect(screen.getByText(/of 26 activity entries/)).toBeInTheDocument()
    expect(screen.getByText(/1 transaction is still processing/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    await waitFor(() => expect(transactionsApi.list).toHaveBeenCalledTimes(2))
  })

  it('tells first-time users to set up rules, and filtered users to clear filters', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(page([]))
    const { router } = open()
    expect(await screen.findByText('No transactions yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Set up split rules' })).toHaveAttribute(
      'href',
      '/split-rules',
    )
    expect(screen.getByRole('button', { name: 'Export Statement CSV' })).toBeDisabled()

    await userEvent.click(screen.getByRole('tab', { name: 'Beneficiary' }))
    expect(await screen.findByText('No transactions match')).toBeInTheDocument()
    // one button in the filter row, one in the empty state
    const clear = screen.getAllByRole('button', { name: 'Clear filters' })
    expect(clear).toHaveLength(2)
    await userEvent.click(clear[1]!)
    expect(router.state.location.search).toBe('')
  })

  it('shows an error with retry', async () => {
    vi.mocked(transactionsApi.list)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(page())
    open()
    expect(await screen.findByText("Couldn't load activity")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('opens the receipt from the URL, renders it as text, prints, and closes back to the list', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(page())
    vi.mocked(transactionsApi.get).mockResolvedValue(detailFixture())
    const print = vi.fn()
    vi.stubGlobal('print', print)
    const { router } = open('/transactions/tx-wallet?tab=wallet')
    const dialog = await screen.findByRole('dialog', { name: 'Transaction Details' })
    expect(transactionsApi.get).toHaveBeenCalledWith('tx-wallet')
    expect(await within(dialog).findByText('Total Disbursed Amount')).toBeInTheDocument()
    expect(within(dialog).getByText('₦150,000')).toBeInTheDocument()
    expect(within(dialog).getByText('Success')).toBeInTheDocument()
    expect(within(dialog).getByText('Emergency Buffer')).toBeInTheDocument()
    expect(within(dialog).getByText('Wallet')).toBeInTheDocument()
    expect(within(dialog).getByText('Oct 25, 2026 at 09:00 AM')).toBeInTheDocument()
    expect(within(dialog).getByText('Ref: PAY-20261025-9901')).toBeInTheDocument()
    // user-controlled text is rendered literally
    expect(within(dialog).getByText('Emergency Buffer <b>rule</b>')).toBeInTheDocument()
    expect(dialog.querySelector('b')).toBeNull()
    expect(within(dialog).getByRole('link', { name: 'View your split rules' })).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Export receipt' }))
    expect(print).toHaveBeenCalledTimes(1)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(router.state.location.pathname).toBe('/transactions')
    expect(router.state.location.search).toBe('?tab=wallet')
    vi.unstubAllGlobals()
  })

  it('masks a beneficiary account number on the receipt and handles 404', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(page())
    vi.mocked(transactionsApi.get).mockResolvedValueOnce(
      detailFixture({
        recipient: {
          name: 'Glory Adebayo',
          type: 'beneficiary',
          bankName: 'GTBank',
          maskedAccountNumber: '0123456789',
        },
      }),
    )
    const { router } = open('/transactions/tx-wallet')
    const dialog = await screen.findByRole('dialog', { name: 'Transaction Details' })
    expect(await within(dialog).findByText('GTBank · ******6789')).toBeInTheDocument()

    vi.mocked(transactionsApi.get).mockRejectedValueOnce(apiError(404, 'TRANSACTION_NOT_FOUND'))
    await router.navigate('/transactions/missing')
    expect(await screen.findByText('Transaction not found')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Back to transactions' }))
    expect(router.state.location.pathname).toBe('/transactions')
  })

  it('exports the current filters as CSV with a loading state and a toast', async () => {
    vi.mocked(transactionsApi.list).mockResolvedValue(page([transactionFixture()], 5_001))
    let resolveExport!: (v: { blob: Blob; filename: string }) => void
    vi.mocked(transactionsApi.export).mockImplementation(
      () => new Promise((resolve) => (resolveExport = resolve)),
    )
    const save = vi.spyOn(download, 'downloadBlob').mockImplementation(() => {})
    open('/transactions?tab=wallet&from=2026-12-01')
    await screen.findByRole('table')
    expect(screen.getByText(/Statements include the first 5,000 transactions/)).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Export Statement CSV' })
    await userEvent.click(button)
    expect(transactionsApi.export).toHaveBeenCalledWith({ type: 'wallet', from: '2026-12-01' })
    expect(button).toBeDisabled()
    resolveExport({
      blob: new Blob(['Reference,Amount\r\n"PAY-1","1.00"\r\n'], { type: 'text/csv' }),
      filename: 'paysplit-statement-20261211.csv',
    })
    expect(await screen.findByText('Statement downloaded')).toBeInTheDocument()
    // the toast text is also mirrored into the live region
    expect(screen.getAllByText(/first 5,000 of 5,001 transactions/).length).toBeGreaterThan(0)
    expect(save).toHaveBeenCalledWith(expect.any(Blob), 'paysplit-statement-20261211.csv')
    await waitFor(() => expect(button).toBeEnabled())

    vi.mocked(transactionsApi.export).mockRejectedValueOnce(apiError(400, 'INVALID_DATE_RANGE'))
    await userEvent.click(button)
    expect(await screen.findByText("Couldn't export the statement")).toBeInTheDocument()
    save.mockRestore()
  })
})
