import type { SplitRule } from '@/api/splitRules'
import { Badge, EditIcon, PauseIcon, PlayIcon, TrashIcon } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatDateTime } from '@/lib/format'
import { formatNaira } from '@/lib/money'

export interface RuleTableProps {
  rows: SplitRule[]
  busyId: string | null
  onToggleStatus: (rule: SplitRule) => void
  onEdit: (rule: SplitRule) => void
  onDelete: (rule: SplitRule) => void
}

const actionClass =
  'focus-ring touch-target flex size-9 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50'

/**
 * "All Salary Rules": Rule Name / Destination / Method / Date Created / Allocated This Month /
 * Action (docs/design/split-rules/split-rules.png). Paused rules also carry a text badge.
 */
export function RuleTable({ rows, busyId, onToggleStatus, onEdit, onDelete }: RuleTableProps) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full min-w-[760px] text-sm">
        <caption className="sr-only">Your split rules in priority order</caption>
        <thead className="bg-gray-50 text-left text-gray-700">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Rule Name
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Destination
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Method
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Date Created
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Allocated This Month
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Action
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-surface">
          {rows.map((rule) => {
            const paused = rule.status === 'paused'
            const busy = busyId === rule.id
            return (
              <tr key={rule.id} className={cx(paused && 'text-gray-700')}>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{rule.name}</span>
                    {paused && (
                      <Badge variant="neutral" dot size="sm">
                        Paused
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-gray-700">Priority {rule.priority}</span>
                </td>
                <td className="px-4 py-3 text-gray-900">{rule.destination.label}</td>
                <td className="px-4 py-3 text-gray-900 tabular-nums">
                  {rule.method === 'fixed' ? formatNaira(rule.value as never) : `${rule.value}%`}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                  {formatDateTime(rule.createdAt)}
                </td>
                <td className="px-4 py-3 text-right text-gray-900 tabular-nums">
                  {formatNaira(rule.allocatedThisMonth)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className={actionClass}
                      onClick={() => onToggleStatus(rule)}
                      disabled={busy}
                      aria-label={paused ? `Resume ${rule.name}` : `Pause ${rule.name}`}
                    >
                      {paused ? <PlayIcon size={18} /> : <PauseIcon size={18} />}
                    </button>
                    <button
                      type="button"
                      className={actionClass}
                      onClick={() => onEdit(rule)}
                      disabled={busy}
                      aria-label={`Edit ${rule.name}`}
                    >
                      <EditIcon size={18} />
                    </button>
                    <button
                      type="button"
                      className={cx(actionClass, 'text-danger-700 hover:text-danger-700')}
                      onClick={() => onDelete(rule)}
                      disabled={busy}
                      aria-label={`Delete ${rule.name}`}
                    >
                      <TrashIcon size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
