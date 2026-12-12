import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { authApi, type LoginInput, type SessionResponse, type SignupInput } from '@/api/auth'
import { normalizeError, type ApiError } from '@/api/errors'
import type { Onboarding, User } from '@/api/types'
import { clearSession, resolveExpiry, saveSession } from './tokenStorage'

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export type SignedOutReason = 'expired' | 'other-tab'

export interface AuthState {
  /** Access token. Mirrored to session/localStorage by the thunks (see tokenStorage.ts). */
  token: string | null
  /** Epoch ms when the token expires (from the login response, else the JWT exp claim). */
  tokenExpiresAt: number | null
  /** True when "Remember me" put the session in localStorage. */
  remember: boolean
  user: User | null
  onboarding: Onboarding | null
  status: AsyncStatus
  error: ApiError | null
  /** Sign-up / reset flow state (transient). */
  pendingEmail: string | null
  /** Short-lived signup token: memory only, never stored, cleared once the password is set. */
  setupToken: string | null
  resendAvailableInSeconds: number
  /** True right after the user completed signup, to show the welcome modal once. */
  justSignedUp: boolean
  /** Why the user was signed out without asking, so the sign-in page can explain. */
  signedOutReason: SignedOutReason | null
  /** Boot-time `GET /auth/me` confirmation of a restored session. */
  sessionCheck: AsyncStatus
  /** Why the boot check failed, shown on the retry screen. */
  sessionError: ApiError | null
}

export const initialAuthState: AuthState = {
  token: null,
  tokenExpiresAt: null,
  remember: false,
  user: null,
  onboarding: null,
  status: 'idle',
  error: null,
  pendingEmail: null,
  setupToken: null,
  resendAvailableInSeconds: 0,
  justSignedUp: false,
  signedOutReason: null,
  sessionCheck: 'idle',
  sessionError: null,
}

/** Session payload carried by login / setPassword fulfilled actions. */
export interface SessionPayload {
  session: SessionResponse
  expiresAt: number
  remember: boolean
}

function persist(session: SessionResponse, remember: boolean): SessionPayload {
  const expiresAt = resolveExpiry(session.accessToken, session.expiresIn)
  saveSession({ token: session.accessToken, expiresAt, remember })
  return { session, expiresAt, remember }
}

export const login = createAsyncThunk<SessionPayload, LoginInput, { rejectValue: ApiError }>(
  'auth/login',
  async (input, { rejectWithValue }) => {
    try {
      return persist(await authApi.login(input), Boolean(input.rememberMe))
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

export const signup = createAsyncThunk<
  { email: string; resendAvailableInSeconds: number },
  SignupInput,
  { rejectValue: ApiError }
>('auth/signup', async (input, { rejectWithValue }) => {
  try {
    const res = await authApi.signup(input)
    return { email: res.email, resendAvailableInSeconds: res.resendAvailableInSeconds }
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})

export const verifyEmail = createAsyncThunk<
  { setupToken: string; user: User },
  { email: string; code: string },
  { rejectValue: ApiError }
>('auth/verifyEmail', async ({ email, code }, { rejectWithValue }) => {
  try {
    const res = await authApi.verifyEmail(email, code)
    return { setupToken: res.setupToken, user: res.user }
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})

export const resendCode = createAsyncThunk<
  { resendAvailableInSeconds: number },
  string,
  { rejectValue: ApiError }
>('auth/resendCode', async (email, { rejectWithValue }) => {
  try {
    const res = await authApi.resendCode(email)
    return { resendAvailableInSeconds: res.resendAvailableInSeconds }
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})

export const setPassword = createAsyncThunk<
  SessionPayload,
  { password: string; confirmPassword: string },
  { state: { auth: AuthState }; rejectValue: ApiError }
>('auth/setPassword', async ({ password, confirmPassword }, { getState, rejectWithValue }) => {
  const setupToken = getState().auth.setupToken
  if (!setupToken) {
    return rejectWithValue({
      status: 401,
      code: 'SETUP_TOKEN_MISSING',
      message: 'Your verification has expired. Please verify your email again.',
      network: false,
      offline: false,
    })
  }
  try {
    // A fresh signup is never "remembered"; the user can opt in at their next sign-in.
    return persist(await authApi.setPassword(setupToken, password, confirmPassword), false)
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})

/**
 * POST /auth/password/change returns a fresh token and invalidates the old one at once
 * (verified on the sandbox), so the new session is persisted in place: the user stays signed in
 * here and is signed out everywhere else.
 */
export const changePassword = createAsyncThunk<
  SessionPayload,
  { currentPassword: string; newPassword: string; confirmPassword: string },
  { rejectValue: ApiError; state: { auth: AuthState } }
>('auth/changePassword', async (input, { getState, rejectWithValue }) => {
  try {
    const session = await authApi.changePassword(
      input.currentPassword,
      input.newPassword,
      input.confirmPassword,
    )
    return persist(session, getState().auth.remember)
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})

export const fetchMe = createAsyncThunk<
  { user: User; onboarding: Onboarding },
  void,
  { rejectValue: ApiError }
>('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    return await authApi.me()
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})

/** Calls the API (best effort) and always clears local state. */
export const logout = createAsyncThunk<void, void>('auth/logout', async () => {
  try {
    await authApi.logout()
  } catch {
    // Offline or the request failed: local sign-out still proceeds.
  } finally {
    clearSession()
  }
})

function applySession(state: AuthState, { session, expiresAt, remember }: SessionPayload) {
  state.token = session.accessToken
  state.tokenExpiresAt = expiresAt
  state.remember = remember
  state.user = session.user
  state.onboarding = session.onboarding
  state.status = 'succeeded'
  state.error = null
  state.setupToken = null
  state.signedOutReason = null
}

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    /**
     * Forced sign-out: a 401 from the API ('expired') or another tab signing out ('other-tab').
     * The root reducer resets every slice on this action; storage is cleared by the caller.
     */
    signedOut(state, action: PayloadAction<SignedOutReason>) {
      Object.assign(state, initialAuthState, { signedOutReason: action.payload })
    },
    clearAuthError(state) {
      state.error = null
      state.status = state.token ? 'succeeded' : 'idle'
    },
    welcomeSeen(state) {
      state.justSignedUp = false
    },
    /** Resume signup at the verification step (e.g. login said ACCOUNT_SETUP_INCOMPLETE). */
    startVerification(
      state,
      action: PayloadAction<{ email: string; resendAvailableInSeconds?: number }>,
    ) {
      state.pendingEmail = action.payload.email
      state.resendAvailableInSeconds = action.payload.resendAvailableInSeconds ?? 60
      state.setupToken = null
      state.error = null
    },
    updateOnboarding(state, action: PayloadAction<Onboarding>) {
      state.onboarding = action.payload
    },
    updateUser(state, action: PayloadAction<User>) {
      state.user = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        applySession(state, action.payload)
        state.pendingEmail = null
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload ?? normalizeError(action.error)
      })
      .addCase(signup.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.status = 'idle'
        state.pendingEmail = action.payload.email
        state.resendAvailableInSeconds = action.payload.resendAvailableInSeconds
      })
      .addCase(signup.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload ?? normalizeError(action.error)
      })
      .addCase(verifyEmail.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(verifyEmail.fulfilled, (state, action) => {
        state.status = 'idle'
        state.setupToken = action.payload.setupToken
      })
      .addCase(verifyEmail.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload ?? normalizeError(action.error)
      })
      .addCase(resendCode.fulfilled, (state, action) => {
        state.resendAvailableInSeconds = action.payload.resendAvailableInSeconds
      })
      .addCase(setPassword.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(setPassword.fulfilled, (state, action) => {
        applySession(state, action.payload)
        state.pendingEmail = null
        state.justSignedUp = true
      })
      .addCase(setPassword.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload ?? normalizeError(action.error)
      })
      .addCase(fetchMe.pending, (state) => {
        state.sessionCheck = 'loading'
        state.sessionError = null
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.sessionCheck = 'succeeded'
        state.user = action.payload.user
        state.onboarding = action.payload.onboarding
      })
      .addCase(fetchMe.rejected, (state, action) => {
        state.sessionCheck = 'failed'
        state.sessionError = action.payload ?? normalizeError(action.error)
      })
      .addCase(changePassword.fulfilled, (state, action) => {
        applySession(state, action.payload)
      })
      .addCase(logout.fulfilled, (state) => {
        Object.assign(state, initialAuthState)
      })
  },
})

export const {
  signedOut,
  clearAuthError,
  welcomeSeen,
  startVerification,
  updateOnboarding,
  updateUser,
} = authSlice.actions
export const authReducer = authSlice.reducer

export const selectAuth = (state: { auth: AuthState }) => state.auth
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  Boolean(state.auth.token) &&
  (state.auth.tokenExpiresAt === null || state.auth.tokenExpiresAt > Date.now())
export const selectUser = (state: { auth: AuthState }) => state.auth.user
export const selectSessionCheck = (state: { auth: AuthState }) => state.auth.sessionCheck
export const selectSessionError = (state: { auth: AuthState }) => state.auth.sessionError
export const selectOnboarding = (state: { auth: AuthState }) => state.auth.onboarding
export const selectIsKycApproved = (state: { auth: AuthState }) =>
  state.auth.onboarding?.kycStatus === 'approved' || state.auth.user?.kycStatus === 'approved'
