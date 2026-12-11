import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type {
  BeneficiaryDetail,
  CreateBeneficiaryInput,
  UpdateBeneficiaryInput,
} from '@/api/beneficiaries'
import type { ApiError } from '@/api/errors'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { CheckCircleIcon, Input, Select, Spinner } from '@/components/ui'
import {
  fetchBanks,
  fetchCategories,
  selectBanks,
  selectCategories,
} from '@/features/reference/referenceSlice'
import { applyFieldErrors } from '@/lib/formErrors'
import { clearResolve, resolveAccount, resolveKey, selectResolve } from '../beneficiariesSlice'
import {
  addBeneficiarySchema,
  editBeneficiarySchema,
  type AddBeneficiaryValues,
  type EditBeneficiaryValues,
} from '../beneficiarySchemas'

const ACCOUNT_RE = /^\d{10}$/

export interface AddBeneficiaryFormProps {
  id: string
  onSubmit: (input: CreateBeneficiaryInput) => Promise<ApiError | null>
}

/**
 * Bank Name / Account Number (10 digits) with live name lookup / Category / Narration
 * (docs/design/onboarding-modal step 3).
 */
export function AddBeneficiaryForm({ id, onSubmit }: AddBeneficiaryFormProps) {
  const dispatch = useAppDispatch()
  const banks = useAppSelector(selectBanks)
  const categories = useAppSelector(selectCategories)
  const resolve = useAppSelector(selectResolve)

  useEffect(() => {
    void dispatch(fetchBanks())
    void dispatch(fetchCategories())
    return () => {
      dispatch(clearResolve())
    }
  }, [dispatch])

  const { control, register, handleSubmit, setError, formState } = useForm<AddBeneficiaryValues>({
    resolver: zodResolver(addBeneficiarySchema),
    defaultValues: { bankCode: '', accountNumber: '', categoryId: '', narration: '' },
  })
  const bankCode = useWatch({ control, name: 'bankCode' })
  const accountNumber = useWatch({ control, name: 'accountNumber' })

  // Look the name up as soon as the 10th digit is in (contract: "call when the 10th digit is entered").
  const lookupKey =
    bankCode && ACCOUNT_RE.test(accountNumber) ? resolveKey({ bankCode, accountNumber }) : null
  useEffect(() => {
    if (!lookupKey) return
    const [code, number] = lookupKey.split(':')
    if (code && number) void dispatch(resolveAccount({ bankCode: code, accountNumber: number }))
  }, [dispatch, lookupKey])

  const lookup = lookupKey && resolve.key === lookupKey ? resolve : null

  async function submit(values: AddBeneficiaryValues) {
    const error = await onSubmit({
      bankCode: values.bankCode,
      accountNumber: values.accountNumber,
      categoryId: values.categoryId,
      ...(values.narration ? { narration: values.narration } : {}),
    })
    if (!error) return
    switch (error.code) {
      case 'ACCOUNT_NOT_FOUND':
        setError('accountNumber', {
          type: 'server',
          message: "We couldn't find an account with these details. Check the bank and number.",
        })
        return
      case 'UNKNOWN_BANK':
        setError('bankCode', { type: 'server', message: 'Pick a bank from the list' })
        return
      case 'BENEFICIARY_EXISTS':
        setError('accountNumber', {
          type: 'server',
          message: 'This account is already in your beneficiaries',
        })
        return
      case 'INVALID_CATEGORY':
        setError('categoryId', { type: 'server', message: 'Pick a category from the list' })
        return
      case 'BANK_LOOKUP_UNAVAILABLE':
        setError('root', {
          type: 'server',
          message: 'Bank lookup is temporarily unavailable. Try again in a few minutes.',
        })
        return
      default:
        if (
          !applyFieldErrors(error, setError, [
            'bankCode',
            'accountNumber',
            'categoryId',
            'narration',
          ])
        ) {
          setError('root', { type: 'server', message: error.message })
        }
    }
  }

  const banksError =
    formState.errors.bankCode?.message ??
    (banks.status === 'failed' ? "Couldn't load banks. Close and try again." : undefined)

  return (
    <form id={id} onSubmit={handleSubmit(submit)} noValidate className="grid gap-5">
      {formState.errors.root && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {formState.errors.root.message}
        </p>
      )}
      <Select
        label="Bank Name"
        placeholder={banks.status === 'loading' ? 'Loading banks…' : 'e.g Access bank'}
        options={(banks.data ?? []).map((b) => ({ value: b.code, label: b.name }))}
        error={banksError}
        {...register('bankCode')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Input
            label="Account Number (10 Digits)"
            placeholder="e.g 0123456789"
            inputMode="numeric"
            maxLength={10}
            autoComplete="off"
            error={formState.errors.accountNumber?.message}
            {...register('accountNumber', {
              setValueAs: (v: string) => v.replace(/\D/g, '').slice(0, 10),
            })}
          />
          <p className="mt-2 min-h-5 text-sm" aria-live="polite">
            {lookup?.status === 'loading' && (
              <span className="inline-flex items-center gap-2 text-gray-700">
                <Spinner size="sm" label="Looking up account" /> Looking up the account name…
              </span>
            )}
            {lookup?.status === 'succeeded' && lookup.data && (
              <span className="inline-flex items-center gap-1.5 font-medium text-success-700">
                {lookup.data.accountName} <CheckCircleIcon size={16} />
                <span className="sr-only">(account found)</span>
              </span>
            )}
            {lookup?.status === 'failed' && (
              <span className="text-danger-700">
                {lookup.error?.code === 'ACCOUNT_NOT_FOUND'
                  ? "We couldn't find this account. Check the bank and number."
                  : lookup.error?.message}
              </span>
            )}
          </p>
        </div>
        <Select
          label="Select Category"
          placeholder={categories.status === 'loading' ? 'Loading…' : 'Choose a category'}
          options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
          error={formState.errors.categoryId?.message}
          {...register('categoryId')}
        />
      </div>
      <Input
        label="Payment Narration / Reference Note (optional)"
        placeholder="e.g., payment for rent"
        maxLength={100}
        error={formState.errors.narration?.message}
        {...register('narration')}
      />
    </form>
  )
}

export interface EditBeneficiaryFormProps {
  id: string
  beneficiary: BeneficiaryDetail
  onSubmit: (input: UpdateBeneficiaryInput) => Promise<ApiError | null>
}

/** Category / narration / status. The bank account itself cannot change (delete and re-add). */
export function EditBeneficiaryForm({ id, beneficiary, onSubmit }: EditBeneficiaryFormProps) {
  const dispatch = useAppDispatch()
  const categories = useAppSelector(selectCategories)
  useEffect(() => {
    void dispatch(fetchCategories())
  }, [dispatch])

  const { register, handleSubmit, setError, formState } = useForm<EditBeneficiaryValues>({
    resolver: zodResolver(editBeneficiarySchema),
    defaultValues: {
      categoryId: beneficiary.category.id,
      narration: beneficiary.narration ?? '',
      status: beneficiary.status,
    },
  })

  async function submit(values: EditBeneficiaryValues) {
    const error = await onSubmit(values)
    if (!error) return
    if (error.code === 'INVALID_CATEGORY') {
      setError('categoryId', { type: 'server', message: 'Pick a category from the list' })
    } else if (!applyFieldErrors(error, setError, ['categoryId', 'narration', 'status'])) {
      setError('root', { type: 'server', message: error.message })
    }
  }

  return (
    <form id={id} onSubmit={handleSubmit(submit)} noValidate className="grid gap-5">
      {formState.errors.root && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {formState.errors.root.message}
        </p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-gray-50 p-4 text-sm">
        <dt className="text-gray-700">Account</dt>
        <dd className="font-medium text-gray-900">{beneficiary.accountName}</dd>
        <dt className="text-gray-700">Bank</dt>
        <dd className="text-gray-900">
          {beneficiary.bankName} · {beneficiary.maskedAccountNumber}
        </dd>
      </dl>
      <Select
        label="Category"
        options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
        error={formState.errors.categoryId?.message}
        {...register('categoryId')}
      />
      <Input
        label="Payment Narration / Reference Note (optional)"
        maxLength={100}
        error={formState.errors.narration?.message}
        {...register('narration')}
      />
      <Select
        label="Status"
        hint="Paused beneficiaries are skipped by splits."
        options={[
          { value: 'active', label: 'Active' },
          { value: 'paused', label: 'Paused' },
        ]}
        error={formState.errors.status?.message}
        {...register('status')}
      />
    </form>
  )
}
