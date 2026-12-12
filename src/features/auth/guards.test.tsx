import { screen, waitFor } from '@testing-library/react'
import type { RouteObject } from 'react-router-dom'
import type { Onboarding } from '@/api/types'
import { paths } from '@/app/routes'
import { onboardingFixture } from '@/features/dashboard/dashboardFixtures'
import { authedState, renderRoutes } from '@/test/render'
import { HomeRoute, RequireAuth, RedirectIfAuthenticated, homeFor } from './components/guards'

const routes: RouteObject[] = [
  { path: '/', element: <HomeRoute />, children: [{ index: true, element: <h1>Landing</h1> }] },
  {
    element: <RedirectIfAuthenticated />,
    children: [
      { path: '/sign-in', element: <h1>Sign in</h1> },
      { path: '/sign-up', element: <h1>Sign up</h1> },
      { path: '/forgot-password', element: <h1>Forgot password</h1> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/dashboard', element: <h1>Dashboard</h1> },
      { path: '/kyc', element: <h1>KYC</h1> },
    ],
  },
]

const publicPaths = [paths.home, paths.signIn, paths.signUp, paths.forgotPassword]

describe('homeFor', () => {
  it.each<[string, Onboarding | null | undefined, string]>([
    ['kyc', onboardingFixture({ nextStep: 'kyc', kycStatus: 'not_started' }), paths.kyc],
    [
      'kyc in progress',
      onboardingFixture({ nextStep: 'kyc', kycStatus: 'in_progress' }),
      paths.kyc,
    ],
    [
      'kyc pending review',
      onboardingFixture({ nextStep: 'kyc', kycStatus: 'pending' }),
      paths.dashboard,
    ],
    ['setup', onboardingFixture({ nextStep: 'setup' }), paths.dashboard],
    ['dashboard', onboardingFixture({ nextStep: 'dashboard' }), paths.dashboard],
    ['unknown value', onboardingFixture({ nextStep: 'something_new' }), paths.dashboard],
    ['missing object', null, paths.dashboard],
    ['still loading', undefined, paths.dashboard],
  ])('%s → %s', (_label, onboarding, expected) => {
    const destination = homeFor(onboarding)
    expect(destination).toBe(expected)
    // Both destinations are protected routes that never redirect a signed-in user.
    expect(publicPaths).not.toContain(destination)
  })
})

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

  it('shows the landing page to visitors', () => {
    renderRoutes(routes, { initialEntries: ['/'] })
    expect(screen.getByRole('heading', { name: 'Landing' })).toBeInTheDocument()
  })

  describe.each<[string, Onboarding | null, string]>([
    ['a returning user', onboardingFixture({ nextStep: 'dashboard' }), '/dashboard'],
    ['a user mid-setup', onboardingFixture({ nextStep: 'setup' }), '/dashboard'],
    ['a new user', onboardingFixture({ nextStep: 'kyc', kycStatus: 'not_started' }), '/kyc'],
    ['onboarding not loaded yet', null, '/dashboard'],
  ])('%s', (_label, onboarding, home) => {
    it.each(publicPaths)('visiting %s lands on their home screen and stays there', async (path) => {
      const { router } = renderRoutes(routes, {
        initialEntries: [path],
        preloadedState: authedState({ onboarding }),
      })
      await waitFor(() => expect(router.state.location.pathname).toBe(home))
      // A redirect loop would keep changing the location; give it a tick and check it settled.
      await new Promise((r) => setTimeout(r, 20))
      expect(router.state.location.pathname).toBe(home)
      expect(router.state.navigation.state).toBe('idle')
    })
  })
})
