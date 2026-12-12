import { BOOT_TIMEOUT_MS, client } from './client'
import { invalidResponse } from './errors'
import type { Onboarding, User } from './types'

export interface SignupInput {
  firstName: string
  lastName: string
  email: string
}

/** docs/api-samples/auth.signup.json */
export interface SignupResponse {
  message: string
  email: string
  resendAvailableInSeconds: number
}

/** docs/api-samples/auth.email.verify.json */
export interface VerifyEmailResponse {
  message: string
  setupToken: string
  setupTokenExpiresIn: number
  user: User
}

export interface ResendCodeResponse {
  message: string
  resendAvailableInSeconds: number
}

/** docs/api-samples/auth.password.set.json and auth.login.json */
export interface SessionResponse {
  accessToken: string
  tokenType: 'Bearer'
  /** Seconds until the access token expires (86400, or 30 days with rememberMe). */
  expiresIn: number
  user: User
  onboarding: Onboarding
}

/** docs/api-samples/auth.me.json */
export interface MeResponse {
  user: User
  onboarding: Onboarding
}

export interface LoginInput {
  email: string
  password: string
  rememberMe?: boolean
}

export const authApi = {
  signup: (input: SignupInput) =>
    client
      .post<SignupResponse>('/auth/signup', input, { skipAuthHandling: true })
      .then((r) => r.data),

  verifyEmail: (email: string, code: string) =>
    client
      .post<VerifyEmailResponse>('/auth/email/verify', { email, code }, { skipAuthHandling: true })
      .then((r) => r.data),

  resendCode: (email: string) =>
    client
      .post<ResendCodeResponse>('/auth/email/resend', { email }, { skipAuthHandling: true })
      .then((r) => r.data),

  /** Completes signup. Authenticated with the short-lived setupToken, not the session token. */
  setPassword: (setupToken: string, password: string, confirmPassword: string) =>
    client
      .post<SessionResponse>(
        '/auth/password/set',
        { password, confirmPassword },
        { headers: { Authorization: `Bearer ${setupToken}` }, skipAuthHandling: true },
      )
      .then((r) => r.data),

  login: (input: LoginInput) =>
    client
      .post<SessionResponse>('/auth/login', input, { skipAuthHandling: true })
      .then((r) => r.data),

  /**
   * Boot check of a restored session: 8 s timeout, no automatic retry (the screen offers one)
   * and the shape is verified, so a misconfigured base URL fails instead of hanging.
   */
  me: () =>
    client.get<MeResponse>('/auth/me', { timeout: BOOT_TIMEOUT_MS, noRetry: true }).then((r) => {
      const data: unknown = r.data
      const user = (data as { user?: { id?: unknown } } | null)?.user
      if (!data || typeof data !== 'object' || typeof user?.id !== 'string') {
        throw invalidResponse('/auth/me')
      }
      return r.data
    }),

  /** Revokes every token for the user (all devices). */
  logout: () => client.post<{ message: string }>('/auth/logout').then((r) => r.data),

  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) =>
    client
      .post<SessionResponse>('/auth/password/change', {
        currentPassword,
        newPassword,
        confirmPassword,
      })
      .then((r) => r.data),

  forgotPassword: (email: string) =>
    client
      .post<{ message: string; resendAvailableInSeconds?: number }>(
        '/auth/password/forgot',
        { email },
        { skipAuthHandling: true },
      )
      .then((r) => r.data),

  verifyResetCode: (email: string, code: string) =>
    client
      .post<{ message: string }>(
        '/auth/password/verify-code',
        { email, code },
        { skipAuthHandling: true },
      )
      .then((r) => r.data),

  resetPassword: (email: string, newPassword: string) =>
    client
      .post<{ message: string }>(
        '/auth/password/reset',
        { email, newPassword },
        { skipAuthHandling: true },
      )
      .then((r) => r.data),
}
