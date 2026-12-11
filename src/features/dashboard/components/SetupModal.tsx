import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import type { ApiError } from '@/api/errors'
import type { Income } from '@/api/setup'
import type { Onboarding } from '@/api/types'
import { paths } from '@/app/routes'
import { Button, buttonClasses, CheckIcon, Input, Modal, MoneyInput, Select } from '@/components/ui'
import { cx } from '@/lib/cx'
import { ordinal } from '@/lib/format'
import { applyFieldErrors } from '@/lib/formErrors'
import { parseNaira, toNairaInputValue, type Kobo } from '@/lib/money'

import { steps, type SetupStep } from '../setupSteps'
import { firstIncompleteStep } from '../setupSteps'

const incomeSchema = z.object({
  employerName: z
    .string()
    .trim()
    .min(1, 'Enter your employer')
    .max(120, 'Keep it under 120 characters'),
  monthlyAmount: z.string().refine((v) => (parseNaira(v) ?? 0) > 0, 'Enter your monthly salary'),
  paydayDay: z.string().min(1, 'Choose your payday'),
})
type IncomeForm = z.infer<typeof incomeSchema>

export interface SetupModalProps {
  open: boolean
  onClose: () => void
  onboarding: Onboarding
  income: Income | null
  savingIncome: boolean
  onSaveIncome: (input: {
    employerName: string
    monthlyAmount: Kobo
    paydayDay: number
  }) => Promise<ApiError | null>
}

/**
 * "Configure your Salary Partitions" (docs/design/onboarding-modal). Step 1 saves income here;
 * steps 2–4 reuse the wallet, beneficiary and rule forms once those features land (Phases 5–6)
 * and link to their pages until then.
 */
export function SetupModal({
  open,
  onClose,
  onboarding,
  income,
  savingIncome,
  onSaveIncome,
}: SetupModalProps) {
  const [step, setStep] = useState<SetupStep>(() => firstIncompleteStep(onboarding))
  const index = steps.findIndex((s) => s.key === step)

  function next() {
    const nextStep = steps[index + 1]
    if (nextStep) setStep(nextStep.key)
    else onClose()
  }
  function back() {
    const prev = steps[index - 1]
    if (prev) setStep(prev.key)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Configure your Salary Partitions"
      description="Complete 4 steps to activate automated payroll distribution."
      size="md"
    >
      <ol className="mb-6 flex items-start justify-between gap-2" aria-label="Setup steps">
        {steps.map((s, i) => {
          const Icon = s.icon
          const done = s.done(onboarding)
          const active = s.key === step
          return (
            <li
              key={s.key}
              className="flex flex-1 flex-col items-center text-center"
              aria-current={active ? 'step' : undefined}
            >
              <span
                className={cx(
                  'flex size-11 items-center justify-center rounded-xl border',
                  active || done
                    ? 'border-brand-200 bg-brand-50 text-primary'
                    : 'border-gray-200 text-gray-500',
                )}
              >
                {done && !active ? <CheckIcon size={20} /> : <Icon size={20} />}
              </span>
              <span
                className={cx(
                  'mt-2 text-sm',
                  active ? 'font-medium text-gray-900' : 'text-gray-800',
                )}
              >
                {s.label}
              </span>
              <span className="text-xs text-gray-600">{s.sub}</span>
              <span className="sr-only">{done ? ' (completed)' : ''}</span>
              {i < steps.length - 1 && <span className="sr-only">, then</span>}
            </li>
          )
        })}
      </ol>

      {step === 'income' && (
        <IncomeStep
          income={income}
          saving={savingIncome}
          onSave={async (input) => {
            const error = await onSaveIncome(input)
            if (!error) next()
            return error
          }}
          onSkip={next}
        />
      )}
      {step !== 'income' && (
        <div className="grid gap-5">
          <h3 className="text-lg font-medium text-gray-900">
            {step === 'wallets'
              ? 'Create First Wallet'
              : step === 'recipients'
                ? 'Create First Recipient/Beneficiary'
                : 'Create First Split Rule'}
          </h3>
          <p className="text-sm text-gray-700">
            {steps[index]?.done(onboarding)
              ? 'Done. You can add more from the page below any time.'
              : step === 'wallets'
                ? 'Wallets are savings pockets your salary is split into. Create one from the Destination page.'
                : step === 'recipients'
                  ? 'Beneficiaries are people or accounts you send part of your salary to. Add one from the Destination page.'
                  : 'Rules decide how much goes where on every payday. Create one from the Split Rules page.'}
          </p>
          <Link
            to={step === 'rules' ? paths.splitRules : paths.destinations}
            className={buttonClasses({ variant: 'outline', size: 'lg' })}
            onClick={onClose}
          >
            {step === 'wallets'
              ? 'Go to wallets'
              : step === 'recipients'
                ? 'Go to beneficiaries'
                : 'Go to split rules'}
          </Link>
          <div className="grid grid-cols-2 gap-3 border-t border-gray-200 pt-5">
            <Button variant="secondary" size="lg" onClick={back}>
              Go Back
            </Button>
            <Button size="lg" onClick={next}>
              {index === steps.length - 1 ? 'Finish for now' : 'Next'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function IncomeStep({
  income,
  saving,
  onSave,
  onSkip,
}: {
  income: Income | null
  saving: boolean
  onSave: (input: {
    employerName: string
    monthlyAmount: Kobo
    paydayDay: number
  }) => Promise<ApiError | null>
  onSkip: () => void
}) {
  const form = useForm<IncomeForm>({
    resolver: zodResolver(incomeSchema),
    defaultValues: {
      employerName: income?.employerName ?? '',
      monthlyAmount: toNairaInputValue(income?.monthlyAmount),
      paydayDay: income ? String(income.paydayDay) : '28',
    },
  })
  const { control, register, handleSubmit, setError, formState } = form

  async function submit(values: IncomeForm) {
    const monthlyAmount = parseNaira(values.monthlyAmount)
    if (monthlyAmount === null) return
    const error = await onSave({
      employerName: values.employerName,
      monthlyAmount,
      paydayDay: Number(values.paydayDay),
    })
    if (
      error &&
      !applyFieldErrors(error, setError, ['employerName', 'monthlyAmount', 'paydayDay'])
    ) {
      setError('employerName', { type: 'server', message: error.message })
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-5">
      <h3 className="text-lg font-medium text-gray-900">Salary Income Source</h3>
      <Input
        label="Employer"
        placeholder="Talent Nation"
        autoComplete="organization"
        error={formState.errors.employerName?.message}
        {...register('employerName')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Controller
          control={control}
          name="monthlyAmount"
          render={({ field }) => (
            <MoneyInput
              label="Monthly Salary Amount"
              placeholder="850,000"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              error={formState.errors.monthlyAmount?.message}
            />
          )}
        />
        <Select
          label="Expected Payday Day of Month"
          options={Array.from({ length: 31 }, (_, i) => ({
            value: String(i + 1),
            label: ordinal(i + 1),
          }))}
          hint="31 falls on the last day of shorter months."
          error={formState.errors.paydayDay?.message}
          {...register('paydayDay')}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-gray-200 pt-5">
        <Button variant="secondary" size="lg" onClick={onSkip} disabled={saving}>
          Skip
        </Button>
        <Button type="submit" size="lg" loading={saving}>
          Next
        </Button>
      </div>
    </form>
  )
}
