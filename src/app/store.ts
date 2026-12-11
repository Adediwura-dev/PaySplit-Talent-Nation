import { combineReducers, configureStore, type Action } from '@reduxjs/toolkit'
import { configureClient } from '@/api/client'
import { authReducer, initialAuthState, logout, signedOut } from '@/features/auth/authSlice'
import { dashboardReducer } from '@/features/dashboard/dashboardSlice'
import { kycReducer } from '@/features/kyc/kycSlice'
import { referenceReducer } from '@/features/reference/referenceSlice'
import { walletsReducer } from '@/features/wallets/walletsSlice'
import { beneficiariesReducer } from '@/features/beneficiaries/beneficiariesSlice'
import { rulesReducer } from '@/features/rules/rulesSlice'
import { transactionsReducer } from '@/features/transactions/transactionsSlice'
import { settingsReducer } from '@/features/settings/settingsSlice'
import { notificationsReducer } from '@/features/notifications/notificationsSlice'
import { clearSession, loadSession, onSessionRemovedElsewhere } from '@/features/auth/tokenStorage'

const appReducer = combineReducers({
  auth: authReducer,
  kyc: kycReducer,
  dashboard: dashboardReducer,
  reference: referenceReducer,
  wallets: walletsReducer,
  beneficiaries: beneficiariesReducer,
  rules: rulesReducer,
  transactions: transactionsReducer,
  settings: settingsReducer,
  notifications: notificationsReducer,
})

export type RootState = ReturnType<typeof appReducer>

/** On sign-out or session expiry every slice is reset, so nothing from the previous user lingers. */
function rootReducer(state: RootState | undefined, action: Action): RootState {
  if (action.type === signedOut.type || action.type === logout.fulfilled.type) {
    const next = appReducer(undefined, action)
    // Keep the signedOutReason the auth reducer records on that action.
    return action.type === signedOut.type ? { ...next, auth: appReducer(state, action).auth } : next
  }
  return appReducer(state, action)
}

/** Session restored synchronously from storage, so the first render already knows the user is in. */
export function stateFromStorage(): Partial<RootState> | undefined {
  const stored = loadSession()
  if (!stored) return undefined
  return {
    auth: {
      ...initialAuthState,
      token: stored.token,
      tokenExpiresAt: stored.expiresAt,
      remember: stored.remember,
      status: 'succeeded',
    },
  }
}

export interface MakeStoreOptions {
  preloadedState?: Partial<RootState> | undefined
  /** Subscribe to cross-tab sign-out (storage event). Off in tests by default. */
  listenToOtherTabs?: boolean
}

export function makeStore({ preloadedState, listenToOtherTabs = false }: MakeStoreOptions = {}) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState as RootState | undefined,
  })
  configureClient({
    getToken: () => store.getState().auth.token,
    onUnauthorized: () => {
      if (!store.getState().auth.token) return
      clearSession()
      store.dispatch(signedOut('expired'))
    },
  })
  if (listenToOtherTabs) {
    onSessionRemovedElsewhere(() => {
      const auth = store.getState().auth
      if (auth.token && auth.remember) store.dispatch(signedOut('other-tab'))
    })
  }
  return store
}

export const store = makeStore({ preloadedState: stateFromStorage(), listenToOtherTabs: true })
export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
