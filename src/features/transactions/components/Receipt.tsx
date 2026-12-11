import { Link } from 'react-router-dom'
import type { TransactionDetail } from '@/api/transactions'
import { paths } from '@/app/routes'
import { Badge, LogoMark } from '@/components/ui'
import { formatTimestamp, maskAccountNumber } from '@/lib/format'
import { formatNaira } from '@/lib/money'
import { destinationTypeLabel, statusLabel, statusVariant, typeLabel } from '../transactionLabels'

export interface ReceiptProps {
  transaction: TransactionDetail
}

interface RowProps {
  label: string
  children: React.ReactNode
}

function Row({ label, children }: RowProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="text-right text-sm font-medium break-words text-gray-900">{children}</dd>
    </div>
  )
}

/**
 * "Transaction Details" receipt (docs/design/transactions/receipt-modal.png): the amount,
 * status and the Recipient / Destination Type / Timestamp / Settlement Reference rows, plus the
 * source, fee, narration and linked rule the frame has no room for. Everything from the API is
 * rendered as text. The `print-area` class is what the print stylesheet keeps.
 */
export function Receipt({ transaction: t }: ReceiptProps) {
  const incoming = t.direction === 'in'
  const account = t.recipient.maskedAccountNumber
    ? maskAccountNumber(t.recipient.maskedAccountNumber)
    : null
  return (
    <article className="print-area rounded-2xl border border-gray-200 bg-surface">
      <header className="hidden items-center gap-2 border-b border-gray-200 px-5 py-4 print:flex">
        <LogoMark size={24} />
        <span className="font-semibold">PaySplit receipt</span>
      </header>
      <div className="flex flex-col items-center gap-2 px-5 py-6 text-center">
        <p className="text-sm text-gray-700">
          {incoming ? 'Amount Received' : 'Total Disbursed Amount'}
        </p>
        <p className="text-display-sm font-semibold tracking-tight text-gray-900 tabular-nums">
          {formatNaira(t.amount)}
        </p>
        <Badge variant={statusVariant[t.status] ?? 'neutral'} dot>
          {statusLabel(t.status)}
        </Badge>
      </div>
      <dl className="divide-y divide-gray-100 border-t border-gray-200 px-5 py-2">
        <Row label="Recipient / Destination">{t.recipient.name}</Row>
        <Row label="Destination Type">{destinationTypeLabel(t.recipient.type)}</Row>
        {(t.recipient.bankName || account) && (
          <Row label="Bank account">
            {[t.recipient.bankName, account].filter(Boolean).join(' · ')}
          </Row>
        )}
        <Row label="Source">{incoming ? t.title : 'Salary Account'}</Row>
        <Row label="Transaction Type">{typeLabel(t.type)}</Row>
        <Row label="Timestamp">{formatTimestamp(t.completedAt ?? t.createdAt)}</Row>
        <Row label="Settlement Reference">Ref: {t.settlementReference ?? t.reference}</Row>
        {t.settlementReference && t.settlementReference !== t.reference && (
          <Row label="Transaction Reference">{t.reference}</Row>
        )}
        {t.fee > 0 && <Row label="Fee">{formatNaira(t.fee, { showKobo: true })}</Row>}
        {t.narration && <Row label="Narration">{t.narration}</Row>}
        {t.splitRuleId && (
          <Row label="Split rule">
            <Link to={paths.splitRules} className="focus-ring rounded text-primary underline">
              View your split rules
            </Link>
          </Row>
        )}
      </dl>
    </article>
  )
}
