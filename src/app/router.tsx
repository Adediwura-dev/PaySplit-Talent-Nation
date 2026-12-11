import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { paths } from './routes'
import { RequireAuth, RedirectIfAuthenticated } from '@/features/auth/components/guards'
import { AppShell } from '@/components/layout/AppShell'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'
import { NotFoundPage } from '@/components/layout/NotFoundPage'

// Route pages are lazy-loaded; each module exports `Component`.
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: paths.home, element: <Navigate to={paths.dashboard} replace /> },
      {
        element: <RedirectIfAuthenticated />,
        children: [
          { path: paths.signIn, lazy: () => import('@/features/auth/pages/SignInPage') },
          { path: paths.signUp, lazy: () => import('@/features/auth/pages/SignUpPage') },
          {
            path: paths.forgotPassword,
            lazy: () => import('@/features/auth/pages/ForgotPasswordPage'),
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              {
                path: paths.dashboard,
                lazy: () => import('@/features/dashboard/pages/DashboardPage'),
              },
              { path: paths.kyc, lazy: () => import('@/features/kyc/pages/KycPage') },
              {
                path: paths.transactions,
                lazy: () => import('@/features/transactions/pages/TransactionsPage'),
              },
              {
                path: paths.destinations,
                lazy: () => import('@/features/wallets/pages/DestinationsPage'),
              },
              {
                path: paths.splitRules,
                lazy: () => import('@/features/rules/pages/SplitRulesPage'),
              },
              {
                path: paths.settings,
                lazy: () => import('@/features/settings/pages/SettingsPage'),
              },
              {
                path: paths.notifications,
                lazy: () => import('@/features/notifications/pages/NotificationsPage'),
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
