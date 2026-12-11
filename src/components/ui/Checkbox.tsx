import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from '@/lib/cx'

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type' | 'id'> {
  id?: string
  label: string
  hint?: string | undefined
}

/** Labelled checkbox with a 44px touch target; the hint describes the box without naming it. */
export function Checkbox({ id, label, hint, className, ...rest }: CheckboxProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = `${inputId}-hint`
  return (
    <div className={cx('flex items-start gap-3', className)}>
      <input
        id={inputId}
        type="checkbox"
        aria-describedby={hint ? hintId : undefined}
        className="focus-ring mt-0.5 size-5 shrink-0 rounded border-gray-300 accent-primary"
        {...rest}
      />
      <div className="flex flex-col">
        <label
          htmlFor={inputId}
          className="touch-target -my-2 flex items-center py-2 text-sm text-gray-900"
        >
          {label}
        </label>
        {hint && (
          <span id={hintId} className="text-xs text-gray-700">
            {hint}
          </span>
        )}
      </div>
    </div>
  )
}
