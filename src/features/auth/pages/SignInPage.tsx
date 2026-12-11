import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { paths } from '@/app/routes'
import { ArrowRightIcon, Button, Input, useToast } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import { signInSchema, type SignInForm } from '@/lib/validation'
import { clearAuthError, login, selectAuth, startVerification } from '../authSlice'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordInput } from '../components/PasswordInput'

export function Component() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const { sessionExpired } = useAppSelector(selectAuth)
  const from = (location.state as { from?: string } | null)?.from

  const form = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })
  const { register, handleSubmit, setError, formState } = form

  useEffect(() => {
    return () => {
      dispatch(clearAuthError())
    }
  }, [dispatch])

  async function onSubmit(values: SignInForm) {
    const result = await dispatch(login(values))
    if (login.fulfilled.match(result)) {
      navigate(from ?? paths.dashboard, { replace: true })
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
      title="Welcome back"
      description="Sign in to manage your salary partitions."
      footer={
        <>
          New to Paysplit?{' '}
          <Link
            to={paths.signUp}
            className="focus-ring rounded font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      {sessionExpired && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-700"
        >
          Your session expired. Please sign in again.
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={formState.errors.email?.message}
          {...register('email')}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          error={formState.errors.password?.message}
          {...register('password')}
        />
        <div className="flex items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm whitespace-nowrap text-gray-700">
            <input type="checkbox" className="size-4 accent-primary" {...register('rememberMe')} />
            Remember me
          </label>
          <Link
            to={paths.forgotPassword}
            className="focus-ring rounded text-sm font-medium text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={formState.isSubmitting}
          trailingIcon={<ArrowRightIcon size={18} />}
        >
          Login
        </Button>
      </form>
    </AuthLayout>
  )
}
Component.displayName = 'SignInPage'
