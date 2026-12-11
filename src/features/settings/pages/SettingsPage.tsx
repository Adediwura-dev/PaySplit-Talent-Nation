import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ErrorState,
  LogoutIcon,
  Skeleton,
  SkeletonText,
} from '@/components/ui'
import { SignOutModal } from '@/features/auth/components/SignOutModal'
import { fetchWallets, selectWalletList } from '@/features/wallets/walletsSlice'
import { formatDate, maskAccountNumber } from '@/lib/format'
import { formatNaira } from '@/lib/money'
import { usePageMeta } from '@/lib/usePageMeta'
import { Avatar } from '../components/Avatar'
import { ChangePasswordModal } from '../components/ChangePasswordModal'
import { CopyButton } from '../components/CopyButton'
import { IncomeForm } from '../components/IncomeForm'
import { NotificationPreferences } from '../components/NotificationPreferences'
import { PersonalDetailsForm } from '../components/PersonalDetailsForm'
import { ProfileImageModal } from '../components/ProfileImageModal'
import { fetchProfile, selectProfile } from '../settingsSlice'

/** docs/design/settings/settings.png: "Profile & Setting". Columns stack below `lg`. */
export function Component() {
  usePageMeta('Settings · PaySplit')
  const dispatch = useAppDispatch()
  const profile = useAppSelector(selectProfile)
  const wallets = useAppSelector(selectWalletList)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)

  useEffect(() => {
    void dispatch(fetchProfile())
    void dispatch(fetchWallets())
  }, [dispatch])

  const data = profile.data

  return (
    <div className="grid gap-6">
      <PageHeader title="Profile & Settings" crumbs={[{ label: 'Settings' }]} />

      {profile.status === 'failed' && !data ? (
        <ErrorState
          title="Couldn't load your profile"
          message={profile.error?.message}
          offline={profile.error?.offline}
          onRetry={() => void dispatch(fetchProfile())}
          retrying={profile.status !== 'failed'}
        />
      ) : !data ? (
        <div
          className="grid gap-6 lg:grid-cols-[22rem_1fr]"
          aria-busy="true"
          aria-label="Loading settings"
        >
          <Card className="grid gap-4">
            <Skeleton className="mx-auto size-28 rounded-full" />
            <SkeletonText lines={3} />
          </Card>
          <div className="grid gap-6">
            <Card>
              <SkeletonText lines={4} />
            </Card>
            <Card>
              <SkeletonText lines={3} />
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
          {/* Left column */}
          <div className="grid gap-6">
            <Card className="flex flex-col items-center text-center">
              <Avatar
                firstName={data.user.firstName}
                lastName={data.user.lastName}
                email={data.user.email}
                src={data.user.profileImageUrl}
              />
              <h2 className="mt-4 text-xl font-semibold text-gray-900">
                {data.user.firstName} {data.user.lastName}
              </h2>
              <Badge variant="brand" className="mt-2">
                Tier {data.tier}
              </Badge>
              <dl className="mt-5 grid w-full gap-3 text-left text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-700">Account ID</dt>
                  <dd className="flex items-center gap-1 font-medium text-gray-900">
                    <span className="font-mono">{data.accountId}</span>
                    <CopyButton value={data.accountId} label="account ID" />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-700">Member since</dt>
                  <dd className="font-medium text-gray-900">
                    <time dateTime={data.memberSince}>{formatDate(data.memberSince)}</time>
                  </dd>
                </div>
              </dl>
              <Button
                variant="outline"
                fullWidth
                className="mt-5"
                onClick={() => setPhotoOpen(true)}
              >
                Change profile photo
              </Button>
            </Card>

            <Card>
              <CardHeader title="Account details" headingLevel={2} />
              {data.salaryAccount.accountNumber ? (
                <dl className="mt-4 grid gap-3 text-sm">
                  <div>
                    <dt className="text-gray-700">Account number</dt>
                    <dd className="mt-0.5 flex items-center gap-1 text-2xl font-semibold tracking-wide text-gray-900">
                      <span className="font-mono">
                        {maskAccountNumber(data.salaryAccount.accountNumber)}
                      </span>
                      <CopyButton value={data.salaryAccount.accountNumber} label="account number" />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-700">Account name</dt>
                    <dd className="font-medium text-gray-900">{data.salaryAccount.accountName}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-700">Bank name</dt>
                    <dd className="font-medium text-gray-900">{data.salaryAccount.bankName}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-3 text-sm text-gray-700">
                  Your salary account is issued once your identity is verified.{' '}
                  <Link
                    to={paths.kyc}
                    className="focus-ring rounded font-medium text-primary underline"
                  >
                    Verify your identity
                  </Link>
                </p>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Wallets"
                headingLevel={2}
                action={
                  <Link
                    to={paths.destinations}
                    className="focus-ring rounded text-sm font-medium text-primary hover:underline"
                  >
                    Manage
                  </Link>
                }
              />
              {wallets.status === 'failed' ? (
                <p className="mt-3 text-sm text-gray-700">Couldn't load your wallets.</p>
              ) : !wallets.data ? (
                <SkeletonText lines={2} className="mt-3" />
              ) : wallets.data.length === 0 ? (
                <p className="mt-3 text-sm text-gray-700">No wallets yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-gray-100 text-sm">
                  {wallets.data.map((w) => (
                    <li key={w.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ background: w.accentHex }}
                        />
                        <Link
                          to={paths.wallet(w.id)}
                          className="focus-ring truncate rounded text-gray-900 hover:underline"
                        >
                          {w.name}
                        </Link>
                      </span>
                      <span className="shrink-0 font-medium text-gray-900">
                        {formatNaira(w.balance)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="bg-brand-50">
              <h2 className="text-lg font-semibold text-gray-900">Here to help</h2>
              <p className="mt-1 text-sm text-gray-700">
                Questions about your account or a split that looks wrong?
              </p>
              <a
                href="mailto:support@paysplit.app"
                className="focus-ring mt-3 inline-flex min-h-11 items-center rounded-lg border border-primary px-4 text-sm font-medium text-primary hover:bg-white"
              >
                Contact support
              </a>
            </Card>
          </div>

          {/* Right column */}
          <div className="grid gap-6">
            <PersonalDetailsForm profile={data} />
            <IncomeForm income={data.income} />
            <NotificationPreferences preferences={data.notificationPreferences} />
            <Card>
              <CardHeader title="Security" />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm">
                  <p className="font-medium text-gray-900">Password</p>
                  <p className="text-gray-700">
                    {data.security.passwordLastUpdated &&
                    !Number.isNaN(Date.parse(data.security.passwordLastUpdated)) ? (
                      <>
                        Last updated{' '}
                        <time dateTime={data.security.passwordLastUpdated}>
                          {formatDate(data.security.passwordLastUpdated)}
                        </time>
                      </>
                    ) : (
                      'Never changed'
                    )}
                  </p>
                </div>
                <Button variant="outline" onClick={() => setPasswordOpen(true)}>
                  Change password
                </Button>
              </div>
            </Card>
            <Card>
              <CardHeader title="Sign out" description="Signs you out on all your devices." />
              <Button
                variant="outline"
                leadingIcon={<LogoutIcon size={18} />}
                className="mt-4"
                onClick={() => setSignOutOpen(true)}
              >
                Sign out
              </Button>
            </Card>
          </div>
        </div>
      )}

      {data && (
        <ProfileImageModal open={photoOpen} onClose={() => setPhotoOpen(false)} profile={data} />
      )}
      <ChangePasswordModal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        onChanged={() => void dispatch(fetchProfile())}
      />
      <SignOutModal open={signOutOpen} onClose={() => setSignOutOpen(false)} />
    </div>
  )
}
Component.displayName = 'SettingsPage'
