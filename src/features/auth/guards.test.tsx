import { screen } from '@testing-library/react'
import type { RouteObject } from 'react-router-dom'
import { RequireAuth, RedirectIfAuthenticated } from './components/guards'
import { authedState, renderRoutes } from '@/test/render'

const routes: RouteObject[] = [
  {
    element: <RedirectIfAuthenticated />,
    children: [{ path: '/sign-in', element: <h1>Sign in</h1> }],
  },
  { element: <RequireAuth />, children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }] },
]

describe('route guards', () => {
  it('redirects anonymous users to sign-in and remembers where they were going', () => {
    const { router } = renderRoutes(routes, { initialEntries: ['/dashboard?tab=1'] })
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.state).toEqual({ from: '/dashboard?tab=1' })
  })

  it('lets authenticated users through', () => {
    renderRoutes(routes, { initialEntries: ['/dashboard'], preloadedState: authedState() })
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('sends authenticated users away from sign-in', () => {
    const { router } = renderRoutes(routes, {
      initialEntries: ['/sign-in'],
      preloadedState: authedState(),
    })
    expect(router.state.location.pathname).toBe('/dashboard')
  })
})
