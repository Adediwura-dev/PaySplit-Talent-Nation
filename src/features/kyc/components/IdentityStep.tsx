import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { InternationalDocumentType, KycStatusResponse, NigeriaIdMethod } from '@/api/kyc'
import type { ApiError } from '@/api/errors'
import type { Country } from '@/api/types'
import { Badge, Button, FileDropzone, Input } from '@/components/ui'
import { cx } from '@/lib/cx'
import { validateImageFile } from '@/lib/files'
import { applyFieldErrors } from '@/lib/formErrors'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { nigeriaIdentitySchema, type NigeriaIdentityForm } from '../kycSchemas'

type Region = 'nigeria' | 'international'

export interface IdentityStepProps {
  country: Country | undefined
  status: KycStatusResponse | null
  submitting: boolean
  onVerifyNigeria: (input: {
    method: NigeriaIdMethod
    idNumber: string
  }) => Promise<ApiError | null>
  onVerifyInternational: (input: {
    documentType: InternationalDocumentType
    front: File
    back?: File | undefined
  }) => Promise<ApiError | null>
  onContinue: () => void
}

const nigeriaMethods: Array<{ value: NigeriaIdMethod; label: string; short: string }> = [
  { value: 'bvn', label: 'Bank Verification Number (BVN)', short: 'BVN' },
  { value: 'nin', label: 'National ID (NIN)', short: 'NIN' },
]
const documentTypes: Array<{ value: InternationalDocumentType; label: string; hasBack: boolean }> =
  [
    { value: 'passport', label: 'Passport', hasBack: false },
    { value: 'drivers_license', label: "Driver's License", hasBack: true },
  ]

export function IdentityStep({
  country,
  status,
  submitting,
  onVerifyNigeria,
  onVerifyInternational,
  onContinue,
}: IdentityStepProps) {
  const identity = status?.steps.identity
  const allowed = country?.methods ?? []
  const nigeriaAllowed = allowed.some((m) => m === 'bvn' || m === 'nin')
  const internationalAllowed = allowed.some((m) => m === 'passport' || m === 'drivers_license')
  const defaultRegion: Region =
    identity?.region ??
    (country?.region === 'nigeria' && nigeriaAllowed ? 'nigeria' : 'international')
  const [region, setRegion] = useState<Region>(defaultRegion)

  if (identity?.status === 'passed') {
    return (
      <div className="grid gap-6">
        <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-gray-900">
              {identity.method?.toUpperCase().replace('_', ' ')} {identity.maskedIdNumber ?? ''}
            </p>
            <p className="text-xs text-gray-700">Identity verified</p>
          </div>
          <Badge variant="success" dot>
            Verified
          </Badge>
        </div>
        <Button size="lg" fullWidth onClick={onContinue}>
          Continue to liveness
        </Button>
      </div>
    )
  }

  const attemptsLeft = identity?.attemptsRemaining
  const locked = attemptsLeft !== undefined && attemptsLeft <= 0

  return (
    <div className="grid gap-6">
      <fieldset>
        <legend className="sr-only">Verification region</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <RegionCard
            label="Nigeria Identity"
            sub="BVN + NIN"
            checked={region === 'nigeria'}
            disabled={!nigeriaAllowed}
            onChange={() => setRegion('nigeria')}
          />
          <RegionCard
            label="International ID"
            sub="Passport / Driver's License"
            checked={region === 'international'}
            disabled={!internationalAllowed}
            onChange={() => setRegion('international')}
          />
        </div>
        {country && (!nigeriaAllowed || !internationalAllowed) && (
          <p className="mt-2 text-xs text-gray-700">
            Based on your country ({country.name}),{' '}
            {nigeriaAllowed ? 'BVN or NIN' : 'a passport or driver’s license'} is accepted.
          </p>
        )}
      </fieldset>

      {identity?.status === 'failed' && identity.failureReason && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          Last attempt failed: {identity.failureReason}
          {attemptsLeft !== undefined &&
            ` (${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left today)`}
        </p>
      )}
      {locked && (
        <p role="alert" className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700">
          You have used all verification attempts for today.
          {identity?.retryAvailableAt &&
            ` Try again after ${new Date(identity.retryAvailableAt).toLocaleString()}.`}
        </p>
      )}

      {region === 'nigeria' ? (
        <NigeriaForm
          allowed={allowed.filter((m): m is NigeriaIdMethod => m === 'bvn' || m === 'nin')}
          submitting={submitting}
          disabled={locked}
          onSubmit={onVerifyNigeria}
        />
      ) : (
        <InternationalForm
          submitting={submitting}
          disabled={locked}
          onSubmit={onVerifyInternational}
        />
      )}
    </div>
  )
}

function RegionCard({
  label,
  sub,
  checked,
  disabled,
  onChange,
}: {
  label: string
  sub: string
  checked: boolean
  disabled: boolean
  onChange: () => void
}) {
  const id = useId()
  return (
    <div
      className={cx(
        'flex items-center justify-between gap-3 rounded-lg border px-4 py-3 transition-colors',
        checked ? 'border-gray-900' : 'border-gray-200',
        disabled && 'opacity-50',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
      )}
    >
      <label
        htmlFor={id}
        className={cx('flex-1', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}
      >
        <span className="block text-sm font-medium text-gray-900">{label}</span>
        <span className="block text-xs text-gray-700">{sub}</span>
      </label>
      <input
        id={id}
        type="radio"
        name="region"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="focus-ring size-5 accent-gray-900"
      />
    </div>
  )
}

function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (v: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-gray-700">
        {label} <span aria-hidden="true">*</span>
      </legend>
      <div className="inline-flex rounded-lg bg-gray-50 p-1">
        {options.map((opt) => (
          <label
            key={opt.value}
            className={cx(
              'touch-target cursor-pointer rounded-md px-3 py-1.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
              value === opt.value
                ? 'bg-gray-200 font-medium text-gray-900'
                : 'text-gray-700 hover:text-gray-900',
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={label}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            />
            {opt.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function NigeriaForm({
  allowed,
  submitting,
  disabled,
  onSubmit,
}: {
  allowed: NigeriaIdMethod[]
  submitting: boolean
  disabled: boolean
  onSubmit: IdentityStepProps['onVerifyNigeria']
}) {
  const options = nigeriaMethods.filter((m) => allowed.length === 0 || allowed.includes(m.value))
  const form = useForm<NigeriaIdentityForm>({
    resolver: zodResolver(nigeriaIdentitySchema),
    defaultValues: { method: options[0]?.value ?? 'bvn', idNumber: '' },
  })
  const { register, handleSubmit, control, setValue, setError, formState } = form
  const method = useWatch({ control, name: 'method' })
  const short = nigeriaMethods.find((m) => m.value === method)?.short ?? 'ID'

  async function submit(values: NigeriaIdentityForm) {
    const error = await onSubmit(values)
    if (error && !applyFieldErrors(error, setError, ['idNumber', 'method'])) {
      setError('idNumber', { type: 'server', message: error.message })
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-4">
      <SegmentedControl
        label="Select Identity Verification Method"
        options={options}
        value={method}
        onChange={(v) => setValue('method', v, { shouldValidate: true })}
      />
      <Input
        label={`${short} number`}
        inputMode="numeric"
        autoComplete="off"
        maxLength={11}
        placeholder="e.g. 22234918239"
        hint={
          method === 'bvn'
            ? 'Dial *565*0# on your registered mobile number to check your BVN. Your identifier is encrypted in transit and never logged.'
            : 'Your 11-digit National Identification Number. It is encrypted in transit and never logged.'
        }
        error={formState.errors.idNumber?.message}
        {...register('idNumber')}
      />
      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={submitting}
        disabled={disabled}
        className="mt-6"
      >
        Verify {short}
      </Button>
    </form>
  )
}

function InternationalForm({
  submitting,
  disabled,
  onSubmit,
}: {
  submitting: boolean
  disabled: boolean
  onSubmit: IdentityStepProps['onVerifyInternational']
}) {
  const [documentType, setDocumentType] = useState<InternationalDocumentType>('passport')
  const [front, setFront] = useState<File | null>(null)
  const [back, setBack] = useState<File | null>(null)
  const [errors, setErrors] = useState<{
    front?: string | undefined
    back?: string | undefined
    form?: string | undefined
  }>({})
  const frontUrl = useObjectUrl(front)
  const backUrl = useObjectUrl(back)
  const hasBack = documentTypes.find((d) => d.value === documentType)?.hasBack ?? false

  function pick(setter: (f: File | null) => void, key: 'front' | 'back') {
    return (file: File | null) => {
      const message = file ? validateImageFile(file) : null
      setErrors((e) => ({ ...e, [key]: message ?? undefined, form: undefined }))
      setter(message ? null : file)
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!front) {
      setErrors((e) => ({ ...e, front: 'Upload the front of your document.' }))
      return
    }
    const error = await onSubmit({
      documentType,
      front,
      back: hasBack ? (back ?? undefined) : undefined,
    })
    if (error) setErrors((e) => ({ ...e, form: error.message }))
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <SegmentedControl
        label="Select Identity Verification Method"
        options={documentTypes}
        value={documentType}
        onChange={(v) => {
          setDocumentType(v)
          setBack(null)
        }}
      />
      <FileDropzone
        label={hasBack ? 'Front of document' : 'Document photo'}
        file={front}
        onFileChange={pick(setFront, 'front')}
        error={errors.front}
        required
        preview={
          frontUrl && (
            <img
              src={frontUrl}
              alt="Preview of the uploaded document"
              className="max-h-48 rounded-md object-contain"
            />
          )
        }
      />
      {hasBack && (
        <FileDropzone
          label="Back of document"
          hint="Optional if the back is blank."
          file={back}
          onFileChange={pick(setBack, 'back')}
          error={errors.back}
          preview={
            backUrl && (
              <img
                src={backUrl}
                alt="Preview of the back of the document"
                className="max-h-48 rounded-md object-contain"
              />
            )
          }
        />
      )}
      {errors.form && (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {errors.form}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={submitting}
        disabled={disabled}
        className="mt-6"
      >
        Submit for verification
      </Button>
    </form>
  )
}
