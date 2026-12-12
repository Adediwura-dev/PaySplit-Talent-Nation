import { preload } from 'react-dom'
import { Link } from 'react-router-dom'
import laptop1360 from '@/assets/landing/macbook-dashboard-1360.webp'
import laptop680 from '@/assets/landing/macbook-dashboard-680.webp'
import { paths } from '@/app/routes'
import { Logo } from '@/components/layout/Logo'
import { ArrowRightIcon, buttonClasses } from '@/components/ui'

/**
 * The MacBook render from the frame (source: docs/design/landing/macbook-13.png, exported as
 * WebP at 1360 and 680 px wide). The dashboard on its screen, the name, the dates and the
 * amounts are baked into the picture: it is an illustration, not live data.
 */
const LAPTOP_SRCSET = `${laptop680} 680w, ${laptop1360} 1360w`
const LAPTOP_SIZES = '(min-width: 1024px) 94vw, 100vw'

// The render is the page's largest element: ask for it as soon as this chunk loads, before render.
preload(laptop1360, {
  as: 'image',
  imageSrcSet: LAPTOP_SRCSET,
  imageSizes: LAPTOP_SIZES,
  fetchPriority: 'high',
})

const navLinks = [
  { href: '#about', label: 'About PaySplit' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#example', label: 'Example' },
]

/**
 * Landing header + hero (docs/design/auth/landing-page.png): dark backdrop with a blue glow,
 * four-line headline on the left, the laptop render on the right overlapping the bottom of the
 * hero. Also rendered, blurred and inert, behind the sign-in / sign-up cards. Deviations from
 * the frame are listed in CLAUDE.md ("Deviations from Figma").
 */
export function LandingHero() {
  return (
    <div className="bg-surface-dark text-white">
      <header className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-9 lg:h-[100px] lg:px-[52px]">
        <Logo to={paths.home} inverted />
        <nav aria-label="Page sections" className="hidden items-center gap-10 lg:flex">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="focus-ring touch-target rounded px-1 py-2 whitespace-nowrap text-gray-100 hover:text-white hover:underline"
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
        className="relative overflow-hidden bg-[radial-gradient(ellipse_50%_45%_at_78%_20%,var(--color-brand-850),transparent)]"
      >
        <div className="relative mx-auto max-w-[1440px] px-4 pt-12 sm:px-9 sm:pt-16 lg:min-h-[805px] lg:px-[52px] lg:pt-[168px]">
          <div className="relative z-10 max-w-[520px]">
            <h1
              id="hero-title"
              className="text-[2.5rem] leading-[0.95] font-normal text-white sm:text-5xl lg:text-[66px] lg:leading-[0.91] lg:tracking-[0.02em]"
            >
              We automate salary partitions that ignite financial clarity.
            </h1>
            <p className="mt-6 max-w-md text-lg text-gray-300">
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
          <img
            src={laptop1360}
            srcSet={LAPTOP_SRCSET}
            sizes={LAPTOP_SIZES}
            width={1360}
            height={632}
            alt="Laptop showing the PaySplit dashboard with balances, split allocation and wallets (illustration, not live data)"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="mt-10 h-[220px] w-full object-cover object-[62%_100%] sm:mt-12 sm:h-auto sm:object-contain lg:absolute lg:bottom-0 lg:left-[4.4%] lg:mt-0 lg:w-[94.4%] lg:max-w-none"
          />
        </div>
      </section>
    </div>
  )
}
