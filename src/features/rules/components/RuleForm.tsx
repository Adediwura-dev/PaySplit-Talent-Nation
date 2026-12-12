import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router-dom'
import type { ApiError } from '@/api/errors'
import type { CreateSplitRuleInput, SplitRule } from '@/api/splitRules'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import {
  AlertCircleIcon,
  Input,
  MoneyInput,
  Select,
  Skeleton,
  UsersIcon,
  WalletIcon,
} from '@/components/ui'
import { cx } from '@/lib/cx'
import { formatPercent } from '@/lib/format'
import { applyFieldErrors } from '@/lib/formErrors'
import { formatNaira, kobo, subKobo, toNairaInputValue, type Kobo } from '@/lib/money'
import { allocationRoom, planAllocation, previewRun, type SplitRuleInput } from '@/lib/split'
import {
  nextFreePriority,
  ruleSchema,
  ruleValueFromForm,
  type RuleFormValues,
} from '../ruleSchemas'
import {
  fetchRuleDestinations,
  fetchRulesSummary,
  fetchSalaryAccount,
  selectRuleDestinations,
  selectRulesAccount,
  selectRulesSummary,
} from '../rulesSlice'

/** Destination to preselect when the form opens from a wallet or beneficiary page. */
export interface RulePreset {
  destinationType: 'wallet' | 'beneficiary'
  destinationId: string
}

export interface RuleFormProps {
  /** Form element id so a footer button outside the form can submit it. */
  id: string
  initial?: SplitRule | null
  /** Create mode only: the destination chosen before the form opened. */
  preset?: RulePreset | null
  /** Resolves with the server error (mapped onto fields where possible) or null on success. */
  onSubmit: (input: CreateSplitRuleInput) => Promise<ApiError | null>
}

const PRIORITIES = Array.from({ length: 100 }, (_, i) => i + 1)

/**
 * Rule Name / Priority / Destination Type / Select Wallet or Beneficiary / Allocation Method &
 * Value (docs/design/split-rules/create-rule-modal.png and onboarding-modal step 4). Shows a live
 * "allocated / remaining" bar against the expected salary, blocks over-allocation client-side and
 * warns when the rule fits the salary but not today's balance.
 */
export function RuleForm({ id, initial, preset, onSubmit }: RuleFormProps) {
  const dispatch = useAppDispatch()
  const destinations = useAppSelector(selectRuleDestinations)
  const summary = useAppSelector(selectRulesSummary)
  const account = useAppSelector(selectRulesAccount)
  const typeLegendId = useId()
  const methodLegendId = useId()
  const barId = useId()

  useEffect(() => {
    void dispatch(fetchRuleDestinations())
    if (summary.status === 'idle') void dispatch(fetchRulesSummary())
    if (account.status === 'idle') void dispatch(fetchSalaryAccount())
    // Load once per mount; later refreshes come from the mutations themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  const allRules = useMemo(() => destinations.data?.rules ?? [], [destinations.data])
  const others = useMemo(
    () => allRules.filter((r) => r.id !== initial?.id),
    [allRules, initial?.id],
  )
  const usedPriorities = useMemo(() => others.map((r) => r.priority), [others])

  const { control, register, handleSubmit, setError, setValue, formState } =
    useForm<RuleFormValues>({
      resolver: zodResolver(ruleSchema),
      defaultValues: {
        name: initial?.name ?? '',
        priority: initial ? String(initial.priority) : '',
        destinationType: initial?.destinationType ?? preset?.destinationType ?? 'wallet',
        destinationId: initial?.destination.id ?? preset?.destinationId ?? '',
        method: initial?.method ?? 'fixed',
        value: initial
          ? initial.method === 'fixed'
            ? toNairaInputValue(kobo(initial.value))
            : String(initial.value)
          : '',
      },
    })
  const [priority, destinationType, destinationId, method, value] = useWatch({
    control,
    name: ['priority', 'destinationType', 'destinationId', 'method', 'value'],
  })

  // New rules get the lowest free priority once the existing rules are known.
  useEffect(() => {
    if (!initial && priority === '' && destinations.data) {
      setValue('priority', String(nextFreePriority(usedPriorities)))
    }
  }, [initial, priority, destinations.data, usedPriorities, setValue])

  const taken = useMemo(() => {
    const set = new Set<string>()
    for (const r of others) set.add(r.destination.id)
    return set
  }, [others])
  const walletOptions = (destinations.data?.wallets ?? [])
    .filter((w) => !taken.has(w.id))
    .map((w) => ({
      value: w.id,
      label: `${w.name} (current bal: ${formatNaira(w.balance, { showKobo: true })})`,
    }))
  const beneficiaryOptions = (destinations.data?.beneficiaries ?? [])
    .filter((b) => !taken.has(b.id))
    .map((b) => ({ value: b.id, label: `${b.accountName} (${b.bankName})` }))
  const options = destinationType === 'wallet' ? walletOptions : beneficiaryOptions
  const totalOfType =
    destinationType === 'wallet'
      ? (destinations.data?.wallets.length ?? 0)
      : (destinations.data?.beneficiaries.length ?? 0)

  // Live plan against the expected salary, and the "fits the balance?" warning.
  const salary = summary.data?.baselineSalary ?? null
  const candidateValue = ruleValueFromForm({ method, value })
  const candidateValid =
    candidateValue > 0 &&
    ruleSchema.safeParse({
      name: 'x',
      priority: priority || '1',
      destinationType,
      destinationId: destinationId || 'x',
      method,
      value,
    }).success
  const candidate: SplitRuleInput = {
    id: initial?.id ?? '__new__',
    name: 'This rule',
    priority: Number(priority) || 100,
    method,
    value: candidateValue,
    status: initial?.status ?? 'active',
    createdAt: initial?.createdAt ?? '9999-12-31T00:00:00.000Z',
  }
  const room = salary !== null && candidateValid ? allocationRoom(others, candidate, salary) : null
  const plan =
    salary !== null
      ? planAllocation(candidateValid ? [...others, candidate] : others, salary)
      : null
  const overBy: Kobo | null =
    room && !room.fits ? subKobo(room.candidateAmount, room.unallocatedAmount) : null
  const balance = account.data?.balance ?? null
  const balanceWarning = (() => {
    if (balance === null || !candidateValid || candidate.status !== 'active' || overBy) return null
    const preview = previewRun([...others, candidate], balance)
    const line = preview.lines.find((l) => l.rule.id === candidate.id)
    if (!line?.skipped) return null
    let before = balance
    for (const l of preview.lines) {
      if (l.rule.id === candidate.id) break
      if (!l.skipped) before = subKobo(before, l.amount)
    }
    return `Based on your current balance of ${formatNaira(balance)}, this rule would be skipped if you split now: it needs ${formatNaira(line.amount)} but only ${formatNaira(before)} would be left after higher-priority rules. It is still saved and runs when enough money arrives.`
  })()

  async function submit(values: RuleFormValues) {
    if (overBy !== null) {
      setError('value', {
        type: 'manual',
        message: `This rule would exceed your salary by ${formatNaira(overBy)}`,
      })
      return
    }
    const input: CreateSplitRuleInput = {
      name: values.name,
      priority: Number(values.priority),
      destinationType: values.destinationType,
      method: values.method,
      value: ruleValueFromForm(values),
      ...(values.destinationType === 'wallet'
        ? { walletId: values.destinationId }
        : { beneficiaryId: values.destinationId }),
    }
    const error = await onSubmit(input)
    if (!error) return
    if (error.code === 'ALLOCATION_EXCEEDS_SALARY') {
      const unallocated = Number(error.details?.unallocatedAmount)
      const planned = salary !== null ? allocationRoom([], candidate, salary).candidateAmount : null
      setError('value', {
        type: 'server',
        message:
          Number.isFinite(unallocated) && planned !== null
            ? `This rule would exceed your salary by ${formatNaira(kobo(Math.max(0, planned - unallocated)))}`
            : error.message,
      })
    } else if (error.code === 'DESTINATION_HAS_RULE') {
      setError('destinationId', {
        type: 'server',
        message: 'This destination already has a split rule. Edit that rule instead.',
      })
      void dispatch(fetchRuleDestinations())
    } else if (error.code === 'DESTINATION_NOT_FOUND') {
      setError('destinationId', { type: 'server', message: 'Pick a destination from the list.' })
      void dispatch(fetchRuleDestinations())
    } else if (error.code === 'INVALID_RULE_VALUE') {
      setError('value', { type: 'server', message: error.message })
    } else if (!applyFieldErrors(error, setError, ['name', 'priority', 'destinationId', 'value'])) {
      setError('root', { type: 'server', message: error.message })
    }
  }

  const destinationsLoading = destinations.status === 'loading' && !destinations.data
  const destinationError =
    formState.errors.destinationId?.message ??
    (destinations.status === 'failed'
      ? "Couldn't load your destinations. Close and try again."
      : undefined)
  const valueError = formState.errors.value?.message

  return (
    <form id={id} onSubmit={handleSubmit(submit)} noValidate className="grid gap-5">
      {formState.errors.root && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {formState.errors.root.message}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
        <Input
          label="Rule Name"
          required
          placeholder="e.g Payment for gbese"
          maxLength={80}
          error={formState.errors.name?.message}
          {...register('name')}
        />
        <Select
          label="Priority"
          hint="Lower runs first."
          options={PRIORITIES.map((p) => ({
            value: String(p),
            label: usedPriorities.includes(p) ? `${p} (in use)` : String(p),
            disabled: usedPriorities.includes(p),
          }))}
          placeholder={destinationsLoading ? 'Loading…' : undefined}
          error={formState.errors.priority?.message}
          {...register('priority')}
        />
      </div>

      <fieldset aria-labelledby={typeLegendId} className="min-w-0">
        <legend id={typeLegendId} className="mb-2 text-sm font-medium text-gray-700">
          Destination Type{' '}
          <span aria-hidden="true" className="text-danger-700">
            *
          </span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ['wallet', 'Move to Wallet', 'Internal budget, savings account', WalletIcon],
              ['beneficiary', 'Send to Beneficiary', 'External bank payout', UsersIcon],
            ] as const
          ).map(([type, label, sub, Icon]) => (
            <label
              key={type}
              className={cx(
                'flex cursor-pointer items-center gap-3 rounded-xl border p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
                destinationType === type ? 'border-gray-900' : 'border-gray-200',
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-900">
                <Icon size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-gray-900">{label}</span>
                <span className="block truncate text-xs text-gray-700">{sub}</span>
              </span>
              <input
                type="radio"
                value={type}
                className="size-5 shrink-0 accent-gray-900"
                {...register('destinationType', {
                  onChange: () => setValue('destinationId', '', { shouldValidate: false }),
                })}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-2">
        <Select
          label={destinationType === 'wallet' ? 'Select Wallet' : 'Select Beneficiary'}
          required
          placeholder={
            destinationsLoading
              ? 'Loading…'
              : options.length === 0
                ? totalOfType === 0
                  ? `No ${destinationType === 'wallet' ? 'wallets' : 'beneficiaries'} yet`
                  : `All your ${destinationType === 'wallet' ? 'wallets' : 'beneficiaries'} already have a rule`
                : destinationType === 'wallet'
                  ? 'Choose a wallet'
                  : 'Choose a beneficiary'
          }
          options={options}
          disabled={options.length === 0}
          error={destinationError}
          {...register('destinationId')}
        />
        {destinations.data && options.length === 0 && (
          <p className="text-sm text-gray-700">
            {totalOfType === 0 ? (
              <>
                Create one on the{' '}
                <Link
                  to={paths.destinations}
                  className="focus-ring rounded font-medium text-primary underline"
                >
                  Destination page
                </Link>{' '}
                first.
              </>
            ) : (
              'Each wallet or beneficiary can have one rule. Edit that rule instead.'
            )}
          </p>
        )}
      </div>

      <fieldset aria-labelledby={methodLegendId} className="min-w-0">
        <legend id={methodLegendId} className="mb-2 text-sm font-medium text-gray-700">
          Allocation Method &amp; Value{' '}
          <span aria-hidden="true" className="text-danger-700">
            *
          </span>
        </legend>
        <div className="mb-3 inline-flex rounded-full bg-gray-100 p-1 text-sm">
          {(
            [
              ['fixed', 'Fix Amount (₦)'],
              ['percentage', 'Percentage (%)'],
            ] as const
          ).map(([m, label]) => (
            <label
              key={m}
              className={cx(
                'focus-ring touch-target cursor-pointer rounded-full px-4 py-2 has-focus-visible:outline-2',
                method === m ? 'bg-surface font-medium text-gray-900 shadow-xs' : 'text-gray-700',
              )}
            >
              <input
                type="radio"
                value={m}
                className="sr-only"
                {...register('method', { onChange: () => setValue('value', '') })}
              />
              {label}
            </label>
          ))}
        </div>
        {method === 'fixed' ? (
          <Controller
            control={control}
            name="value"
            render={({ field }) => (
              <MoneyInput
                label="Amount"
                placeholder="e.g 30,000"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                error={valueError}
              />
            )}
          />
        ) : (
          <Input
            label="Percentage of your expected salary"
            inputMode="decimal"
            placeholder="e.g 12.5"
            trailing={<span className="text-gray-700">%</span>}
            error={valueError}
            {...register('value')}
          />
        )}
      </fieldset>

      {plan && salary !== null && (
        <div className="grid gap-2 rounded-xl bg-brand-50 p-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span id={barId} className="font-medium text-gray-900">
              Planned split (based on your expected salary)
            </span>
            <span className="text-gray-700 tabular-nums">
              {formatNaira(plan.totalAllocated)} allocated · {formatNaira(plan.remainder)} remaining
            </span>
          </div>
          <div
            role="progressbar"
            aria-labelledby={barId}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round(plan.allocatedPercent))}
            aria-valuetext={`${formatPercent(plan.allocatedPercent)} of ${formatNaira(salary)} allocated`}
            className="h-3 w-full overflow-hidden rounded-full bg-gray-200"
          >
            <div
              className={cx('h-full rounded-full', overBy ? 'bg-danger-500' : 'bg-primary')}
              style={{ width: `${Math.min(100, plan.allocatedPercent)}%` }}
            />
          </div>
          {overBy !== null && (
            <p role="alert" className="flex items-start gap-2 text-danger-700">
              <AlertCircleIcon size={18} className="mt-0.5 shrink-0" />
              This rule would exceed your salary by {formatNaira(overBy)}
            </p>
          )}
        </div>
      )}
      {!plan && summary.status === 'loading' && <Skeleton className="h-12" />}
      {balanceWarning && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700"
        >
          <AlertCircleIcon size={18} className="mt-0.5 shrink-0" />
          <span>{balanceWarning}</span>
        </p>
      )}
    </form>
  )
}
