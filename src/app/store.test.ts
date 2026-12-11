import { makeStore, stateFromStorage } from './store'
import { SESSION_STORAGE_KEY } from '@/features/auth/tokenStorage'
import { authedState } from '@/test/render'

describe('store session handling', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('restores a stored session synchronously, without a user until /auth/me confirms it', () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 't', expiresAt: Date.now() + 5000 }),
    )
    const state = stateFromStorage()
    expect(state?.auth).toMatchObject({
      token: 't',
      remember: true,
      user: null,
      status: 'succeeded',
    })
    expect(stateFromStorage.call(null)).toBeDefined()
    localStorage.clear()
    expect(stateFromStorage()).toBeUndefined()
  })

  it('signs out this tab when another tab removes a remembered session', () => {
    const store = makeStore({
      preloadedState: authedState({ remember: true }),
      listenToOtherTabs: true,
    })
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_STORAGE_KEY, newValue: null }))
    expect(store.getState().auth.token).toBeNull()
    expect(store.getState().auth.signedOutReason).toBe('other-tab')
  })

  it('ignores storage events for sessionStorage-only sessions', () => {
    const store = makeStore({
      preloadedState: authedState({ remember: false }),
      listenToOtherTabs: true,
    })
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_STORAGE_KEY, newValue: null }))
    expect(store.getState().auth.token).toBe('test-token')
  })
})
