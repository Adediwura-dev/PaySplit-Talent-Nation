import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from '@/lib/cx'

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type' | 'id'> {
  id?: string
  label: string
  hint?: string | undefined
}

/** Labelled checkbox with a 44px touch target; the label is the click area. */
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
      <label
        htmlFor={inputId}
        className="touch-target -my-2 flex flex-col justify-center py-2 text-sm text-gray-900"
      >
        {label}
        {hint && (
          <span id={hintId} className="text-xs text-gray-600">
            {hint}
          </span>
        )}
      </label>
    </div>
  )
}
