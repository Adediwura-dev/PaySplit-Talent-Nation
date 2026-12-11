import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { ArrowRightIcon, Button, Input, Modal, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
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

type Step = 'details' | 'verify' | 'password'

export function Component() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const auth = useAppSelector(selectAuth)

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

  const stepTitles: Record<Step, { title: string; description: string }> = {
    details: {
      title: 'Create your account',
      description: 'Tell us who you are. We’ll email you a verification code.',
    },
    verify: {
      title: 'Verify your email',
      description: `Enter the 6-digit code we sent to ${auth.pendingEmail ?? 'your email'}.`,
    },
    password: {
      title: 'Create a password',
      description: 'Use at least 8 characters with uppercase, lowercase, a number and a symbol.',
    },
  }

  return (
    <AuthLayout
      title={stepTitles[step].title}
      description={stepTitles[step].description}
      footer={
        step === 'details' ? (
          <>
            Already have an account?{' '}
            <Link
              to={paths.signIn}
              className="focus-ring rounded font-medium text-primary hover:underline"
            >
              Login
            </Link>
          </>
        ) : undefined
      }
    >
      <ol
        className="mb-6 flex items-center gap-2 text-xs text-gray-600"
        aria-label="Sign-up progress"
      >
        {(['details', 'verify', 'password'] as Step[]).map((s, i) => (
          <li
            key={s}
            className="flex items-center gap-2"
            aria-current={s === step ? 'step' : undefined}
          >
            <span
              className={`flex size-6 items-center justify-center rounded-full ${s === step ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700'}`}
            >
              {i + 1}
            </span>
            {i < 2 && <span aria-hidden="true" className="h-px w-6 bg-gray-200" />}
          </li>
        ))}
      </ol>

      {step === 'details' && (
        <form onSubmit={detailsForm.handleSubmit(submitDetails)} noValidate className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="First name"
              autoComplete="given-name"
              error={detailsForm.formState.errors.firstName?.message}
              {...detailsForm.register('firstName')}
            />
            <Input
              label="Last name"
              autoComplete="family-name"
              error={detailsForm.formState.errors.lastName?.message}
              {...detailsForm.register('lastName')}
            />
          </div>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={detailsForm.formState.errors.email?.message}
            {...detailsForm.register('email')}
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={detailsForm.formState.isSubmitting}
            trailingIcon={<ArrowRightIcon size={18} />}
          >
            Continue
          </Button>
        </form>
      )}

      {step === 'verify' && (
        <form onSubmit={codeForm.handleSubmit(submitCode)} noValidate className="grid gap-5">
          <Input
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="184269"
            className="tracking-[0.3em]"
            error={codeForm.formState.errors.code?.message}
            {...codeForm.register('code')}
          />
          <ResendCodeButton
            cooldownSeconds={auth.resendAvailableInSeconds}
            onResend={handleResend}
            busy={resending}
          />
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={codeForm.formState.isSubmitting}
            trailingIcon={<ArrowRightIcon size={18} />}
          >
            Verify email
          </Button>
          <Button
            variant="link"
            onClick={() => setStep('details')}
            className="justify-self-center text-sm"
          >
            Use a different email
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
            label="Password"
            autoComplete="new-password"
            error={passwordForm.formState.errors.password?.message}
            {...passwordForm.register('password')}
          />
          <PasswordInput
            label="Confirm password"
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
            Create account
          </Button>
        </form>
      )}

      <Modal
        open={auth.justSignedUp}
        onClose={() => finishWelcome(paths.dashboard)}
        title="Welcome to PaySplit"
        description="Your account is ready. Verify your identity to unlock salary splitting, or look around first."
        dismissible={false}
        size="sm"
        footer={
          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="secondary" size="lg" onClick={() => finishWelcome(paths.dashboard)}>
              Go to Dashboard
            </Button>
            <Button
              size="lg"
              onClick={() => finishWelcome(paths.kyc)}
              trailingIcon={<ArrowRightIcon size={18} />}
            >
              Continue to KYC
            </Button>
          </div>
        }
      >
        <p className="text-sm text-gray-700">
          Verification takes a few minutes and needs a valid ID and a quick selfie.
        </p>
      </Modal>
    </AuthLayout>
  )
}
Component.displayName = 'SignUpPage'
