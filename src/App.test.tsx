import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('boots to the sign-in page for anonymous users', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome back' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/sign-in')
  })
})
