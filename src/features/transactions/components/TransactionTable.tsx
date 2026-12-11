import { Link } from 'react-router-dom'
import type { ApiError } from '@/api/errors'
import type { Transaction } from '@/api/transactions'
import type { Pagination as PageInfo } from '@/api/types'
import { paths } from '@/app/routes'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  Badge,
  ChevronRightIcon,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { statusLabel, statusVariant } from '@/features/dashboard/transactionStatus'
import { cx } from '@/lib/cx'
import { formatDateTime } from '@/lib/format'
import { formatNaira } from '@/lib/money'
import { amountClass } from '../transactionStyles'

export interface TransactionTableProps {
  rows: Transaction[] | null
  pagination?: PageInfo | null
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  onPageChange?: (page: number) => void
  emptyTitle?: string
  emptyDescription?: string | undefined
  /** Noun for the pagination summary. */
  noun?: string
  caption: string
}

/**
 * Reference / Destination / Category / Date | time / Status / Amount table shared by the
 * transactions, wallet-activity, wallet-detail and beneficiary-detail screens.
 */
export function TransactionTable({
  rows,
  pagination,
  loading,
  error,
  onRetry,
  onPageChange,
  emptyTitle = 'No activity yet',
  emptyDescription = 'Activities will be displayed here.',
  noun = 'activity entries',
  caption,
}: TransactionTableProps) {
  if (error)
    return (
      <ErrorState
        title="Couldn't load activity"
        message={error.message}
        offline={error.offline}
        onRetry={onRetry}
        retrying={loading}
      />
    )
  if (loading && !rows)
    return (
      <div className="grid gap-3 p-4" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  if (rows && rows.length === 0)
    return <EmptyState title={emptyTitle} description={emptyDescription} />

  return (
    <div aria-busy={loading || undefined}>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Reference
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Destination
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Category
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Date | time
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Amount
              </th>
              <th scope="col" className="w-10">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((t) => (
              <tr key={t.id} className="border-t border-gray-200 text-gray-900">
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{t.reference}</td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2">
                    <span
                      className={cx(
                        'flex size-5 shrink-0 items-center justify-center rounded-full',
                        t.direction === 'in'
                          ? 'bg-success-50 text-success-700'
                          : t.destination.type === 'beneficiary'
                            ? 'bg-danger-50 text-danger-700'
                            : 'bg-brand-50 text-primary',
                      )}
                      aria-hidden="true"
                    >
                      {t.direction === 'in' ? (
                        <ArrowDownIcon size={12} />
                      ) : (
                        <ArrowUpIcon size={12} />
                      )}
                    </span>
                    <span className="truncate">{t.title}</span>
                  </span>
                </td>
                <td className="px-4 py-3">
                  {t.category ? (
                    <Badge variant="neutral">{t.category.name}</Badge>
                  ) : (
                    <span className="text-gray-600">–</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(t.createdAt)}</td>
                <td className="px-4 py-3">
                  <Badge variant={statusVariant[t.status] ?? 'neutral'} dot>
                    {statusLabel(t.status)}
                  </Badge>
                </td>
                <td
                  className={cx(
                    'px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums',
                    amountClass(t),
                  )}
                >
                  {formatNaira(t.signedAmount, { signed: true })}
                </td>
                <td className="py-3 pr-3">
                  <Link
                    to={paths.transaction(t.id)}
                    aria-label={`Open ${t.title}`}
                    className="focus-ring touch-target flex size-8 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                  >
                    <ChevronRightIcon size={16} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && onPageChange && (
        <Pagination
          pagination={pagination}
          onPageChange={onPageChange}
          noun={noun}
          className="mt-4"
        />
      )}
    </div>
  )
}
