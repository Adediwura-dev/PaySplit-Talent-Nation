import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'
import { store } from '@/app/store'
import { isApiBaseUrlConfigured } from '@/api/client'
import { fetchMe } from '@/features/auth/authSlice'

/** Shown instead of the app when the build has no API base URL (a hang otherwise). */
function ConfigurationError() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold text-gray-900">PaySplit is not configured</h1>
        <p className="mt-3 text-gray-800">
          The build has no API address. Set <code>VITE_API_BASE_URL</code> in the host&apos;s
          environment variables and deploy again.
        </p>
      </div>
    </main>
  )
}

export default function App() {
  const configured = isApiBaseUrlConfigured()
  // A session restored from storage has a token but no user yet: confirm it with the API.
  useEffect(() => {
    if (!configured) return
    const auth = store.getState().auth
    if (auth.token && !auth.user) void store.dispatch(fetchMe())
  }, [configured])

  if (!configured) return <ConfigurationError />
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
