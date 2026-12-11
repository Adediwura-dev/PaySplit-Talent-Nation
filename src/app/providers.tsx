import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { ToastProvider } from '@/components/ui'
import { store, type AppStore } from './store'

export function AppProviders({
  children,
  store: injected,
}: {
  children: ReactNode
  store?: AppStore
}) {
  return (
    <Provider store={injected ?? store}>
      <ToastProvider>{children}</ToastProvider>
    </Provider>
  )
}
