import type { ComponentPropsWithRef } from 'react'
import { cx } from '@/lib/cx'

export type BadgeVariant = 'neutral' | 'brand' | 'success' | 'danger' | 'warning'

export interface BadgeProps extends ComponentPropsWithRef<'span'> {
  variant?: BadgeVariant
  /** Adds a leading status dot. Status is still conveyed by the text, never by colour alone. */
  dot?: boolean
  size?: 'sm' | 'md'
}

const variants: Record<BadgeVariant, { pill: string; dot: string }> = {
  neutral: { pill: 'bg-gray-100 text-gray-700', dot: 'bg-gray-500' },
  brand: { pill: 'bg-brand-50 text-brand-700', dot: 'bg-brand-500' },
  success: { pill: 'bg-success-50 text-success-700', dot: 'bg-success-500' },
  danger: { pill: 'bg-danger-50 text-danger-700', dot: 'bg-danger-500' },
  warning: { pill: 'bg-warning-50 text-warning-700', dot: 'bg-warning-500' },
}

export function Badge({
  variant = 'neutral',
  dot = false,
  size = 'md',
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-sm font-medium whitespace-nowrap',
        size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        variants[variant].pill,
        className,
      )}
      {...rest}
    >
      {dot && (
        <span aria-hidden="true" className={cx('size-1.5 rounded-full', variants[variant].dot)} />
      )}
      {children}
    </span>
  )
}
