import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { buttonClasses, EmptyState } from '@/components/ui'
import { usePageMeta } from '@/lib/usePageMeta'

/** Unknown routes. "Home" is the landing page for visitors and the dashboard for signed-in users. */
export function NotFoundPage() {
  usePageMeta('Page not found · PaySplit')
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <EmptyState
        titleAs="h1"
        title="Page not found"
        description="The page you were looking for does not exist or has moved."
        action={
          <Link to={paths.home} className={buttonClasses()}>
            Go to home page
          </Link>
        }
      />
    </main>
  )
}
