import { Link } from 'react-router-dom'
import type { Transaction } from '@/api/transactions'
import { paths } from '@/app/routes'
import { Badge, ChevronRightIcon, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatDate } from '@/lib/format'
import { formatNaira } from '@/lib/money'
import type { ApiError } from '@/api/errors'
import type { ActivityTab } from '../dashboardSlice'
import { statusLabel, statusVariant } from '../transactionStatus'

export interface RecentActivityProps {
  tab: ActivityTab
  onTabChange: (tab: ActivityTab) => void
  transactions: Transaction[] | null
  loading: boolean
  error: ApiError | null
  onRetry: () => void
}

const tabs: Array<{ value: ActivityTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'wallet', label: 'Wallets' },
  { value: 'beneficiary', label: 'Beneficiaries' },
]

/** "Recent Activity & Splits" table with the All / Wallets / Beneficiaries tabs. */
export function RecentActivity({
  tab,
  onTabChange,
  transactions,
  loading,
  error,
  onRetry,
}: RecentActivityProps) {
  return (
    <section
      aria-labelledby="activity-title"
      className="@container min-w-0 rounded-2xl border border-gray-200 bg-surface p-5"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h2 id="activity-title" className="text-lg text-gray-900">
          Recent Activity &amp; Splits
        </h2>
        <div
          role="tablist"
          aria-label="Filter activity"
          className="inline-flex flex-wrap rounded-full border border-gray-200 p-1 text-sm"
        >
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => onTabChange(t.value)}
              className={cx(
                'focus-ring touch-target rounded-full px-3 py-1.5',
                tab === t.value
                  ? 'bg-gray-100 font-medium text-gray-900'
                  : 'text-gray-700 hover:text-gray-900',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="mt-4 overflow-x-auto rounded-xl border border-gray-200"
        aria-busy={loading || undefined}
      >
        {error ? (
          <ErrorState
            title="Couldn't load activity"
            message={error.message}
            offline={error.offline}
            onRetry={onRetry}
            retrying={loading}
          />
        ) : loading && !transactions ? (
          <div className="grid gap-3 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : transactions && transactions.length === 0 ? (
          <EmptyState title="No activity yet" description="Activities will be displayed here." />
        ) : (
          <table className="w-full text-sm">
            <caption className="sr-only">Most recent transactions</caption>
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Destination / Rule
                </th>
                <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">
                  Category
                </th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">
                  Date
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
              {(transactions ?? []).map((t) => (
                <tr key={t.id} className="border-t border-gray-200 text-gray-900">
                  <td className="px-4 py-3">
                    <span className="block truncate font-medium">{t.destination.name}</span>
                    <span className="block truncate text-xs text-gray-700">{t.title}</span>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    {t.category ? (
                      <Badge variant="neutral">{t.category.name}</Badge>
                    ) : (
                      <span className="text-gray-600">–</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 whitespace-nowrap md:table-cell">
                    {formatDate(t.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant[t.status] ?? 'neutral'} dot>
                      {statusLabel(t.status)}
                    </Badge>
                  </td>
                  <td
                    className={cx(
                      'px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums',
                      t.signedAmount < 0 ? 'text-gray-900' : 'text-primary',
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
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-gray-700">
        <span>{transactions ? `Showing ${transactions.length} most recent` : ''}</span>
        <Link
          to={paths.transactions}
          className="focus-ring inline-flex items-center gap-1 rounded font-medium text-primary hover:underline"
        >
          View Full Ledger <ChevronRightIcon size={16} />
        </Link>
      </div>
    </section>
  )
}
