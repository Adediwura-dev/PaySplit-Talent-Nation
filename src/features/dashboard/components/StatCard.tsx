import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRightIcon, Skeleton } from '@/components/ui'

export interface StatCardProps {
  title: string
  to: string
  value: ReactNode | null
  /** Two short facts under the value. */
  footer: ReactNode
}

/** Light-blue stat tile (Split Allocation / Total in Wallets / Expected Next Split Run). */
export function StatCard({ title, to, value, footer }: StatCardProps) {
  return (
    <section className="rounded-2xl bg-linear-to-b from-brand-50 to-surface p-5" aria-label={title}>
      <Link
        to={to}
        className="focus-ring flex items-center justify-between rounded text-gray-900 hover:text-primary"
      >
        <h3 className="text-lg">{title}</h3>
        <ChevronRightIcon size={18} />
      </Link>
      <p className="mt-6 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
        {value ?? <Skeleton className="h-9 w-40" />}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-800">
        {footer}
      </div>
    </section>
  )
}
