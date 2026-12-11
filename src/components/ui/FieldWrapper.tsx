import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { errorId, hintId } from './fieldUtils'

export interface FieldWrapperProps {
  id: string
  label: string
  hint?: string | undefined
  error?: string | undefined
  required?: boolean | undefined
  className?: string | undefined
  children: ReactNode
}

/** Shared label / hint / error chrome for form controls. The control itself is passed as children. */
export function FieldWrapper({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: FieldWrapperProps) {
  return (
    <div className={cx('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-danger-700">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={hintId(id)} className="text-sm text-gray-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId(id)} aria-live="polite" className="text-sm text-danger-700">
          {error}
        </p>
      )}
    </div>
  )
}
