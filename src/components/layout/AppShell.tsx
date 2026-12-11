import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import {
  BellIcon,
  HistoryIcon,
  HomeIcon,
  LogoutIcon,
  SearchIcon,
  SettingsIcon,
  SplitIcon,
  Spinner,
  UserIcon,
  WalletIcon,
} from '@/components/ui'
import { selectUser } from '@/features/auth/authSlice'
import { SignOutModal } from '@/features/auth/components/SignOutModal'
import { fetchNotifications, selectUnreadCount } from '@/features/notifications/notificationsSlice'
import { cx } from '@/lib/cx'
import { Logo } from './Logo'
import { OfflineBanner } from './OfflineBanner'
import { Suspense } from 'react'

/** Style guide: desktop top bar + mobile bottom tab bar (docs/design/style-guide/frames.png). */
const primaryNav = [
  { to: paths.dashboard, label: 'Dashboard', mobileLabel: 'Home', icon: HomeIcon },
  { to: paths.transactions, label: 'Transactions', mobileLabel: 'History', icon: HistoryIcon },
  { to: paths.destinations, label: 'Destination', mobileLabel: 'Wallet', icon: WalletIcon },
  { to: paths.splitRules, label: 'Split Rules', mobileLabel: 'Split Rules', icon: SplitIcon },
]

export function AppShell() {
  const user = useAppSelector(selectUser)
  const dispatch = useAppDispatch()
  const unreadCount = useAppSelector(selectUnreadCount)
  const [menuOpen, setMenuOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const firstPath = useRef(pathname)

  // In-app navigation keeps focus wherever it was (often a link that no longer exists), so each
  // route change moves it to the main region; the first render leaves the browser's focus alone.
  useEffect(() => {
    if (pathname === firstPath.current) return
    firstPath.current = pathname
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  // Unread count for the bell: fetched once per app load (plus whenever a page refetches the
  // list); no polling, by design.
  useEffect(() => {
    void dispatch(fetchNotifications())
  }, [dispatch])

  const displayName = user?.firstName ?? 'Account'

  return (
    <div className="flex min-h-svh flex-col bg-surface-subtle">
      <a
        href="#main"
        className="focus-ring sr-only rounded-md bg-surface px-3 py-2 text-sm focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      <OfflineBanner />

      <header className="sticky top-0 z-40 border-b border-gray-200 bg-surface">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-9">
          <Logo />

          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {primaryNav.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cx(
                        'focus-ring relative flex h-16 items-center px-2 text-sm whitespace-nowrap transition-colors lg:px-3',
                        isActive
                          ? 'font-semibold text-gray-900'
                          : 'text-gray-700 hover:text-gray-900',
                        'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-t after:bg-brand-500 after:opacity-0 aria-[current=page]:after:opacity-100',
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Search"
              className="focus-ring touch-target hidden size-10 items-center justify-center rounded-full border border-gray-200 text-gray-800 hover:bg-gray-50 sm:flex"
            >
              <SearchIcon />
            </button>
            <NavLink
              to={paths.notifications}
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              className="focus-ring touch-target relative flex size-10 items-center justify-center rounded-full border border-gray-200 text-gray-800 hover:bg-gray-50 aria-[current=page]:bg-brand-50 aria-[current=page]:text-primary"
            >
              <BellIcon />
              {unreadCount ? (
                <span
                  data-testid="unread-badge"
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-700 px-1 text-[11px] font-semibold text-white ring-2 ring-surface"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </NavLink>

            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls="account-menu"
                onClick={() => setMenuOpen((o) => !o)}
                className="focus-ring flex h-10 items-center gap-2 rounded-full border border-gray-200 pr-3 pl-1 text-sm text-gray-900 hover:bg-gray-50"
              >
                <span className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-primary">
                  {user?.profileImageUrl ? (
                    <img src={user.profileImageUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <UserIcon size={18} />
                  )}
                </span>
                <span className="max-w-24 truncate max-lg:sr-only">{displayName}</span>
              </button>
              {menuOpen && (
                <ul
                  id="account-menu"
                  role="menu"
                  className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-gray-200 bg-surface py-1 shadow-lg"
                  onKeyDown={(e) => e.key === 'Escape' && setMenuOpen(false)}
                >
                  <li role="none">
                    <NavLink
                      role="menuitem"
                      to={paths.settings}
                      onClick={() => setMenuOpen(false)}
                      className="focus-ring flex items-center gap-2 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                    >
                      <SettingsIcon size={18} /> Settings
                    </NavLink>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        setSignOutOpen(true)
                      }}
                      className="focus-ring flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-800 hover:bg-gray-50"
                    >
                      <LogoutIcon size={18} /> Sign out
                    </button>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </header>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-24 outline-none sm:px-9 md:pb-10"
      >
        <Suspense
          fallback={
            <div className="flex justify-center py-20">
              <Spinner size="lg" label="Loading page" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-4 bottom-4 z-40 rounded-full border border-gray-200 bg-surface/95 px-2 py-1.5 shadow-lg backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-4">
          {primaryNav.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cx(
                      'focus-ring flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px]',
                      isActive ? 'text-primary' : 'text-gray-700',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cx(
                          'flex size-7 items-center justify-center rounded-full',
                          isActive && 'bg-brand-50',
                        )}
                      >
                        <Icon size={18} />
                      </span>
                      <span className={cx(isActive && 'font-semibold')}>{item.mobileLabel}</span>
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      <SignOutModal open={signOutOpen} onClose={() => setSignOutOpen(false)} />
    </div>
  )
}
