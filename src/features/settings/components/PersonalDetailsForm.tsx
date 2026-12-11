import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { ApiError } from '@/api/errors'
import type { Profile } from '@/api/users'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, Card, CardHeader, Input, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import { selectPersonalMutation, updatePersonalDetails } from '../settingsSlice'
import {
  changedFields,
  personalDetailsSchema,
  type PersonalDetailsForm as Values,
} from '../settingsSchemas'

export interface PersonalDetailsFormProps {
  profile: Profile
}

function toValues(profile: Profile): Values {
  return {
    firstName: profile.user.firstName,
    lastName: profile.user.lastName,
    phoneNumber: profile.user.phoneNumber ?? '',
  }
}

/** Settings frame, "Personal details". Only changed fields go in the PATCH; names lock after KYC. */
export function PersonalDetailsForm({ profile }: PersonalDetailsFormProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectPersonalMutation)
  const { register, handleSubmit, formState, setError, reset } = useForm<Values>({
    resolver: zodResolver(personalDetailsSchema),
    defaultValues: toValues(profile),
  })

  // Keep the saved values as the diff base when the profile is refetched.
  useEffect(() => {
    reset(toValues(profile))
  }, [profile, reset])

  const locked = profile.namesLocked

  async function submit(values: Values) {
    const saved = toValues(profile)
    const diff = changedFields(saved, { ...values, phoneNumber: values.phoneNumber.trim() })
    if (Object.keys(diff).length === 0) {
      toast({
        title: 'Nothing to save',
        description: 'You have not changed anything.',
        variant: 'info',
      })
      return
    }
    const result = await dispatch(updatePersonalDetails(diff))
    if (updatePersonalDetails.fulfilled.match(result)) {
      toast({ title: 'Details saved', variant: 'success' })
      return
    }
    const error = result.payload as ApiError | undefined
    if (!error) return
    if (error.code === 'NAME_LOCKED') {
      const message =
        'Your name is verified against your ID and can no longer be changed. Contact support if it is wrong.'
      setError('firstName', { type: 'server', message })
      if ('lastName' in diff) setError('lastName', { type: 'server', message })
    } else if (error.code === 'INVALID_PHONE') {
      setError('phoneNumber', {
        type: 'server',
        message: 'Enter a valid phone number in international format, e.g. +234 803 456 7890.',
      })
    } else if (!applyFieldErrors(error, setError, ['firstName', 'lastName', 'phoneNumber'])) {
      setError('root', { type: 'server', message: error.message })
    }
  }

  return (
    <Card>
      <CardHeader
        title="Personal details"
        description={
          locked
            ? 'Your name is verified against your ID, so it is locked. Contact support if it is wrong.'
            : 'Your name as it should appear on your account.'
        }
      />
      <form onSubmit={handleSubmit(submit)} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
        <Input
          label="First name"
          autoComplete="given-name"
          readOnly={locked}
          error={formState.errors.firstName?.message}
          {...register('firstName')}
        />
        <Input
          label="Last name"
          autoComplete="family-name"
          readOnly={locked}
          error={formState.errors.lastName?.message}
          {...register('lastName')}
        />
        <Input
          label="Email address"
          type="email"
          value={profile.user.email}
          readOnly
          hint="Your email is your sign-in and cannot be changed here."
        />
        <Input
          label="Phone number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+234 803 456 7890"
          hint="International format, or a local number for your KYC country."
          error={formState.errors.phoneNumber?.message}
          {...register('phoneNumber')}
        />
        {formState.errors.root && (
          <p role="alert" className="text-sm text-danger-700 sm:col-span-2">
            {formState.errors.root.message}
          </p>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" loading={mutation.status === 'loading'}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  )
}
