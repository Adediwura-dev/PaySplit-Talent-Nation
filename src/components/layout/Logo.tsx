import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { LogoMark } from '@/components/ui'
import { cx } from '@/lib/cx'

export interface LogoProps {
  to?: string
  /** White wordmark for dark backgrounds (landing hero). */
  inverted?: boolean
  className?: string
}

export function Logo({ to = paths.dashboard, inverted = false, className }: LogoProps) {
  return (
    <Link to={to} className={cx('focus-ring inline-flex items-center gap-2 rounded-md', className)}>
      <LogoMark />
      <span className={cx('text-lg font-semibold', inverted ? 'text-white' : 'text-gray-900')}>
        Paysplit
      </span>
    </Link>
  )
}
