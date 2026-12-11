import type { Notification } from '@/api/notifications'
import { paths } from '@/app/routes'

export interface NotificationLink {
  to: string
  label: string
}

/**
 * Where a notification can take the user, based only on what the API attaches:
 * `transactionId` → the receipt; `nextStep` → the KYC flow or the dashboard; `splitRunId` →
 * the ledger (there is no run page; the run's money movements are transactions). Anything
 * else has no link rather than a guessed one.
 */
export function notificationLink(notification: Notification): NotificationLink | null {
  const data = notification.data
  if (!data) return null
  if (typeof data.transactionId === 'string' && data.transactionId) {
    return { to: paths.transaction(data.transactionId), label: 'View receipt' }
  }
  if (typeof data.splitRunId === 'string' && data.splitRunId) {
    return { to: paths.transactions, label: 'View transactions' }
  }
  if (data.nextStep === 'kyc') return { to: paths.kyc, label: 'Continue verification' }
  if (data.nextStep === 'setup' || data.nextStep === 'dashboard') {
    return { to: paths.dashboard, label: 'Go to dashboard' }
  }
  if (notification.type === 'salary_account_issued') {
    return { to: paths.dashboard, label: 'View account details' }
  }
  return null
}
