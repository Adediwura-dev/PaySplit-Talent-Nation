import { notificationsApi } from '@/api/notifications'
import { makeStore } from '@/app/store'
import { notificationFixture } from '@/features/dashboard/dashboardFixtures'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectNotifications,
  selectRecentNotifications,
  selectUnreadCount,
} from './notificationsSlice'

vi.mock('@/api/notifications', () => ({
  notificationsApi: { list: vi.fn(), markRead: vi.fn(), markAllRead: vi.fn() },
}))

const apiError = (status: number, code: string) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: { status, data: { statusCode: status, error: 'Error', message: code, code } },
  })

const page = (ids: string[], { page = 1, pages = 1, unreadCount = ids.length } = {}) => ({
  data: ids.map((id) => notificationFixture({ id, title: `Title ${id}` })),
  pagination: { total: ids.length, page, limit: 10, pages },
  unreadCount,
})

async function loaded(ids = ['a', 'b', 'c']) {
  const store = makeStore()
  vi.mocked(notificationsApi.list).mockResolvedValueOnce(page(ids))
  await store.dispatch(fetchNotifications())
  return store
}

describe('notificationsSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('exposes the unread count and the three newest for the dashboard', async () => {
    const store = await loaded(['a', 'b', 'c', 'd'])
    expect(selectUnreadCount(store.getState())).toBe(4)
    expect(selectRecentNotifications(store.getState())?.map((n) => n.id)).toEqual(['a', 'b', 'c'])
  })

  it('marks one as read optimistically and keeps it on success', async () => {
    const store = await loaded()
    vi.mocked(notificationsApi.markRead).mockResolvedValueOnce(
      notificationFixture({ id: 'b', read: true, readAt: '2026-12-11T10:00:00.000Z' }),
    )
    const pending = store.dispatch(markNotificationRead('b'))
    const item = () => selectNotifications(store.getState()).items?.find((n) => n.id === 'b')
    expect(item()?.read).toBe(true)
    expect(selectUnreadCount(store.getState())).toBe(2)
    await pending
    expect(item()?.readAt).toBe('2026-12-11T10:00:00.000Z')
    expect(selectNotifications(store.getState()).marking).toEqual({})
  })

  it('rolls back a failed mark-as-read', async () => {
    const store = await loaded()
    vi.mocked(notificationsApi.markRead).mockRejectedValueOnce(apiError(500, 'BOOM'))
    await store.dispatch(markNotificationRead('a'))
    expect(selectNotifications(store.getState()).items?.find((n) => n.id === 'a')?.read).toBe(false)
    expect(selectUnreadCount(store.getState())).toBe(3)
  })

  it('marks all as read optimistically and rolls back on failure', async () => {
    const store = await loaded()
    vi.mocked(notificationsApi.markAllRead).mockResolvedValueOnce({ updated: 3 })
    await store.dispatch(markAllNotificationsRead())
    expect(selectNotifications(store.getState()).items?.every((n) => n.read)).toBe(true)
    expect(selectUnreadCount(store.getState())).toBe(0)

    const other = await loaded()
    vi.mocked(notificationsApi.markAllRead).mockRejectedValueOnce(apiError(500, 'BOOM'))
    await other.dispatch(markAllNotificationsRead())
    expect(selectNotifications(other.getState()).items?.every((n) => !n.read)).toBe(true)
    expect(selectUnreadCount(other.getState())).toBe(3)
    expect(selectNotifications(other.getState()).markAll.status).toBe('failed')
  })

  it('appends later pages without duplicates and replaces on page 1', async () => {
    const store = await loaded(['a', 'b'])
    vi.mocked(notificationsApi.list).mockResolvedValueOnce(page(['b', 'c'], { page: 2, pages: 2 }))
    await store.dispatch(fetchNotifications({ page: 2 }))
    expect(selectNotifications(store.getState()).items?.map((n) => n.id)).toEqual(['a', 'b', 'c'])
    vi.mocked(notificationsApi.list).mockResolvedValueOnce(page(['z']))
    await store.dispatch(fetchNotifications())
    expect(selectNotifications(store.getState()).items?.map((n) => n.id)).toEqual(['z'])
  })
})
