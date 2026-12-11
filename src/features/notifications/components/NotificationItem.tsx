import { Link } from 'react-router-dom'
import type { Notification } from '@/api/notifications'
import { Button } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatRelativeTime, formatTimestamp } from '@/lib/format'
import { notificationLink } from '../notificationLinks'

export interface NotificationItemProps {
  notification: Notification
  marking: boolean
  onMarkRead: (id: string) => void
  now?: Date
}

/**
 * Designed without Figma. Unread = bold title + dot + "Unread" text, so state never relies on
 * colour alone. Text is rendered as plain text (React escapes it).
 */
export function NotificationItem({
  notification,
  marking,
  onMarkRead,
  now,
}: NotificationItemProps) {
  const link = notificationLink(notification)
  const unread = !notification.read
  return (
    <li
      className={cx(
        'grid gap-2 px-4 py-4 sm:grid-cols-[auto_1fr_auto] sm:items-start sm:gap-4 sm:px-6',
        unread && 'bg-brand-50/40',
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'mt-2 hidden size-2.5 rounded-full sm:block',
          unread ? 'bg-primary' : 'bg-transparent',
        )}
      />
      <div className="min-w-0">
        <p className={cx('text-sm text-gray-900', unread && 'font-semibold')}>
          {unread && <span className="sr-only">Unread: </span>}
          {notification.title}
        </p>
        <p className="mt-0.5 text-sm text-gray-700">{notification.body}</p>
        <p className="mt-1 text-xs text-gray-600">
          <time dateTime={notification.createdAt} title={formatTimestamp(notification.createdAt)}>
            {formatRelativeTime(notification.createdAt, now)}
          </time>
          {link && (
            <>
              {' · '}
              <Link
                to={link.to}
                onClick={() => unread && onMarkRead(notification.id)}
                className="focus-ring rounded font-medium text-primary hover:underline"
              >
                {link.label}
              </Link>
            </>
          )}
        </p>
      </div>
      <div className="sm:justify-self-end">
        {unread ? (
          <Button
            size="sm"
            variant="link"
            onClick={() => onMarkRead(notification.id)}
            disabled={marking}
          >
            Mark as read
          </Button>
        ) : (
          <span className="text-xs text-gray-600">Read</span>
        )}
      </div>
    </li>
  )
}
