import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { InboxIcon } from './icons'

export interface EmptyStateProps {
  title: string
  description?: string | undefined
  icon?: ReactNode
  action?: ReactNode
  className?: string
  /** Heading level; h2 by default (page sections), h1 when the state is the whole page. */
  titleAs?: 'h1' | 'h2'
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  titleAs: Title = 'h2',
}: EmptyStateProps) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-12 text-center', className)}>
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-brand-50 text-primary">
        {icon ?? <InboxIcon size={24} />}
      </div>
      <Title className="text-base font-semibold text-gray-900">{title}</Title>
      {description && <p className="mt-1 max-w-sm text-sm text-gray-700">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
