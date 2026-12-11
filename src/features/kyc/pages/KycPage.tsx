import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { KycStep } from '@/api/kyc'
import type { ApiError } from '@/api/errors'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageMeta } from '@/lib/usePageMeta'
import { paths } from '@/app/routes'
import { ErrorState, Skeleton, useToast } from '@/components/ui'
import { fetchMe } from '@/features/auth/authSlice'
import { IdentityApprovedModal } from '../components/IdentityApprovedModal'
import { IdentityStep } from '../components/IdentityStep'
import { KycStepper } from '../components/KycStepper'
import { LivenessStep } from '../components/LivenessStep'
import { ProfileStep } from '../components/ProfileStep'
import { StepFrame } from '../components/StepFrame'
import { kycErrorMessage } from '../kycErrors'
import {
  approvalSeen,
  fetchCountries,
  fetchKycStatus,
  selectCountries,
  selectKycApproval,
  selectKycStatus,
  selectKycSubmit,
  submitProfile,
  verifyInternational,
  verifyLiveness,
  verifyNigeria,
} from '../kycSlice'

const order: KycStep[] = ['profile', 'identity', 'liveness']

const copy: Record<Exclude<KycStep, 'completed'>, { title: string; description: string }> = {
  profile: {
    title: 'Profile Basics',
    description: 'Select your operating region and default currency for salary processing.',
  },
  identity: {
    title: 'Select Verification Region',
    description: 'Provide government identification credentials corresponding to your country.',
  },
  liveness: {
    title: 'Biometric Liveness Verification',
    description: 'Ensure you are in good lighting. Look directly into the camera frame.',
  },
}

export function Component() {
  usePageMeta('Verify your identity · PaySplit')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { toast } = useToast()
  const countries = useAppSelector(selectCountries)
  const status = useAppSelector(selectKycStatus)
  const submit = useAppSelector(selectKycSubmit)
  const approval = useAppSelector(selectKycApproval)
  /** null = follow the API's currentStep; set when the user presses Previous. */
  const [viewStep, setViewStep] = useState<KycStep | null>(null)

  useEffect(() => {
    if (countries.status === 'idle') void dispatch(fetchCountries())
    if (status.status === 'idle') void dispatch(fetchKycStatus())
  }, [dispatch, countries.status, status.status])

  const data = status.data
  const serverStep: KycStep = data?.currentStep ?? 'profile'
  const step: KycStep = viewStep ?? serverStep
  const loading = (status.status === 'loading' || status.status === 'idle') && !data

  function retry() {
    if (countries.status === 'failed') void dispatch(fetchCountries())
    if (status.status === 'failed') void dispatch(fetchKycStatus())
  }

  /** Runs a step thunk; returns the ApiError with user-facing copy, or null on success. */
  async function run<T>(
    thunk: () => Promise<{ payload?: unknown; meta: { requestStatus: string } }>,
    onSuccess?: (payload: T) => void,
  ): Promise<ApiError | null> {
    const result = await thunk()
    if (result.meta.requestStatus === 'fulfilled') {
      setViewStep(null)
      onSuccess?.(result.payload as T)
      return null
    }
    const error = result.payload as ApiError
    // Each step renders the error inline; only unexpected network failures get a toast.
    if (error.network) {
      toast({ title: "Couldn't reach PaySplit", description: error.message, variant: 'error' })
    }
    return { ...error, message: kycErrorMessage(error) }
  }

  function finishApproval() {
    dispatch(approvalSeen())
    void dispatch(fetchMe())
    navigate(paths.dashboard, { replace: true })
  }

  const country = countries.items.find((c) => c.code === data?.steps.profile.countryCode)
  const index = order.indexOf(step)
  const previous = index > 0 ? order[index - 1] : undefined

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm">
        <ol className="flex items-center gap-2 text-gray-700">
          <li>
            <Link to={paths.dashboard} className="focus-ring rounded text-primary hover:underline">
              Dashboard
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">Onboarding</li>
        </ol>
      </nav>
      <h1 className="mt-1 text-2xl font-medium text-gray-900 sm:text-3xl">Complete KYC</h1>

      <div className="mt-6 grid gap-4 rounded-3xl border border-gray-200 bg-surface p-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] lg:p-4">
        <KycStepper status={data} activeStep={step} />
        <div>
          {loading && (
            <div className="rounded-2xl border border-gray-200 p-8" aria-busy="true">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="mt-3 h-4 w-3/4" />
              <Skeleton className="mt-10 h-14" />
              <Skeleton className="mt-4 h-14" />
              <Skeleton className="mt-10 h-14" />
            </div>
          )}
          {!loading && (status.status === 'failed' || countries.status === 'failed') && (
            <ErrorState
              title="Couldn't load your verification status"
              message={(status.error ?? countries.error)?.message}
              offline={Boolean((status.error ?? countries.error)?.offline)}
              onRetry={retry}
              retrying={status.status === 'loading' || countries.status === 'loading'}
            />
          )}
          {!loading && data && countries.status === 'succeeded' && step === 'completed' && (
            <StepFrame
              title="Verification complete"
              description="Your identity is approved. Head to the dashboard to finish setting up your salary splits."
              skippable={false}
            >
              <Link
                to={paths.dashboard}
                className="focus-ring rounded font-medium text-primary hover:underline"
              >
                Go to dashboard
              </Link>
            </StepFrame>
          )}
          {!loading && data && countries.status === 'succeeded' && step !== 'completed' && (
            <StepFrame
              title={copy[step].title}
              description={copy[step].description}
              onPrevious={previous ? () => setViewStep(previous) : undefined}
            >
              {step === 'profile' && (
                <ProfileStep
                  countries={countries.items}
                  status={data}
                  submitting={submit.status === 'loading'}
                  onSubmit={(values) => run(() => dispatch(submitProfile(values)))}
                />
              )}
              {step === 'identity' && (
                <IdentityStep
                  country={country}
                  status={data}
                  submitting={submit.status === 'loading'}
                  onVerifyNigeria={(input) => run(() => dispatch(verifyNigeria(input)))}
                  onVerifyInternational={(input) => run(() => dispatch(verifyInternational(input)))}
                  onContinue={() => setViewStep(null)}
                />
              )}
              {step === 'liveness' && (
                <LivenessStep
                  status={data}
                  submitting={submit.status === 'loading'}
                  onSubmit={(selfie) => run(() => dispatch(verifyLiveness(selfie)))}
                />
              )}
            </StepFrame>
          )}
        </div>
      </div>

      <IdentityApprovedModal
        open={Boolean(approval)}
        message={approval?.message ?? ''}
        detail={approval?.detail ?? ''}
        onContinue={finishApproval}
      />
    </>
  )
}
Component.displayName = 'KycPage'
