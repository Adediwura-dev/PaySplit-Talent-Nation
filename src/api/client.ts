import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { normalizeError } from './errors'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Do not run the global 401 handler (used for sign-in / verification requests). */
    skipAuthHandling?: boolean
    /** Internal: number of automatic retries already attempted. */
    retryCount?: number
    /** Never retry automatically (boot check: the screen offers Retry instead). */
    noRetry?: boolean
  }
}

export const API_PREFIX = '/api/v1'
export const REQUEST_TIMEOUT_MS = 15_000
/** Requests that gate the first render must fail fast so no spinner outlives this. */
export const BOOT_TIMEOUT_MS = 8_000

/** True when the build received a base URL. Checked at boot so a missing value is an error screen. */
export function isApiBaseUrlConfigured(): boolean {
  return Boolean((import.meta.env.VITE_API_BASE_URL ?? '').trim())
}

/** Retry policy for safe GETs on network failure. Mutable so tests can shorten the delay. */
export const retryPolicy = { maxRetries: 2, baseDelayMs: 300 }

export function resolveBaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '')
  if (!trimmed) {
    console.warn('VITE_API_BASE_URL is not set; API calls will fail.')
  }
  return trimmed.endsWith(API_PREFIX) ? trimmed : `${trimmed}${API_PREFIX}`
}

interface ClientHooks {
  getToken: () => string | null
  onUnauthorized: () => void
}

const hooks: ClientHooks = {
  getToken: () => null,
  onUnauthorized: () => {},
}

/** Wire the client to the store without importing it here (avoids a circular import). */
export function configureClient(next: Partial<ClientHooks>) {
  Object.assign(hooks, next)
}

export const client = axios.create({
  baseURL: resolveBaseUrl(import.meta.env.VITE_API_BASE_URL),
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
})

client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // An explicit Authorization header (e.g. the signup setupToken) always wins.
  if (!config.headers.has('Authorization')) {
    const token = hooks.getToken()
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function isSafeToRetry(config: AxiosRequestConfig | undefined): config is AxiosRequestConfig {
  return Boolean(config) && !config?.noRetry && (config?.method ?? 'get').toLowerCase() === 'get'
}

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config

    // Network failure (no response) on a safe GET: retry with a small backoff, max 2 times.
    // Money-moving POST/PATCH/DELETE requests are never retried automatically.
    const noResponse = !error.response && !axios.isCancel(error)
    if (noResponse && isSafeToRetry(config)) {
      const attempt = config.retryCount ?? 0
      if (attempt < retryPolicy.maxRetries) {
        await sleep(retryPolicy.baseDelayMs * 3 ** attempt)
        return client.request({ ...config, retryCount: attempt + 1 })
      }
    }

    // A blob request (statement export) gets its error body as a Blob: decode it so the
    // normaliser can read the backend's code and message.
    if (error.response && typeof Blob !== 'undefined' && error.response.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text()) as unknown
      } catch {
        error.response.data = undefined
      }
    }
    const normalized = normalizeError(error)
    if (normalized.status === 401 && !config?.skipAuthHandling) {
      hooks.onUnauthorized()
    }
    return Promise.reject(normalized)
  },
)
