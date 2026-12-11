import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { ApiError } from '@/api/errors'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, CheckIcon, Modal, useToast } from '@/components/ui'
import { changePassword, selectAuth } from '@/features/auth/authSlice'
import { PasswordInput } from '@/features/auth/components/PasswordInput'
import { cx } from '@/lib/cx'
import { applyFieldErrors } from '@/lib/formErrors'
import {
  changePasswordSchema,
  passwordRequirements,
  type ChangePasswordForm,
} from '../settingsSchemas'

export interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
  /** Called after a successful change (the profile's "last updated" is refetched by the page). */
  onChanged?: () => void
}

const FORM_ID = 'change-password-form'
const empty: ChangePasswordForm = { currentPassword: '', newPassword: '', confirmPassword: '' }

/**
 * Designed without Figma (settings frame only shows the "Change password" button). Same rules
 * as signup, with a live checklist. On success the API returns a fresh token, which the auth
 * slice stores; other sessions are signed out by the server.
 */
export function ChangePasswordModal({ open, onClose, onChanged }: ChangePasswordModalProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const auth = useAppSelector(selectAuth)
  const { register, handleSubmit, formState, setError, reset, control } =
    useForm<ChangePasswordForm>({
      resolver: zodResolver(changePasswordSchema),
      defaultValues: empty,
      mode: 'onChange',
    })
  const newPassword = useWatch({ control, name: 'newPassword' })
  const requirements = passwordRequirements(newPassword)
  const submitting = formState.isSubmitting

  // Password fields never survive closing the modal.
  useEffect(() => {
    if (!open) reset(empty)
  }, [open, reset])

  async function submit(values: ChangePasswordForm) {
    const result = await dispatch(changePassword(values))
    if (changePassword.fulfilled.match(result)) {
      reset(empty)
      toast({
        title: 'Password changed',
        description: 'Other devices have been signed out. You stay signed in here.',
        variant: 'success',
      })
      onChanged?.()
      onClose()
      return
    }
    const error = result.payload as ApiError | undefined
    if (!error) return
    if (error.code === 'INVALID_CURRENT_PASSWORD') {
      setError('currentPassword', {
        type: 'server',
        message: 'Your current password is incorrect.',
      })
    } else if (error.code === 'PASSWORD_UNCHANGED') {
      setError('newPassword', {
        type: 'server',
        message: 'Choose a password different from your current one.',
      })
    } else if (error.status === 429) {
      setError('root', {
        type: 'server',
        message: 'Too many attempts. Wait a minute and try again.',
      })
    } else if (
      !applyFieldErrors(error, setError, ['currentPassword', 'newPassword', 'confirmPassword'])
    ) {
      setError('root', { type: 'server', message: error.message })
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      title="Change password"
      description="Use at least 8 characters with a mix of letters, numbers and symbols."
      size="sm"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} loading={submitting}>
            Update password
          </Button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit(submit)} noValidate className="grid gap-5">
        {/* Hidden username lets password managers pair the new password with the account. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={auth.user?.email ?? ''}
          readOnly
          hidden
        />
        <PasswordInput
          label="Current password"
          autoComplete="current-password"
          error={formState.errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          aria-describedby="password-requirements"
          error={formState.errors.newPassword?.message}
          {...register('newPassword')}
        />
        <ul
          id="password-requirements"
          aria-label="Password requirements"
          className="grid gap-1 text-sm"
        >
          {requirements.map((r) => (
            <li
              key={r.label}
              className={cx(
                'flex items-center gap-2',
                r.met ? 'text-success-700' : 'text-gray-600',
              )}
            >
              <span
                aria-hidden="true"
                className={cx(
                  'flex size-4 items-center justify-center rounded-full border',
                  r.met ? 'border-success-700 bg-success-700 text-white' : 'border-gray-300',
                )}
              >
                {r.met && <CheckIcon size={10} />}
              </span>
              {r.label}
              <span className="sr-only">{r.met ? ' (met)' : ' (not met)'}</span>
            </li>
          ))}
        </ul>
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          error={formState.errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        {formState.errors.root && (
          <p role="alert" className="text-sm text-danger-700">
            {formState.errors.root.message}
          </p>
        )}
      </form>
    </Modal>
  )
}
