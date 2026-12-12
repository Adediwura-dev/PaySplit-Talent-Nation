import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('boots to the landing page for anonymous users', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /We automate salary partitions/ },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/')
  })

  it('shows a configuration error instead of hanging when the API base URL is missing', () => {
    vi.stubEnv('VITE_API_BASE_URL', '')
    try {
      render(<App />)
      expect(
        screen.getByRole('heading', { level: 1, name: 'PaySplit is not configured' }),
      ).toBeInTheDocument()
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
