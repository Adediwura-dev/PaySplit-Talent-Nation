import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Badge } from './Badge'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { Skeleton, SkeletonText } from './Skeleton'
import { Spinner } from './Spinner'
import { Card, CardHeader } from './Card'

describe('Badge', () => {
  it('renders its text so status is not colour-only', () => {
    render(
      <Badge variant="success" dot>
        Success
      </Badge>,
    )
    expect(screen.getByText('Success')).toBeInTheDocument()
  })
})

describe('Skeleton', () => {
  it('is hidden from assistive tech', () => {
    const { container } = render(
      <>
        <Skeleton className="h-4" />
        <SkeletonText lines={2} />
      </>,
    )
    for (const el of container.querySelectorAll('div'))
      expect(el).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('Spinner', () => {
  it('exposes a status with a label', () => {
    render(<Spinner label="Loading wallets" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading wallets')
  })
})

describe('EmptyState', () => {
  it('renders title, description and action', () => {
    render(
      <EmptyState
        title="No rules yet"
        description="Create one."
        action={<button>Add rule</button>}
      />,
    )
    expect(screen.getByRole('heading', { name: 'No rules yet' })).toBeInTheDocument()
    expect(screen.getByText('Create one.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add rule' })).toBeInTheDocument()
  })
})

describe('ErrorState', () => {
  it('is an alert with a working retry button', async () => {
    const onRetry = vi.fn()
    render(<ErrorState onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('shows offline copy', () => {
    render(<ErrorState offline />)
    expect(screen.getByRole('alert')).toHaveTextContent("You're offline")
  })
})

describe('Card', () => {
  it('renders as the requested element with a header', () => {
    render(
      <Card as="section" aria-label="Wallets">
        <CardHeader title="Wallets" description="Your pockets" headingLevel={3} />
      </Card>,
    )
    expect(screen.getByRole('region', { name: 'Wallets' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Wallets' })).toBeInTheDocument()
  })
})
