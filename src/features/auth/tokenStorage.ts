/**
 * Where the access token lives between page loads (decision 2026-12-11, see CLAUDE.md):
 * - default: sessionStorage (survives reloads, dies with the tab, not shared across tabs)
 * - "Remember me": localStorage (shared across tabs, survives restarts, up to the 30-day token)
 * Only the token and its expiry are stored, never user data. The signup setupToken is never stored.
 */

export const SESSION_STORAGE_KEY = 'paysplit.session'

export interface StoredSession {
  token: string
  /** Epoch ms. */
  expiresAt: number
  remember: boolean
}

function storageFor(remember: boolean): Storage | null {
  try {
    return remember ? window.localStorage : window.sessionStorage
  } catch {
    return null // storage disabled (privacy mode / sandboxed iframe)
  }
}

function safeRemove(storage: Storage | null) {
  try {
    storage?.removeItem(SESSION_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

export function saveSession(session: StoredSession): void {
  // Exactly one storage holds a session at a time.
  safeRemove(storageFor(!session.remember))
  try {
    storageFor(session.remember)?.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    /* quota or disabled storage: the in-memory session still works for this page load */
  }
}

export function clearSession(): void {
  safeRemove(storageFor(false))
  safeRemove(storageFor(true))
}

function parse(raw: string | null, remember: boolean): StoredSession | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<StoredSession>
    if (typeof value.token !== 'string' || typeof value.expiresAt !== 'number') return null
    return { token: value.token, expiresAt: value.expiresAt, remember }
  } catch {
    return null
  }
}

/** Returns the stored session if there is one and it has not expired; expired ones are removed. */
export function loadSession(now = Date.now()): StoredSession | null {
  for (const remember of [false, true]) {
    const storage = storageFor(remember)
    let raw: string | null = null
    try {
      raw = storage?.getItem(SESSION_STORAGE_KEY) ?? null
    } catch {
      raw = null
    }
    const session = parse(raw, remember)
    if (!session) continue
    if (session.expiresAt <= now) {
      safeRemove(storage)
      continue
    }
    return session
  }
  return null
}

/**
 * Cross-tab sign-out: fires when another tab removes the remembered session from localStorage
 * (sign-out or 401 there). sessionStorage is per tab, so no event is needed for it.
 */
export function onSessionRemovedElsewhere(callback: () => void): () => void {
  const handler = (event: StorageEvent) => {
    if (event.key === SESSION_STORAGE_KEY && event.newValue === null) callback()
    // key === null means the whole storage was cleared
    if (event.key === null) callback()
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}

/**
 * Reads only the `exp` claim from a JWT payload. Nothing is verified: the server is the only
 * authority on validity, this is just to know when to stop presenting the token.
 */
export function readJwtExpiry(token: string): number | null {
  const payload = token.split('.')[1]
  if (!payload) return null
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const json = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as {
      exp?: unknown
    }
    return typeof json.exp === 'number' && Number.isFinite(json.exp) ? json.exp * 1000 : null
  } catch {
    return null
  }
}

/** Expiry from the login response (`expiresIn` seconds), falling back to the JWT `exp` claim. */
export function resolveExpiry(token: string, expiresIn: unknown, now = Date.now()): number {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0) {
    return now + expiresIn * 1000
  }
  const fromJwt = readJwtExpiry(token)
  if (fromJwt && fromJwt > now) return fromJwt
  // Neither source usable: treat as a short session rather than guessing a long one.
  return now + 60 * 60 * 1000
}
