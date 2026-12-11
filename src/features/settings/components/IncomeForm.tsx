import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import type { ApiError } from '@/api/errors'
import type { Income } from '@/api/setup'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Button, Card, CardHeader, Input, MoneyInput, Select, useToast } from '@/components/ui'
import { ordinal } from '@/lib/format'
import { applyFieldErrors } from '@/lib/formErrors'
import { toNairaInputValue } from '@/lib/money'
import { saveIncome, selectIncomeMutation, selectIncomeOverAllocated } from '../settingsSlice'
import { incomeFromForm, incomeSchema, type IncomeForm as Values } from '../settingsSchemas'

export interface IncomeFormProps {
  income: Income | null
}

const paydayOptions = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: i + 1 === 31 ? '31st (last day of shorter months)' : ordinal(i + 1),
}))

function toValues(income: Income | null): Values {
  return {
    employerName: income?.employerName ?? '',
    monthlyAmount: income ? toNairaInputValue(income.monthlyAmount) : '',
    paydayDay: income ? String(income.paydayDay) : '28',
  }
}

/**
 * Settings frame, "Salary Income Source" (PUT /setup/income). The salary is the base of the
 * planned split, so a change is flagged, and the summary is checked afterwards for
 * over-allocation.
 */
export function IncomeForm({ income }: IncomeFormProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectIncomeMutation)
  const overAllocated = useAppSelector(selectIncomeOverAllocated)
  const { register, control, handleSubmit, formState, setError, reset } = useForm<Values>({
    resolver: zodResolver(incomeSchema),
    defaultValues: toValues(income),
  })

  useEffect(() => {
    reset(toValues(income))
  }, [income, reset])

  const salaryDirty = Boolean(formState.dirtyFields.monthlyAmount)

  async function submit(values: Values) {
    const result = await dispatch(saveIncome(incomeFromForm(values)))
    if (saveIncome.fulfilled.match(result)) {
      if (result.payload.overAllocated) {
        toast({
          title: 'Salary saved. Your split rules now exceed it.',
          description: 'Open Split Rules to adjust the rules that no longer fit.',
          variant: 'error',
          duration: 12_000,
        })
      } else {
        toast({ title: 'Salary details saved', variant: 'success' })
      }
      return
    }
    const error = result.payload as ApiError | undefined
    if (
      error &&
      !applyFieldErrors(error, setError, ['employerName', 'monthlyAmount', 'paydayDay'])
    ) {
      setError('root', { type: 'server', message: error.message })
    }
  }

  return (
    <Card>
      <CardHeader
        title="Salary income source"
        description="Your expected salary is the base for the planned split on the Split Rules page."
      />
      <form onSubmit={handleSubmit(submit)} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
        <Input
          label="Employer"
          autoComplete="organization"
          placeholder="Company name"
          error={formState.errors.employerName?.message}
          {...register('employerName')}
        />
        <Controller
          control={control}
          name="monthlyAmount"
          render={({ field }) => (
            <MoneyInput
              label="Monthly salary amount"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              hint={
                salaryDirty
                  ? 'Changing your salary changes your planned split. Rules that no longer fit will be flagged.'
                  : 'Before deductions, in naira.'
              }
              error={formState.errors.monthlyAmount?.message}
            />
          )}
        />
        <Select
          label="Expected payday"
          options={paydayOptions}
          hint="Day of the month. Choosing 31 means the last day in shorter months."
          error={formState.errors.paydayDay?.message}
          {...register('paydayDay')}
        />
        {formState.errors.root && (
          <p role="alert" className="text-sm text-danger-700 sm:col-span-2">
            {formState.errors.root.message}
          </p>
        )}
        {overAllocated && (
          <div
            role="status"
            className="rounded-lg border border-warning-500/40 bg-warning-50 p-4 text-sm text-gray-900 sm:col-span-2"
          >
            <p className="font-medium">Your split rules now plan more than your salary.</p>
            <p className="mt-1 text-gray-700">
              Some rules will be skipped when your salary arrives until you reduce them.{' '}
              <Link
                to={paths.splitRules}
                className="focus-ring rounded font-medium text-primary underline"
              >
                Review your split rules
              </Link>
            </p>
          </div>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" loading={mutation.status === 'loading'}>
            Save salary details
          </Button>
        </div>
      </form>
    </Card>
  )
}
