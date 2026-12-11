import type { SplitRule } from '@/api/splitRules'
import type { SplitRun } from '@/api/splitRuns'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { AlertCircleIcon, Badge, Button, ErrorState, Modal, Skeleton } from '@/components/ui'
import { TransactionTable } from '@/features/transactions/components/TransactionTable'
import { formatNaira } from '@/lib/money'
import { previewRun } from '@/lib/split'
import { clearRun, runSplitNow, selectRulesAccount, selectRun } from '../rulesSlice'
import { runErrorMessage } from '../runMessages'
import { RunPreviewList } from './RunPreview'

export interface RunNowModalProps {
  open: boolean
  onClose: () => void
  rules: SplitRule[]
  onRetryBalance: () => void
}

function runStatus(run: SplitRun): { label: string; variant: 'success' | 'warning' | 'danger' } {
  switch (run.status) {
    case 'completed':
      return { label: 'Completed', variant: 'success' }
    case 'partial':
      return { label: 'Partial: some rules skipped', variant: 'warning' }
    case 'processing':
    case 'pending':
      return { label: 'Processing: transfers still settling', variant: 'warning' }
    case 'failed':
      return { label: 'Failed', variant: 'danger' }
    default:
      return { label: run.status, variant: 'warning' }
  }
}

/**
 * "Run Now" confirmation (designed without Figma): shows the amount that will be split, the
 * rules in order and the ones that would be skipped, then the real run result. The confirm
 * button is disabled while the request is in flight so it cannot be double-submitted.
 */
export function RunNowModal({ open, onClose, rules, onRetryBalance }: RunNowModalProps) {
  const dispatch = useAppDispatch()
  const run = useAppSelector(selectRun)
  const account = useAppSelector(selectRulesAccount)
  const balance = account.data?.balance ?? null
  const preview = balance !== null ? previewRun(rules, balance) : null
  const inFlight = run.status === 'loading'
  const result = run.status === 'succeeded' ? run.last : null

  function close() {
    if (inFlight) return
    dispatch(clearRun())
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={result ? 'Split run finished' : 'Split your salary account now?'}
      description={
        result
          ? `${formatNaira(result.baseAmount)} was split by your active rules.`
          : 'This runs your active rules on the money in your salary account right now, in priority order. Percentages apply to the amount being split.'
      }
      size="lg"
      dismissible={!inFlight}
      footer={
        result ? (
          <Button size="lg" fullWidth onClick={close}>
            Done
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" onClick={close} disabled={inFlight}>
              Cancel
            </Button>
            <Button
              size="lg"
              loading={inFlight}
              disabled={inFlight || balance === null || !preview || preview.status === 'nothing'}
              onClick={() => void dispatch(runSplitNow())}
            >
              {balance !== null ? `Split ${formatNaira(balance)} now` : 'Split now'}
            </Button>
          </div>
        )
      }
    >
      {result ? (
        <RunResult run={result} />
      ) : account.status === 'failed' ? (
        <ErrorState
          title="Couldn't load your balance"
          message={account.error?.message}
          offline={account.error?.offline}
          onRetry={onRetryBalance}
          retrying={account.status !== 'failed'}
        />
      ) : balance === null ? (
        <div className="grid gap-3" aria-busy="true">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="grid gap-4">
          <h3 className="text-sm font-medium text-gray-900">
            If split now{' '}
            <span className="font-normal text-gray-600">(based on your current balance)</span>{' '}
            <Badge size="sm">Estimate</Badge>
          </h3>
          <RunPreviewList rules={rules} balance={balance} />
          {run.status === 'failed' && run.error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700"
            >
              <AlertCircleIcon size={18} className="mt-0.5 shrink-0" />
              <span>{runErrorMessage(run.error)}</span>
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}

function RunResult({ run }: { run: SplitRun }) {
  const status = runStatus(run)
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={status.variant} dot>
          {status.label}
        </Badge>
        <span className="text-sm text-gray-700">
          Amount split:{' '}
          <span className="font-medium text-gray-900">{formatNaira(run.baseAmount)}</span>
        </span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ['To wallets', run.toWallets],
            ['To beneficiaries', run.toBeneficiaries],
            [
              'Stays in your salary account',
              run.baseAmount - run.toWallets - run.toBeneficiaries - run.fees,
            ],
          ] as const
        ).map(([label, amount]) => (
          <div key={label} className="rounded-xl bg-brand-50 p-3">
            <dt className="text-xs text-gray-700">{label}</dt>
            <dd className="text-lg font-semibold text-gray-900 tabular-nums">
              {formatNaira(amount as never, { showKobo: true })}
            </dd>
          </div>
        ))}
      </dl>
      {run.skipped.length > 0 && (
        <div className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">
          <p className="font-medium">Skipped rules</p>
          <ul className="mt-1 list-disc pl-5">
            {run.skipped.map((s) => (
              <li key={s.ruleId}>
                {s.ruleName}: needed {formatNaira(s.amount)}{' '}
                {s.reason === 'insufficient_funds'
                  ? 'but there was not enough left in your salary account.'
                  : `(${s.reason}).`}
              </li>
            ))}
          </ul>
        </div>
      )}
      <TransactionTable
        rows={run.transactions}
        loading={false}
        error={null}
        onRetry={() => undefined}
        caption="Money moved by this split run"
        emptyTitle="No money moved"
        emptyDescription="Every rule was skipped or still processing."
      />
    </div>
  )
}
