import { lazy, Suspense } from 'react'
import { Spinner, ToastProvider } from '@/components/ui'

// Phase 2 replaces this with the router. Until then the dev build shows the component gallery.
const UiGallery = import.meta.env.DEV ? lazy(() => import('@/dev/UiGallery')) : null

export default function App() {
  return (
    <ToastProvider>
      {UiGallery ? (
        <Suspense
          fallback={
            <div className="flex min-h-svh items-center justify-center">
              <Spinner size="lg" />
            </div>
          }
        >
          <UiGallery />
        </Suspense>
      ) : (
        <main className="flex min-h-svh items-center justify-center">
          <h1 className="text-2xl font-semibold">PaySplit</h1>
        </main>
      )}
    </ToastProvider>
  )
}
