import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react'
import { cx } from '@/lib/cx'

export interface CardProps extends ComponentPropsWithRef<'div'> {
  /** Render as a different element, e.g. "section" or "article". */
  as?: ElementType
  padding?: 'none' | 'sm' | 'md' | 'lg'
  elevated?: boolean
}

const paddings = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-8' } as const

export function Card({
  as: Tag = 'div',
  padding = 'md',
  elevated = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cx(
        'rounded-2xl border border-gray-200 bg-surface',
        elevated && 'shadow-sm',
        paddings[padding],
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export interface CardHeaderProps {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
  /** Heading level for the title. Defaults to h2. */
  headingLevel?: 2 | 3 | 4
}

export function CardHeader({
  title,
  description,
  action,
  className,
  headingLevel = 2,
}: CardHeaderProps) {
  const Heading = `h${headingLevel}` as const
  return (
    <div className={cx('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <Heading className="text-lg font-semibold text-gray-900">{title}</Heading>
        {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
