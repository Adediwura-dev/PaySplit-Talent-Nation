import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { renderRoutes } from '@/test/render'
import { Component as SignInPage } from './SignInPage'

vi.mock('@/api/auth', () => ({ authApi: { login: vi.fn() } }))

const routes: RouteObject[] = [
  { path: '/sign-in', element: <SignInPage /> },
  { path: '/sign-up', element: <h1>Sign up</h1> },
  { path: '/dashboard', element: <h1>Dashboard</h1> },
  { path: '/kyc', element: <h1>KYC</h1> },
]

describe('SignInPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('validates before calling the API and links errors to fields', async () => {
    renderRoutes(routes, { initialEntries: ['/sign-in'] })
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter your email address')).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it('signs in and navigates to the dashboard', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      accessToken: 'abc',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: { firstName: 'Ada' } as never,
      onboarding: { kycStatus: 'not_started' } as never,
    })
    const { router } = renderRoutes(routes, { initialEntries: ['/sign-in'] })
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'P@ssw0rd!')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
    expect(authApi.login).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'P@ssw0rd!',
      rememberMe: false,
    })
  })

  it('sends a user whose next step is KYC to the KYC page', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      accessToken: 'abc',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: { firstName: 'Ada' } as never,
      onboarding: { kycStatus: 'not_started', nextStep: 'kyc' } as never,
    })
    const { router } = renderRoutes(routes, { initialEntries: ['/sign-in'] })
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'P@ssw0rd!')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/kyc'))
  })

  it('shows invalid credentials on the password field', async () => {
    vi.mocked(authApi.login).mockRejectedValue({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
      network: false,
      offline: false,
    })
    renderRoutes(routes, { initialEntries: ['/sign-in'] })
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
  })

  it('resumes signup verification when the account setup is incomplete', async () => {
    vi.mocked(authApi.login).mockRejectedValue({
      status: 401,
      code: 'ACCOUNT_SETUP_INCOMPLETE',
      message: 'Finish setup',
      network: false,
      offline: false,
      details: { resendAvailableInSeconds: 60 },
    })
    const { router, store } = renderRoutes(routes, { initialEntries: ['/sign-in'] })
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'P@ssw0rd!')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-up'))
    expect(store.getState().auth.pendingEmail).toBe('user@example.com')
  })

  it('describes the remember-me checkbox with the shared-device warning', () => {
    renderRoutes(routes, { initialEntries: ['/sign-in'] })
    expect(
      screen.getByRole('checkbox', { name: 'Remember for 30 days' }),
    ).toHaveAccessibleDescription("Don't use on shared devices.")
  })

  it('toggles password visibility with an accessible button', async () => {
    renderRoutes(routes, { initialEntries: ['/sign-in'] })
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
