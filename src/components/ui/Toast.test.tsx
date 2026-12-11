import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from './Toast'
import { useToast } from './toastContext'
import { Button } from './Button'

function Trigger() {
  const { toast } = useToast()
  return (
    <>
      <Button
        onClick={() => toast({ title: 'Saved', description: 'Rule updated', variant: 'success' })}
      >
        Notify
      </Button>
      <Button onClick={() => toast({ title: 'Failed', variant: 'error' })}>Fail</Button>
    </>
  )
}

describe('Toast', () => {
  it('shows a toast, announces it politely, and dismisses on click', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Notify' }))
    expect(screen.getByTestId('toast')).toHaveTextContent('Saved')
    expect(screen.getByRole('status')).toHaveTextContent('Saved. Rule updated')
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument()
  })

  it('announces errors assertively and auto-dismisses after the duration', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Fail' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Failed')
    act(() => {
      vi.advanceTimersByTime(8000)
    })
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('throws when used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/)
    vi.restoreAllMocks()
  })
})
