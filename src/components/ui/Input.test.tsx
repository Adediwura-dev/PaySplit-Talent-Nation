import { render, screen } from '@testing-library/react'
import { Input } from './Input'

describe('Input', () => {
  it('associates the visible label with the input', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).toBeInstanceOf(HTMLInputElement)
  })

  it('links hint text via aria-describedby', () => {
    render(<Input label="Phone" hint="Include your country code" />)
    const input = screen.getByLabelText('Phone')
    const hint = screen.getByText('Include your country code')
    expect(input).toHaveAttribute('aria-describedby', hint.id)
  })

  it('marks invalid and links the error message, replacing the hint', () => {
    render(<Input label="BVN" hint="11 digits" error="BVN must be 11 digits" />)
    const input = screen.getByLabelText('BVN')
    const error = screen.getByText('BVN must be 11 digits')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', error.id)
    expect(error).toHaveAttribute('aria-live', 'polite')
    expect(screen.queryByText('11 digits')).not.toBeInTheDocument()
  })

  it('renders leading addon content while keeping the label association', () => {
    render(<Input label="Mobile" leading="+234" />)
    expect(screen.getByText('+234')).toBeInTheDocument()
    expect(screen.getByLabelText('Mobile')).toBeInstanceOf(HTMLInputElement)
  })
})
