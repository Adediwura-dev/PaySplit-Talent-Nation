import type { TransactionStatus } from '@/api/transactions'

export const statusVariant: Record<
  TransactionStatus,
  'success' | 'danger' | 'warning' | 'neutral'
> = {
  success: 'success',
  failed: 'danger',
  pending: 'warning',
  reversed: 'neutral',
}

export function statusLabel(status: TransactionStatus): string {
  return (
    { success: 'Success', failed: 'Failed', pending: 'Pending', reversed: 'Reversed' }[status] ??
    status
  )
}
