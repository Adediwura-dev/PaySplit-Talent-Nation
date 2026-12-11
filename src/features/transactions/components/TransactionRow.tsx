import { Link } from 'react-router-dom'
import type { Transaction } from '@/api/transactions'
import { paths } from '@/app/routes'
import { ArrowDownIcon, ArrowUpIcon, Badge, ChevronRightIcon } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatDate, formatDateTime } from '@/lib/format'
import { formatNaira } from '@/lib/money'
import { directionLabel, statusLabel, statusVariant } from '../transactionLabels'
import { amountClass } from '../transactionStyles'

/** `full` = the Transactions page (with Reference); `compact` = the dashboard's recent activity. */
export type TransactionTableVariant = 'full' | 'compact'

/** Arrow in a coloured circle plus screen-reader text, so direction is never colour alone. */
function DirectionMark({ transaction: t }: { transaction: Transaction }) {
  return (
    <span
      className={cx(
        'flex size-6 shrink-0 items-center justify-center rounded-full',
        t.direction === 'in'
          ? 'bg-success-50 text-success-700'
          : t.destination.type === 'beneficiary'
            ? 'bg-danger-50 text-danger-700'
            : 'bg-brand-50 text-primary',
      )}
    >
      {t.direction === 'in' ? (
        <ArrowDownIcon size={12} aria-hidden="true" />
      ) : (
        <ArrowUpIcon size={12} aria-hidden="true" />
      )}
      <span className="sr-only">{directionLabel(t.direction)}</span>
    </span>
  )
}

function Amount({ transaction: t }: { transaction: Transaction }) {
  return (
    <span className={cx('font-medium whitespace-nowrap tabular-nums', amountClass(t))}>
      {formatNaira(t.signedAmount, { signed: true })}
    </span>
  )
}

export interface TransactionRowProps {
  transaction: Transaction
  variant: TransactionTableVariant
}

/** One table row (frames: Reference / Destination / Category / Date | time / Status / Amount). */
export function TransactionRow({ transaction: t, variant }: TransactionRowProps) {
  return (
    <tr className="border-t border-gray-200 text-gray-900">
      {variant === 'full' && (
        <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{t.reference}</td>
      )}
      <td className="px-4 py-3">
        <span className="flex items-center gap-2">
          <DirectionMark transaction={t} />
          <span className="min-w-0">
            {variant === 'compact' ? (
              <>
                <span className="block truncate font-medium">{t.destination.name}</span>
                <span className="block truncate text-xs text-gray-700">{t.title}</span>
              </>
            ) : (
              <span className="block truncate">{t.title}</span>
            )}
          </span>
        </span>
      </td>
      <td className={cx('px-4 py-3', variant === 'compact' && 'hidden sm:table-cell')}>
        {t.category ? (
          <Badge variant="neutral">{t.category.name}</Badge>
        ) : (
          <span className="text-gray-700">–</span>
        )}
      </td>
      <td
        className={cx(
          'px-4 py-3 whitespace-nowrap',
          variant === 'compact' && 'hidden md:table-cell',
        )}
      >
        {variant === 'compact' ? formatDate(t.createdAt) : formatDateTime(t.createdAt)}
      </td>
      <td className="px-4 py-3">
        <Badge variant={statusVariant[t.status] ?? 'neutral'} dot>
          {statusLabel(t.status)}
        </Badge>
      </td>
      <td className="px-4 py-3 text-right">
        <Amount transaction={t} />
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
  )
}

/** The same transaction as a card for narrow screens (designed without Figma). */
export function TransactionCard({ transaction: t }: { transaction: Transaction }) {
  return (
    <li className="min-w-0">
      <Link
        to={paths.transaction(t.id)}
        className="focus-ring flex flex-col gap-2 rounded-xl border border-gray-200 bg-surface p-4 text-gray-900 hover:bg-gray-50"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <DirectionMark transaction={t} />
            <span className="min-w-0">
              <span className="block font-medium break-words">{t.title}</span>
              <span className="block font-mono text-xs break-all text-gray-700">{t.reference}</span>
            </span>
          </span>
          <span className="shrink-0">
            <Amount transaction={t} />
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-gray-700">
          <span>{formatDateTime(t.createdAt)}</span>
          <Badge variant={statusVariant[t.status] ?? 'neutral'} dot size="sm">
            {statusLabel(t.status)}
          </Badge>
          {t.category && (
            <Badge variant="neutral" size="sm">
              {t.category.name}
            </Badge>
          )}
        </span>
      </Link>
    </li>
  )
}
