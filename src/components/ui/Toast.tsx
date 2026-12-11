import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { AlertCircleIcon, CheckCircleIcon, CloseIcon, InfoIcon } from './icons'

import { ToastContext, type ToastItem, type ToastOptions, type ToastVariant } from './toastContext'
const MAX_VISIBLE = 5

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    ({ title, description, variant = 'info', duration }: ToastOptions) => {
      const id = nextId.current++
      const item: ToastItem =
        description !== undefined ? { id, title, description, variant } : { id, title, variant }
      setItems((prev) => [...prev, item].slice(-MAX_VISIBLE))
      const ms = duration ?? (variant === 'error' ? 8000 : 5000)
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), ms),
      )
      return id
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

const styles: Record<ToastVariant, { icon: ReactNode; accent: string }> = {
  success: {
    icon: <CheckCircleIcon className="text-success-700" />,
    accent: 'border-l-success-500',
  },
  error: { icon: <AlertCircleIcon className="text-danger-700" />, accent: 'border-l-danger-500' },
  info: { icon: <InfoIcon className="text-primary" />, accent: 'border-l-brand-500' },
}

function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[]
  onDismiss: (id: number) => void
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
      {/* Two live regions so errors are announced assertively and the rest politely. */}
      <div role="status" aria-live="polite" className="sr-only">
        {items
          .filter((t) => t.variant !== 'error')
          .map((t) => `${t.title}. ${t.description ?? ''}`)
          .join(' ')}
      </div>
      <div role="alert" aria-live="assertive" className="sr-only">
        {items
          .filter((t) => t.variant === 'error')
          .map((t) => `${t.title}. ${t.description ?? ''}`)
          .join(' ')}
      </div>
      {items.map((t) => (
        <div
          key={t.id}
          data-testid="toast"
          className={cx(
            'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-gray-200 border-l-4 bg-surface p-4 shadow-lg',
            styles[t.variant].accent,
          )}
        >
          <span className="mt-0.5 shrink-0">{styles[t.variant].icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900">{t.title}</p>
            {t.description && <p className="mt-0.5 text-sm text-gray-700">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="focus-ring touch-target -m-1 flex size-8 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-gray-900"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
