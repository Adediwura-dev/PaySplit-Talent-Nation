import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Transaction } from '@/api/transactions'
import type { Paginated } from '@/api/types'
import {
  walletsApi,
  type CreateWalletInput,
  type MoveFundsResponse,
  type UpdateWalletInput,
  type Wallet,
  type WalletActivityQuery,
  type WalletDetail,
  type WalletTransactionsQuery,
} from '@/api/wallets'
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
import type { Kobo } from '@/lib/money'
import { updateOnboarding } from '@/features/auth/authSlice'
import { normalizeError } from '@/api/errors'
import { setupApi } from '@/api/setup'

export interface WalletsState {
  list: Resource<Wallet[]>
  detail: Resource<WalletDetail> & { id: string | null }
  activity: Resource<Paginated<Transaction>> & { query: WalletActivityQuery }
  transactions: Resource<Paginated<Transaction>> & { query: WalletTransactionsQuery }
  mutation: Mutation
}

export const initialWalletsState: WalletsState = {
  list: idleResource(),
  detail: { ...idleResource<WalletDetail>(), id: null },
  activity: {
    ...idleResource<Paginated<Transaction>>(),
    query: { page: 1, limit: 10, direction: 'all' },
  },
  transactions: {
    ...idleResource<Paginated<Transaction>>(),
    query: { page: 1, limit: 10, filter: 'all' },
  },
  mutation: idleMutation(),
}

export const fetchWallets = createAsyncThunk<Wallet[], void, ThunkConfig>(
  'wallets/fetchList',
  withApiError(() => walletsApi.list()),
)
export const fetchWallet = createAsyncThunk<WalletDetail, string, ThunkConfig>(
  'wallets/fetchDetail',
  withApiError((id) => walletsApi.get(id)),
)
export const fetchWalletActivity = createAsyncThunk<
  Paginated<Transaction>,
  WalletActivityQuery,
  ThunkConfig
>(
  'wallets/fetchActivity',
  withApiError((query) => walletsApi.activity(query)),
)
export const fetchWalletTransactions = createAsyncThunk<
  Paginated<Transaction>,
  { id: string; query: WalletTransactionsQuery },
  ThunkConfig
>(
  'wallets/fetchTransactions',
  withApiError(({ id, query }) => walletsApi.transactions(id, query)),
)
export const createWallet = createAsyncThunk<Wallet, CreateWalletInput, ThunkConfig>(
  'wallets/create',
  async (input, { dispatch, rejectWithValue }) => {
    try {
      const wallet = await walletsApi.create(input)
      // Creating the first wallet completes setup step 2; refresh the checklist from the server.
      await dispatch(refreshOnboarding())
      return wallet
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)
export const updateWallet = createAsyncThunk<
  Wallet,
  { id: string; input: UpdateWalletInput },
  ThunkConfig
>(
  'wallets/update',
  withApiError(({ id, input }) => walletsApi.update(id, input)),
)
export const deleteWallet = createAsyncThunk<string, string, ThunkConfig>(
  'wallets/delete',
  withApiError(async (id) => {
    await walletsApi.remove(id)
    return id
  }),
)
export const moveWalletFunds = createAsyncThunk<
  MoveFundsResponse,
  { id: string; amount: Kobo },
  ThunkConfig
>(
  'wallets/move',
  withApiError(({ id, amount }) => walletsApi.move(id, amount)),
)

/** `GET /setup/progress` after a create so the dashboard checklist and banner update. */
export const refreshOnboarding = createAsyncThunk(
  'wallets/refreshOnboarding',
  async (_, { dispatch }) => {
    try {
      dispatch(updateOnboarding(await setupApi.progress()))
    } catch {
      // Non-critical: the next dashboard load refreshes it.
    }
  },
)

const walletsSlice = createSlice({
  name: 'wallets',
  initialState: initialWalletsState,
  reducers: {
    setActivityQuery(state, action: PayloadAction<Partial<WalletActivityQuery>>) {
      state.activity.query = { ...state.activity.query, ...action.payload }
    },
    setTransactionsQuery(state, action: PayloadAction<Partial<WalletTransactionsQuery>>) {
      state.transactions.query = { ...state.transactions.query, ...action.payload }
    },
    clearWalletMutation(state) {
      state.mutation = idleMutation()
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWallets.pending, (s) => setPending(s.list))
      .addCase(fetchWallets.fulfilled, (s, a) => setSucceeded(s.list, a.payload))
      .addCase(fetchWallets.rejected, (s, a) => setFailed(s.list, a.payload, a.error))
      .addCase(fetchWallet.pending, (s, a) => {
        if (s.detail.id !== a.meta.arg) s.detail.data = null
        s.detail.id = a.meta.arg
        setPending(s.detail)
      })
      .addCase(fetchWallet.fulfilled, (s, a) => {
        if (s.detail.id === a.payload.id) setSucceeded(s.detail, a.payload)
      })
      .addCase(fetchWallet.rejected, (s, a) => {
        if (s.detail.id === a.meta.arg) setFailed(s.detail, a.payload, a.error)
      })
      .addCase(fetchWalletActivity.pending, (s) => setPending(s.activity))
      .addCase(fetchWalletActivity.fulfilled, (s, a) => setSucceeded(s.activity, a.payload))
      .addCase(fetchWalletActivity.rejected, (s, a) => setFailed(s.activity, a.payload, a.error))
      .addCase(fetchWalletTransactions.pending, (s) => setPending(s.transactions))
      .addCase(fetchWalletTransactions.fulfilled, (s, a) => {
        if (a.meta.arg.id === s.detail.id) setSucceeded(s.transactions, a.payload)
      })
      .addCase(fetchWalletTransactions.rejected, (s, a) =>
        setFailed(s.transactions, a.payload, a.error),
      )
      .addCase(createWallet.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.list.data) s.list.data.unshift(a.payload)
      })
      .addCase(updateWallet.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.list.data) {
          s.list.data = s.list.data.map((w) => (w.id === a.payload.id ? { ...w, ...a.payload } : w))
        }
        if (s.detail.data?.id === a.payload.id) s.detail.data = { ...s.detail.data, ...a.payload }
      })
      .addCase(deleteWallet.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.list.data) s.list.data = s.list.data.filter((w) => w.id !== a.payload)
        if (s.detail.id === a.payload) s.detail = { ...idleResource<WalletDetail>(), id: null }
      })
      .addCase(moveWalletFunds.fulfilled, (s) => {
        s.mutation = { status: 'succeeded', error: null }
      })
    for (const thunk of [createWallet, updateWallet, deleteWallet, moveWalletFunds]) {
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

export const { setActivityQuery, setTransactionsQuery, clearWalletMutation } = walletsSlice.actions
export const walletsReducer = walletsSlice.reducer

type WithWallets = { wallets: WalletsState }
export const selectWalletList = (s: WithWallets) => s.wallets.list
export const selectWalletDetail = (s: WithWallets) => s.wallets.detail
export const selectWalletActivity = (s: WithWallets) => s.wallets.activity
export const selectWalletTransactions = (s: WithWallets) => s.wallets.transactions
export const selectWalletMutation = (s: WithWallets) => s.wallets.mutation
