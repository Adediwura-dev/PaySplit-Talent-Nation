import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { banksApi, type Bank } from '@/api/banks'
import { categoriesApi } from '@/api/categories'
import type { Category } from '@/api/types'
import { walletsApi, type AccentColorOption } from '@/api/wallets'
import {
  idleResource,
  setFailed,
  setPending,
  setSucceeded,
  withApiError,
  type Resource,
  type ThunkConfig,
} from '@/app/resource'

/** Shared lookup lists (categories, banks, wallet accent colours), fetched once per session. */
export interface ReferenceState {
  categories: Resource<Category[]>
  banks: Resource<Bank[]>
  accentColors: Resource<AccentColorOption[]>
}

export const initialReferenceState: ReferenceState = {
  categories: idleResource(),
  banks: idleResource(),
  accentColors: idleResource(),
}

type WithReference = { reference: ReferenceState }
const notLoaded = (r: Resource<unknown>) => r.status === 'idle' || r.status === 'failed'

export const fetchCategories = createAsyncThunk<
  Category[],
  void,
  ThunkConfig & { state: WithReference }
>(
  'reference/fetchCategories',
  withApiError(() => categoriesApi.list()),
  { condition: (_, { getState }) => notLoaded(getState().reference.categories) },
)
export const fetchBanks = createAsyncThunk<Bank[], void, ThunkConfig & { state: WithReference }>(
  'reference/fetchBanks',
  withApiError(() => banksApi.list()),
  { condition: (_, { getState }) => notLoaded(getState().reference.banks) },
)
export const fetchAccentColors = createAsyncThunk<
  AccentColorOption[],
  void,
  ThunkConfig & { state: WithReference }
>(
  'reference/fetchAccentColors',
  withApiError(() => walletsApi.accentColors()),
  { condition: (_, { getState }) => notLoaded(getState().reference.accentColors) },
)

const referenceSlice = createSlice({
  name: 'reference',
  initialState: initialReferenceState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (s) => setPending(s.categories))
      .addCase(fetchCategories.fulfilled, (s, a) => setSucceeded(s.categories, a.payload))
      .addCase(fetchCategories.rejected, (s, a) => setFailed(s.categories, a.payload, a.error))
      .addCase(fetchBanks.pending, (s) => setPending(s.banks))
      .addCase(fetchBanks.fulfilled, (s, a) => setSucceeded(s.banks, a.payload))
      .addCase(fetchBanks.rejected, (s, a) => setFailed(s.banks, a.payload, a.error))
      .addCase(fetchAccentColors.pending, (s) => setPending(s.accentColors))
      .addCase(fetchAccentColors.fulfilled, (s, a) => setSucceeded(s.accentColors, a.payload))
      .addCase(fetchAccentColors.rejected, (s, a) => setFailed(s.accentColors, a.payload, a.error))
  },
})

export const referenceReducer = referenceSlice.reducer
export const selectCategories = (s: WithReference) => s.reference.categories
export const selectBanks = (s: WithReference) => s.reference.banks
export const selectAccentColors = (s: WithReference) => s.reference.accentColors
