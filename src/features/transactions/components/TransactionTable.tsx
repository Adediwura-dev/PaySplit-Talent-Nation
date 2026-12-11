import type { ReactNode } from 'react'
import type { ApiError } from '@/api/errors'
import type { Transaction } from '@/api/transactions'
import type { Pagination as PageInfo } from '@/api/types'
import { EmptyState, ErrorState, Pagination, Skeleton } from '@/components/ui'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { TransactionCard, TransactionRow, type TransactionTableVariant } from './TransactionRow'

export interface TransactionTableProps {
  rows: Transaction[] | null
  pagination?: PageInfo | null
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  onPageChange?: (page: number) => void
  emptyTitle?: string
  emptyDescription?: string | undefined
  emptyIcon?: ReactNode
  emptyAction?: ReactNode
  /** Noun for the pagination summary. */
  noun?: string
  caption: string
  variant?: TransactionTableVariant
}

/**
 * Reference / Destination / Category / Date | time / Status / Amount table shared by the
 * transactions, wallet-activity, wallet-detail, beneficiary-detail and dashboard screens. Below
 * the `md` breakpoint the rows become a card list so the page never scrolls sideways.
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
  emptyIcon,
  emptyAction,
  noun = 'activity entries',
  caption,
  variant = 'full',
}: TransactionTableProps) {
  const wide = useMediaQuery('(min-width: 768px)', true)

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
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={emptyIcon}
        action={emptyAction}
      />
    )

  const list = rows ?? []
  return (
    <div aria-busy={loading || undefined}>
      {wide ? (
        <div className="relative overflow-x-auto rounded-xl border border-gray-200">
          <table className={variant === 'full' ? 'w-full min-w-[640px] text-sm' : 'w-full text-sm'}>
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                {variant === 'full' && (
                  <th scope="col" className="px-4 py-3 font-medium">
                    Reference
                  </th>
                )}
                <th scope="col" className="px-4 py-3 font-medium">
                  {variant === 'compact' ? 'Destination / Rule' : 'Destination'}
                </th>
                <th
                  scope="col"
                  className={
                    variant === 'compact'
                      ? 'hidden px-4 py-3 font-medium sm:table-cell'
                      : 'px-4 py-3 font-medium'
                  }
                >
                  Category
                </th>
                <th
                  scope="col"
                  className={
                    variant === 'compact'
                      ? 'hidden px-4 py-3 font-medium md:table-cell'
                      : 'px-4 py-3 font-medium'
                  }
                >
                  {variant === 'compact' ? 'Date' : 'Date | time'}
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
              {list.map((t) => (
                <TransactionRow key={t.id} transaction={t} variant={variant} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul aria-label={caption} className="grid grid-cols-1 gap-3">
          {list.map((t) => (
            <TransactionCard key={t.id} transaction={t} />
          ))}
        </ul>
      )}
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
