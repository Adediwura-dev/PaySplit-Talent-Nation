import {
  DEFAULT_FILTERS,
  dateRangeError,
  filtersToParams,
  filtersToQuery,
  hasActiveFilters,
  parseFilters,
} from './transactionsQuery'

describe('transactions URL filters', () => {
  it('round-trips every filter through the query string and omits defaults', () => {
    const filters = {
      tab: 'wallet' as const,
      direction: 'out' as const,
      status: 'pending' as const,
      search: 'rent',
      from: '2026-12-01',
      to: '2026-12-11',
      page: 3,
    }
    const params = filtersToParams(filters)
    expect(params.toString()).toBe(
      'tab=wallet&direction=out&status=pending&q=rent&from=2026-12-01&to=2026-12-11&page=3',
    )
    expect(parseFilters(params)).toEqual(filters)
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })

  it('falls back to defaults for unknown or malformed values', () => {
    const parsed = parseFilters(
      new URLSearchParams(
        'tab=admin&direction=sideways&status=done&from=yesterday&to=2026-13-45&page=-2',
      ),
    )
    expect(parsed).toEqual(DEFAULT_FILTERS)
    expect(parseFilters(new URLSearchParams('page=abc')).page).toBe(1)
    expect(parseFilters(new URLSearchParams('q=' + 'x'.repeat(200))).search).toHaveLength(100)
  })

  it('maps to the API query, with page and limit only for the list', () => {
    const filters = { ...DEFAULT_FILTERS, tab: 'beneficiary' as const, search: 'glory', page: 2 }
    expect(filtersToQuery(filters)).toEqual({
      type: 'beneficiary',
      search: 'glory',
      page: 2,
      limit: 10,
    })
    expect(filtersToQuery(filters, { paged: false })).toEqual({
      type: 'beneficiary',
      search: 'glory',
    })
    expect(filtersToQuery(DEFAULT_FILTERS)).toEqual({ page: 1, limit: 10 })
  })

  it('knows when filters narrow the list and when the date range is inverted', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, page: 4 })).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, from: '2026-01-01' })).toBe(true)
    expect(dateRangeError({ ...DEFAULT_FILTERS, from: '2026-12-12', to: '2026-12-01' })).toMatch(
      /end date/,
    )
    expect(dateRangeError({ ...DEFAULT_FILTERS, from: '2026-12-01', to: '2026-12-01' })).toBeNull()
    expect(dateRangeError({ ...DEFAULT_FILTERS, from: '2026-12-12' })).toBeNull()
  })
})
