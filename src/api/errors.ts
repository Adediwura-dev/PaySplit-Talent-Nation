import axios from 'axios'

/**
 * Every failure from the API layer is normalised to this shape so components and slices
 * handle errors uniformly. `code` is the backend's business code when present
 * (e.g. ACCOUNT_SETUP_INCOMPLETE), otherwise a client-side code.
 */
export interface ApiError {
  status: number
  code: string
  message: string
  /** Per-field messages mapped from backend validation errors (400). */
  fieldErrors?: Record<string, string>
  /** True when the request never reached the server (offline, DNS, timeout). */
  network: boolean
  /** True when the browser reports it is offline. */
  offline: boolean
  /** Extra backend fields worth surfacing (e.g. resendAvailableInSeconds). */
  details?: Record<string, unknown>
}

export const ERROR_CODES = {
  NETWORK: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  OFFLINE: 'OFFLINE',
  CANCELLED: 'CANCELLED',
  VALIDATION: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  UNKNOWN: 'UNKNOWN_ERROR',
} as const

/**
 * A 2xx whose body is not what the contract promises: a SPA fallback page (HTML 200 when
 * `VITE_API_BASE_URL` points at the site itself), a proxy or a captive portal. Treated as a
 * failure so the caller can show an error instead of waiting on fields that never arrive.
 */
export function invalidResponse(endpoint: string): ApiError {
  return {
    status: 0,
    code: ERROR_CODES.INVALID_RESPONSE,
    message: `The API returned an unexpected response for ${endpoint}. Check that VITE_API_BASE_URL points at the PaySplit API.`,
    network: false,
    offline: false,
  }
}

const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'code' in value &&
    'message' in value &&
    'network' in value
  )
}

/** "firstName should not be empty" -> ["firstName", "First name should not be empty"] */
function splitValidationMessage(raw: string): [string, string] | null {
  const match = /^([A-Za-z0-9_.[\]]+)\s+(.+)$/.exec(raw)
  if (!match) return null
  const field = match[1] ?? ''
  const rest = match[2] ?? ''
  const label = field
    .replace(/\[\d+\]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
  const sentence = label.charAt(0).toUpperCase() + label.slice(1) + ' ' + rest
  return [field, sentence]
}

interface BackendErrorBody {
  statusCode?: number
  error?: string
  message?: string | string[]
  code?: string
  [key: string]: unknown
}

function fromBackendBody(status: number, body: BackendErrorBody | undefined): ApiError {
  const fieldErrors: Record<string, string> = {}
  let message = GENERIC_MESSAGE

  if (Array.isArray(body?.message)) {
    for (const raw of body.message) {
      const parsed = splitValidationMessage(String(raw))
      if (parsed && !(parsed[0] in fieldErrors)) fieldErrors[parsed[0]] = parsed[1]
    }
    const first = Object.values(fieldErrors)[0] ?? body.message[0]
    message = first ? String(first) : 'Please check the highlighted fields.'
  } else if (typeof body?.message === 'string' && body.message.trim()) {
    message = body.message
  } else if (status === 401) {
    message = 'Your session has expired. Please sign in again.'
  } else if (status === 403) {
    message = 'You do not have permission to do that.'
  } else if (status === 404) {
    message = 'We could not find what you were looking for.'
  } else if (status >= 500) {
    message = 'The server had a problem. Please try again shortly.'
  }

  const code =
    (typeof body?.code === 'string' && body.code) ||
    (Array.isArray(body?.message) ? ERROR_CODES.VALIDATION : null) ||
    (status === 401 ? ERROR_CODES.UNAUTHORIZED : `HTTP_${status}`)

  const details: Record<string, unknown> = {}
  if (body) {
    for (const [key, value] of Object.entries(body)) {
      if (!['statusCode', 'error', 'message', 'code'].includes(key)) details[key] = value
    }
  }

  const error: ApiError = { status, code, message, network: false, offline: false }
  if (Object.keys(fieldErrors).length) error.fieldErrors = fieldErrors
  if (Object.keys(details).length) error.details = details
  return error
}

function browserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

export function normalizeError(err: unknown): ApiError {
  if (isApiError(err)) return err

  if (axios.isCancel(err)) {
    return {
      status: 0,
      code: ERROR_CODES.CANCELLED,
      message: 'Request cancelled.',
      network: false,
      offline: false,
    }
  }

  if (axios.isAxiosError(err)) {
    if (err.response) {
      return fromBackendBody(err.response.status, err.response.data as BackendErrorBody | undefined)
    }
    const offline = browserOffline()
    const timedOut = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT'
    return {
      status: 0,
      code: offline ? ERROR_CODES.OFFLINE : timedOut ? ERROR_CODES.TIMEOUT : ERROR_CODES.NETWORK,
      message: offline
        ? "You're offline. Check your connection and try again."
        : timedOut
          ? 'The request timed out. Please try again.'
          : 'We could not reach PaySplit. Check your connection and try again.',
      network: true,
      offline,
    }
  }

  return {
    status: 0,
    code: ERROR_CODES.UNKNOWN,
    message: err instanceof Error && err.message ? err.message : GENERIC_MESSAGE,
    network: false,
    offline: false,
  }
}
