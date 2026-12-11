import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { buttonClasses, EmptyState } from '@/components/ui'

export function NotFoundPage() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <EmptyState
        title="Page not found"
        description="The page you were looking for does not exist or has moved."
        action={
          <Link to={paths.dashboard} className={buttonClasses()}>
            Go to dashboard
          </Link>
        }
      />
    </main>
  )
}
