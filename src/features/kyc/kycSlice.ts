import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import {
  kycApi,
  type InternationalIdentityInput,
  type KycStatusResponse,
  type LivenessResponse,
  type NigeriaIdentityInput,
  type UpdateProfileInput,
} from '@/api/kyc'
import { normalizeError, type ApiError } from '@/api/errors'
import type { Country } from '@/api/types'
import { updateOnboarding, type AsyncStatus } from '@/features/auth/authSlice'

export interface KycState {
  countries: { items: Country[]; status: AsyncStatus; error: ApiError | null }
  status: { data: KycStatusResponse | null; status: AsyncStatus; error: ApiError | null }
  /** The current in-flight step submission. */
  submit: { status: AsyncStatus; error: ApiError | null }
  /** Copy returned by the liveness success, for the "Identity Approved" modal. */
  approval: { message: string; detail: string } | null
}

export const initialKycState: KycState = {
  countries: { items: [], status: 'idle', error: null },
  status: { data: null, status: 'idle', error: null },
  submit: { status: 'idle', error: null },
  approval: null,
}

type ThunkConfig = { rejectValue: ApiError }

export const fetchCountries = createAsyncThunk<Country[], void, ThunkConfig>(
  'kyc/fetchCountries',
  async (_, { rejectWithValue }) => {
    try {
      return await kycApi.countries()
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

export const fetchKycStatus = createAsyncThunk<KycStatusResponse, void, ThunkConfig>(
  'kyc/fetchStatus',
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const res = await kycApi.status()
      dispatch(updateOnboarding(res.onboarding))
      return res
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

function stepThunk<Input, Result extends KycStatusResponse>(
  type: string,
  call: (input: Input) => Promise<Result>,
) {
  return createAsyncThunk<Result, Input, ThunkConfig>(
    type,
    async (input, { dispatch, rejectWithValue }) => {
      try {
        const res = await call(input)
        dispatch(updateOnboarding(res.onboarding))
        return res
      } catch (e) {
        return rejectWithValue(normalizeError(e))
      }
    },
  )
}

export const submitProfile = stepThunk<UpdateProfileInput, KycStatusResponse>(
  'kyc/submitProfile',
  kycApi.updateProfile,
)
export const verifyNigeria = stepThunk<NigeriaIdentityInput, KycStatusResponse>(
  'kyc/verifyNigeria',
  kycApi.verifyNigeria,
)
export const verifyInternational = stepThunk<InternationalIdentityInput, KycStatusResponse>(
  'kyc/verifyInternational',
  kycApi.verifyInternational,
)
export const verifyLiveness = stepThunk<Blob, LivenessResponse>('kyc/verifyLiveness', (selfie) =>
  kycApi.verifyLiveness(selfie),
)

const kycSlice = createSlice({
  name: 'kyc',
  initialState: initialKycState,
  reducers: {
    clearSubmitError(state) {
      state.submit.error = null
      state.submit.status = 'idle'
    },
    approvalSeen(state) {
      state.approval = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCountries.pending, (state) => {
        state.countries.status = 'loading'
        state.countries.error = null
      })
      .addCase(fetchCountries.fulfilled, (state, action) => {
        state.countries = { items: action.payload, status: 'succeeded', error: null }
      })
      .addCase(fetchCountries.rejected, (state, action) => {
        state.countries.status = 'failed'
        state.countries.error = action.payload ?? normalizeError(action.error)
      })
      .addCase(fetchKycStatus.pending, (state) => {
        state.status.status = 'loading'
        state.status.error = null
      })
      .addCase(fetchKycStatus.fulfilled, (state, action) => {
        state.status = { data: action.payload, status: 'succeeded', error: null }
      })
      .addCase(fetchKycStatus.rejected, (state, action) => {
        state.status.status = 'failed'
        state.status.error = action.payload ?? normalizeError(action.error)
      })

    for (const thunk of [submitProfile, verifyNigeria, verifyInternational, verifyLiveness]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.submit = { status: 'loading', error: null }
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.submit = { status: 'succeeded', error: null }
          state.status = { data: action.payload, status: 'succeeded', error: null }
          if (verifyLiveness.fulfilled.match(action)) {
            state.approval = { message: action.payload.message, detail: action.payload.detail }
          }
        })
        .addCase(thunk.rejected, (state, action) => {
          state.submit = { status: 'failed', error: action.payload ?? normalizeError(action.error) }
        })
    }
  },
})

export const { clearSubmitError, approvalSeen } = kycSlice.actions
export const kycReducer = kycSlice.reducer

type WithKyc = { kyc: KycState }
export const selectKyc = (state: WithKyc) => state.kyc
export const selectCountries = (state: WithKyc) => state.kyc.countries
export const selectKycStatus = (state: WithKyc) => state.kyc.status
export const selectKycSubmit = (state: WithKyc) => state.kyc.submit
export const selectKycApproval = (state: WithKyc) => state.kyc.approval
