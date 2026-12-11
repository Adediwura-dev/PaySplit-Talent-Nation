import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'
import { ErrorState } from '@/components/ui'

export function RouteErrorBoundary() {
  const error = useRouteError()
  const navigate = useNavigate()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  const chunkFailed =
    error instanceof Error &&
    /Failed to fetch dynamically imported module|Importing a module script failed/.test(
      error.message,
    )
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <ErrorState
        title={
          notFound ? 'Page not found' : chunkFailed ? 'Update available' : 'Something went wrong'
        }
        message={
          notFound
            ? 'The page you were looking for does not exist.'
            : chunkFailed
              ? 'A newer version of PaySplit was deployed. Reload to continue.'
              : 'An unexpected error occurred. Reloading usually fixes it.'
        }
        onRetry={() => (chunkFailed ? window.location.reload() : navigate(0))}
      />
    </div>
  )
}
