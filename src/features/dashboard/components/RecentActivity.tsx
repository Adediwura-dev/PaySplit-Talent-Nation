import { Link } from 'react-router-dom'
import type { Transaction } from '@/api/transactions'
import { paths } from '@/app/routes'
import { ChevronRightIcon } from '@/components/ui'
import { cx } from '@/lib/cx'
import type { ApiError } from '@/api/errors'
import { TransactionTable } from '@/features/transactions/components/TransactionTable'
import type { ActivityTab } from '../dashboardSlice'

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

/** "Recent Activity & Splits": the shared transaction rows (limit 5) with All / Wallets / Beneficiaries tabs. */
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

      <div className="mt-4">
        <TransactionTable
          rows={transactions}
          loading={loading}
          error={error}
          onRetry={onRetry}
          caption="Most recent transactions"
          variant="compact"
        />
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
