import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Spinner } from '@/components/ui'
import { selectIsAuthenticated, selectSessionCheck, selectUser } from '../authSlice'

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

/** Public auth pages: signed-in users go to the dashboard instead. */
export function RedirectIfAuthenticated() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  if (isAuthenticated) return <Navigate to={paths.dashboard} replace />
  return <Outlet />
}

/**
 * "/": visitors see the landing page; signed-in users go to the dashboard. A session restored
 * from storage waits for `GET /auth/me` (App dispatches it on boot) so the landing page never
 * flashes before the redirect. If that check fails for a network reason the dashboard takes
 * over and shows its own error state; a 401 clears the session and the landing page renders.
 */
export function HomeRoute() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const user = useAppSelector(selectUser)
  const sessionCheck = useAppSelector(selectSessionCheck)
  if (isAuthenticated && (user || sessionCheck === 'failed')) {
    return <Navigate to={paths.dashboard} replace />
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
