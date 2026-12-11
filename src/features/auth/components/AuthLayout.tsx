import type { ReactNode } from 'react'
import { Logo } from '@/components/layout/Logo'
import { OfflineBanner } from '@/components/layout/OfflineBanner'
import { paths } from '@/app/routes'

export interface AuthLayoutProps {
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}

/** Centred card on the subtle surface. Needs Figma check (no sign-in / sign-up frames yet). */
export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-svh flex-col bg-surface-subtle">
      <OfflineBanner />
      <header className="flex h-16 items-center px-4 sm:px-9">
        <Logo to={paths.signIn} />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center sm:py-10">
        <section
          aria-labelledby="auth-title"
          className="w-full max-w-md rounded-3xl border border-gray-200 bg-surface p-6 shadow-xs sm:p-8"
        >
          <h1 id="auth-title" className="text-2xl font-semibold text-gray-900">
            {title}
          </h1>
          {description && <p className="mt-1 text-sm text-gray-700">{description}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-gray-700">{footer}</div>}
        </section>
      </main>
    </div>
  )
}
