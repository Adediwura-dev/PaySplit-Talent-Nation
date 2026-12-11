import { Link } from 'react-router-dom'
import type { Wallet } from '@/api/wallets'
import { paths } from '@/app/routes'
import { ArrowRightIcon } from '@/components/ui'
import { formatDate, formatPercent } from '@/lib/format'
import { formatNaira } from '@/lib/money'
import { progressFill } from '../walletStyles'
import { CategoryIcon } from './CategoryIcon'

export interface WalletCardProps {
  wallet: Wallet
}

/** Tinted wallet card with target progress (docs/design/destinations/destinations.png). */
export function WalletCard({ wallet }: WalletCardProps) {
  const pct =
    wallet.targetAmount !== null ? Math.max(0, Math.min(100, wallet.progressPercent ?? 0)) : null
  return (
    <article
      className="flex h-full flex-col rounded-2xl p-5"
      style={{ background: `${wallet.accentHex}14` }}
      aria-labelledby={`wallet-${wallet.id}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ background: wallet.accentHex }}
          aria-hidden="true"
        >
          <CategoryIcon slug={wallet.category.slug} size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`wallet-${wallet.id}`} className="truncate text-lg font-medium text-gray-900">
            {wallet.name}
          </h3>
          <p className="text-sm text-gray-700">{wallet.category.name}</p>
        </div>
        <p className="shrink-0 text-xl font-semibold whitespace-nowrap text-gray-900 tabular-nums max-sm:basis-full sm:text-2xl">
          {formatNaira(wallet.balance)}
        </p>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-800">
            {wallet.targetAmount !== null
              ? `Target: ${formatNaira(wallet.targetAmount)}`
              : 'No target set'}
          </span>
          {pct !== null && <span className="font-medium text-gray-900">{formatPercent(pct)}</span>}
        </div>
        <div
          className="mt-2 h-5 overflow-hidden rounded-full bg-gray-200"
          role={pct !== null ? 'progressbar' : undefined}
          aria-valuenow={pct ?? undefined}
          aria-valuemin={pct !== null ? 0 : undefined}
          aria-valuemax={pct !== null ? 100 : undefined}
          aria-label={pct !== null ? `${wallet.name} target progress` : undefined}
        >
          {pct !== null && <div className={progressFill} style={{ width: `${pct}%` }} />}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-dashed border-gray-300 pt-4 text-sm">
        <span className="text-gray-700">
          Created: <span className="text-gray-900">{formatDate(wallet.createdAt)}</span>
        </span>
        <Link
          to={paths.wallet(wallet.id)}
          className="focus-ring touch-target inline-flex items-center gap-1 rounded font-medium text-gray-900 hover:text-primary"
        >
          View wallet <ArrowRightIcon size={16} />
        </Link>
      </div>
    </article>
  )
}
