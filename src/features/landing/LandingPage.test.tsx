import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { routes } from '@/app/router'
import { HomeRoute, RedirectIfAuthenticated } from '@/features/auth/components/guards'
import { initialAuthState } from '@/features/auth/authSlice'
import { authedState, renderRoutes } from '@/test/render'
import { Component as LandingPage } from './pages/LandingPage'

vi.mock('@/api/auth', () => ({ authApi: { me: vi.fn(() => new Promise(() => undefined)) } }))

const stubRoutes: RouteObject[] = [
  { path: '/', element: <HomeRoute />, children: [{ index: true, element: <LandingPage /> }] },
  { path: '/dashboard', element: <h1>Dashboard stub</h1> },
  { path: '/sign-in', element: <h1>Sign in stub</h1> },
  { path: '/sign-up', element: <h1>Sign up stub</h1> },
]

describe('Landing page', () => {
  it('renders for signed-out visitors with both calls to action', async () => {
    renderRoutes(stubRoutes)
    expect(
      await screen.findByRole('heading', { level: 1, name: /We automate salary partitions/ }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Get started/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Sign in/ }).length).toBeGreaterThan(0)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(document.title).toContain('PaySplit')
    expect(screen.getByText(/Illustrative example only/)).toBeInTheDocument()
  })

  it('shows the laptop render as a real, eagerly loaded image with descriptive alt text', async () => {
    renderRoutes(stubRoutes, { initialEntries: ['/'] })
    const img = await screen.findByRole('img', { name: /Laptop showing the PaySplit dashboard/ })
    expect(img).not.toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('width', '1360')
    expect(img).toHaveAttribute('height', '632')
    expect(img.getAttribute('srcset')).toMatch(/680w.*1360w/)
  })

  it('sends "Get started" to sign-up and "Sign in" to sign-in', async () => {
    const user = userEvent.setup()
    const { router } = renderRoutes(stubRoutes)
    await screen.findByRole('heading', { level: 1 })
    await user.click(screen.getAllByRole('link', { name: /Get started/ })[0]!)
    expect(router.state.location.pathname).toBe('/sign-up')
    router.navigate('/')
    await screen.findByRole('heading', { level: 1, name: /We automate/ })
    await user.click(screen.getAllByRole('link', { name: /Sign in/ })[0]!)
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('redirects signed-in users to the dashboard', async () => {
    const { router } = renderRoutes(stubRoutes, { preloadedState: authedState() })
    await screen.findByRole('heading', { name: 'Dashboard stub' })
    expect(router.state.location.pathname).toBe('/dashboard')
  })

  it('shows a loading state while a restored session is being confirmed', async () => {
    const { router, store } = renderRoutes(stubRoutes, {
      preloadedState: {
        auth: {
          ...initialAuthState,
          token: 'restored',
          tokenExpiresAt: Date.now() + 60_000,
          user: null,
          sessionCheck: 'loading',
        },
      },
    })
    expect(screen.getByText('Checking your session')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
    // A 401 from /auth/me clears the session: the landing page appears.
    store.dispatch({ type: 'auth/signedOut', payload: 'expired' })
    await screen.findByRole('heading', { level: 1, name: /We automate/ })
    expect(router.state.location.pathname).toBe('/')
  })

  it('renders the 404 page with a link home for unknown routes', async () => {
    renderRoutes(routes, { initialEntries: ['/no-such-page'] })
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to home page' })).toHaveAttribute('href', '/')
  })

  it('redirects signed-in users away from sign-in and sign-up', async () => {
    const guarded: RouteObject[] = [
      {
        element: <RedirectIfAuthenticated />,
        children: [
          { path: '/sign-in', element: <h1>Sign in stub</h1> },
          { path: '/sign-up', element: <h1>Sign up stub</h1> },
        ],
      },
      { path: '/dashboard', element: <h1>Dashboard stub</h1> },
    ]
    for (const entry of ['/sign-in', '/sign-up']) {
      const { router, unmount } = renderRoutes(guarded, {
        preloadedState: authedState(),
        initialEntries: [entry],
      })
      await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
      unmount()
    }
  })
})
