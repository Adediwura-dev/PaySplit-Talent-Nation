import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/layout/PageHeader'
import { BellIcon, Button, Card, EmptyState, ErrorState, Skeleton, useToast } from '@/components/ui'
import { usePageMeta } from '@/lib/usePageMeta'
import { NotificationItem } from '../components/NotificationItem'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectNotifications,
} from '../notificationsSlice'

/** Designed without Figma: list newest first, "Load more" paging, optimistic mark-as-read. */
export function Component() {
  usePageMeta('Notifications · PaySplit')
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const state = useAppSelector(selectNotifications)

  // Fresh list every time the page opens; no polling.
  useEffect(() => {
    void dispatch(fetchNotifications())
  }, [dispatch])

  async function markRead(id: string) {
    const result = await dispatch(markNotificationRead(id))
    if (markNotificationRead.rejected.match(result)) {
      toast({
        title: "Couldn't mark as read",
        description: result.payload?.message ?? 'Please try again.',
        variant: 'error',
      })
    }
  }

  async function markAll() {
    const result = await dispatch(markAllNotificationsRead())
    if (markAllNotificationsRead.rejected.match(result)) {
      toast({
        title: "Couldn't mark all as read",
        description: result.payload?.message ?? 'Please try again.',
        variant: 'error',
      })
    }
  }

  const items = state.items
  const hasMore = state.pagination ? state.pagination.page < state.pagination.pages : false
  const unread = state.unreadCount ?? 0

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Notifications"
        crumbs={[{ label: 'Notifications' }]}
        actions={
          items && items.length > 0 ? (
            <Button
              variant="outline"
              onClick={() => void markAll()}
              disabled={unread === 0}
              loading={state.markAll.status === 'loading'}
            >
              Mark all as read
            </Button>
          ) : undefined
        }
      />
      <p className="sr-only" aria-live="polite">
        {state.unreadCount === null
          ? ''
          : unread === 0
            ? 'No unread notifications'
            : `${unread} unread`}
      </p>

      {state.status === 'failed' && !items ? (
        <ErrorState
          title="Couldn't load notifications"
          message={state.error?.message}
          offline={state.error?.offline}
          onRetry={() => void dispatch(fetchNotifications())}
        />
      ) : !items ? (
        <Card padding="none" aria-busy="true" aria-label="Loading notifications">
          <ul className="divide-y divide-gray-100">
            {[0, 1, 2].map((i) => (
              <li key={i} className="grid gap-2 px-6 py-4">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-full max-w-md" />
                <Skeleton className="h-3 w-24" />
              </li>
            ))}
          </ul>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BellIcon size={28} />}
            title="You're all caught up"
            description="Salary arrivals, split runs and account updates will show up here."
          />
        </Card>
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-gray-100" aria-label="Notifications">
            {items.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                marking={Boolean(state.marking[n.id])}
                onMarkRead={(id) => void markRead(id)}
              />
            ))}
          </ul>
          {hasMore && (
            <div className="border-t border-gray-100 p-4 text-center">
              <Button
                variant="outline"
                loading={state.loadingMore}
                onClick={() =>
                  void dispatch(fetchNotifications({ page: (state.pagination?.page ?? 1) + 1 }))
                }
              >
                Load more
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
Component.displayName = 'NotificationsPage'
