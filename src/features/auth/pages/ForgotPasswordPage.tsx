import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { normalizeError } from '@/api/errors'
import { paths } from '@/app/routes'
import { Button, CodeInput, Input, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import { usePageMeta } from '@/lib/usePageMeta'
import {
  createPasswordSchema,
  forgotPasswordSchema,
  verifyCodeSchema,
  type CreatePasswordForm,
  type ForgotPasswordForm,
  type VerifyCodeForm,
} from '@/lib/validation'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'
import { ResendCodeButton } from '../components/ResendCodeButton'

type Step = 'email' | 'code' | 'password'

/** Reset flow is stateless on the server side beyond the code, so it stays local to this page. */
export function Component() {
  usePageMeta('Reset your password · PaySplit')
  const navigate = useNavigate()
  const formId = useId()
  const { toast } = useToast()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [cooldown, setCooldown] = useState(60)
  const [resending, setResending] = useState(false)

  const emailForm = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })
  const codeForm = useForm<VerifyCodeForm>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { code: '' },
  })
  const passwordForm = useForm<CreatePasswordForm>({
    resolver: zodResolver(createPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  async function submitEmail(values: ForgotPasswordForm) {
    try {
      const res = await authApi.forgotPassword(values.email)
      setEmail(values.email)
      setCooldown(res.resendAvailableInSeconds ?? 60)
      setStep('code')
    } catch (e) {
      const error = normalizeError(e)
      if (!applyFieldErrors(error, emailForm.setError, ['email'])) {
        toast({ title: "Couldn't send a reset code", description: error.message, variant: 'error' })
      }
    }
  }

  async function handleResend() {
    setResending(true)
    try {
      const res = await authApi.forgotPassword(email)
      setCooldown(res.resendAvailableInSeconds ?? 60)
      toast({
        title: 'Code sent',
        description: `Check ${email} for a new code.`,
        variant: 'success',
      })
    } catch (e) {
      toast({
        title: "Couldn't resend the code",
        description: normalizeError(e).message,
        variant: 'error',
      })
    } finally {
      setResending(false)
    }
  }

  async function submitCode(values: VerifyCodeForm) {
    try {
      await authApi.verifyResetCode(email, values.code)
      setStep('password')
    } catch (e) {
      const error = normalizeError(e)
      if (error.status === 401)
        codeForm.setError('code', {
          type: 'server',
          message: 'That code is invalid or has expired.',
        })
      else
        toast({ title: "Couldn't verify the code", description: error.message, variant: 'error' })
    }
  }

  async function submitPassword(values: CreatePasswordForm) {
    try {
      await authApi.resetPassword(email, values.password)
      toast({
        title: 'Password reset',
        description: 'Sign in with your new password.',
        variant: 'success',
      })
      navigate(paths.signIn, { replace: true })
    } catch (e) {
      const error = normalizeError(e)
      if (error.status === 401) {
        toast({
          title: 'Code not verified',
          description: 'Please enter the code again.',
          variant: 'error',
        })
        setStep('code')
      } else if (!applyFieldErrors(error, passwordForm.setError, ['password', 'confirmPassword'])) {
        toast({
          title: "Couldn't reset your password",
          description: error.message,
          variant: 'error',
        })
      }
    }
  }

  const copy: Record<Step, { title: string; description: string; action: string }> = {
    email: {
      title: 'Reset your password',
      description: 'Enter your email and we’ll send a 6-digit code.',
      action: 'Send code',
    },
    code: {
      title: 'Please check your email',
      description: `We've sent a code to ${email}`,
      action: 'Verify code',
    },
    password: {
      title: 'Choose a new password',
      description: 'Use at least 8 characters with uppercase, lowercase, a number and a symbol.',
      action: 'Reset password',
    },
  }
  const submitting =
    emailForm.formState.isSubmitting ||
    codeForm.formState.isSubmitting ||
    passwordForm.formState.isSubmitting

  return (
    <AuthLayout
      title={copy[step].title}
      description={copy[step].description}
      closeTo={paths.signIn}
      actions={
        <Button type="submit" form={formId} size="lg" fullWidth loading={submitting}>
          {copy[step].action}
        </Button>
      }
      footer={
        <Link
          to={paths.signIn}
          className="focus-ring rounded font-medium text-primary underline hover:no-underline"
        >
          Back to sign in
        </Link>
      }
    >
      {step === 'email' && (
        <form
          id={formId}
          onSubmit={emailForm.handleSubmit(submitEmail)}
          noValidate
          className="grid gap-5"
        >
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            error={emailForm.formState.errors.email?.message}
            {...emailForm.register('email')}
          />
        </form>
      )}
      {step === 'code' && (
        <form
          id={formId}
          onSubmit={codeForm.handleSubmit(submitCode)}
          noValidate
          className="grid gap-5"
        >
          <Controller
            control={codeForm.control}
            name="code"
            render={({ field, fieldState }) => (
              <CodeInput
                label="Reset code"
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                focusOnMount
              />
            )}
          />
          <ResendCodeButton cooldownSeconds={cooldown} onResend={handleResend} busy={resending} />
        </form>
      )}
      {step === 'password' && (
        <form
          id={formId}
          onSubmit={passwordForm.handleSubmit(submitPassword)}
          noValidate
          className="grid gap-5"
        >
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.password?.message}
            {...passwordForm.register('password')}
          />
          <PasswordInput
            label="Confirm new password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
        </form>
      )}
    </AuthLayout>
  )
}
Component.displayName = 'ForgotPasswordPage'
