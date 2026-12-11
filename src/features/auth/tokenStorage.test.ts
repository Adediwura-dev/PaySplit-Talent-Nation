import {
  SESSION_STORAGE_KEY,
  clearSession,
  loadSession,
  onSessionRemovedElsewhere,
  readJwtExpiry,
  resolveExpiry,
  saveSession,
} from './tokenStorage'

function jwtWithExp(exp: number) {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1', exp })}.sig`
}

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('uses sessionStorage by default and localStorage when remembered, never both', () => {
    saveSession({ token: 'a', expiresAt: Date.now() + 1000, remember: false })
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull()
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    saveSession({ token: 'b', expiresAt: Date.now() + 1000, remember: true })
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(loadSession()).toMatchObject({ token: 'b', remember: true })
    clearSession()
    expect(loadSession()).toBeNull()
  })

  it('drops expired or malformed sessions on load', () => {
    saveSession({ token: 'old', expiresAt: Date.now() - 1, remember: true })
    expect(loadSession()).toBeNull()
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    sessionStorage.setItem(SESSION_STORAGE_KEY, '{not json')
    expect(loadSession()).toBeNull()
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 42 }))
    expect(loadSession()).toBeNull()
  })

  it('reads only the exp claim from a JWT without trusting anything else', () => {
    expect(readJwtExpiry(jwtWithExp(1_800_000_000))).toBe(1_800_000_000_000)
    expect(readJwtExpiry('not.a.jwt')).toBeNull()
    expect(readJwtExpiry('garbage')).toBeNull()
  })

  it('prefers expiresIn from the response, then the JWT exp, then a short default', () => {
    const now = 1_000_000
    expect(resolveExpiry(jwtWithExp(5000), 60, now)).toBe(now + 60_000)
    expect(resolveExpiry(jwtWithExp(5000), undefined, now)).toBe(5_000_000)
    expect(resolveExpiry('opaque', undefined, now)).toBe(now + 3_600_000)
  })

  it('notifies when another tab removes the remembered session', () => {
    const cb = vi.fn()
    const off = onSessionRemovedElsewhere(cb)
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_STORAGE_KEY, newValue: 'x' }))
    expect(cb).not.toHaveBeenCalled()
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_STORAGE_KEY, newValue: null }))
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    expect(cb).toHaveBeenCalledTimes(2)
    off()
    window.dispatchEvent(new StorageEvent('storage', { key: SESSION_STORAGE_KEY, newValue: null }))
    expect(cb).toHaveBeenCalledTimes(2)
  })
})
