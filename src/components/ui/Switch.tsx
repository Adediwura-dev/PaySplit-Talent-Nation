import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from '@/lib/cx'

export interface SwitchProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'id' | 'onChange' | 'checked'
> {
  id?: string
  label: string
  description?: string | undefined
  checked: boolean
  onChange: (checked: boolean) => void
  /** A request is in flight for this switch; it stays operable so a quick undo is possible. */
  busy?: boolean
}

/**
 * Toggle built on a native checkbox with `role="switch"`, so it is keyboard operable, its
 * label is clickable and screen readers announce "on" / "off". The state is also visible as
 * text for colour-blind users.
 */
export function Switch({
  id,
  label,
  description,
  checked,
  onChange,
  busy = false,
  disabled,
  className,
  ...rest
}: SwitchProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const descId = `${inputId}-desc`
  return (
    <div className={cx('flex items-center justify-between gap-4', className)}>
      <span className="flex min-w-0 flex-col text-sm">
        <label htmlFor={inputId} className="touch-target py-1 text-gray-900">
          {label}
        </label>
        {description && (
          <span id={descId} className="text-xs text-gray-600">
            {description}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="w-6 text-xs text-gray-600" aria-hidden="true">
          {checked ? 'On' : 'Off'}
        </span>
        <span className="relative inline-flex">
          <input
            id={inputId}
            type="checkbox"
            role="switch"
            checked={checked}
            disabled={disabled}
            aria-describedby={description ? descId : undefined}
            aria-busy={busy || undefined}
            onChange={(e) => onChange(e.target.checked)}
            className="peer focus-ring touch-target absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed"
            {...rest}
          />
          <span
            aria-hidden="true"
            className={cx(
              'block h-7 w-12 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary',
              checked ? 'bg-primary' : 'bg-gray-300',
              busy && 'opacity-70',
              disabled && 'opacity-50',
            )}
          >
            <span
              className={cx(
                'absolute top-1 left-1 size-5 rounded-full bg-white shadow-sm transition-transform',
                checked && 'translate-x-5',
              )}
            />
          </span>
        </span>
      </span>
    </div>
  )
}
