import { screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { render } from '@testing-library/react'
import { transactionFixture } from '@/features/dashboard/dashboardFixtures'
import { kobo } from '@/lib/money'
import { TransactionTable } from './TransactionTable'

const rows = [
  transactionFixture({ id: 'in', title: 'Transfer from Acme Ltd' }),
  transactionFixture({
    id: 'wallet',
    type: 'wallet_allocation',
    title: 'Dec Trip Fund Wallet',
    direction: 'out',
    amount: kobo(10_000_000),
    signedAmount: kobo(-10_000_000),
    destination: { type: 'wallet', id: 'w1', name: 'Dec Trip Fund' },
    status: 'pending',
  }),
  transactionFixture({
    id: 'bene',
    type: 'beneficiary_transfer',
    title: 'Transfer to Glory Adebayo',
    direction: 'out',
    amount: kobo(5_000_050),
    signedAmount: kobo(-5_000_050),
    destination: { type: 'beneficiary', id: 'b1', name: 'Glory Adebayo' },
    status: 'failed',
  }),
]

function renderTable(matches: boolean | null) {
  if (matches === null) {
    // jsdom has no matchMedia: the hook falls back to the desktop table.
    delete (window as { matchMedia?: unknown }).matchMedia
  } else {
    window.matchMedia = vi.fn().mockReturnValue({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList)
  }
  return render(
    <MemoryRouter>
      <TransactionTable
        rows={rows}
        loading={false}
        error={null}
        onRetry={() => {}}
        caption="Ledger"
      />
    </MemoryRouter>,
  )
}

describe('TransactionTable', () => {
  it('shows the sign, a direction word and a status word, never colour alone', () => {
    renderTable(null)
    const table = screen.getByRole('table', { name: 'Ledger' })
    const [, salary, wallet, beneficiary] = within(table).getAllByRole('row')
    expect(salary).toHaveTextContent('+₦850,000')
    expect(within(salary!).getByText('Money in')).toBeInTheDocument()
    expect(within(salary!).getByText('Success')).toBeInTheDocument()
    expect(within(salary!).getByText('+₦850,000')).toHaveClass('text-success-700')

    expect(wallet).toHaveTextContent('−₦100,000')
    expect(within(wallet!).getByText('Money out')).toBeInTheDocument()
    expect(within(wallet!).getByText('Processing')).toBeInTheDocument()
    expect(within(wallet!).getByText('−₦100,000')).toHaveClass('text-primary')

    expect(within(beneficiary!).getByText('−₦50,000.50')).toHaveClass('text-danger-700')
    expect(within(beneficiary!).getByText('Failed')).toBeInTheDocument()
    expect(within(table).getAllByRole('columnheader')).toHaveLength(7)
    expect(screen.getByRole('link', { name: 'Open Dec Trip Fund Wallet' })).toHaveAttribute(
      'href',
      '/transactions/wallet',
    )
  })

  it('becomes a card list on narrow screens', () => {
    renderTable(false)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Ledger' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(within(list).getByRole('link', { name: /Transfer to Glory Adebayo/ })).toHaveAttribute(
      'href',
      '/transactions/bene',
    )
    expect(within(list).getByText('−₦50,000.50')).toBeInTheDocument()
  })
})
