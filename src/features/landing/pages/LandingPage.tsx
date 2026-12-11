import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { Logo } from '@/components/layout/Logo'
import {
  ArrowRightIcon,
  buttonClasses,
  Card,
  HistoryIcon,
  ShieldCheckIcon,
  SplitIcon,
  WalletIcon,
} from '@/components/ui'
import { usePageMeta } from '@/lib/usePageMeta'
import { ProductMockup } from '../components/ProductMockup'
import { EXAMPLE } from '../exampleSplit'

const steps = [
  {
    title: 'Set your salary and pay day',
    body: 'Tell PaySplit how much you earn and the day it arrives. Your salary lands in your PaySplit salary account.',
  },
  {
    title: 'Create your split rules',
    body: 'Decide what goes where: a fixed amount or a percentage into each wallet, or to each person you support.',
  },
  {
    title: 'PaySplit splits it automatically',
    body: 'Every pay cycle the rules run in order, the money moves, and every movement is recorded for you.',
  },
]

const features = [
  {
    icon: SplitIcon,
    title: 'Rules by amount or percentage',
    body: 'Fixed naira amounts or a share of your salary, run in the priority you set.',
  },
  {
    icon: WalletIcon,
    title: 'Wallets and beneficiaries',
    body: 'Savings pockets with optional targets, and bank transfers to the people you support.',
  },
  {
    icon: HistoryIcon,
    title: 'Full history and statements',
    body: 'Every split, allocation and transfer has a reference, a receipt and a place in your statement.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Identity verification',
    body: 'Your salary account is opened after a BVN or NIN check, or an ID document and a selfie.',
  },
]

const navLinks = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#example', label: 'Example' },
]

/**
 * Landing page. The header and hero match docs/design/auth/landing-page.png (nav, "Sign in",
 * "Get started", four-line headline, product visual on a dark backdrop). The frame's app-store
 * badges are replaced by the two CTAs (there are no mobile apps) and its "Blog" / "Contact" links
 * are omitted (no pages exist). Everything below the hero is designed without Figma.
 */
export function Component() {
  usePageMeta(
    'PaySplit · Automate your salary split',
    'PaySplit routes your salary into savings wallets and transfers to the people you support, automatically, every pay cycle.',
  )

  return (
    <div className="flex min-h-svh flex-col bg-surface text-gray-900 motion-safe:scroll-smooth">
      <a
        href="#main"
        className="focus-ring sr-only rounded-md bg-surface px-3 py-2 text-sm focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>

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

        <main id="main" className="flex-1">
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
                  Set rules once. Every pay cycle, PaySplit routes your salary into savings wallets
                  and transfers to the people you support, and records every move.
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
        </main>
      </div>

      <div className="flex-1">
        <section
          id="how-it-works"
          aria-labelledby="how-title"
          className="mx-auto max-w-[1440px] scroll-mt-6 px-4 py-16 sm:px-9 sm:py-24"
        >
          <h2 id="how-title" className="text-2xl font-medium sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title}>
                <Card padding="lg" className="h-full">
                  <span
                    className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-lg font-semibold text-primary"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-medium">
                    <span className="sr-only">Step {i + 1}: </span>
                    {s.title}
                  </h3>
                  <p className="mt-2 text-gray-700">{s.body}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="features"
          aria-labelledby="features-title"
          className="scroll-mt-6 bg-surface-subtle py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-9">
            <h2 id="features-title" className="text-2xl font-medium sm:text-3xl">
              What PaySplit does
            </h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {features.map((f) => {
                const Icon = f.icon
                return (
                  <li key={f.title} className="flex gap-4">
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-primary"
                      aria-hidden="true"
                    >
                      <Icon size={22} />
                    </span>
                    <div>
                      <h3 className="font-medium">{f.title}</h3>
                      <p className="mt-1 text-gray-700">{f.body}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <section
          id="example"
          aria-labelledby="example-title"
          className="mx-auto max-w-[1440px] scroll-mt-6 px-4 py-16 sm:px-9 sm:py-24"
        >
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 id="example-title" className="text-2xl font-medium sm:text-3xl">
                A {EXAMPLE.salary} salary, split on payday
              </h2>
              <p className="mt-4 text-gray-700">
                Say your salary is {EXAMPLE.salary} a month. You want a fixed amount into savings, a
                fixed transfer to family and a percentage into investments. Three rules do that
                every pay cycle, and whatever is left stays in your salary account to spend.
              </p>
              <p className="mt-4 text-sm text-gray-600">
                Illustrative example only. These are not real account figures.
              </p>
            </div>
            <Card padding="lg">
              <table className="w-full text-sm">
                <caption className="sr-only">Example split of a {EXAMPLE.salary} salary</caption>
                <thead>
                  <tr className="text-left text-gray-700">
                    <th scope="col" className="pb-3 font-medium">
                      Rule
                    </th>
                    <th scope="col" className="pb-3 font-medium">
                      Method
                    </th>
                    <th scope="col" className="pb-3 text-right font-medium">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {EXAMPLE.rows.map((r) => (
                    <tr key={r.name} className="border-t border-gray-200">
                      <th scope="row" className="py-3 text-left font-medium">
                        <span className="flex items-center gap-2">
                          <span className={`size-2.5 rounded-full ${r.dot}`} aria-hidden="true" />
                          {r.name}
                        </span>
                      </th>
                      <td className="py-3 text-gray-700">{r.method}</td>
                      <td className="py-3 text-right tabular-nums">{r.amount}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-gray-200">
                    <th scope="row" className="pt-3 text-left font-medium" colSpan={2}>
                      Allocated ({EXAMPLE.allocatedShare})
                    </th>
                    <td className="pt-3 text-right font-medium tabular-nums">
                      {EXAMPLE.allocated}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="pt-2 text-left font-medium" colSpan={2}>
                      Stays in your salary account
                    </th>
                    <td className="pt-2 text-right font-medium text-success-700 tabular-nums">
                      {EXAMPLE.remainder}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </Card>
          </div>
        </section>

        <section aria-labelledby="cta-title" className="bg-gray-900 py-16 text-white sm:py-24">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-6 px-4 sm:px-9 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 id="cta-title" className="text-2xl font-medium sm:text-3xl">
                Ready to put your salary on autopilot?
              </h2>
              <p className="mt-2 text-gray-300">
                Create an account, verify your identity and set your first rule.
              </p>
            </div>
            <Link to={paths.signUp} className={buttonClasses({ size: 'lg' })}>
              Get started <ArrowRightIcon size={18} />
            </Link>
          </div>
        </section>
      </div>

      <footer className="border-t border-gray-200">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-8 text-sm text-gray-700 sm:flex-row sm:items-center sm:justify-between sm:px-9">
          <Logo to={paths.home} />
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <Link
                  to={paths.signIn}
                  className="focus-ring touch-target inline-flex items-center rounded hover:underline"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  to={paths.signUp}
                  className="focus-ring touch-target inline-flex items-center rounded hover:underline"
                >
                  Create an account
                </Link>
              </li>
            </ul>
          </nav>
          <p>© {new Date().getFullYear()} PaySplit</p>
        </div>
      </footer>
    </div>
  )
}
Component.displayName = 'LandingPage'
