import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { ApiError } from '@/api/errors'
import type { Income } from '@/api/setup'
import type { Onboarding } from '@/api/types'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, CheckIcon, Input, Modal, MoneyInput, Select } from '@/components/ui'
import { cx } from '@/lib/cx'
import { ordinal } from '@/lib/format'
import { applyFieldErrors } from '@/lib/formErrors'
import { parseNaira, toNairaInputValue, type Kobo } from '@/lib/money'

import { AddBeneficiaryForm } from '@/features/beneficiaries/components/BeneficiaryForm'
import {
  createBeneficiary,
  selectBeneficiaryMutation,
} from '@/features/beneficiaries/beneficiariesSlice'
import { RuleForm } from '@/features/rules/components/RuleForm'
import { createRule, selectRuleMutation } from '@/features/rules/rulesSlice'
import { WalletForm } from '@/features/wallets/components/WalletForm'
import { createWallet, selectWalletMutation } from '@/features/wallets/walletsSlice'
import { firstIncompleteStep, steps, type SetupStep } from '../setupSteps'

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
 * "Configure your Salary Partitions" (docs/design/onboarding-modal). Steps 1–3 save income, the
 * first wallet, the first beneficiary and the first split rule in place.
 */
export function SetupModal({
  open,
  onClose,
  onboarding,
  income,
  savingIncome,
  onSaveIncome,
}: SetupModalProps) {
  const dispatch = useAppDispatch()
  const walletMutation = useAppSelector(selectWalletMutation)
  const beneficiaryMutation = useAppSelector(selectBeneficiaryMutation)
  const walletFormId = useId()
  const beneficiaryFormId = useId()
  const ruleFormId = useId()
  const ruleMutation = useAppSelector(selectRuleMutation)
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
                    : 'border-gray-200 text-gray-700',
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
              <span className="text-xs text-gray-700">{s.sub}</span>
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
      {step === 'wallets' && (
        <FormStep
          title="Create First Wallet"
          done={steps[index]?.done(onboarding) ?? false}
          doneText="Done. You can add more wallets from the Destination page any time."
          formId={walletFormId}
          saving={walletMutation.status === 'loading'}
          onBack={back}
          onNext={next}
        >
          <WalletForm
            id={walletFormId}
            onSubmit={async (input) => {
              const result = await dispatch(createWallet(input))
              if (createWallet.fulfilled.match(result)) {
                next()
                return null
              }
              return result.payload ?? null
            }}
          />
        </FormStep>
      )}
      {step === 'recipients' && (
        <FormStep
          title="Create First Recipient/Beneficiary"
          done={steps[index]?.done(onboarding) ?? false}
          doneText="Done. You can add more beneficiaries from the Destination page any time."
          formId={beneficiaryFormId}
          saving={beneficiaryMutation.status === 'loading'}
          onBack={back}
          onNext={next}
        >
          <AddBeneficiaryForm
            id={beneficiaryFormId}
            onSubmit={async (input) => {
              const result = await dispatch(createBeneficiary(input))
              if (createBeneficiary.fulfilled.match(result)) {
                next()
                return null
              }
              return result.payload ?? null
            }}
          />
        </FormStep>
      )}
      {step === 'rules' && (
        <FormStep
          title="Create First Split Rule"
          done={steps[index]?.done(onboarding) ?? false}
          doneText="Done. You can add more rules from the Split Rules page any time."
          formId={ruleFormId}
          saving={ruleMutation.status === 'loading'}
          onBack={back}
          onNext={next}
          nextLabel="Complete Setup & Launch Dashboard"
        >
          <RuleForm
            id={ruleFormId}
            onSubmit={async (input) => {
              const result = await dispatch(createRule(input))
              if (createRule.fulfilled.match(result)) {
                next()
                return null
              }
              return result.payload ?? null
            }}
          />
        </FormStep>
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

interface FormStepProps {
  title: string
  done: boolean
  doneText: string
  formId: string
  saving: boolean
  onBack: () => void
  onNext: () => void
  /** Label of the submit / next button (the last step says "Complete Setup & Launch Dashboard"). */
  nextLabel?: string
  children: ReactNode
}

/** Steps 2–3: the feature form in the body, "Go Back" / "Next" in the footer (Next submits the form). */
function FormStep({
  title,
  done,
  doneText,
  formId,
  saving,
  onBack,
  onNext,
  nextLabel = 'Next',
  children,
}: FormStepProps) {
  return (
    <div className="grid gap-5">
      <h3 className="text-lg font-medium text-gray-900">{title}</h3>
      {done ? <p className="text-sm text-gray-700">{doneText}</p> : children}
      <div className="grid grid-cols-2 gap-3 border-t border-gray-200 pt-5">
        <Button variant="secondary" size="lg" onClick={onBack} disabled={saving}>
          Go Back
        </Button>
        {done ? (
          <Button size="lg" onClick={onNext}>
            {nextLabel}
          </Button>
        ) : (
          <Button size="lg" type="submit" form={formId} loading={saving}>
            {nextLabel}
          </Button>
        )}
      </div>
    </div>
  )
}
