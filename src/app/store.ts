import { combineReducers, configureStore, type Action } from '@reduxjs/toolkit'
import { configureClient } from '@/api/client'
import { authReducer, logout, sessionExpired } from '@/features/auth/authSlice'

const appReducer = combineReducers({
  auth: authReducer,
})

export type RootState = ReturnType<typeof appReducer>

/** On sign-out or session expiry every slice is reset, so nothing from the previous user lingers. */
function rootReducer(state: RootState | undefined, action: Action): RootState {
  if (action.type === sessionExpired.type || action.type === logout.fulfilled.type) {
    const next = appReducer(undefined, action)
    // Keep the sessionExpired flag that the auth reducer sets on that action.
    return action.type === sessionExpired.type
      ? { ...next, auth: appReducer(state, action).auth }
      : next
  }
  return appReducer(state, action)
}

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState as RootState | undefined,
  })
  configureClient({
    getToken: () => store.getState().auth.token,
    onUnauthorized: () => {
      if (store.getState().auth.token) store.dispatch(sessionExpired())
    },
  })
  return store
}

export const store = makeStore()
export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
