import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { authApi, type LoginInput, type SessionResponse, type SignupInput } from '@/api/auth'
import { normalizeError, type ApiError } from '@/api/errors'
import type { Onboarding, User } from '@/api/types'

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface AuthState {
  /** Access token, memory only (never persisted). */
  token: string | null
  /** Epoch ms when the token expires. */
  tokenExpiresAt: number | null
  user: User | null
  onboarding: Onboarding | null
  status: AsyncStatus
  error: ApiError | null
  /** Sign-up / reset flow state (transient). */
  pendingEmail: string | null
  setupToken: string | null
  resendAvailableInSeconds: number
  /** True right after the user completed signup, to show the welcome modal once. */
  justSignedUp: boolean
  /** Set when a 401 forced a sign-out, so the sign-in page can explain why. */
  sessionExpired: boolean
}

export const initialAuthState: AuthState = {
  token: null,
  tokenExpiresAt: null,
  user: null,
  onboarding: null,
  status: 'idle',
  error: null,
  pendingEmail: null,
  setupToken: null,
  resendAvailableInSeconds: 0,
  justSignedUp: false,
  sessionExpired: false,
}

export const login = createAsyncThunk<SessionResponse, LoginInput, { rejectValue: ApiError }>(
  'auth/login',
  async (input, { rejectWithValue }) => {
    try {
      return await authApi.login(input)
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
  SessionResponse,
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
    return await authApi.setPassword(setupToken, password, confirmPassword)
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
    // Local sign-out proceeds regardless; the token is revoked server-side on next use anyway.
  }
})

function applySession(state: AuthState, session: SessionResponse) {
  state.token = session.accessToken
  state.tokenExpiresAt = Date.now() + session.expiresIn * 1000
  state.user = session.user
  state.onboarding = session.onboarding
  state.status = 'succeeded'
  state.error = null
  state.setupToken = null
  state.sessionExpired = false
}

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    /** Triggered by the API client on 401. The root reducer resets every slice on this action. */
    sessionExpired(state) {
      Object.assign(state, initialAuthState, { sessionExpired: true })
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
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload.user
        state.onboarding = action.payload.onboarding
      })
      .addCase(logout.fulfilled, (state) => {
        Object.assign(state, initialAuthState)
      })
  },
})

export const {
  sessionExpired,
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
export const selectOnboarding = (state: { auth: AuthState }) => state.auth.onboarding
export const selectIsKycApproved = (state: { auth: AuthState }) =>
  state.auth.onboarding?.kycStatus === 'approved' || state.auth.user?.kycStatus === 'approved'
