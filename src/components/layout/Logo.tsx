import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { LogoMark } from '@/components/ui'
import { cx } from '@/lib/cx'

export function Logo({ to = paths.dashboard, className }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={cx('focus-ring inline-flex items-center gap-2 rounded-md', className)}>
      <LogoMark />
      <span className="text-lg font-semibold text-gray-900">Paysplit</span>
    </Link>
  )
}
