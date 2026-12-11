import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { selectIsAuthenticated } from '../authSlice'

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
