import { LogoMark } from '@/components/ui'
import { EXAMPLE } from '../exampleSplit'

const bars = [38, 52, 46, 64, 58, 72, 66, 84]

/**
 * CSS/SVG stand-in for the MacBook render in docs/design/auth/landing-page.png (the PNG is 435 KB,
 * so the laptop and a simplified dashboard are drawn here instead). Numbers come from the
 * illustrative ₦600,000 example, never from a real account.
 */
export function ProductMockup() {
  return (
    <div
      role="img"
      aria-label={`Illustration of the PaySplit dashboard splitting a ${EXAMPLE.salary} salary into wallets and transfers`}
      className="mx-auto w-full max-w-3xl [perspective:1600px]"
    >
      <div className="rounded-2xl border border-gray-800 bg-gray-900 p-2 shadow-md lg:[transform:rotateX(6deg)]">
        <div className="overflow-hidden rounded-lg bg-surface text-[11px] leading-tight text-gray-900 sm:text-xs">
          {/* top bar */}
          <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2">
            <span className="flex items-center gap-1.5 font-semibold">
              <LogoMark size={14} /> Paysplit
            </span>
            <span className="hidden gap-3 text-gray-700 sm:flex">
              <span className="border-b-2 border-brand-500 pb-0.5 font-medium text-gray-900">
                Dashboard
              </span>
              <span>Transactions</span>
              <span>Destination</span>
              <span>Split Rules</span>
            </span>
            <span className="size-5 rounded-full bg-gray-300" />
          </div>
          {/* hero band */}
          <div className="bg-gray-900 px-3 py-3 text-white sm:px-4 sm:py-4">
            <p className="text-sm font-medium sm:text-base">Good Afternoon</p>
            <p className="text-gray-300">Payday is the 28th</p>
          </div>
          {/* stats */}
          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4 sm:gap-3 sm:p-4">
            <Stat label="Salary received" value={EXAMPLE.salary} />
            <Stat label="Split allocation" value={EXAMPLE.allocated} sub={EXAMPLE.allocatedShare} />
            <Stat label="Total in wallets" value={EXAMPLE.rows[0]?.amount ?? ''} sub="1 wallet" />
            <Stat label="Spend remainder" value={EXAMPLE.remainder} sub="Stays in salary account" />
          </div>
          {/* chart + partition */}
          <div className="grid gap-3 px-3 pb-3 sm:grid-cols-[2fr_1fr] sm:px-4 sm:pb-4">
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="font-medium">Salary Allocation &amp; Split Cash Flow</p>
              <svg viewBox="0 0 160 48" className="mt-2 h-14 w-full" aria-hidden="true">
                {bars.map((h, i) => (
                  <g key={i}>
                    <rect
                      x={i * 20 + 4}
                      y={48 - h * 0.5}
                      width="6"
                      height={h * 0.5}
                      rx="1.5"
                      className="fill-brand-600"
                    />
                    <rect
                      x={i * 20 + 11}
                      y={48 - h * 0.28}
                      width="6"
                      height={h * 0.28}
                      rx="1.5"
                      className="fill-gray-900"
                    />
                  </g>
                ))}
              </svg>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="font-medium">Salary Partition</p>
              <ul className="mt-2 space-y-1.5">
                {EXAMPLE.rows.map((r) => (
                  <li key={r.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className={`size-2 shrink-0 rounded-full ${r.dot}`}
                        aria-hidden="true"
                      />
                      {r.name}
                    </span>
                    <span className="tabular-nums">{r.amount}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto h-2 w-[108%] max-w-none -translate-x-[4%] rounded-b-xl bg-gray-850 sm:h-3" />
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-gray-200 p-2.5">
      <p className="text-gray-700">{label}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums sm:text-base">{value}</p>
      {sub && <p className="mt-0.5 text-gray-700">{sub}</p>}
    </div>
  )
}
