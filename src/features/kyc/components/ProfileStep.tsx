import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { KycStatusResponse } from '@/api/kyc'
import type { Country } from '@/api/types'
import { Button, Input, Select } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import type { ApiError } from '@/api/errors'
import { localPhone, profileSchema, type ProfileForm } from '../kycSchemas'

export interface ProfileStepProps {
  countries: Country[]
  status: KycStatusResponse | null
  submitting: boolean
  onSubmit: (values: ProfileForm) => Promise<ApiError | null>
}

export function ProfileStep({ countries, status, submitting, onSubmit }: ProfileStepProps) {
  const saved = status?.steps.profile
  const defaultCountry = saved?.countryCode ?? countries.find((c) => c.code === 'NG')?.code ?? ''
  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      countryCode: defaultCountry,
      phoneNumber: localPhone(
        saved?.phoneNumber ?? null,
        countries.find((c) => c.code === saved?.countryCode)?.dialCode,
      ),
    },
  })
  const { register, handleSubmit, control, setError, formState } = form
  const selectedCode = useWatch({ control, name: 'countryCode' })
  const country = countries.find((c) => c.code === selectedCode)

  async function submit(values: ProfileForm) {
    const error = await onSubmit(values)
    if (error && !applyFieldErrors(error, setError, ['countryCode', 'phoneNumber'])) {
      setError('phoneNumber', { type: 'server', message: error.message })
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-6">
      <Select
        label="Country"
        placeholder="Select your country"
        options={countries.map((c) => ({ value: c.code, label: c.name }))}
        error={formState.errors.countryCode?.message}
        {...register('countryCode')}
      />
      <Input
        label="Mobile Phone Number"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="803 456 7890"
        leading={
          <span className="text-gray-800" aria-hidden="true">
            {country?.dialCode ?? '+'}
          </span>
        }
        hint={country ? `Enter the number without the ${country.dialCode} prefix.` : undefined}
        error={formState.errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />
      <Button type="submit" size="lg" fullWidth loading={submitting} className="mt-6">
        Continue
      </Button>
    </form>
  )
}
