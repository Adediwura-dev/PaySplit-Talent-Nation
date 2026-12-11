import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { EXPORT_ROW_LIMIT } from '@/api/transactions'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Button,
  buttonClasses,
  Card,
  ExportIcon,
  HistoryIcon,
  RefreshIcon,
  useToast,
} from '@/components/ui'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { usePageMeta } from '@/lib/usePageMeta'
import { ReceiptModal } from '../components/ReceiptModal'
import { TableToolbar } from '../components/TableToolbar'
import { TransactionFilters } from '../components/TransactionFilters'
import { TransactionTable } from '../components/TransactionTable'
import {
  DEFAULT_FILTERS,
  dateRangeError,
  filtersToParams,
  filtersToQuery,
  hasActiveFilters,
  parseFilters,
  type TransactionsFilters,
  type TransactionTab,
} from '../transactionsQuery'
import {
  exportStatement,
  fetchTransactions,
  selectExportStatus,
  selectTransactionList,
} from '../transactionsSlice'

const tabs: Array<{ value: TransactionTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'beneficiary', label: 'Beneficiary' },
]

/** How often the list re-checks while a transaction is still processing (and the tab is visible). */
const PROCESSING_POLL_MS = 30_000

/**
 * Transactions (docs/design/transactions/transactions.png) with the receipt modal at
 * /transactions/:id. Filters, search and page live in the URL so reload and back / forward keep
 * them; the frame's row checkboxes were dropped (there is no bulk action in the contract).
 */
export function Component() {
  usePageMeta('Transactions · PaySplit')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { id: receiptId = null } = useParams()
  const [params, setParams] = useSearchParams()
  const list = useAppSelector(selectTransactionList)
  const exportStatus = useAppSelector(selectExportStatus)

  const filters = useMemo(() => parseFilters(params), [params])
  const [search, setSearch] = useState(filters.search)
  const debouncedSearch = useDebouncedValue(search.trim())
  const dateError = dateRangeError(filters)
  const query = useMemo(() => filtersToQuery(filters), [filters])

  const update = useCallback(
    (patch: Partial<TransactionsFilters>, { replace = false } = {}) => {
      setParams(filtersToParams({ ...parseFilters(params), page: 1, ...patch }), { replace })
    },
    [params, setParams],
  )

  // Typing updates the URL without piling up history entries, once the debounce has settled
  // (a stale debounced value must not re-apply a search that was just cleared).
  useEffect(() => {
    if (debouncedSearch === search.trim() && debouncedSearch !== filters.search) {
      update({ search: debouncedSearch }, { replace: true })
    }
  }, [debouncedSearch, search, filters.search, update])
  // Back / forward (or a pasted link) changing the URL updates the search box (derived state).
  const [syncedSearch, setSyncedSearch] = useState(filters.search)
  if (filters.search !== syncedSearch) {
    setSyncedSearch(filters.search)
    if (search.trim() !== filters.search) setSearch(filters.search)
  }

  const load = useCallback(() => {
    if (!dateError) void dispatch(fetchTransactions(query))
  }, [dispatch, query, dateError])
  useEffect(load, [load])

  const rows = list.data?.data ?? null
  const total = list.data?.pagination.total ?? 0
  const processing = rows?.filter((t) => t.status === 'pending').length ?? 0
  useEffect(() => {
    if (processing === 0) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, PROCESSING_POLL_MS)
    return () => clearInterval(timer)
  }, [processing, load])

  const filtered = hasActiveFilters(filters)
  const loading = list.status === 'loading'
  const exporting = exportStatus.status === 'loading'

  async function handleExport() {
    const result = await dispatch(
      exportStatement({ query: filtersToQuery(filters, { paged: false }), total }),
    )
    if (exportStatement.fulfilled.match(result)) {
      const { rows: count, filename, truncated } = result.payload
      if (count === 0) {
        toast({
          title: 'Nothing to export',
          description: 'No transactions match these filters, so no file was saved.',
          variant: 'info',
        })
        return
      }
      toast({
        title: 'Statement downloaded',
        description: truncated
          ? `${filename} holds the first ${EXPORT_ROW_LIMIT.toLocaleString('en-NG')} of ${total.toLocaleString('en-NG')} transactions. Narrow the dates to export the rest.`
          : `${filename} · ${count.toLocaleString('en-NG')} ${count === 1 ? 'transaction' : 'transactions'}`,
        variant: 'success',
      })
    } else {
      toast({
        title: "Couldn't export the statement",
        description: result.payload?.message,
        variant: 'error',
      })
    }
  }

  function closeReceipt() {
    navigate({ pathname: paths.transactions, search: params.toString() })
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        crumbs={[{ label: 'Transactions' }]}
        actions={
          <Button
            onClick={() => void handleExport()}
            loading={exporting}
            disabled={
              exporting || Boolean(dateError) || (list.status === 'succeeded' && total === 0)
            }
            leadingIcon={<ExportIcon size={18} />}
          >
            Export Statement CSV
          </Button>
        }
      />
      {total > EXPORT_ROW_LIMIT && (
        <p className="mt-2 text-sm text-gray-700">
          Statements include the first {EXPORT_ROW_LIMIT.toLocaleString('en-NG')} transactions of
          the current filters. Narrow the date range to export older ones.
        </p>
      )}
      <Card
        as="section"
        aria-label="Transaction & Splits History"
        padding="sm"
        className="mt-6 min-w-0 sm:p-5"
      >
        <TableToolbar
          title="Transaction & Splits History"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search"
          tabs={tabs}
          tab={filters.tab}
          onTabChange={(tab) => update({ tab })}
          tabsLabel="Filter by destination"
        />
        <div className="mt-4">
          <TransactionFilters
            filters={filters}
            onChange={(patch) => update(patch)}
            onClear={() => {
              setSearch('')
              setParams(filtersToParams(DEFAULT_FILTERS))
            }}
            dateError={dateError}
          />
        </div>

        <p className="sr-only" aria-live="polite">
          {list.status === 'succeeded' && rows
            ? `${total.toLocaleString('en-NG')} ${total === 1 ? 'transaction' : 'transactions'} found, showing ${rows.length}.`
            : ''}
        </p>

        {processing > 0 && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-700"
          >
            <span>
              {processing === 1
                ? '1 transaction is still processing.'
                : `${processing} transactions are still processing.`}{' '}
              This list refreshes every 30 seconds while that is the case.
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={load}
              loading={loading}
              leadingIcon={<RefreshIcon size={16} />}
            >
              Refresh
            </Button>
          </div>
        )}

        <div className="mt-4">
          <TransactionTable
            rows={rows}
            pagination={list.data?.pagination ?? null}
            loading={loading}
            error={list.status === 'failed' ? list.error : null}
            onRetry={load}
            onPageChange={(page) => update({ page })}
            caption="Transaction and splits history"
            noun="activity entries"
            emptyIcon={<HistoryIcon size={24} />}
            emptyTitle={filtered ? 'No transactions match' : 'No transactions yet'}
            emptyDescription={
              filtered
                ? 'Try different dates, a different status, or clear the filters.'
                : 'Your salary credits and every split will appear here. Set up a split rule so money starts moving automatically.'
            }
            emptyAction={
              filtered ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('')
                    setParams(filtersToParams(DEFAULT_FILTERS))
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link to={paths.splitRules} className={buttonClasses({ variant: 'primary' })}>
                  Set up split rules
                </Link>
              )
            }
          />
        </div>
      </Card>

      <ReceiptModal id={receiptId} onClose={closeReceipt} />
    </>
  )
}
Component.displayName = 'TransactionsPage'
