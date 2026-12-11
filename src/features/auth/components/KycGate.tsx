import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Card, Button, ChevronRightIcon } from '@/components/ui'
import { selectIsKycApproved, selectOnboarding } from '../authSlice'

export interface KycGateProps {
  /** What the feature is, for the prompt copy: "create split rules". */
  featureLabel: string
  children: ReactNode
}

/**
 * KYC-gated features render a clear prompt to finish verification instead of the feature.
 * Design: the "Complete Onboarding" banner on the empty dashboard (docs/design/dashboard/dashboard-2.png).
 */
export function KycGate({ featureLabel, children }: KycGateProps) {
  const approved = useAppSelector(selectIsKycApproved)
  const onboarding = useAppSelector(selectOnboarding)
  if (approved) return <>{children}</>

  const pending = onboarding?.kycStatus === 'pending'
  return (
    <Card as="section" aria-labelledby="kyc-gate-title" className="border-brand-150 bg-brand-50/40">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="kyc-gate-title" className="text-lg font-semibold text-primary">
            {pending ? 'Verification in progress' : 'Complete verification'}
          </h2>
          <p className="mt-1 text-sm text-gray-700">
            {pending
              ? `We're reviewing your identity. You'll be able to ${featureLabel} once it's approved.`
              : `Verify your account to ${featureLabel} and get a dedicated salary account number.`}
          </p>
        </div>
        {!pending && (
          <Link to={paths.kyc} className="shrink-0">
            <Button trailingIcon={<ChevronRightIcon size={18} />} tabIndex={-1}>
              Complete verification
            </Button>
          </Link>
        )}
      </div>
    </Card>
  )
}
