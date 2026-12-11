import { makeStore } from '@/app/store'
import { authApi } from '@/api/auth'
import { authedState } from '@/test/render'
import {
  initialAuthState,
  login,
  logout,
  selectIsAuthenticated,
  signedOut,
  setPassword,
  signup,
  verifyEmail,
} from './authSlice'

vi.mock('@/api/auth', () => ({
  authApi: {
    login: vi.fn(),
    signup: vi.fn(),
    verifyEmail: vi.fn(),
    setPassword: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
    resendCode: vi.fn(),
  },
}))

const session = {
  accessToken: 'abc',
  tokenType: 'Bearer' as const,
  expiresIn: 3600,
  user: authedState().auth.user!,
  onboarding: {
    emailVerified: true,
    passwordSet: true,
    profileCompleted: false,
    kycStatus: 'not_started' as const,
    kyc: { identityStatus: 'not_started' as const, livenessStatus: 'not_started' as const },
    setupChecklist: {
      salaryDateSet: false,
      hasWallet: false,
      hasBeneficiary: false,
      hasSplitRule: false,
      completed: false,
    },
    progress: { signupCompleted: true, kycCompleted: false, setupCompleted: false, percent: 34 },
    nextStep: 'kyc',
  },
}

describe('authSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('stores the session in memory on login and reports authenticated', async () => {
    vi.mocked(authApi.login).mockResolvedValue(session)
    const store = makeStore()
    await store.dispatch(login({ email: 'user@example.com', password: 'x' }))
    const state = store.getState()
    expect(state.auth.token).toBe('abc')
    expect(state.auth.user?.firstName).toBe('Ada')
    expect(selectIsAuthenticated(state)).toBe(true)
    // Not remembered: sessionStorage only.
    expect(localStorage.getItem('paysplit.session')).toBeNull()
    expect(JSON.parse(sessionStorage.getItem('paysplit.session') ?? '{}')).toMatchObject({
      token: 'abc',
      remember: false,
    })
  })

  it('stores a remembered session in localStorage and uses expiresIn for expiry', async () => {
    vi.mocked(authApi.login).mockResolvedValue(session)
    const store = makeStore()
    const before = Date.now()
    await store.dispatch(login({ email: 'user@example.com', password: 'x', rememberMe: true }))
    const stored = JSON.parse(localStorage.getItem('paysplit.session') ?? '{}')
    expect(stored).toMatchObject({ token: 'abc', remember: true })
    expect(stored.expiresAt).toBeGreaterThanOrEqual(before + 3600 * 1000)
    expect(sessionStorage.getItem('paysplit.session')).toBeNull()
    expect(store.getState().auth.remember).toBe(true)
  })

  it('keeps the normalised error on failed login', async () => {
    vi.mocked(authApi.login).mockRejectedValue({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
      network: false,
      offline: false,
    })
    const store = makeStore()
    const result = await store.dispatch(login({ email: 'user@example.com', password: 'x' }))
    expect(login.rejected.match(result)).toBe(true)
    expect(store.getState().auth.error?.message).toBe('Invalid email or password')
    expect(selectIsAuthenticated(store.getState())).toBe(false)
  })

  it('walks the signup flow: pending email -> setup token -> session + welcome flag', async () => {
    vi.mocked(authApi.signup).mockResolvedValue({
      message: '',
      email: 'user@example.com',
      resendAvailableInSeconds: 60,
    })
    vi.mocked(authApi.verifyEmail).mockResolvedValue({
      message: '',
      setupToken: 'setup',
      setupTokenExpiresIn: 900,
      user: session.user,
    })
    vi.mocked(authApi.setPassword).mockResolvedValue(session)
    const store = makeStore()
    await store.dispatch(
      signup({ firstName: 'Ada', lastName: 'Okafor', email: 'user@example.com' }),
    )
    expect(store.getState().auth.pendingEmail).toBe('user@example.com')
    await store.dispatch(verifyEmail({ email: 'user@example.com', code: '123456' }))
    expect(store.getState().auth.setupToken).toBe('setup')
    await store.dispatch(setPassword({ password: 'P@ssw0rd!', confirmPassword: 'P@ssw0rd!' }))
    expect(authApi.setPassword).toHaveBeenCalledWith('setup', 'P@ssw0rd!', 'P@ssw0rd!')
    expect(store.getState().auth).toMatchObject({
      token: 'abc',
      setupToken: null,
      justSignedUp: true,
      pendingEmail: null,
    })
  })

  it('rejects setPassword without a setup token', async () => {
    const store = makeStore()
    const result = await store.dispatch(setPassword({ password: 'a', confirmPassword: 'a' }))
    expect(setPassword.rejected.match(result) && result.payload?.code).toBe('SETUP_TOKEN_MISSING')
    expect(authApi.setPassword).not.toHaveBeenCalled()
  })

  it('clears everything on logout, even if the API call fails', async () => {
    vi.mocked(authApi.logout).mockRejectedValue(new Error('offline'))
    const store = makeStore({ preloadedState: authedState() })
    localStorage.setItem('paysplit.session', '{"token":"abc","expiresAt":9999999999999}')
    await store.dispatch(logout())
    expect(store.getState().auth).toEqual(initialAuthState)
    expect(localStorage.getItem('paysplit.session')).toBeNull()
    expect(sessionStorage.getItem('paysplit.session')).toBeNull()
  })

  it('clears everything on session expiry and remembers why', () => {
    const store = makeStore({ preloadedState: authedState() })
    store.dispatch(signedOut('expired'))
    expect(store.getState().auth).toEqual({ ...initialAuthState, signedOutReason: 'expired' })
  })

  it('treats an expired token as signed out', () => {
    const store = makeStore({ preloadedState: authedState({ tokenExpiresAt: Date.now() - 1 }) })
    expect(selectIsAuthenticated(store.getState())).toBe(false)
  })
})
