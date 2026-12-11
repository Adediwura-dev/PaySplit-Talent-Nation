import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { ApiError } from '@/api/errors'
import type { CreateWalletInput, Wallet } from '@/api/wallets'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { CheckIcon, Checkbox, Input, MoneyInput, Select } from '@/components/ui'
import {
  fetchAccentColors,
  fetchCategories,
  selectAccentColors,
  selectCategories,
} from '@/features/reference/referenceSlice'
import { applyFieldErrors } from '@/lib/formErrors'
import { parseNaira, toNairaInputValue } from '@/lib/money'
import { ACCENT_COLORS, walletSchema, type WalletFormValues } from '../walletSchemas'

export interface WalletFormProps {
  /** Form element id so a footer button outside the form can submit it. */
  id: string
  initial?: Wallet | null
  /** Resolves with the server error (mapped onto fields where possible) or null on success. */
  onSubmit: (input: CreateWalletInput) => Promise<ApiError | null>
}

/** Fallback swatches (docs/api-samples/wallets.accent-colors.json) while the lookup loads. */
const defaultHex: Record<(typeof ACCENT_COLORS)[number], string> = {
  green: '#22A447',
  orange: '#F5582A',
  purple: '#8B3DF5',
  blue: '#4BA3F2',
  red: '#E5484D',
  yellow: '#F5B82A',
  teal: '#14B8A6',
  pink: '#EC4899',
}

/**
 * Wallet Name / Select Category / Budget Target Amount / Accent Color / No Targeted Amount
 * (docs/design/onboarding-modal step 2).
 */
export function WalletForm({ id, initial, onSubmit }: WalletFormProps) {
  const dispatch = useAppDispatch()
  const categories = useAppSelector(selectCategories)
  const accents = useAppSelector(selectAccentColors)
  const legendId = useId()

  useEffect(() => {
    void dispatch(fetchCategories())
    void dispatch(fetchAccentColors())
  }, [dispatch])

  const { control, register, handleSubmit, setError, formState } = useForm<WalletFormValues>({
    resolver: zodResolver(walletSchema),
    defaultValues: {
      name: initial?.name ?? '',
      categoryId: initial?.category.id ?? '',
      accentColor: initial?.accentColor ?? 'green',
      noTarget: initial ? initial.targetAmount === null : false,
      targetAmount: toNairaInputValue(initial?.targetAmount ?? null),
    },
  })
  const noTarget = useWatch({ control, name: 'noTarget' })

  async function submit(values: WalletFormValues) {
    const error = await onSubmit({
      name: values.name,
      categoryId: values.categoryId,
      accentColor: values.accentColor,
      targetAmount: values.noTarget ? null : parseNaira(values.targetAmount),
    })
    if (!error) return
    if (error.code === 'WALLET_NAME_TAKEN') {
      setError('name', { type: 'server', message: 'You already have a wallet with this name' })
    } else if (error.code === 'INVALID_CATEGORY') {
      setError('categoryId', { type: 'server', message: 'Pick a category from the list' })
    } else if (
      !applyFieldErrors(error, setError, ['name', 'categoryId', 'accentColor', 'targetAmount'])
    ) {
      setError('root', { type: 'server', message: error.message })
    }
  }

  const colourOptions = accents.data ?? ACCENT_COLORS.map((key) => ({ key, hex: defaultHex[key] }))
  const categoriesError =
    formState.errors.categoryId?.message ??
    (categories.status === 'failed' ? "Couldn't load categories. Close and try again." : undefined)

  return (
    <form id={id} onSubmit={handleSubmit(submit)} noValidate className="grid gap-5">
      {formState.errors.root && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {formState.errors.root.message}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Wallet Name"
          placeholder="e.g Children school fees"
          maxLength={60}
          error={formState.errors.name?.message}
          {...register('name')}
        />
        <Select
          label="Select Category"
          placeholder={categories.status === 'loading' ? 'Loading…' : 'Choose a category'}
          options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
          error={categoriesError}
          {...register('categoryId')}
        />
        <div className="grid gap-3">
          <Controller
            control={control}
            name="targetAmount"
            render={({ field }) => (
              <MoneyInput
                label="Budget Target Amount"
                placeholder="e.g 1,500,000"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
                disabled={noTarget}
                error={formState.errors.targetAmount?.message}
              />
            )}
          />
          <Checkbox label="No Targeted Amount" {...register('noTarget')} />
        </div>
        <fieldset aria-labelledby={legendId}>
          <legend id={legendId} className="mb-2 text-sm font-medium text-gray-900">
            Accent Color
          </legend>
          <div className="flex flex-wrap gap-2">
            {colourOptions.map((c) => (
              <label key={c.key} className="relative cursor-pointer">
                <input
                  type="radio"
                  value={c.key}
                  className="peer sr-only"
                  {...register('accentColor')}
                />
                <span
                  className="flex size-11 items-center justify-center rounded-full border-2 border-transparent text-white peer-checked:border-gray-900 peer-checked:[&>svg]:opacity-100 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
                  style={{ background: c.hex }}
                  aria-hidden="true"
                >
                  <CheckIcon size={18} strokeWidth={3} className="opacity-0" />
                </span>
                <span className="sr-only">{c.key}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </form>
  )
}
