import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Notification } from '@/api/notifications'
import { paths } from '@/app/routes'
import { BellIcon, ChevronRightIcon, buttonClasses, PlusIcon, Skeleton } from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatLongDate, greetingFor } from '@/lib/format'

export interface DashboardHeroProps {
  firstName: string | null
  notifications: Notification[] | null
  now?: Date
  /** Rendered at the right of the hero (Export / Create Wallet / Simulate). */
  actions?: React.ReactNode
}

/** Dark hero band (docs/design/dashboard/dashboard.png). */
export function DashboardHero({
  firstName,
  notifications,
  now = new Date(),
  actions,
}: DashboardHeroProps) {
  const [index, setIndex] = useState(0)
  const items = notifications ?? []
  const current = items[Math.min(index, Math.max(0, items.length - 1))]

  return (
    <section
      aria-label="Overview"
      className="-mx-4 bg-gray-900 bg-[radial-gradient(ellipse_at_60%_0%,#1f6493_0%,transparent_55%)] px-4 py-8 text-white sm:-mx-9 sm:px-9 sm:py-10"
    >
      <div className="mx-auto grid max-w-[1440px] gap-6 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
        <div>
          <h1 className="text-3xl font-medium sm:text-4xl">
            {greetingFor(now)},{' '}
            {firstName ?? <Skeleton className="inline-block h-8 w-24 bg-white/20" />}!
          </h1>
          <p className="mt-2 text-gray-300">
            <span className="font-medium text-white">{formatLongDate(now).split(',')[0]},</span>
            {formatLongDate(now).slice(formatLongDate(now).indexOf(',') + 1)}
          </p>
        </div>

        <div
          aria-live="polite"
          className="w-full max-w-md rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 backdrop-blur lg:w-[26rem]"
        >
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-2 text-gray-200">
              <BellIcon size={16} /> Notification
            </span>
            <Link
              to={paths.notifications}
              className="focus-ring inline-flex items-center gap-1 rounded text-brand-400 hover:underline"
            >
              View <ChevronRightIcon size={14} />
            </Link>
          </div>
          <p className="mt-4 min-h-14 text-lg leading-snug">
            {current ? (
              current.body
            ) : notifications ? (
              'You are all caught up.'
            ) : (
              <Skeleton className="h-6 w-3/4 bg-white/20" />
            )}
          </p>
          {items.length > 1 && (
            <div className="mt-4 flex gap-1.5" role="tablist" aria-label="Notification">
              {items.map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Notification ${i + 1} of ${items.length}`}
                  onClick={() => setIndex(i)}
                  className="focus-ring touch-target -my-2 flex min-h-6 min-w-6 items-center justify-center rounded-full py-2"
                >
                  <span
                    className={cx(
                      'block h-1.5 rounded-full transition-all',
                      i === index ? 'w-8 bg-brand-500' : 'w-2 bg-white/30',
                    )}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:justify-end">{actions}</div>
      </div>
    </section>
  )
}

export function HeroLinkButton({
  to,
  children,
  icon,
}: {
  to: string
  children: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <Link
      to={to}
      className={buttonClasses({
        variant: 'primary',
        size: 'lg',
        className: 'bg-brand-500 text-gray-900 hover:bg-brand-400 active:bg-brand-600',
      })}
    >
      {icon ?? <PlusIcon size={18} />}
      {children}
    </Link>
  )
}
