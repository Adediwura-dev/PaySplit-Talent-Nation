import { Link } from 'react-router-dom'
import type { Beneficiary } from '@/api/beneficiaries'
import { paths } from '@/app/routes'
import { Badge, EditIcon, EyeIcon, PauseIcon, PlayIcon, TrashIcon } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatDate } from '@/lib/format'

export interface BeneficiaryTableProps {
  rows: Beneficiary[]
  busyId: string | null
  onEdit: (b: Beneficiary) => void
  onToggleStatus: (b: Beneficiary) => void
  onDelete: (b: Beneficiary) => void
}

const iconButton =
  'focus-ring touch-target flex size-9 items-center justify-center rounded-full disabled:opacity-40'
const th = 'px-4 py-3 font-medium'

/** Recipient / Bank / masked account / Category / Status / Next split / actions (destinations-2.png). */
export function BeneficiaryTable({
  rows,
  busyId,
  onEdit,
  onToggleStatus,
  onDelete,
}: BeneficiaryTableProps) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full min-w-[720px] text-sm">
        <caption className="sr-only">Beneficiaries</caption>
        <thead className="bg-gray-50 text-left text-gray-700">
          <tr>
            <th scope="col" className={th}>
              Recipient / Entity
            </th>
            <th scope="col" className={th}>
              Bank Name
            </th>
            <th scope="col" className={th}>
              Account Number
            </th>
            <th scope="col" className={th}>
              Category
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              Next split
            </th>
            <th scope="col" className={cx(th, 'text-right')}>
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => {
            const paused = b.status === 'paused'
            const busy = busyId === b.id
            return (
              <tr
                key={b.id}
                className="border-t border-gray-200 text-gray-900"
                aria-busy={busy || undefined}
              >
                <td className="px-4 py-3 font-medium">
                  <Link
                    to={paths.beneficiary(b.id)}
                    className="focus-ring rounded hover:text-primary hover:underline"
                  >
                    {b.accountName}
                  </Link>
                </td>
                <td className="px-4 py-3">{b.bankName}</td>
                <td className="px-4 py-3 font-mono">{b.maskedAccountNumber}</td>
                <td className="px-4 py-3">
                  <Badge variant="neutral">{b.category.name}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={paused ? 'warning' : 'success'} dot>
                    {paused ? 'Paused' : 'Active'}
                  </Badge>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {b.nextSplitDate ? formatDate(b.nextSplitDate) : '–'}
                </td>
                <td className="px-2 py-2">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      to={paths.beneficiary(b.id)}
                      aria-label={`View ${b.accountName}`}
                      className={cx(iconButton, 'text-gray-700 hover:bg-gray-100')}
                    >
                      <EyeIcon size={18} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(b)}
                      disabled={busy}
                      aria-label={`${paused ? 'Resume' : 'Pause'} ${b.accountName}`}
                      className={cx(iconButton, 'text-gray-700 hover:bg-gray-100')}
                    >
                      {paused ? <PlayIcon size={18} /> : <PauseIcon size={18} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(b)}
                      disabled={busy}
                      aria-label={`Edit ${b.accountName}`}
                      className={cx(iconButton, 'text-gray-700 hover:bg-gray-100')}
                    >
                      <EditIcon size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(b)}
                      disabled={busy}
                      aria-label={`Delete ${b.accountName}`}
                      className={cx(iconButton, 'text-danger-700 hover:bg-danger-50')}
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
