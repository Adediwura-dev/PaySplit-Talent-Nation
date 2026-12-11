import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import {
  dashboardApi,
  type CashFlow,
  type CashFlowQuery,
  type DashboardSummary,
} from '@/api/dashboard'
import { normalizeError, type ApiError } from '@/api/errors'
import { notificationsApi, type Notification } from '@/api/notifications'
import {
  salaryAccountApi,
  type SimulateCreditInput,
  type SimulateCreditResponse,
} from '@/api/salaryAccount'
import { setupApi, type Income, type UpsertIncomeInput } from '@/api/setup'
import { transactionsApi, type Transaction, type TransactionsQuery } from '@/api/transactions'
import { walletsApi, type Wallet } from '@/api/wallets'
import { updateOnboarding, type AsyncStatus } from '@/features/auth/authSlice'

export interface Resource<T> {
  data: T | null
  status: AsyncStatus
  error: ApiError | null
}

const idle = <T>(): Resource<T> => ({ data: null, status: 'idle', error: null })

export type ActivityTab = 'all' | 'wallet' | 'beneficiary'
export type CashFlowRange = '9m' | '3m' | 'month'

export interface DashboardState {
  summary: Resource<DashboardSummary>
  cashFlow: Resource<CashFlow> & { range: CashFlowRange }
  activity: Resource<Transaction[]> & { tab: ActivityTab }
  wallets: Resource<Wallet[]>
  notifications: Resource<Notification[]>
  simulate: { status: AsyncStatus; error: ApiError | null; last: SimulateCreditResponse | null }
  income: { status: AsyncStatus; error: ApiError | null }
  /** Whether the "Configure your Salary Partitions" modal is open. */
  setupModalOpen: boolean
  /** Set once the modal auto-opened for this page load, so it does not nag again. */
  setupModalAutoShown: boolean
}

export const initialDashboardState: DashboardState = {
  summary: idle(),
  cashFlow: { ...idle<CashFlow>(), range: '9m' },
  activity: { ...idle<Transaction[]>(), tab: 'all' },
  wallets: idle(),
  notifications: idle(),
  simulate: { status: 'idle', error: null, last: null },
  income: { status: 'idle', error: null },
  setupModalOpen: false,
  setupModalAutoShown: false,
}

type Cfg = { rejectValue: ApiError }
const wrap =
  <A, R>(fn: (arg: A) => Promise<R>) =>
  async (arg: A, { rejectWithValue }: { rejectWithValue: (e: ApiError) => unknown }) => {
    try {
      return await fn(arg)
    } catch (e) {
      return rejectWithValue(normalizeError(e)) as never
    }
  }

export const fetchSummary = createAsyncThunk<DashboardSummary, void, Cfg>(
  'dashboard/fetchSummary',
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const res = await dashboardApi.summary()
      dispatch(updateOnboarding(res.onboarding))
      return res
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

/** Lagos-local date helpers for the range presets. */
export function rangeToQuery(range: CashFlowRange, now = new Date()): CashFlowQuery {
  const y = now.getFullYear()
  const m = now.getMonth()
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (range === '3m') return { from: iso(new Date(y, m - 2, 1)), to: iso(now) }
  if (range === 'month') return { from: iso(new Date(y, m, 1)), to: iso(now) }
  return {}
}

export const fetchCashFlow = createAsyncThunk<CashFlow, CashFlowRange, Cfg>(
  'dashboard/fetchCashFlow',
  wrap((range) => dashboardApi.cashFlow(rangeToQuery(range))),
)

export const fetchActivity = createAsyncThunk<Transaction[], ActivityTab, Cfg>(
  'dashboard/fetchActivity',
  wrap(async (tab) => {
    const query: TransactionsQuery = { limit: 5, page: 1 }
    if (tab !== 'all') query.type = tab
    return (await transactionsApi.list(query)).data
  }),
)

export const fetchWallets = createAsyncThunk<Wallet[], void, Cfg>(
  'dashboard/fetchWallets',
  wrap(() => walletsApi.list()),
)

export const fetchNotifications = createAsyncThunk<Notification[], void, Cfg>(
  'dashboard/fetchNotifications',
  wrap(async () => (await notificationsApi.list({ limit: 3 })).data),
)

export const simulateCredit = createAsyncThunk<SimulateCreditResponse, SimulateCreditInput, Cfg>(
  'dashboard/simulateCredit',
  wrap((input) => salaryAccountApi.simulateCredit(input)),
)

export const saveIncome = createAsyncThunk<Income, UpsertIncomeInput, Cfg>(
  'dashboard/saveIncome',
  async (input, { dispatch, rejectWithValue }) => {
    try {
      const res = await setupApi.upsertIncome(input)
      dispatch(updateOnboarding(res.onboarding))
      return res.income
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

function pending<T>(r: Resource<T>) {
  r.status = 'loading'
  r.error = null
}
function failed<T>(r: Resource<T>, error: ApiError | undefined, fallback: unknown) {
  r.status = 'failed'
  r.error = error ?? normalizeError(fallback)
}

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: initialDashboardState,
  reducers: {
    setActivityTab(state, action: PayloadAction<ActivityTab>) {
      state.activity.tab = action.payload
    },
    setCashFlowRange(state, action: PayloadAction<CashFlowRange>) {
      state.cashFlow.range = action.payload
    },
    setSetupModalOpen(state, action: PayloadAction<boolean>) {
      state.setupModalOpen = action.payload
      if (action.payload) state.setupModalAutoShown = true
    },
    clearSimulateResult(state) {
      state.simulate = { status: 'idle', error: null, last: null }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSummary.pending, (s) => pending(s.summary))
      .addCase(fetchSummary.fulfilled, (s, a) => {
        s.summary = { data: a.payload, status: 'succeeded', error: null }
        if (a.payload.income && s.income.status === 'idle') s.income.status = 'succeeded'
      })
      .addCase(fetchSummary.rejected, (s, a) => failed(s.summary, a.payload, a.error))
      .addCase(fetchCashFlow.pending, (s) => pending(s.cashFlow))
      .addCase(fetchCashFlow.fulfilled, (s, a) => {
        s.cashFlow = { ...s.cashFlow, data: a.payload, status: 'succeeded', error: null }
      })
      .addCase(fetchCashFlow.rejected, (s, a) => failed(s.cashFlow, a.payload, a.error))
      .addCase(fetchActivity.pending, (s) => pending(s.activity))
      .addCase(fetchActivity.fulfilled, (s, a) => {
        if (a.meta.arg !== s.activity.tab) return // stale tab response
        s.activity = { ...s.activity, data: a.payload, status: 'succeeded', error: null }
      })
      .addCase(fetchActivity.rejected, (s, a) => failed(s.activity, a.payload, a.error))
      .addCase(fetchWallets.pending, (s) => pending(s.wallets))
      .addCase(fetchWallets.fulfilled, (s, a) => {
        s.wallets = { data: a.payload, status: 'succeeded', error: null }
      })
      .addCase(fetchWallets.rejected, (s, a) => failed(s.wallets, a.payload, a.error))
      .addCase(fetchNotifications.pending, (s) => pending(s.notifications))
      .addCase(fetchNotifications.fulfilled, (s, a) => {
        s.notifications = { data: a.payload, status: 'succeeded', error: null }
      })
      .addCase(fetchNotifications.rejected, (s, a) => failed(s.notifications, a.payload, a.error))
      .addCase(simulateCredit.pending, (s) => {
        s.simulate = { status: 'loading', error: null, last: null }
      })
      .addCase(simulateCredit.fulfilled, (s, a) => {
        s.simulate = { status: 'succeeded', error: null, last: a.payload }
      })
      .addCase(simulateCredit.rejected, (s, a) => {
        s.simulate = { status: 'failed', error: a.payload ?? normalizeError(a.error), last: null }
      })
      .addCase(saveIncome.pending, (s) => {
        s.income = { status: 'loading', error: null }
      })
      .addCase(saveIncome.fulfilled, (s, a) => {
        s.income = { status: 'succeeded', error: null }
        if (s.summary.data) s.summary.data.income = a.payload
      })
      .addCase(saveIncome.rejected, (s, a) => {
        s.income = { status: 'failed', error: a.payload ?? normalizeError(a.error) }
      })
  },
})

export const { setActivityTab, setCashFlowRange, setSetupModalOpen, clearSimulateResult } =
  dashboardSlice.actions
export const dashboardReducer = dashboardSlice.reducer

type WithDashboard = { dashboard: DashboardState }
export const selectDashboard = (state: WithDashboard) => state.dashboard
export const selectSummary = (state: WithDashboard) => state.dashboard.summary
export const selectCashFlow = (state: WithDashboard) => state.dashboard.cashFlow
export const selectActivity = (state: WithDashboard) => state.dashboard.activity
export const selectDashboardWallets = (state: WithDashboard) => state.dashboard.wallets
export const selectDashboardNotifications = (state: WithDashboard) => state.dashboard.notifications
export const selectSimulate = (state: WithDashboard) => state.dashboard.simulate
export const selectIncomeSave = (state: WithDashboard) => state.dashboard.income
export const selectSetupModalOpen = (state: WithDashboard) => state.dashboard.setupModalOpen
