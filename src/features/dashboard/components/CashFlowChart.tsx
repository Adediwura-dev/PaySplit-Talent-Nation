import { useId, useState } from 'react'
import type { CashFlow, CashFlowBucket } from '@/api/dashboard'
import { Button, Select, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatPercent, formatPeriod } from '@/lib/format'
import { formatNaira, formatNairaCompact, kobo, type Kobo } from '@/lib/money'
import type { CashFlowRange } from '../dashboardSlice'

export interface CashFlowChartProps {
  cashFlow: CashFlow | null
  loading: boolean
  range: CashFlowRange
  onRangeChange: (range: CashFlowRange) => void
}

const ranges: Array<{ value: CashFlowRange; label: string }> = [
  { value: '9m', label: 'Last 9 months' },
  { value: '3m', label: 'Last 3 months' },
  { value: 'month', label: 'This month' },
]

// Chart colours: wallets = brand-600 (4:1 on white), beneficiaries = gray-900. Text never wears them.
const WALLET_FILL = '#2986c4'
const BENEFICIARY_FILL = '#171918'

const W = 720
const H = 300
const PAD = { top: 12, right: 12, bottom: 28, left: 52 }

function niceMax(value: number): number {
  if (value <= 0) return 1
  const exp = 10 ** Math.floor(Math.log10(value))
  const n = value / exp
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10
  return nice * exp
}

/**
 * "Salary Allocation & Split Cash Flow": per period, money to wallets up (blue) and to
 * beneficiaries down (black) from a shared zero line. Hover/focus a column for the tooltip;
 * a table view carries the same numbers for screen readers and print.
 */
export function CashFlowChart({ cashFlow, loading, range, onRangeChange }: CashFlowChartProps) {
  const [active, setActive] = useState<number | null>(null)
  const [tableOpen, setTableOpen] = useState(false)
  const titleId = useId()

  const buckets = cashFlow?.buckets ?? []
  const peak = buckets.reduce((m, b) => Math.max(m, b.toWallets, b.toBeneficiaries), 0)
  // Empty periods still get a readable ₦100k axis instead of five "₦0" ticks.
  const max = peak > 0 ? niceMax(peak) : 10_000_000
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const zeroY = PAD.top + plotH / 2
  const scale = (v: number) => (v / max) * (plotH / 2)
  const slot = buckets.length ? plotW / buckets.length : plotW
  const barW = Math.min(44, slot * 0.46)
  const ticks = [1, 0.5, 0, -0.5, -1]
  const hasData = peak > 0

  const mom = cashFlow?.monthOverMonth
  const activeBucket = active !== null ? buckets[active] : undefined

  return (
    <section
      aria-labelledby={titleId}
      className="@container min-w-0 rounded-2xl border border-gray-200 bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 id={titleId} className="text-lg text-gray-900">
            Salary Allocation &amp; Split Cash Flow
          </h2>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            {cashFlow ? (
              <>
                <span className="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                  {formatNaira(mom?.current ?? kobo(0))}
                </span>
                {mom?.changePercent !== null && mom?.changePercent !== undefined ? (
                  <span
                    className={cx(
                      'text-sm font-medium',
                      mom.changePercent >= 0 ? 'text-success-700' : 'text-danger-700',
                    )}
                  >
                    {formatPercent(mom.changePercent, { signed: true })}
                  </span>
                ) : null}
                <span className="text-sm text-gray-700">salary received this month vs last</span>
              </>
            ) : (
              <Skeleton className="h-9 w-48" />
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ul className="flex items-center gap-4 text-sm text-gray-800" aria-label="Legend">
            <li className="flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ background: WALLET_FILL }}
                aria-hidden="true"
              />{' '}
              Wallets
            </li>
            <li className="flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ background: BENEFICIARY_FILL }}
                aria-hidden="true"
              />{' '}
              Beneficiaries
            </li>
          </ul>
          <Select
            label="Period"
            size="md"
            wrapperClassName="[&>label]:sr-only"
            options={ranges}
            value={range}
            onChange={(e) => onRangeChange(e.target.value as CashFlowRange)}
          />
        </div>
      </div>

      <div className="relative mt-6 overflow-x-auto" aria-busy={loading || undefined}>
        {loading && !cashFlow ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full min-w-[600px]"
            role="group"
            aria-label={`Bar chart: money to wallets above the line and to beneficiaries below, per ${cashFlow?.granularity === 'day' ? 'day' : 'month'}. Use the table view for exact figures.`}
          >
            {ticks.map((t) => {
              const y = zeroY - t * (plotH / 2)
              return (
                <g key={t}>
                  <line
                    x1={PAD.left}
                    x2={W - PAD.right}
                    y1={y}
                    y2={y}
                    stroke="#e1e1e1"
                    strokeDasharray={t === 0 ? '4 4' : undefined}
                    strokeWidth={1}
                  />
                  <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#5f5f5f">
                    {t === 0 ? '₦0' : formatNairaCompact(kobo(Math.round(t * max)))}
                  </text>
                </g>
              )
            })}
            {buckets.map((b, i) => {
              const cx0 = PAD.left + slot * i + slot / 2
              const up = scale(b.toWallets)
              const down = scale(b.toBeneficiaries)
              const isActive = active === i
              return (
                <g
                  key={b.period}
                  tabIndex={0}
                  role="button"
                  aria-label={`${formatPeriod(b.period)}: ${formatNaira(b.toWallets)} to wallets, ${formatNaira(b.toBeneficiaries)} to beneficiaries, ${formatNaira(b.inflow)} received`}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <rect
                    x={PAD.left + slot * i}
                    y={PAD.top}
                    width={slot}
                    height={plotH}
                    fill={isActive ? '#ebf6fe' : 'transparent'}
                  />
                  {up > 0 && (
                    <rect
                      x={cx0 - barW / 2}
                      y={zeroY - up}
                      width={barW}
                      height={up}
                      rx={4}
                      fill={WALLET_FILL}
                    />
                  )}
                  {down > 0 && (
                    <rect
                      x={cx0 - barW / 2}
                      y={zeroY + 2}
                      width={barW}
                      height={down}
                      rx={4}
                      fill={BENEFICIARY_FILL}
                    />
                  )}
                  <text x={cx0} y={H - 8} textAnchor="middle" fontSize={11} fill="#5f5f5f">
                    {formatPeriod(b.period)}
                  </text>
                </g>
              )
            })}
            {!hasData && cashFlow && (
              <text
                x={PAD.left + plotW / 2}
                y={zeroY - 16}
                textAnchor="middle"
                fontSize={13}
                fill="#5f5f5f"
              >
                No splits in this period yet
              </text>
            )}
          </svg>
        )}
        {activeBucket && (
          <div
            role="status"
            className="pointer-events-none absolute top-2 left-1/2 w-56 -translate-x-1/2 rounded-lg border border-gray-200 bg-surface p-3 text-sm shadow-md"
          >
            <p className="text-gray-700">{formatPeriod(activeBucket.period)}</p>
            <dl className="mt-1 grid gap-1">
              <Row label="Wallets" value={activeBucket.toWallets} color={WALLET_FILL} signed="+" />
              <Row
                label="Beneficiaries"
                value={activeBucket.toBeneficiaries}
                color={BENEFICIARY_FILL}
                signed="−"
              />
              <Row label="Received" value={activeBucket.inflow} />
            </dl>
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-end">
        <Button
          variant="link"
          className="text-sm"
          onClick={() => setTableOpen((o) => !o)}
          aria-expanded={tableOpen}
        >
          {tableOpen ? 'Hide table' : 'View as table'}
        </Button>
      </div>
      {tableOpen && cashFlow && <CashFlowTable buckets={cashFlow.buckets} />}
    </section>
  )
}

function Row({
  label,
  value,
  color,
  signed,
}: {
  label: string
  value: Kobo
  color?: string
  signed?: '+' | '−'
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-gray-700">
        {color && (
          <span className="size-2 rounded-full" style={{ background: color }} aria-hidden="true" />
        )}
        {label}
      </dt>
      <dd className="font-medium text-gray-900">
        {signed && value > 0 ? signed : ''}
        {formatNaira(value)}
      </dd>
    </div>
  )
}

function CashFlowTable({ buckets }: { buckets: CashFlowBucket[] }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Cash flow by period</caption>
        <thead>
          <tr className="text-left text-gray-700">
            <th scope="col" className="py-2 pr-3 font-medium">
              Period
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              Received
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              To wallets
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              To beneficiaries
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Moved back
            </th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.period} className="border-t border-gray-200 text-gray-900">
              <th scope="row" className="py-2 pr-3 font-normal">
                {formatPeriod(b.period)}
              </th>
              <td className="py-2 pr-3 text-right tabular-nums">{formatNaira(b.inflow)}</td>
              <td className="py-2 pr-3 text-right tabular-nums">{formatNaira(b.toWallets)}</td>
              <td className="py-2 pr-3 text-right tabular-nums">
                {formatNaira(b.toBeneficiaries)}
              </td>
              <td className="py-2 text-right tabular-nums">{formatNaira(b.movedBack)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
