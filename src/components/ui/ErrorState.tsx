import { cx } from '@/lib/cx'
import { Button } from './Button'
import { AlertCircleIcon, RefreshIcon, WifiOffIcon } from './icons'

export interface ErrorStateProps {
  title?: string | undefined
  message?: string | undefined
  /** Shows an offline icon and copy. */
  offline?: boolean | undefined
  onRetry?: () => void
  retrying?: boolean
  className?: string
}

export function ErrorState({
  title,
  message,
  offline = false,
  onRetry,
  retrying = false,
  className,
}: ErrorStateProps) {
  const heading = title ?? (offline ? "You're offline" : 'Something went wrong')
  const body =
    message ??
    (offline
      ? 'Check your internet connection and try again.'
      : 'We could not load this right now. Please try again.')
  return (
    <div
      role="alert"
      className={cx('flex flex-col items-center px-6 py-12 text-center', className)}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-danger-50 text-danger-700">
        {offline ? <WifiOffIcon size={24} /> : <AlertCircleIcon size={24} />}
      </div>
      <h2 className="text-base font-semibold text-gray-900">{heading}</h2>
      <p className="mt-1 max-w-sm text-sm text-gray-700">{body}</p>
      {onRetry && (
        <Button
          variant="secondary"
          className="mt-6"
          onClick={onRetry}
          loading={retrying}
          leadingIcon={<RefreshIcon size={16} />}
        >
          Try again
        </Button>
      )}
    </div>
  )
}
