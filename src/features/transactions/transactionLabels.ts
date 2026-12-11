import type { TransactionDirection, TransactionStatus, TransactionType } from '@/api/transactions'

export const statusVariant: Record<
  TransactionStatus,
  'success' | 'danger' | 'warning' | 'neutral'
> = {
  success: 'success',
  failed: 'danger',
  pending: 'warning',
  reversed: 'neutral',
}

/** `pending` reads "Processing": the money has left but the transfer has not settled yet. */
export function statusLabel(status: TransactionStatus): string {
  return (
    { success: 'Success', failed: 'Failed', pending: 'Processing', reversed: 'Reversed' }[status] ??
    status
  )
}

/** Same wording as the statement CSV's "Type" column. */
export function typeLabel(type: TransactionType): string {
  switch (type) {
    case 'salary_credit':
      return 'Salary credit'
    case 'wallet_allocation':
      return 'Split to wallet'
    case 'beneficiary_transfer':
      return 'Transfer to beneficiary'
    case 'wallet_withdrawal':
      return 'Moved back to salary'
    default:
      return type.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
  }
}

export function destinationTypeLabel(type: string): string {
  switch (type) {
    case 'wallet':
      return 'Wallet'
    case 'beneficiary':
      return 'Beneficiary'
    case 'salary_account':
      return 'Salary account'
    default:
      return type.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
  }
}

export function directionLabel(direction: TransactionDirection): string {
  return direction === 'in' ? 'Money in' : 'Money out'
}
