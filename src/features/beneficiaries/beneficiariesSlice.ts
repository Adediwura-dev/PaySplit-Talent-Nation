import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import {
  beneficiariesApi,
  type BeneficiariesQuery,
  type Beneficiary,
  type BeneficiaryDetail,
  type CreateBeneficiaryInput,
  type ResolveAccountInput,
  type ResolvedAccount,
  type UpdateBeneficiaryInput,
} from '@/api/beneficiaries'
import { normalizeError } from '@/api/errors'
import type { Transaction } from '@/api/transactions'
import type { PageQuery, Paginated } from '@/api/types'
import {
  idleMutation,
  idleResource,
  setFailed,
  setPending,
  setSucceeded,
  withApiError,
  type Mutation,
  type Resource,
  type ThunkConfig,
} from '@/app/resource'
import { refreshOnboarding } from '@/features/wallets/walletsSlice'

export interface BeneficiariesState {
  list: Resource<Paginated<Beneficiary>> & { query: BeneficiariesQuery }
  detail: Resource<BeneficiaryDetail> & { id: string | null }
  transactions: Resource<Paginated<Transaction>> & {
    query: PageQuery & { search?: string | undefined }
  }
  /** Account-name lookup for the add form; `key` = bankCode:accountNumber it belongs to. */
  resolve: Resource<ResolvedAccount> & { key: string | null }
  mutation: Mutation
}

export const initialBeneficiariesState: BeneficiariesState = {
  list: { ...idleResource<Paginated<Beneficiary>>(), query: { page: 1, limit: 10, status: 'all' } },
  detail: { ...idleResource<BeneficiaryDetail>(), id: null },
  transactions: { ...idleResource<Paginated<Transaction>>(), query: { page: 1, limit: 10 } },
  resolve: { ...idleResource<ResolvedAccount>(), key: null },
  mutation: idleMutation(),
}

export const resolveKey = (i: ResolveAccountInput) => `${i.bankCode}:${i.accountNumber}`

export const fetchBeneficiaries = createAsyncThunk<
  Paginated<Beneficiary>,
  BeneficiariesQuery,
  ThunkConfig
>(
  'beneficiaries/fetchList',
  withApiError((query) => beneficiariesApi.list(query)),
)
export const fetchBeneficiary = createAsyncThunk<BeneficiaryDetail, string, ThunkConfig>(
  'beneficiaries/fetchDetail',
  withApiError((id) => beneficiariesApi.get(id)),
)
export const fetchBeneficiaryTransactions = createAsyncThunk<
  Paginated<Transaction>,
  { id: string; query: PageQuery & { search?: string | undefined } },
  ThunkConfig
>(
  'beneficiaries/fetchTransactions',
  withApiError(({ id, query }) => beneficiariesApi.transactions(id, query)),
)
export const resolveAccount = createAsyncThunk<ResolvedAccount, ResolveAccountInput, ThunkConfig>(
  'beneficiaries/resolve',
  withApiError((input) => beneficiariesApi.resolve(input)),
)
export const createBeneficiary = createAsyncThunk<
  BeneficiaryDetail,
  CreateBeneficiaryInput,
  ThunkConfig
>('beneficiaries/create', async (input, { dispatch, rejectWithValue }) => {
  try {
    const created = await beneficiariesApi.create(input)
    dispatch(refreshOnboarding())
    return created
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})
export const updateBeneficiary = createAsyncThunk<
  BeneficiaryDetail,
  { id: string; input: UpdateBeneficiaryInput },
  ThunkConfig
>(
  'beneficiaries/update',
  withApiError(({ id, input }) => beneficiariesApi.update(id, input)),
)
export const deleteBeneficiary = createAsyncThunk<string, string, ThunkConfig>(
  'beneficiaries/delete',
  withApiError(async (id) => {
    await beneficiariesApi.remove(id)
    return id
  }),
)

const beneficiariesSlice = createSlice({
  name: 'beneficiaries',
  initialState: initialBeneficiariesState,
  reducers: {
    setBeneficiariesQuery(state, action: PayloadAction<Partial<BeneficiariesQuery>>) {
      state.list.query = { ...state.list.query, ...action.payload }
    },
    setBeneficiaryTransactionsQuery(
      state,
      action: PayloadAction<Partial<PageQuery & { search?: string | undefined }>>,
    ) {
      state.transactions.query = { ...state.transactions.query, ...action.payload }
    },
    clearResolve(state) {
      state.resolve = { ...idleResource<ResolvedAccount>(), key: null }
    },
    clearBeneficiaryMutation(state) {
      state.mutation = idleMutation()
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBeneficiaries.pending, (s) => setPending(s.list))
      .addCase(fetchBeneficiaries.fulfilled, (s, a) => setSucceeded(s.list, a.payload))
      .addCase(fetchBeneficiaries.rejected, (s, a) => setFailed(s.list, a.payload, a.error))
      .addCase(fetchBeneficiary.pending, (s, a) => {
        if (s.detail.id !== a.meta.arg) s.detail.data = null
        s.detail.id = a.meta.arg
        setPending(s.detail)
      })
      .addCase(fetchBeneficiary.fulfilled, (s, a) => {
        if (s.detail.id === a.payload.id) setSucceeded(s.detail, a.payload)
      })
      .addCase(fetchBeneficiary.rejected, (s, a) => {
        if (s.detail.id === a.meta.arg) setFailed(s.detail, a.payload, a.error)
      })
      .addCase(fetchBeneficiaryTransactions.pending, (s) => setPending(s.transactions))
      .addCase(fetchBeneficiaryTransactions.fulfilled, (s, a) => {
        if (a.meta.arg.id === s.detail.id) setSucceeded(s.transactions, a.payload)
      })
      .addCase(fetchBeneficiaryTransactions.rejected, (s, a) =>
        setFailed(s.transactions, a.payload, a.error),
      )
      .addCase(resolveAccount.pending, (s, a) => {
        s.resolve = { data: null, status: 'loading', error: null, key: resolveKey(a.meta.arg) }
      })
      .addCase(resolveAccount.fulfilled, (s, a) => {
        if (s.resolve.key === resolveKey(a.meta.arg)) setSucceeded(s.resolve, a.payload)
      })
      .addCase(resolveAccount.rejected, (s, a) => {
        if (s.resolve.key === resolveKey(a.meta.arg)) setFailed(s.resolve, a.payload, a.error)
      })
      .addCase(createBeneficiary.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.list.data) {
          s.list.data.data.unshift(a.payload)
          s.list.data.pagination.total += 1
        }
      })
      .addCase(updateBeneficiary.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.list.data)
          s.list.data.data = s.list.data.data.map((b) =>
            b.id === a.payload.id ? { ...b, ...a.payload } : b,
          )
        if (s.detail.data?.id === a.payload.id) s.detail.data = { ...s.detail.data, ...a.payload }
      })
      .addCase(deleteBeneficiary.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.list.data) {
          s.list.data.data = s.list.data.data.filter((b) => b.id !== a.payload)
          s.list.data.pagination.total = Math.max(0, s.list.data.pagination.total - 1)
        }
        if (s.detail.id === a.payload) s.detail = { ...idleResource<BeneficiaryDetail>(), id: null }
      })
    for (const thunk of [createBeneficiary, updateBeneficiary, deleteBeneficiary]) {
      builder
        .addCase(thunk.pending, (s) => {
          s.mutation = { status: 'loading', error: null }
        })
        .addCase(thunk.rejected, (s, a) => {
          s.mutation = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
        })
    }
  },
})

export const {
  setBeneficiariesQuery,
  setBeneficiaryTransactionsQuery,
  clearResolve,
  clearBeneficiaryMutation,
} = beneficiariesSlice.actions
export const beneficiariesReducer = beneficiariesSlice.reducer

type WithBeneficiaries = { beneficiaries: BeneficiariesState }
export const selectBeneficiaryList = (s: WithBeneficiaries) => s.beneficiaries.list
export const selectBeneficiaryDetail = (s: WithBeneficiaries) => s.beneficiaries.detail
export const selectBeneficiaryTransactions = (s: WithBeneficiaries) => s.beneficiaries.transactions
export const selectResolve = (s: WithBeneficiaries) => s.beneficiaries.resolve
export const selectBeneficiaryMutation = (s: WithBeneficiaries) => s.beneficiaries.mutation
