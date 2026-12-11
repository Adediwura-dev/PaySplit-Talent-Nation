import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { makeStore, type AppStore, type RootState } from '@/app/store'
import { initialAuthState, type AuthState } from '@/features/auth/authSlice'

export interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  preloadedState?: Partial<RootState>
  store?: AppStore
}

/** Render with Redux + toasts, no router. */
export function renderWithProviders(
  ui: ReactElement,
  { preloadedState, store, ...options }: RenderWithProvidersOptions = {},
) {
  const testStore = store ?? makeStore({ preloadedState })
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <AppProviders store={testStore}>{children}</AppProviders>
  )
  return { store: testStore, ...render(ui, { wrapper: Wrapper, ...options }) }
}

export interface RenderRoutesOptions extends RenderWithProvidersOptions {
  initialEntries?: string[]
}

/** Render a route tree in a memory router, with Redux + toasts. */
export function renderRoutes(
  routes: RouteObject[],
  { initialEntries = ['/'], preloadedState, store, ...options }: RenderRoutesOptions = {},
) {
  const testStore = store ?? makeStore({ preloadedState })
  const router = createMemoryRouter(routes, { initialEntries })
  const result = render(
    <AppProviders store={testStore}>
      <RouterProvider router={router} />
    </AppProviders>,
    options,
  )
  return { store: testStore, router, ...result }
}

export function authedState(overrides: Partial<AuthState> = {}): { auth: AuthState } {
  return {
    auth: {
      ...initialAuthState,
      token: 'test-token',
      tokenExpiresAt: Date.now() + 60_000,
      user: {
        id: 'u1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        email: 'user@example.com',
        firstName: 'Ada',
        lastName: 'Okafor',
        phoneNumber: null,
        countryCode: null,
        currencyCode: null,
        profileImageUrl: null,
        isEmailVerified: true,
        passwordSetAt: '2026-01-01T00:00:00.000Z',
        kycStatus: 'not_started',
        isActive: true,
        lastLoginAt: null,
        role: 'user',
      },
      onboarding: null,
      status: 'succeeded',
      ...overrides,
    },
  }
}
