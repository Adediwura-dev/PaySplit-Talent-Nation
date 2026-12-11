import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { normalizeError } from '@/api/errors'
import { beneficiariesApi, type Beneficiary } from '@/api/beneficiaries'
import { salaryAccountApi, type SalaryAccount } from '@/api/salaryAccount'
import { setupApi } from '@/api/setup'
import {
  splitRulesApi,
  type CreateSplitRuleInput,
  type SplitRule,
  type SplitRulesQuery,
  type SplitRulesSummary,
  type UpdateSplitRuleInput,
} from '@/api/splitRules'
import { splitRunsApi, type SplitRun } from '@/api/splitRuns'
import type { Paginated } from '@/api/types'
import { walletsApi, type Wallet } from '@/api/wallets'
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
import { updateOnboarding } from '@/features/auth/authSlice'
import {
  fetchActivity,
  fetchSummary,
  fetchWallets as fetchDashboardWallets,
} from '@/features/dashboard/dashboardSlice'

export interface RulesState {
  list: Resource<Paginated<SplitRule>> & { query: SplitRulesQuery }
  /** `GET /split-rules/summary`: the plan against the expected salary. */
  summary: Resource<SplitRulesSummary>
  /** `GET /salary-account`: the balance the "If split now" preview is based on. */
  account: Resource<SalaryAccount>
  /** Everything the rule form and the run preview need: every rule plus every destination. */
  destinations: Resource<RuleDestinations>
  mutation: Mutation
  run: Mutation & { last: SplitRun | null }
}

/** All rules (not one page) with the wallets and beneficiaries they can point at. */
export interface RuleDestinations {
  rules: SplitRule[]
  wallets: Wallet[]
  beneficiaries: Beneficiary[]
}

export const initialRulesState: RulesState = {
  list: { ...idleResource<Paginated<SplitRule>>(), query: { page: 1, limit: 10, status: 'all' } },
  summary: idleResource(),
  account: idleResource(),
  destinations: idleResource(),
  mutation: idleMutation(),
  run: { ...idleMutation(), last: null },
}

export const fetchRules = createAsyncThunk<Paginated<SplitRule>, SplitRulesQuery, ThunkConfig>(
  'rules/fetchList',
  withApiError((query) => splitRulesApi.list(query)),
)
export const fetchRulesSummary = createAsyncThunk<SplitRulesSummary, void, ThunkConfig>(
  'rules/fetchSummary',
  withApiError(() => splitRulesApi.summary()),
)
export const fetchSalaryAccount = createAsyncThunk<SalaryAccount, void, ThunkConfig>(
  'rules/fetchSalaryAccount',
  withApiError(() => salaryAccountApi.get()),
)

export const fetchRuleDestinations = createAsyncThunk<RuleDestinations, void, ThunkConfig>(
  'rules/fetchDestinations',
  withApiError(async () => {
    const [rules, wallets, beneficiaries] = await Promise.all([
      splitRulesApi.list({ limit: 100, status: 'all' }),
      walletsApi.list(),
      beneficiariesApi.list({ limit: 100, status: 'all' }),
    ])
    return { rules: rules.data, wallets, beneficiaries: beneficiaries.data }
  }),
)

export const createRule = createAsyncThunk<SplitRule, CreateSplitRuleInput, ThunkConfig>(
  'rules/create',
  async (input, { dispatch, rejectWithValue }) => {
    try {
      const { rule, onboarding } = await splitRulesApi.create(input)
      // The first rule completes the setup checklist; the response carries the new state.
      if (onboarding) dispatch(updateOnboarding(onboarding))
      else await dispatch(refreshOnboarding())
      void dispatch(fetchRulesSummary())
      return rule
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)
export const updateRule = createAsyncThunk<
  SplitRule,
  { id: string; input: UpdateSplitRuleInput },
  ThunkConfig
>('rules/update', async ({ id, input }, { dispatch, rejectWithValue }) => {
  try {
    const rule = await splitRulesApi.update(id, input)
    void dispatch(fetchRulesSummary())
    return rule
  } catch (e) {
    return rejectWithValue(normalizeError(e))
  }
})
export const deleteRule = createAsyncThunk<string, string, ThunkConfig>(
  'rules/delete',
  async (id, { dispatch, rejectWithValue }) => {
    try {
      await splitRulesApi.remove(id)
      void dispatch(fetchRulesSummary())
      return id
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

/**
 * "Run Now". On success every screen that shows money refreshes: rules (allocated this month),
 * summary, salary balance, and the dashboard panels. Transactions (Phase 7) load on navigation.
 */
export const runSplitNow = createAsyncThunk<SplitRun, void, ThunkConfig & { state: WithRules }>(
  'rules/runNow',
  async (_, { dispatch, getState, rejectWithValue }) => {
    try {
      const run = await splitRunsApi.runNow()
      void dispatch(fetchRules(getState().rules.list.query))
      void dispatch(fetchRuleDestinations())
      void dispatch(fetchRulesSummary())
      void dispatch(fetchSalaryAccount())
      void dispatch(fetchSummary())
      void dispatch(fetchDashboardWallets())
      void dispatch(fetchActivity('all'))
      return run
    } catch (e) {
      return rejectWithValue(normalizeError(e))
    }
  },
)

const refreshOnboarding = createAsyncThunk('rules/refreshOnboarding', async (_, { dispatch }) => {
  try {
    dispatch(updateOnboarding(await setupApi.progress()))
  } catch {
    // Non-critical: the next dashboard load refreshes it.
  }
})

const rulesSlice = createSlice({
  name: 'rules',
  initialState: initialRulesState,
  reducers: {
    setRulesQuery(state, action: PayloadAction<Partial<SplitRulesQuery>>) {
      state.list.query = { ...state.list.query, ...action.payload }
    },
    clearRuleMutation(state) {
      state.mutation = idleMutation()
    },
    clearRun(state) {
      state.run = { ...idleMutation(), last: null }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRules.pending, (s) => setPending(s.list))
      .addCase(fetchRules.fulfilled, (s, a) => setSucceeded(s.list, a.payload))
      .addCase(fetchRules.rejected, (s, a) => setFailed(s.list, a.payload, a.error))
      .addCase(fetchRulesSummary.pending, (s) => setPending(s.summary))
      .addCase(fetchRulesSummary.fulfilled, (s, a) => setSucceeded(s.summary, a.payload))
      .addCase(fetchRulesSummary.rejected, (s, a) => setFailed(s.summary, a.payload, a.error))
      .addCase(fetchSalaryAccount.pending, (s) => setPending(s.account))
      .addCase(fetchSalaryAccount.fulfilled, (s, a) => setSucceeded(s.account, a.payload))
      .addCase(fetchSalaryAccount.rejected, (s, a) => setFailed(s.account, a.payload, a.error))
      .addCase(fetchRuleDestinations.pending, (s) => setPending(s.destinations))
      .addCase(fetchRuleDestinations.fulfilled, (s, a) => setSucceeded(s.destinations, a.payload))
      .addCase(fetchRuleDestinations.rejected, (s, a) =>
        setFailed(s.destinations, a.payload, a.error),
      )
      .addCase(createRule.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.destinations.data) s.destinations.data.rules.push(a.payload)
        if (s.list.data) {
          s.list.data.data.push(a.payload)
          s.list.data.pagination.total += 1
        }
      })
      .addCase(updateRule.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.destinations.data) {
          s.destinations.data.rules = s.destinations.data.rules.map((r) =>
            r.id === a.payload.id ? a.payload : r,
          )
        }
        if (s.list.data) {
          s.list.data.data = s.list.data.data.map((r) => (r.id === a.payload.id ? a.payload : r))
        }
      })
      .addCase(deleteRule.fulfilled, (s, a) => {
        s.mutation = { status: 'succeeded', error: null }
        if (s.destinations.data) {
          s.destinations.data.rules = s.destinations.data.rules.filter((r) => r.id !== a.payload)
        }
        if (s.list.data) {
          s.list.data.data = s.list.data.data.filter((r) => r.id !== a.payload)
          s.list.data.pagination.total = Math.max(0, s.list.data.pagination.total - 1)
        }
      })
      .addCase(runSplitNow.pending, (s) => {
        s.run = { status: 'loading', error: null, last: null }
      })
      .addCase(runSplitNow.fulfilled, (s, a) => {
        s.run = { status: 'succeeded', error: null, last: a.payload }
      })
      .addCase(runSplitNow.rejected, (s, a) => {
        s.run = { status: 'failed', error: a.payload ?? normalizeError(a.error), last: null }
      })
    for (const thunk of [createRule, updateRule, deleteRule]) {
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

export const { setRulesQuery, clearRuleMutation, clearRun } = rulesSlice.actions
export const rulesReducer = rulesSlice.reducer

type WithRules = { rules: RulesState }
export const selectRuleList = (s: WithRules) => s.rules.list
export const selectRulesSummary = (s: WithRules) => s.rules.summary
export const selectRulesAccount = (s: WithRules) => s.rules.account
export const selectRuleDestinations = (s: WithRules) => s.rules.destinations
export const selectRuleMutation = (s: WithRules) => s.rules.mutation
export const selectRun = (s: WithRules) => s.rules.run
