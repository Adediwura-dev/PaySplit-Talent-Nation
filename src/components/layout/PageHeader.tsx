import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'

export interface Crumb {
  label: string
  to?: string
}

export interface PageHeaderProps {
  title: string
  /** Trail after "Dashboard"; the last item is the current page. */
  crumbs: Crumb[]
  actions?: ReactNode
}

/** Breadcrumb + h1 + right-aligned actions (docs/design/transactions, destinations, split-rules). */
export function PageHeader({ title, crumbs, actions }: PageHeaderProps) {
  const trail: Crumb[] = [{ label: 'Dashboard', to: paths.dashboard }, ...crumbs]
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-medium text-gray-900 sm:text-3xl">{title}</h1>
        <nav aria-label="Breadcrumb" className="mt-1 text-sm">
          <ol className="flex flex-wrap items-center gap-2 text-gray-600">
            {trail.map((c, i) => {
              const last = i === trail.length - 1
              return (
                <li key={`${c.label}-${i}`} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden="true">/</span>}
                  {last || !c.to ? (
                    <span aria-current={last ? 'page' : undefined}>{c.label}</span>
                  ) : (
                    <Link to={c.to} className="focus-ring rounded text-primary hover:underline">
                      {c.label}
                    </Link>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  )
}
