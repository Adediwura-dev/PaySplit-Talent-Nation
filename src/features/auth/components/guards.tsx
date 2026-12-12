import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Spinner } from '@/components/ui'
import type { Onboarding } from '@/api/types'
import {
  selectIsAuthenticated,
  selectOnboarding,
  selectSessionCheck,
  selectUser,
} from '../authSlice'

/**
 * The only place the post-login destination is decided (sign-in, "/" and the auth pages all
 * use it). A user whose next step is KYC goes to the KYC page unless the review is pending
 * (nothing to do there); everyone else goes to the dashboard, which carries the onboarding
 * banner and the setup modal. Missing, still-loading or unknown onboarding falls back to the
 * dashboard. Both results are protected routes that never redirect a signed-in user, so this
 * cannot form a redirect loop with the guards below.
 */
// Kept next to the guards on purpose (one file decides every redirect); the rule only affects HMR.
// eslint-disable-next-line react-refresh/only-export-components
export function homeFor(onboarding: Onboarding | null | undefined): string {
  if (onboarding?.nextStep === 'kyc' && onboarding.kycStatus !== 'pending') return paths.kyc
  return paths.dashboard
}

/** Protected routes: unauthenticated users are sent to sign-in and brought back after. */
export function RequireAuth() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const location = useLocation()
  if (!isAuthenticated) {
    return (
      <Navigate to={paths.signIn} replace state={{ from: location.pathname + location.search }} />
    )
  }
  return <Outlet />
}

/** Public auth pages: signed-in users go to their home screen instead. */
export function RedirectIfAuthenticated() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const onboarding = useAppSelector(selectOnboarding)
  if (isAuthenticated) return <Navigate to={homeFor(onboarding)} replace />
  return <Outlet />
}

/**
 * "/": visitors see the landing page; signed-in users go to `homeFor`. A session restored
 * from storage waits for `GET /auth/me` (App dispatches it on boot) so the landing page never
 * flashes before the redirect. If that check fails for a network reason the dashboard takes
 * over and shows its own error state; a 401 clears the session and the landing page renders.
 */
export function HomeRoute() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const user = useAppSelector(selectUser)
  const onboarding = useAppSelector(selectOnboarding)
  const sessionCheck = useAppSelector(selectSessionCheck)
  if (isAuthenticated && (user || sessionCheck === 'failed')) {
    return <Navigate to={homeFor(onboarding)} replace />
  }
  if (isAuthenticated) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-surface-dark" aria-busy="true">
        <Spinner size="lg" label="Checking your session" className="text-white" />
      </main>
    )
  }
  return <Outlet />
}
