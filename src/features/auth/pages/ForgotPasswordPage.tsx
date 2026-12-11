import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { normalizeError } from '@/api/errors'
import { paths } from '@/app/routes'
import { ArrowRightIcon, Button, Input, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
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
  const navigate = useNavigate()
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

  const copy: Record<Step, { title: string; description: string }> = {
    email: {
      title: 'Reset your password',
      description: 'Enter your email and we’ll send a 6-digit code.',
    },
    code: { title: 'Enter the reset code', description: `We sent a code to ${email}.` },
    password: {
      title: 'Choose a new password',
      description: 'Use at least 8 characters with uppercase, lowercase, a number and a symbol.',
    },
  }

  return (
    <AuthLayout
      title={copy[step].title}
      description={copy[step].description}
      footer={
        <Link
          to={paths.signIn}
          className="focus-ring rounded font-medium text-primary hover:underline"
        >
          Back to login
        </Link>
      }
    >
      {step === 'email' && (
        <form onSubmit={emailForm.handleSubmit(submitEmail)} noValidate className="grid gap-5">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            error={emailForm.formState.errors.email?.message}
            {...emailForm.register('email')}
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={emailForm.formState.isSubmitting}
            trailingIcon={<ArrowRightIcon size={18} />}
          >
            Send code
          </Button>
        </form>
      )}
      {step === 'code' && (
        <form onSubmit={codeForm.handleSubmit(submitCode)} noValidate className="grid gap-5">
          <Input
            label="Reset code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="tracking-[0.3em]"
            error={codeForm.formState.errors.code?.message}
            {...codeForm.register('code')}
          />
          <ResendCodeButton cooldownSeconds={cooldown} onResend={handleResend} busy={resending} />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={codeForm.formState.isSubmitting}
            trailingIcon={<ArrowRightIcon size={18} />}
          >
            Verify code
          </Button>
        </form>
      )}
      {step === 'password' && (
        <form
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
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={passwordForm.formState.isSubmitting}
            trailingIcon={<ArrowRightIcon size={18} />}
          >
            Reset password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
Component.displayName = 'ForgotPasswordPage'
