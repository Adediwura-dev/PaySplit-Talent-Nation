import { Link } from 'react-router-dom'
import type { Onboarding } from '@/api/types'
import { paths } from '@/app/routes'
import { ArrowRightIcon, Button, buttonClasses, IdCardIcon } from '@/components/ui'

export interface OnboardingBannerProps {
  onboarding: Onboarding
  onOpenSetup: () => void
}

/** "Complete Onboarding" banner (dashboard-2.png) or the setup-progress card once KYC is done. */
export function OnboardingBanner({ onboarding, onOpenSetup }: OnboardingBannerProps) {
  const kycDone = onboarding.kycStatus === 'approved'
  if (kycDone && onboarding.setupChecklist.completed) return null

  const pending = onboarding.kycStatus === 'pending'
  return (
    <section
      aria-labelledby="onboarding-banner-title"
      className="rounded-2xl border border-brand-200 bg-linear-to-r from-brand-50 to-surface p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <IdCardIcon size={24} />
          </span>
          <div>
            <h2 id="onboarding-banner-title" className="text-lg font-semibold text-primary">
              {kycDone
                ? 'Complete your account setup'
                : pending
                  ? 'Verification in progress'
                  : 'Complete Onboarding'}
            </h2>
            <p className="mt-0.5 text-sm text-gray-800">
              {kycDone
                ? `${onboarding.progress.percent}% done. Add your salary details, a wallet, a beneficiary and your first split rule.`
                : pending
                  ? 'We are reviewing your identity. Splitting unlocks as soon as it is approved.'
                  : 'Verify your account to unlock splitting and get a dedicated account number'}
            </p>
            {kycDone && (
              <div
                className="mt-2 h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-brand-100"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{ width: `${onboarding.progress.percent}%` }}
                />
              </div>
            )}
          </div>
        </div>
        {kycDone ? (
          <Button
            size="lg"
            onClick={onOpenSetup}
            trailingIcon={<ArrowRightIcon size={18} />}
            className="shrink-0"
          >
            Continue setup
          </Button>
        ) : (
          !pending && (
            <Link to={paths.kyc} className={buttonClasses({ size: 'lg', className: 'shrink-0' })}>
              Complete Onboarding <ArrowRightIcon size={18} />
            </Link>
          )
        )}
      </div>
    </section>
  )
}
