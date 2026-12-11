import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { renderRoutes } from '@/test/render'
import { Component as SignUpPage } from './SignUpPage'

vi.mock('@/api/auth', () => ({
  authApi: {
    signup: vi.fn(),
    verifyEmail: vi.fn(),
    resendCode: vi.fn(),
    setPassword: vi.fn(),
  },
}))

const routes: RouteObject[] = [
  { path: '/sign-up', element: <SignUpPage /> },
  { path: '/sign-in', element: <h1>Sign in</h1> },
  { path: '/dashboard', element: <h1>Dashboard</h1> },
  { path: '/kyc', element: <h1>KYC</h1> },
]

const user = {
  id: 'u1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  email: 'user@example.com',
  firstName: 'Ada',
  lastName: 'Okafor',
} as never

// Multi-step form flows share jsdom workers; under full-suite load they exceed the 5 s default.
vi.setConfig({ testTimeout: 15_000 })

describe('SignUpPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('walks details → code boxes → password and shows the welcome modal', async () => {
    vi.mocked(authApi.signup).mockResolvedValue({
      message: 'ok',
      email: 'user@example.com',
      resendAvailableInSeconds: 60,
    })
    vi.mocked(authApi.verifyEmail).mockResolvedValue({
      message: 'ok',
      setupToken: 'setup',
      setupTokenExpiresIn: 600,
      user,
    })
    vi.mocked(authApi.setPassword).mockResolvedValue({
      accessToken: 'abc',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user,
      onboarding: { kycStatus: 'not_started' } as never,
    } as never)
    const { router } = renderRoutes(routes, { initialEntries: ['/sign-up'] })

    expect(screen.getByRole('heading', { level: 1, name: 'Create an account' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('First Name'), 'Ada')
    await userEvent.type(screen.getByLabelText('Last Name'), 'Okafor')
    await userEvent.type(screen.getByLabelText('Email address'), 'user@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Please check your email' }),
    ).toBeInTheDocument()
    const boxes = screen.getAllByRole('textbox', { name: /Digit \d of 6/ })
    expect(boxes).toHaveLength(6)
    expect(boxes[0]).toHaveFocus()
    await userEvent.keyboard('184269')
    expect(boxes[5]).toHaveValue('9')
    await userEvent.click(screen.getByRole('button', { name: 'Verify email' }))
    await waitFor(() =>
      expect(authApi.verifyEmail).toHaveBeenCalledWith('user@example.com', '184269'),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create a password' }),
    ).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Password'), 'Str0ng!Pass')
    await userEvent.type(screen.getByLabelText('Confirm password'), 'Str0ng!Pass')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    const dialog = await screen.findByRole('dialog', { name: 'Welcome to PaySplit, Ada' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText('Profile & Identity Verification')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Continue to KYC' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/kyc'))
  })

  it('pastes a code into the boxes and reports an invalid code on the group', async () => {
    vi.mocked(authApi.verifyEmail).mockRejectedValue({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid code',
      network: false,
      offline: false,
    })
    renderRoutes(routes, {
      initialEntries: [{ pathname: '/sign-up', state: { step: 'verify' } } as never],
      preloadedState: {
        auth: {
          token: null,
          tokenExpiresAt: null,
          user: null,
          onboarding: null,
          status: 'idle',
          sessionCheck: 'idle',
          error: null,
          pendingEmail: 'user@example.com',
          setupToken: null,
          resendAvailableInSeconds: 0,
          justSignedUp: false,
          signedOutReason: null,
        } as never,
      },
    })
    expect(screen.getByText("We've sent a code to user@example.com")).toBeInTheDocument()
    const first = screen.getByRole('textbox', { name: 'Digit 1 of 6' })
    await userEvent.click(first)
    await userEvent.paste('123456')
    expect(screen.getByRole('textbox', { name: 'Digit 6 of 6' })).toHaveValue('6')
    await userEvent.click(screen.getByRole('button', { name: 'Verify email' }))
    expect(await screen.findByText('That code is invalid or has expired.')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Verification code' })).toHaveAccessibleDescription(
      'That code is invalid or has expired.',
    )
  })
})
