import type { ApiError } from '@/api/errors'
import { normalizeError } from '@/api/errors'
import type { AsyncStatus } from '@/features/auth/authSlice'

/** One remotely loaded value with its request state; one per panel so screens load independently. */
export interface Resource<T> {
  data: T | null
  status: AsyncStatus
  error: ApiError | null
}

export const idleResource = <T>(): Resource<T> => ({ data: null, status: 'idle', error: null })

export function setPending<T>(r: Resource<T>) {
  r.status = 'loading'
  r.error = null
}

export function setSucceeded<T>(r: Resource<T>, data: T) {
  r.status = 'succeeded'
  r.error = null
  r.data = data as typeof r.data
}

export function setFailed<T>(r: Resource<T>, error: ApiError | undefined, fallback: unknown) {
  r.status = 'failed'
  r.error = error ?? normalizeError(fallback)
}

/** Plain mutation state (create / update / delete) without a cached value. */
export interface Mutation {
  status: AsyncStatus
  error: ApiError | null
}

export const idleMutation = (): Mutation => ({ status: 'idle', error: null })

/** The parts of the thunk API a payload creator may need besides rejecting. */
export interface ThunkTools {
  dispatch: (action: { type: string }) => unknown
  getState: () => unknown
}

/** Standard `createAsyncThunk` payload creator that rejects with a normalised `ApiError`. */
export const withApiError =
  <A, R>(fn: (arg: A, tools: ThunkTools) => Promise<R>) =>
  async (
    arg: A,
    {
      rejectWithValue,
      dispatch,
      getState,
    }: ThunkTools & { rejectWithValue: (e: ApiError) => unknown },
  ) => {
    try {
      return await fn(arg, { dispatch, getState })
    } catch (e) {
      return rejectWithValue(normalizeError(e)) as never
    }
  }

export type ThunkConfig = { rejectValue: ApiError }
