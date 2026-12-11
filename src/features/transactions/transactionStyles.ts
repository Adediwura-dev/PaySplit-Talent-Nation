import type { Transaction } from '@/api/transactions'

/** Amount colour by destination: blue to wallets, red to beneficiaries, green for salary in (frames). */
export function amountClass(t: Transaction): string {
  if (t.direction === 'in') return 'text-success-700'
  return t.destination.type === 'beneficiary' ? 'text-danger-700' : 'text-primary'
}
