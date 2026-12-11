import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { Logo } from '@/components/layout/Logo'
import { ArrowRightIcon, buttonClasses } from '@/components/ui'
import { ProductMockup } from './ProductMockup'

const navLinks = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#example', label: 'Example' },
]

/**
 * Landing header + hero (docs/design/auth/landing-page.png). Also rendered, blurred and inert,
 * behind the sign-in / sign-up cards (docs/design/auth/landing-page-1.png is that backdrop).
 */
export function LandingHero() {
  return (
    <div className="bg-surface-dark text-white">
      <header className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-9">
        <Logo to={paths.home} inverted />
        <nav aria-label="Page sections" className="hidden items-center gap-8 lg:flex">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="focus-ring touch-target rounded px-1 py-2 whitespace-nowrap text-gray-300 hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to={paths.signIn}
            className="focus-ring touch-target inline-flex items-center gap-1.5 rounded px-2 py-2 font-medium whitespace-nowrap text-white hover:underline max-sm:px-1 max-sm:text-sm"
          >
            Sign in <ArrowRightIcon size={16} className="max-sm:hidden" />
          </Link>
          <Link
            to={paths.signUp}
            className={buttonClasses({
              size: 'md',
              className: 'max-sm:h-11 max-sm:px-3 max-sm:text-sm',
            })}
          >
            Get started <ArrowRightIcon size={16} className="max-sm:hidden" />
          </Link>
        </div>
      </header>

      <section
        aria-labelledby="hero-title"
        className="relative overflow-hidden bg-[radial-gradient(ellipse_at_75%_30%,var(--color-brand-850),transparent_60%)]"
      >
        <div className="mx-auto grid max-w-[1440px] gap-10 px-4 pt-14 pb-0 sm:px-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-6 lg:pt-28">
          <div className="pb-10 lg:pb-24">
            <h1
              id="hero-title"
              className="max-w-xl text-4xl leading-[1.05] font-normal tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              We automate salary partitions that ignite financial clarity.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-gray-300">
              Set rules once. Every pay cycle, PaySplit routes your salary into savings wallets and
              transfers to the people you support, and records every move.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={paths.signUp} className={buttonClasses({ size: 'lg' })}>
                Get started <ArrowRightIcon size={18} />
              </Link>
              <Link
                to={paths.signIn}
                className={buttonClasses({
                  size: 'lg',
                  variant: 'outline',
                  className: 'border-gray-600 bg-transparent text-white hover:bg-gray-850',
                })}
              >
                Sign in
              </Link>
            </div>
          </div>
          <div className="lg:translate-y-6">
            <ProductMockup />
          </div>
        </div>
      </section>
    </div>
  )
}
