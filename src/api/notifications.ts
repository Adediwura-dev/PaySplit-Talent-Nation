import { client } from './client'
import type { Paginated, PageQuery } from './types'

/** docs/api-samples/notifications.list.json */
export interface Notification {
  id: string
  type: 'salary_account_issued' | 'kyc_approved' | 'salary_received' | 'split_completed' | string
  title: string
  body: string
  data: Record<string, unknown> | null
  read: boolean
  readAt: string | null
  createdAt: string
}

export interface NotificationsPage extends Paginated<Notification> {
  unreadCount: number
}

export const notificationsApi = {
  list: (query: PageQuery & { unreadOnly?: boolean } = {}) =>
    client.get<NotificationsPage>('/notifications', { params: query }).then((r) => r.data),
  markRead: (id: string) =>
    client.post<{ message?: string }>(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () =>
    client.post<{ message?: string }>('/notifications/read-all').then((r) => r.data),
}
