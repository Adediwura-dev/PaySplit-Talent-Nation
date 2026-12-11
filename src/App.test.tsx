import { render, screen } from '@testing-library/react'
import App from '@/App'

describe('App', () => {
  it('renders a level-1 heading', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
  })
})
