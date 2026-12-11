import { client } from './client'
import type { Paginated, PageQuery } from './types'

/**
 * Types seen on the sandbox (docs/api-samples/notifications.list.*.json): `salary_received`
 * (`data.transactionId`, `data.autoSplit`), `split_completed` / `split_partial`
 * (`data.splitRunId`), `salary_account_issued` (`data.status`), `kyc_approved`
 * (`data.nextStep`). Kept open for new ones.
 */
export type NotificationType =
  | 'salary_received'
  | 'split_completed'
  | 'split_partial'
  | 'salary_account_issued'
  | 'kyc_approved'
  | string

export interface NotificationData {
  transactionId?: string
  splitRunId?: string
  nextStep?: string
  status?: string
  autoSplit?: boolean
  [key: string]: unknown
}

export interface Notification {
  id: string
  type: NotificationType
  title: string
  body: string
  data: NotificationData | null
  read: boolean
  readAt: string | null
  createdAt: string
}

/** Newest first; `unreadCount` feeds the bell badge. */
export interface NotificationsPage extends Paginated<Notification> {
  unreadCount: number
}

export const notificationsApi = {
  list: (query: PageQuery & { unreadOnly?: boolean } = {}) =>
    client.get<NotificationsPage>('/notifications', { params: query }).then((r) => r.data),
  /** Returns the updated notification; idempotent. 404 NOTIFICATION_NOT_FOUND. */
  markRead: (id: string) =>
    client.post<Notification>(`/notifications/${id}/read`).then((r) => r.data),
  /** `{ updated: n }` */
  markAllRead: () =>
    client.post<{ updated: number }>('/notifications/read-all').then((r) => r.data),
}
