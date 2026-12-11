import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { paths } from '@/app/routes'
import { OfflineBanner } from '@/components/layout/OfflineBanner'
import { CloseIcon, LogoMark } from '@/components/ui'
import { LandingHero } from '@/features/landing/components/LandingHero'

export interface AuthLayoutProps {
  title: string
  description?: string
  /** The form(s). Submit buttons go in `actions` and target the form by id. */
  children: ReactNode
  /** Primary button(s), rendered under a divider like the frames' footer. */
  actions?: ReactNode
  /** Link line under the actions ("Don't have an account? Create One"). */
  footer?: ReactNode
  /** Where the close button and Escape lead. */
  closeTo?: string
}

/**
 * Auth card over the blurred landing page (docs/design/auth/sign-in-modal.png and siblings):
 * centred logo mark, title and description, body, divider, primary action, link line. The
 * backdrop is inert and hidden from assistive tech; on phones the card is a bottom sheet.
 */
export function AuthLayout({
  title,
  description,
  children,
  actions,
  footer,
  closeTo = paths.home,
}: AuthLayoutProps) {
  const navigate = useNavigate()

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented) navigate(closeTo)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [navigate, closeTo])

  return (
    <div className="relative min-h-svh overflow-hidden bg-surface-dark">
      <div
        aria-hidden="true"
        inert
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-70 blur-md select-none"
      >
        <LandingHero />
      </div>
      <div className="absolute inset-0 bg-overlay" aria-hidden="true" />

      <div className="relative z-10 flex min-h-svh flex-col">
        <OfflineBanner />
        <main className="flex flex-1 items-end justify-center sm:items-center sm:p-6">
          <section
            aria-labelledby="auth-title"
            className="w-full max-w-xl rounded-t-3xl bg-surface shadow-xl sm:rounded-3xl"
          >
            <div className="relative px-6 pt-8 text-center sm:px-11">
              <Link
                to={closeTo}
                aria-label="Close"
                className="focus-ring touch-target absolute top-4 right-4 flex size-10 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              >
                <CloseIcon />
              </Link>
              <LogoMark size={40} tone="dark" className="mx-auto" />
              <h1 id="auth-title" className="mt-5 text-2xl font-semibold text-gray-900">
                {title}
              </h1>
              {description && <p className="mt-1 text-sm text-gray-700">{description}</p>}
            </div>
            <div className="px-6 pt-6 pb-6 sm:px-11">{children}</div>
            {(actions || footer) && (
              <div className="border-t border-gray-200 px-6 py-5 sm:px-11">
                {actions}
                {footer && <p className="mt-4 text-center text-sm text-gray-700">{footer}</p>}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
