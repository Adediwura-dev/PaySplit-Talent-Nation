import { useState } from 'react'
import type {
  NotificationChannel,
  NotificationPreferences as Preferences,
  NotificationTopic,
} from '@/api/users'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Card, CardHeader, Switch, useToast } from '@/components/ui'
import { cx } from '@/lib/cx'
import { selectTogglesPending, toggleNotificationPreference } from '../settingsSlice'

export interface NotificationPreferencesProps {
  preferences: Preferences
}

const channels: Array<{ key: NotificationChannel; label: string; short: string }> = [
  { key: 'push', label: 'Push notifications', short: 'Push' },
  { key: 'sms', label: 'SMS alerts', short: 'SMS' },
  { key: 'email', label: 'Email notifications', short: 'Email' },
]

const topics: Array<{ key: NotificationTopic; label: string }> = [
  { key: 'salaryReceived', label: 'Salary received' },
  { key: 'splitCompleted', label: 'Split completed' },
  { key: 'transferUpdates', label: 'Transfer updates' },
  { key: 'accountUpdates', label: 'Account updates' },
]

/**
 * Settings frame, "Notifications": one tab per channel, four switches. Each switch flips at
 * once and rolls back with an error toast if the PUT fails (see settingsSlice).
 */
export function NotificationPreferences({ preferences }: NotificationPreferencesProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const pending = useAppSelector(selectTogglesPending)
  const [channel, setChannel] = useState<NotificationChannel>(
    preferences.deliveredChannels[0] ?? 'email',
  )
  const delivered = preferences.deliveredChannels.includes(channel)

  async function toggle(topic: NotificationTopic, value: boolean) {
    const result = await dispatch(toggleNotificationPreference({ channel, topic, value }))
    if (toggleNotificationPreference.rejected.match(result)) {
      toast({
        title: "Couldn't save that preference",
        description: result.payload?.message ?? 'Please try again.',
        variant: 'error',
      })
    }
  }

  return (
    <Card>
      <CardHeader title="Notifications" description="Choose what we tell you about, per channel." />
      <div
        role="tablist"
        aria-label="Notification channel"
        className="mt-5 grid grid-cols-3 gap-1 rounded-full bg-gray-100 p-1"
      >
        {channels.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            id={`channel-tab-${c.key}`}
            aria-selected={channel === c.key}
            aria-controls={`channel-panel-${c.key}`}
            aria-label={c.label}
            onClick={() => setChannel(c.key)}
            className={cx(
              'focus-ring min-h-10 min-w-0 rounded-full px-2 text-sm whitespace-nowrap transition-colors sm:px-3',
              channel === c.key
                ? 'bg-surface font-semibold text-gray-900 shadow-sm'
                : 'text-gray-700 hover:text-gray-900',
            )}
          >
            <span className="sm:hidden">{c.short}</span>
            <span className="hidden sm:inline">{c.label}</span>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`channel-panel-${channel}`}
        aria-labelledby={`channel-tab-${channel}`}
        className="mt-4 divide-y divide-gray-100"
      >
        {!delivered && (
          <p className="pb-3 text-sm text-gray-600">
            {channels.find((c) => c.key === channel)?.label} are not sent yet. Your choices are
            saved for when they are.
          </p>
        )}
        {topics.map((t) => (
          <Switch
            key={`${channel}.${t.key}`}
            label={t.label}
            description={preferences.topics[t.key]}
            checked={preferences.preferences[channel][t.key]}
            busy={Boolean(pending[`${channel}.${t.key}`])}
            onChange={(value) => void toggle(t.key, value)}
            className="py-3"
          />
        ))}
      </div>
    </Card>
  )
}
