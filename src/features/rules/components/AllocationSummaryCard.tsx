import { Link } from 'react-router-dom'
import type { ApiError } from '@/api/errors'
import type { SplitRulesSummary } from '@/api/splitRules'
import { paths } from '@/app/routes'
import { AlertCircleIcon, ErrorState, Skeleton } from '@/components/ui'
import { formatPercent } from '@/lib/format'
import { formatNaira, subKobo, type Kobo } from '@/lib/money'

export interface AllocationSummaryCardProps {
  summary: SplitRulesSummary | null
  loading: boolean
  error: ApiError | null
  onRetry: () => void
}

/**
 * "Monthly Salary Baseline / Total Allocated / Spend Account Remainder" with the stacked
 * allocation bar (docs/design/split-rules/split-rules.png). This is the API's plan against the
 * expected salary, which is why it is labelled "Planned split".
 */
export function AllocationSummaryCard({
  summary,
  loading,
  error,
  onRetry,
}: AllocationSummaryCardProps) {
  return (
    <section
      aria-labelledby="allocation-title"
      className="rounded-2xl bg-linear-to-b from-brand-50 to-surface p-5 sm:p-6"
    >
      <h2 id="allocation-title" className="text-sm font-medium text-gray-700">
        Planned split{' '}
        <span className="font-normal text-gray-700">(based on your expected salary)</span>
      </h2>
      {error ? (
        <ErrorState
          title="Couldn't load your allocation"
          message={error.message}
          offline={error.offline}
          onRetry={onRetry}
          retrying={loading}
          className="py-6"
        />
      ) : !summary ? (
        <div className="mt-4 grid gap-4" aria-busy="true">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5" />
        </div>
      ) : (
        <SummaryBody summary={summary} />
      )}
    </section>
  )
}

function SummaryBody({ summary }: { summary: SplitRulesSummary }) {
  const salary = summary.baselineSalary
  if (salary === null) {
    return (
      <div className="mt-3 grid gap-2">
        <p className="text-2xl font-semibold text-gray-900">No expected salary yet</p>
        <p className="text-sm text-gray-700">
          Tell PaySplit what you earn so rules can be planned against it.{' '}
          <Link
            to={paths.dashboard}
            className="focus-ring rounded font-medium text-primary underline"
          >
            Set your salary on the dashboard
          </Link>
          .
        </p>
      </div>
    )
  }
  const overBy: Kobo | null = summary.overAllocated ? subKobo(summary.totalAllocated, salary) : null
  const segments = summary.segments
  // Bar widths: each segment's share of the salary, clamped so an over-allocated plan never overflows.
  const widths = segments.reduce<{ used: number; list: number[] }>(
    (acc, seg) => {
      const share =
        salary > 0 ? Math.min((seg.amount / salary) * 100, Math.max(0, 100 - acc.used)) : 0
      return { used: acc.used + share, list: [...acc.list, share] }
    },
    { used: 0, list: [] },
  ).list

  return (
    <div className="mt-3 grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="text-sm text-gray-700">Monthly Salary Baseline</p>
          <p className="text-3xl font-semibold text-gray-900 tabular-nums">{formatNaira(salary)}</p>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-right">
          <div>
            <dt className="text-sm text-gray-700">Total Allocated</dt>
            <dd className="text-xl font-semibold text-gray-900 tabular-nums">
              {formatNaira(summary.totalAllocated)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-700">Spend Account Remainder</dt>
            <dd className="text-xl font-semibold text-success-700 tabular-nums">
              {formatNaira(summary.remainder)}
            </dd>
          </div>
        </dl>
      </div>

      {overBy !== null && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700"
        >
          <AlertCircleIcon size={18} className="mt-0.5 shrink-0" />
          <span>
            Your rules plan {formatNaira(overBy)} more than your expected salary. Lower a rule or
            update your salary, or the last rules will be skipped on payday.
          </span>
        </p>
      )}

      <div>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <p className="text-gray-700">
            Allocation Progress:{' '}
            <span className="font-medium text-gray-900">
              {formatPercent(summary.allocatedPercent)} of Salary
            </span>
          </p>
          <p className="text-gray-700 tabular-nums">{formatNaira(summary.remainder)} unallocated</p>
        </div>
        <div
          role="img"
          aria-label={`${formatPercent(summary.allocatedPercent)} of your expected salary is allocated across ${summary.activeRules} active ${summary.activeRules === 1 ? 'rule' : 'rules'}; ${formatNaira(summary.remainder)} stays in your salary account`}
          className="mt-2 flex h-5 w-full overflow-hidden rounded-full bg-gray-100"
        >
          {segments.map((seg, i) => (
            <span
              key={seg.ruleId}
              className="h-full"
              style={{ width: `${widths[i] ?? 0}%`, background: seg.color ?? '#1F6493' }}
            />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-700">
          {segments.map((seg) => (
            <li key={seg.ruleId} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ background: seg.color ?? '#1F6493' }}
              />
              <span>
                {seg.name}{' '}
                <span className="text-gray-700 tabular-nums">
                  {formatPercent(seg.percent)} of your expected salary
                </span>
              </span>
            </li>
          ))}
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-gray-300" />
            Spend Balance
          </li>
        </ul>
      </div>
    </div>
  )
}
