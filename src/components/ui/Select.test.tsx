import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Select } from './Select'

const options = [
  { value: 'NG', label: 'Nigeria' },
  { value: 'GH', label: 'Ghana' },
]

describe('Select', () => {
  it('renders a labelled select with a disabled placeholder', async () => {
    render(<Select label="Country" options={options} placeholder="Choose a country" />)
    const select = screen.getByLabelText('Country')
    expect(select).toHaveValue('')
    expect(screen.getByRole('option', { name: 'Choose a country' })).toBeDisabled()
    await userEvent.selectOptions(select, 'GH')
    expect(select).toHaveValue('GH')
  })

  it('exposes errors to assistive tech', () => {
    render(<Select label="Country" options={options} error="Pick a country" />)
    const select = screen.getByLabelText('Country')
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute('aria-describedby', screen.getByText('Pick a country').id)
  })
})
