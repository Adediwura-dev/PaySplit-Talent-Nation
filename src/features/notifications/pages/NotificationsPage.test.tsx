import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { notificationsApi } from '@/api/notifications'
import { AppShell } from '@/components/layout/AppShell'
import { notificationFixture } from '@/features/dashboard/dashboardFixtures'
import { authedState, renderRoutes } from '@/test/render'
import { Component as NotificationsPage } from './NotificationsPage'

vi.mock('@/api/notifications', () => ({
  notificationsApi: { list: vi.fn(), markRead: vi.fn(), markAllRead: vi.fn() },
}))

const apiError = (status: number, code: string) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: { status, data: { statusCode: status, error: 'Error', message: code, code } },
  })

const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: '/notifications', element: <NotificationsPage /> },
      { path: '/transactions/:id', element: <h1>Receipt</h1> },
    ],
  },
]

const page = (items: ReturnType<typeof notificationFixture>[], extra = {}) => ({
  data: items,
  pagination: { total: items.length, page: 1, limit: 10, pages: 1 },
  unreadCount: items.filter((n) => !n.read).length,
  ...extra,
})

function setup() {
  return renderRoutes(routes, { initialEntries: ['/notifications'], preloadedState: authedState() })
}

describe('NotificationsPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the list with unread styling, the bell badge and the link derived from data', async () => {
    vi.mocked(notificationsApi.list).mockResolvedValue(
      page([
        notificationFixture({
          id: 'a',
          title: 'Money received',
          type: 'salary_received',
          data: { transactionId: 't1' },
        }),
        notificationFixture({
          id: 'b',
          title: 'Old news',
          read: true,
          readAt: '2026-12-01T00:00:00.000Z',
          data: null,
        }),
      ]),
    )
    setup()
    const list = await screen.findByRole('list', { name: 'Notifications' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]!).getByText('Unread:')).toBeInTheDocument()
    expect(within(rows[0]!).getByRole('button', { name: 'Mark as read' })).toBeInTheDocument()
    expect(within(rows[0]!).getByRole('link', { name: 'View receipt' })).toHaveAttribute(
      'href',
      '/transactions/t1',
    )
    expect(within(rows[1]!).getByText('Read')).toBeInTheDocument()
    expect(within(rows[1]!).queryByRole('link')).toBeNull()
    expect(screen.getByRole('link', { name: 'Notifications, 1 unread' })).toBeInTheDocument()
    expect(screen.getByTestId('unread-badge')).toHaveTextContent('1')
  })

  it('marks one as read optimistically and clears the badge', async () => {
    vi.mocked(notificationsApi.list).mockResolvedValue(page([notificationFixture({ id: 'a' })]))
    vi.mocked(notificationsApi.markRead).mockResolvedValue(
      notificationFixture({ id: 'a', read: true }),
    )
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as read' }))
    await waitFor(() => expect(screen.queryByTestId('unread-badge')).toBeNull())
    expect(screen.getByRole('link', { name: 'Notifications' })).toBeInTheDocument()
    expect(notificationsApi.markRead).toHaveBeenCalledWith('a')
  })

  it('rolls back and toasts when mark-as-read fails', async () => {
    vi.mocked(notificationsApi.list).mockResolvedValue(page([notificationFixture({ id: 'a' })]))
    vi.mocked(notificationsApi.markRead).mockRejectedValue(apiError(500, 'BOOM'))
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as read' }))
    expect((await screen.findAllByText("Couldn't mark as read")).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Mark as read' })).toBeInTheDocument()
    expect(screen.getByTestId('unread-badge')).toHaveTextContent('1')
  })

  it('marks all as read', async () => {
    vi.mocked(notificationsApi.list).mockResolvedValue(
      page([notificationFixture({ id: 'a' }), notificationFixture({ id: 'b' })]),
    )
    vi.mocked(notificationsApi.markAllRead).mockResolvedValue({ updated: 2 })
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Mark all as read' }))
    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: 'Mark as read' })).toHaveLength(0),
    )
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled()
    expect(screen.queryByTestId('unread-badge')).toBeNull()
  })

  it('shows the empty state', async () => {
    vi.mocked(notificationsApi.list).mockResolvedValue(page([]))
    setup()
    expect(await screen.findByText("You're all caught up")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark all as read' })).toBeNull()
  })

  it('shows an error with retry', async () => {
    vi.mocked(notificationsApi.list)
      .mockRejectedValueOnce(apiError(500, 'BOOM'))
      .mockRejectedValueOnce(apiError(500, 'BOOM'))
      .mockResolvedValue(page([notificationFixture({ id: 'a' })]))
    setup()
    await userEvent.click(await screen.findByRole('button', { name: /try again/i }))
    expect(await screen.findByRole('list', { name: 'Notifications' })).toBeInTheDocument()
  })
})
