import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Button, Checkbox, Input, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import { homeFor } from '../components/guards'
import { usePageMeta } from '@/lib/usePageMeta'
import { signInSchema, type SignInForm } from '@/lib/validation'
import { clearAuthError, login, selectAuth, startVerification } from '../authSlice'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'

/** Sign in (docs/design/auth/sign-in-modal.png). */
export function Component() {
  usePageMeta('Sign in · PaySplit')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const { signedOutReason } = useAppSelector(selectAuth)
  const from = (location.state as { from?: string } | null)?.from
  const formId = useId()

  const { register, handleSubmit, setError, formState } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  useEffect(() => {
    return () => {
      dispatch(clearAuthError())
    }
  }, [dispatch])

  async function onSubmit(values: SignInForm) {
    const result = await dispatch(login(values))
    if (login.fulfilled.match(result)) {
      navigate(from ?? homeFor(result.payload.session.onboarding), { replace: true })
      return
    }
    const error = result.payload
    if (!error) return
    if (error.code === 'ACCOUNT_SETUP_INCOMPLETE') {
      const seconds = Number(error.details?.resendAvailableInSeconds ?? 60)
      dispatch(startVerification({ email: values.email, resendAvailableInSeconds: seconds }))
      navigate(paths.signUp, { state: { step: 'verify' } })
      return
    }
    if (error.status === 401) {
      setError('password', { type: 'server', message: 'Invalid email or password' })
      return
    }
    if (!applyFieldErrors(error, setError, ['email', 'password'])) {
      toast({ title: "Couldn't sign in", description: error.message, variant: 'error' })
    }
  }

  return (
    <AuthLayout
      title="Welcome back!"
      description="Please enter your details, to log in to your account"
      actions={
        <Button type="submit" form={formId} size="lg" fullWidth loading={formState.isSubmitting}>
          Confirm
        </Button>
      }
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to={paths.signUp}
            className="focus-ring rounded font-medium text-primary underline hover:no-underline"
          >
            Create One
          </Link>
        </>
      }
    >
      {signedOutReason && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700"
        >
          {signedOutReason === 'other-tab'
            ? 'You signed out in another tab. Sign in again to continue.'
            : 'Your session expired. Please sign in again.'}
        </p>
      )}
      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          error={formState.errors.email?.message}
          {...register('email')}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={formState.errors.password?.message}
          {...register('password')}
        />
        <div className="flex items-start justify-between gap-4">
          <Checkbox
            label="Remember for 30 days"
            hint="Don't use on shared devices."
            {...register('rememberMe')}
          />
          <Link
            to={paths.forgotPassword}
            className="focus-ring touch-target inline-flex items-center rounded text-sm font-medium whitespace-nowrap text-primary hover:underline"
          >
            Forgot password
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}
Component.displayName = 'SignInPage'
