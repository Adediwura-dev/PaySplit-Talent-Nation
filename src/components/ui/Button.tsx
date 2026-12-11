import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'danger' | 'link'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Shows a spinner, sets aria-busy and disables the button. Use while a request is in flight. */
  loading?: boolean
  fullWidth?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
}

const variants: Record<ButtonVariant, string> = {
  // Style guide: Primary / Hover-Pressed / Inactive (blue-50 bg, blue text)
  primary:
    'bg-primary text-white hover:bg-primary-hover active:bg-primary-active disabled:bg-brand-50 disabled:text-brand-600',
  // Style guide "Outline": brand text on white
  outline:
    'bg-surface text-primary border border-brand-150 hover:bg-brand-50 active:bg-brand-100 disabled:text-brand-400',
  secondary:
    'bg-surface text-gray-900 border border-gray-200 shadow-xs hover:bg-gray-50 active:bg-gray-100',
  ghost: 'bg-transparent text-gray-800 hover:bg-gray-100 active:bg-gray-150',
  danger: 'bg-danger-700 text-white hover:bg-danger-500 active:bg-danger-700',
  // Style guide "Textlink"
  link: 'bg-transparent text-primary underline-offset-4 hover:underline px-0 h-auto min-h-6',
}

// Style guide defines Large (56px) and Small (48px); sm (36px) is for dense table rows only.
const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-12 px-5 text-sm gap-2',
  lg: 'h-14 px-6 text-base gap-2',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leadingIcon,
  trailingIcon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cx(
        'focus-ring inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors select-none',
        'disabled:cursor-not-allowed',
        variants[variant],
        variant !== 'link' && sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner size="sm" label="Please wait" /> : leadingIcon}
      {children}
      {!loading && trailingIcon}
    </button>
  )
}
