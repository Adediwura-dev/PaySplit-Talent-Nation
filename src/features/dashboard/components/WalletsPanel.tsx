import { Link } from 'react-router-dom'
import type { Wallet } from '@/api/wallets'
import { paths } from '@/app/routes'
import {
  buttonClasses,
  ChevronRightIcon,
  EmptyState,
  ErrorState,
  Skeleton,
  WalletIcon,
} from '@/components/ui'
import { formatNaira } from '@/lib/money'
import type { ApiError } from '@/api/errors'

export interface WalletsPanelProps {
  wallets: Wallet[] | null
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  onCreate: () => void
}

/** Right-column "Wallets" list with accent-tinted rows. */
export function WalletsPanel({ wallets, loading, error, onRetry, onCreate }: WalletsPanelProps) {
  return (
    <section
      aria-labelledby="wallets-title"
      className="rounded-2xl border border-gray-200 bg-surface p-5"
    >
      <Link
        to={paths.destinations}
        className="focus-ring flex items-center justify-between rounded text-gray-900 hover:text-primary"
      >
        <h2 id="wallets-title" className="text-lg">
          Wallets
        </h2>
        <ChevronRightIcon size={18} />
      </Link>
      <div className="mt-4" aria-busy={loading || undefined}>
        {error ? (
          <ErrorState
            title="Couldn't load wallets"
            message={error.message}
            offline={error.offline}
            onRetry={onRetry}
            retrying={loading}
          />
        ) : loading && !wallets ? (
          <div className="grid gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : wallets && wallets.length === 0 ? (
          <EmptyState
            title="No wallet yet"
            description="You have no wallet to display yet. Create a wallet"
            action={
              <button type="button" onClick={onCreate} className={buttonClasses({ size: 'md' })}>
                Create Wallet
              </button>
            }
          />
        ) : (
          <ul className="grid gap-2">
            {(wallets ?? []).slice(0, 4).map((w) => (
              <li key={w.id}>
                <Link
                  to={paths.wallet(w.id)}
                  className="focus-ring flex items-center gap-3 rounded-xl p-3"
                  style={{ background: `${w.accentHex}14` }}
                >
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ background: w.accentHex }}
                  >
                    <WalletIcon size={20} />
                  </span>
                  <span className="min-w-0 flex-1 overflow-hidden">
                    <span className="block truncate font-medium text-gray-900">{w.name}</span>
                    <span className="block text-xs text-gray-700">{w.category.name}</span>
                  </span>
                  <span className="shrink-0 text-lg font-semibold text-gray-900 tabular-nums">
                    {formatNaira(w.balance)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
