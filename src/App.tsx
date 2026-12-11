import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'
import { store } from '@/app/store'
import { fetchMe } from '@/features/auth/authSlice'

export default function App() {
  // A session restored from storage has a token but no user yet: confirm it with the API.
  useEffect(() => {
    const auth = store.getState().auth
    if (auth.token && !auth.user) void store.dispatch(fetchMe())
  }, [])

  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
