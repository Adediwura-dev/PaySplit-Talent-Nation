import type { TransactionStatus, TransactionsQuery } from '@/api/transactions'

export type TransactionTab = 'all' | 'wallet' | 'beneficiary'
export type DirectionFilter = 'all' | 'in' | 'out'
export type StatusFilter = 'all' | TransactionStatus

/** Everything the list page keeps in the URL, so refresh and back / forward restore it. */
export interface TransactionsFilters {
  tab: TransactionTab
  direction: DirectionFilter
  status: StatusFilter
  search: string
  /** YYYY-MM-DD or empty. */
  from: string
  to: string
  page: number
}

export const PAGE_SIZE = 10

export const DEFAULT_FILTERS: TransactionsFilters = {
  tab: 'all',
  direction: 'all',
  status: 'all',
  search: '',
  from: '',
  to: '',
  page: 1,
}

const TABS: TransactionTab[] = ['all', 'wallet', 'beneficiary']
const DIRECTIONS: DirectionFilter[] = ['all', 'in', 'out']
const STATUSES: StatusFilter[] = ['all', 'pending', 'success', 'failed', 'reversed']
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function isoDate(value: string | null): string {
  if (!value || !ISO_DATE.test(value)) return ''
  return Number.isNaN(Date.parse(value)) ? '' : value
}

/** Unknown or malformed values fall back to the defaults instead of breaking the page. */
export function parseFilters(params: URLSearchParams): TransactionsFilters {
  const page = Number(params.get('page'))
  return {
    tab: oneOf(params.get('tab'), TABS, 'all'),
    direction: oneOf(params.get('direction'), DIRECTIONS, 'all'),
    status: oneOf(params.get('status'), STATUSES, 'all'),
    search: (params.get('q') ?? '').trim().slice(0, 100),
    from: isoDate(params.get('from')),
    to: isoDate(params.get('to')),
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  }
}

/** Only non-default values are written, so the default view has a clean URL. */
export function filtersToParams(filters: TransactionsFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.tab !== 'all') params.set('tab', filters.tab)
  if (filters.direction !== 'all') params.set('direction', filters.direction)
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.search) params.set('q', filters.search)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

/** The API query for the list (page + limit) or, without them, for the statement export. */
export function filtersToQuery(
  filters: TransactionsFilters,
  { paged = true }: { paged?: boolean } = {},
): TransactionsQuery {
  const query: TransactionsQuery = {}
  if (filters.tab !== 'all') query.type = filters.tab
  if (filters.direction !== 'all') query.direction = filters.direction
  if (filters.status !== 'all') query.status = filters.status
  if (filters.search) query.search = filters.search
  if (filters.from) query.from = filters.from
  if (filters.to) query.to = filters.to
  if (paged) {
    query.page = filters.page
    query.limit = PAGE_SIZE
  }
  return query
}

/** True when anything other than the page narrows the list. */
export function hasActiveFilters(filters: TransactionsFilters): boolean {
  return (
    filters.tab !== 'all' ||
    filters.direction !== 'all' ||
    filters.status !== 'all' ||
    filters.search !== '' ||
    filters.from !== '' ||
    filters.to !== ''
  )
}

/** Mirrors the API's INVALID_DATE_RANGE check so the request is never sent. */
export function dateRangeError(filters: TransactionsFilters): string | null {
  if (filters.from && filters.to && filters.from > filters.to) {
    return 'The end date must be on or after the start date.'
  }
  return null
}
