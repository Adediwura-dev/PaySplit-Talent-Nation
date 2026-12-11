import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Button, CodeInput, Input, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import { usePageMeta } from '@/lib/usePageMeta'
import {
  createPasswordSchema,
  signUpDetailsSchema,
  verifyCodeSchema,
  type CreatePasswordForm,
  type SignUpDetails,
  type VerifyCodeForm,
} from '@/lib/validation'
import { resendCode, selectAuth, setPassword, signup, verifyEmail, welcomeSeen } from '../authSlice'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'
import { ResendCodeButton } from '../components/ResendCodeButton'
import { WelcomeModal } from '../components/WelcomeModal'

type Step = 'details' | 'verify' | 'password'

/**
 * Sign up in three steps: details (docs/design/auth/sign-up-modal.png), code
 * (verify-code-modal.png) and password (no frame; same card), then the Welcome modal.
 */
export function Component() {
  usePageMeta('Create an account · PaySplit')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const auth = useAppSelector(selectAuth)
  const formId = useId()

  const requestedStep = (location.state as { step?: Step } | null)?.step
  const [step, setStep] = useState<Step>(() =>
    requestedStep === 'verify' && auth.pendingEmail ? 'verify' : 'details',
  )
  const [resending, setResending] = useState(false)

  const detailsForm = useForm<SignUpDetails>({
    resolver: zodResolver(signUpDetailsSchema),
    defaultValues: { firstName: '', lastName: '', email: auth.pendingEmail ?? '' },
  })
  const codeForm = useForm<VerifyCodeForm>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { code: '' },
  })
  const passwordForm = useForm<CreatePasswordForm>({
    resolver: zodResolver(createPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  async function submitDetails(values: SignUpDetails) {
    const result = await dispatch(signup(values))
    if (signup.fulfilled.match(result)) {
      setStep('verify')
      return
    }
    const error = result.payload
    if (!error) return
    if (error.status === 409) {
      detailsForm.setError('email', {
        type: 'server',
        message: 'An account with this email already exists.',
      })
      return
    }
    if (!applyFieldErrors(error, detailsForm.setError, ['firstName', 'lastName', 'email'])) {
      toast({ title: "Couldn't create your account", description: error.message, variant: 'error' })
    }
  }

  async function submitCode(values: VerifyCodeForm) {
    if (!auth.pendingEmail) {
      setStep('details')
      return
    }
    const result = await dispatch(verifyEmail({ email: auth.pendingEmail, code: values.code }))
    if (verifyEmail.fulfilled.match(result)) {
      setStep('password')
      return
    }
    const error = result.payload
    if (!error) return
    if (error.status === 401) {
      codeForm.setError('code', { type: 'server', message: 'That code is invalid or has expired.' })
      return
    }
    toast({ title: "Couldn't verify your email", description: error.message, variant: 'error' })
  }

  async function handleResend() {
    if (!auth.pendingEmail) return
    setResending(true)
    const result = await dispatch(resendCode(auth.pendingEmail))
    setResending(false)
    if (resendCode.fulfilled.match(result)) {
      toast({
        title: 'Code sent',
        description: `Check ${auth.pendingEmail} for a new code.`,
        variant: 'success',
      })
    } else {
      toast({
        title: "Couldn't resend the code",
        description: result.payload?.message,
        variant: 'error',
      })
    }
  }

  async function submitPassword(values: CreatePasswordForm) {
    const result = await dispatch(setPassword(values))
    if (setPassword.fulfilled.match(result)) return // welcome modal opens via auth.justSignedUp
    const error = result.payload
    if (!error) return
    if (error.code === 'SETUP_TOKEN_MISSING' || error.status === 401) {
      toast({
        title: 'Verification expired',
        description: 'Please enter a new code.',
        variant: 'error',
      })
      setStep('verify')
      return
    }
    if (!applyFieldErrors(error, passwordForm.setError, ['password', 'confirmPassword'])) {
      toast({ title: "Couldn't set your password", description: error.message, variant: 'error' })
    }
  }

  function finishWelcome(destination: string) {
    dispatch(welcomeSeen())
    navigate(destination, { replace: true })
  }

  const copy: Record<Step, { title: string; description: string; action: string }> = {
    details: {
      title: 'Create an account',
      description: 'Please enter your details to create an account',
      action: 'Confirm',
    },
    verify: {
      title: 'Please check your email',
      description: `We've sent a code to ${auth.pendingEmail ?? 'your email'}`,
      action: 'Verify email',
    },
    password: {
      title: 'Create a password',
      description: 'Use at least 8 characters with uppercase, lowercase, a number and a symbol.',
      action: 'Create account',
    },
  }
  const submitting =
    detailsForm.formState.isSubmitting ||
    codeForm.formState.isSubmitting ||
    passwordForm.formState.isSubmitting

  return (
    <AuthLayout
      title={copy[step].title}
      description={copy[step].description}
      actions={
        <Button type="submit" form={formId} size="lg" fullWidth loading={submitting}>
          {copy[step].action}
        </Button>
      }
      footer={
        step === 'details' ? (
          <>
            Already have an account?{' '}
            <Link
              to={paths.signIn}
              className="focus-ring rounded font-medium text-primary underline hover:no-underline"
            >
              Sign in
            </Link>
          </>
        ) : step === 'verify' ? (
          <Button variant="link" onClick={() => setStep('details')} className="text-sm">
            Use a different email
          </Button>
        ) : undefined
      }
    >
      <p className="sr-only" aria-live="polite">
        Step {step === 'details' ? 1 : step === 'verify' ? 2 : 3} of 3
      </p>

      {step === 'details' && (
        <form
          id={formId}
          onSubmit={detailsForm.handleSubmit(submitDetails)}
          noValidate
          className="grid gap-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="First Name"
              autoComplete="given-name"
              placeholder="Enter your first name"
              error={detailsForm.formState.errors.firstName?.message}
              {...detailsForm.register('firstName')}
            />
            <Input
              label="Last Name"
              autoComplete="family-name"
              placeholder="Enter your last name"
              error={detailsForm.formState.errors.lastName?.message}
              {...detailsForm.register('lastName')}
            />
          </div>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            error={detailsForm.formState.errors.email?.message}
            {...detailsForm.register('email')}
          />
        </form>
      )}

      {step === 'verify' && (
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
                label="Verification code"
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                focusOnMount
              />
            )}
          />
          <ResendCodeButton
            cooldownSeconds={auth.resendAvailableInSeconds}
            onResend={handleResend}
            busy={resending}
          />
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
            label="Password"
            autoComplete="new-password"
            placeholder="Create a password"
            error={passwordForm.formState.errors.password?.message}
            {...passwordForm.register('password')}
          />
          <PasswordInput
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
        </form>
      )}

      <WelcomeModal
        open={auth.justSignedUp}
        firstName={auth.user?.firstName}
        onDashboard={() => finishWelcome(paths.dashboard)}
        onKyc={() => finishWelcome(paths.kyc)}
      />
    </AuthLayout>
  )
}
Component.displayName = 'SignUpPage'
