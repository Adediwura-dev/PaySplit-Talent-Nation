import type { SplitRule } from '@/api/splitRules'
import { Badge } from '@/components/ui'
import { formatNaira, subKobo, type Kobo } from '@/lib/money'
import { previewRun } from '@/lib/split'

export interface RunPreviewListProps {
  rules: SplitRule[]
  balance: Kobo
}

/** Plain-language reason for a skipped rule. */
function skipReason(ruleAmount: Kobo, remainingBefore: Kobo): string {
  return `Needs ${formatNaira(ruleAmount)} but only ${formatNaira(remainingBefore)} would be left after the rules above it.`
}

/**
 * "If split now (based on your current balance)": the client-side estimate of a run on today's
 * balance, with the rules in execution order, whole-rule skips and the leftover that stays in the
 * salary account. Shared by the Split Rules page and the Run Now confirmation.
 */
export function RunPreviewList({ rules, balance }: RunPreviewListProps) {
  const preview = previewRun(rules, balance)
  if (preview.lines.length === 0) {
    return (
      <p className="text-sm text-gray-700">
        No active rules, so nothing would move. {formatNaira(balance)} stays in your salary account.
      </p>
    )
  }
  // What is left before each rule runs, for the plain-language skip reason.
  const rows = preview.lines.reduce<{
    left: Kobo
    items: Array<{ line: (typeof preview.lines)[number]; before: Kobo }>
  }>(
    (acc, line) => ({
      left: line.skipped ? acc.left : subKobo(acc.left, line.amount),
      items: [...acc.items, { line, before: acc.left }],
    }),
    { left: balance, items: [] },
  ).items
  return (
    <div className="grid gap-3">
      <p className="text-sm text-gray-700">
        Amount being split:{' '}
        <span className="font-medium text-gray-900 tabular-nums">{formatNaira(balance)}</span>
      </p>
      <ol className="divide-y divide-gray-200 rounded-xl border border-gray-200 text-sm">
        {rows.map(({ line, before }, index) => (
          <li key={line.rule.id} className="grid gap-1 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <span className="flex items-center gap-2">
                <span className="text-gray-700 tabular-nums">{index + 1}.</span>
                <span className="font-medium text-gray-900">{line.rule.name}</span>
                <span className="text-gray-700">→ {line.rule.destination.name}</span>
                {line.skipped && (
                  <Badge variant="warning" size="sm">
                    Would be skipped
                  </Badge>
                )}
              </span>
              <span
                className={
                  line.skipped
                    ? 'text-gray-700 tabular-nums line-through'
                    : 'font-medium text-gray-900 tabular-nums'
                }
              >
                {formatNaira(line.amount, { showKobo: true })}
              </span>
            </div>
            <p className="text-xs text-gray-700">
              {line.rule.method === 'percentage'
                ? `${line.rule.value}% of the amount being split`
                : 'Fixed amount'}
              {line.skipped && ` · ${skipReason(line.amount, before)}`}
            </p>
          </li>
        ))}
      </ol>
      <dl className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-gray-700">Moves out</dt>
          <dd className="font-medium text-gray-900 tabular-nums">
            {formatNaira(preview.allocated, { showKobo: true })}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-gray-700">Stays in your salary account</dt>
          <dd className="font-medium text-success-700 tabular-nums">
            {formatNaira(preview.remainder, { showKobo: true })}
          </dd>
        </div>
      </dl>
      {preview.remainder % 100 !== 0 && (
        <p className="text-xs text-gray-700">
          Percentages are rounded down to whole kobo; the leftover kobo stay in your salary account.
        </p>
      )}
    </div>
  )
}
