import { useState } from 'react'
import type { SalaryAccount } from '@/api/salaryAccount'
import {
  Badge,
  Button,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  Modal,
  Skeleton,
  useToast,
} from '@/components/ui'
import { maskAccountNumber } from '@/lib/format'
import { formatNaira } from '@/lib/money'

export interface BalanceCardProps {
  account: SalaryAccount | null
  accountName: string | null
}

const statusCopy: Record<string, string> = {
  not_issued: 'Issued after verification',
  pending: 'Being created',
  active: 'Active',
  failed: 'Could not be created',
  closed: 'Closed',
}

/** "Salary Account Balance" block with the show/hide eye and the account-details modal. */
export function BalanceCard({ account, accountName }: BalanceCardProps) {
  const [hidden, setHidden] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const { toast } = useToast()

  const masked = account?.maskedAccountNumber ?? maskAccountNumber(account?.accountNumber)
  const name = account?.accountName ?? accountName

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      toast({
        title: 'Copied',
        description: 'Account number copied to clipboard.',
        variant: 'success',
      })
    } catch {
      toast({
        title: "Couldn't copy",
        description: 'Select the number and copy it manually.',
        variant: 'error',
      })
    }
  }

  return (
    <section aria-labelledby="balance-title" className="py-2">
      <h2 id="balance-title" className="text-lg text-gray-900">
        Salary Account Balance
      </h2>
      <div className="mt-3 flex items-center gap-3">
        {account ? (
          <p
            className="text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl"
            aria-live="polite"
          >
            {hidden ? (
              <>
                <span aria-hidden="true">₦••••••</span>
                <span className="sr-only">Balance hidden</span>
              </>
            ) : (
              formatNaira(account.balance, { showKobo: true })
            )}
          </p>
        ) : (
          <Skeleton className="h-12 w-56" />
        )}
        <button
          type="button"
          onClick={() => setHidden((h) => !h)}
          aria-pressed={hidden}
          aria-label={hidden ? 'Show balance' : 'Hide balance'}
          className="focus-ring touch-target flex size-9 items-center justify-center rounded-full border border-gray-300 text-gray-800 hover:bg-gray-50"
        >
          {hidden ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-800">
        {account?.status === 'active' && masked ? (
          <>
            <span>
              <span className="sr-only">Account number ending </span>
              {masked} {name}
            </span>
            <Button variant="link" className="text-sm" onClick={() => setDetailsOpen(true)}>
              View Account Details
            </Button>
          </>
        ) : account ? (
          <Badge variant={account.status === 'failed' ? 'danger' : 'neutral'} dot>
            {statusCopy[account.status] ?? account.status}
          </Badge>
        ) : (
          <Skeleton className="h-4 w-40" />
        )}
      </p>

      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Account details"
        description="Share any of these with your employer. Salary paid into them is split by your rules."
        size="sm"
      >
        <ul className="divide-y divide-gray-200">
          {(account?.accounts ?? []).map((a) => (
            <li
              key={`${a.bankName}-${a.accountNumber}`}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="text-sm text-gray-700">{a.bankName}</p>
                <p className="font-mono text-lg text-gray-900">{a.accountNumber}</p>
                <p className="text-sm text-gray-700">{a.accountName}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<CopyIcon size={16} />}
                onClick={() => copy(a.accountNumber)}
              >
                Copy
              </Button>
            </li>
          ))}
        </ul>
      </Modal>
    </section>
  )
}
