import type { KycStatusResponse, KycStep } from '@/api/kyc'
import { CheckIcon, IdCardIcon } from '@/components/ui'
import { cx } from '@/lib/cx'

export interface KycStepperProps {
  status: KycStatusResponse | null
  /** Step currently shown on the right (may be an earlier, completed one). */
  activeStep: KycStep
}

const steps: Array<{ key: Exclude<KycStep, 'completed'>; label: string }> = [
  { key: 'profile', label: 'Profile Basics' },
  { key: 'identity', label: 'Identity Verification' },
  { key: 'liveness', label: 'Biometrics Liveness' },
]

function isDone(status: KycStatusResponse | null, key: (typeof steps)[number]['key']) {
  if (!status) return false
  if (key === 'profile') return status.steps.profile.completed
  return status.steps[key].status === 'passed'
}

/** Left panel of the "Complete KYC" layout (docs/design/kyc/kyc.png). */
export function KycStepper({ status, activeStep }: KycStepperProps) {
  return (
    <aside className="flex flex-col items-center rounded-2xl bg-linear-to-b from-brand-50 to-surface px-6 py-8 text-center">
      <span className="flex size-20 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
        <IdCardIcon size={40} />
      </span>
      <ol className="mt-10 flex flex-col items-center gap-5" aria-label="Verification steps">
        {steps.map((step) => {
          const done = isDone(status, step.key)
          const active = step.key === activeStep
          return (
            <li
              key={step.key}
              aria-current={active ? 'step' : undefined}
              className="flex flex-col items-center gap-1.5"
            >
              <span
                className={cx(
                  'flex size-6 items-center justify-center rounded-full border',
                  done && !active && 'border-gray-900 bg-gray-900 text-white',
                  active && 'border-brand-500 bg-brand-500 text-white',
                  !done && !active && 'border-gray-400 text-gray-400',
                )}
              >
                <CheckIcon size={14} />
              </span>
              <span
                className={cx(
                  'text-lg',
                  active ? 'font-medium text-primary' : done ? 'text-gray-800' : 'text-gray-600',
                )}
              >
                {step.label}
                <span className="sr-only">
                  {done ? ' (completed)' : active ? ' (current)' : ''}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-10 max-w-xs text-sm text-gray-800">
        We&apos;ll use this number for verification and messages about your account.
      </p>
    </aside>
  )
}
