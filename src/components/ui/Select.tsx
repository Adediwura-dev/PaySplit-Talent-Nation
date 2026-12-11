import { useId, type ComponentPropsWithRef } from 'react'
import { cx } from '@/lib/cx'
import { FieldWrapper } from './FieldWrapper'
import { controlBase, controlBorder, describedBy } from './fieldUtils'
import { ChevronDownIcon } from './icons'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<ComponentPropsWithRef<'select'>, 'size' | 'id'> {
  id?: string
  label: string
  hint?: string | undefined
  error?: string | undefined
  size?: 'md' | 'lg'
  options: SelectOption[]
  /** Rendered as a disabled first option when no value is selected. */
  placeholder?: string | undefined
  wrapperClassName?: string
}

const heights = { md: 'h-11', lg: 'h-14' } as const

export function Select({
  id: idProp,
  label,
  hint,
  error,
  size = 'lg',
  options,
  placeholder,
  required,
  className,
  wrapperClassName,
  defaultValue,
  value,
  ...rest
}: SelectProps) {
  const generated = useId()
  const id = idProp ?? generated
  const invalid = Boolean(error)
  const valueProps =
    value !== undefined
      ? { value }
      : { defaultValue: defaultValue ?? (placeholder !== undefined ? '' : undefined) }

  return (
    <FieldWrapper
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <div className="relative">
        <select
          id={id}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cx(
            controlBase,
            controlBorder(invalid),
            heights[size],
            'appearance-none pr-11 pl-4',
            className,
          )}
          {...valueProps}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-gray-700" />
      </div>
    </FieldWrapper>
  )
}
