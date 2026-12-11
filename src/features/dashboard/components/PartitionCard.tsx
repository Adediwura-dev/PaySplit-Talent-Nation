import { Link } from 'react-router-dom'
import type { DashboardSummary } from '@/api/dashboard'
import { paths } from '@/app/routes'
import { ChevronRightIcon, Skeleton } from '@/components/ui'
import { formatPercent } from '@/lib/format'
import { formatNaira } from '@/lib/money'

export interface PartitionCardProps {
  partition: DashboardSummary['partition'] | null
}

const R = 54
const C = 2 * Math.PI * R

/** "Salary Partition" donut: remaining share of the baseline salary after all rules. */
export function PartitionCard({ partition }: PartitionCardProps) {
  const remainingPct = partition ? Math.max(0, Math.min(100, partition.remainingPercent)) : 0
  const allocatedPct = 100 - remainingPct
  const hasBaseline = Boolean(partition?.baselineSalary)

  return (
    <section
      aria-labelledby="partition-title"
      className="rounded-2xl border border-gray-200 bg-surface p-5"
    >
      <div className="flex items-center justify-between">
        <h2 id="partition-title" className="text-lg text-gray-900">
          Salary Partition
        </h2>
        <Link
          to={paths.splitRules}
          className="focus-ring inline-flex items-center gap-1 rounded text-sm text-primary hover:underline"
        >
          See rules <ChevronRightIcon size={16} />
        </Link>
      </div>

      <div className="mt-4 rounded-2xl border border-gray-200 p-4">
        <figure className="flex flex-col items-center">
          {partition ? (
            <svg
              viewBox="0 0 140 140"
              className="size-48"
              role="img"
              aria-label={`${formatPercent(remainingPct)} of salary remaining after splits`}
            >
              <circle cx="70" cy="70" r={R} fill="none" stroke="#ebebeb" strokeWidth="9" />
              {hasBaseline && (
                <>
                  <circle
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke="#171918"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${(allocatedPct / 100) * C - 3} ${C}`}
                    transform="rotate(-90 70 70)"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke="#2986c4"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${(remainingPct / 100) * C - 3} ${C}`}
                    transform={`rotate(${-90 + allocatedPct * 3.6} 70 70)`}
                  />
                </>
              )}
              <circle
                cx="70"
                cy="70"
                r={R - 10}
                fill="none"
                stroke="#e1e1e1"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            </svg>
          ) : (
            <Skeleton className="size-48 rounded-full" />
          )}
          <figcaption className="-mt-32 mb-20 text-center">
            <p className="text-xs font-medium text-gray-900">Salary Remaining</p>
            <p className="text-2xl font-semibold text-gray-900">
              {partition ? formatNaira(partition.remaining) : '–'}
            </p>
            <p className="text-xs text-success-700">
              {hasBaseline ? `${formatPercent(remainingPct)} Left` : 'Set your salary to see this'}
            </p>
          </figcaption>
        </figure>

        <ul className="mt-2 grid grid-cols-2 gap-3">
          <li>
            <Link
              to={paths.destinations}
              className="focus-ring flex items-center justify-between rounded border-l-4 pl-3 text-gray-900"
              style={{ borderColor: '#2986c4' }}
            >
              <span>
                <span className="block text-lg font-semibold">
                  {partition ? formatNaira(partition.toWallets) : '–'}
                </span>
                <span className="block text-xs text-gray-700">Wallets</span>
              </span>
              <ChevronRightIcon size={16} />
            </Link>
          </li>
          <li>
            <Link
              to={paths.destinations}
              className="focus-ring flex items-center justify-between rounded border-l-4 border-gray-900 pl-3 text-gray-900"
            >
              <span>
                <span className="block text-lg font-semibold">
                  {partition ? formatNaira(partition.toBeneficiaries) : '–'}
                </span>
                <span className="block text-xs text-gray-700">Beneficiaries</span>
              </span>
              <ChevronRightIcon size={16} />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  )
}
