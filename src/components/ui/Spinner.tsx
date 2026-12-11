import { cx } from '@/lib/cx'

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  /** Screen-reader text. Defaults to "Loading". */
  label?: string
  className?: string
}

const sizes = { sm: 'size-4', md: 'size-6', lg: 'size-10' } as const

export function Spinner({ size = 'md', label = 'Loading', className }: SpinnerProps) {
  return (
    <span role="status" className={cx('inline-flex items-center', className)}>
      <svg
        className={cx('animate-spin', sizes[size])}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  )
}
