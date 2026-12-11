import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { FieldWrapper } from './FieldWrapper'
import { controlBase, controlBorder, describedBy } from './fieldUtils'

export interface InputProps extends Omit<ComponentPropsWithRef<'input'>, 'size' | 'id'> {
  id?: string
  label: string
  hint?: string | undefined
  error?: string | undefined
  size?: 'md' | 'lg'
  /** Content rendered inside the field, before the input (e.g. a dial code or currency sign). */
  leading?: ReactNode
  trailing?: ReactNode
  wrapperClassName?: string
}

const heights = { md: 'h-11', lg: 'h-14' } as const

export function Input({
  id: idProp,
  label,
  hint,
  error,
  size = 'lg',
  leading,
  trailing,
  required,
  className,
  wrapperClassName,
  ...rest
}: InputProps) {
  const generated = useId()
  const id = idProp ?? generated
  const invalid = Boolean(error)
  const hasAddon = Boolean(leading || trailing)

  const input = (
    <input
      id={id}
      required={required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy(id, hint, error)}
      className={cx(
        hasAddon
          ? 'focus-ring h-full min-w-0 flex-1 bg-transparent px-4 text-base text-gray-900 outline-none disabled:cursor-not-allowed'
          : cx(controlBase, controlBorder(invalid), heights[size], 'px-4'),
        className,
      )}
      {...rest}
    />
  )

  return (
    <FieldWrapper
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      {hasAddon ? (
        <div
          className={cx(
            'flex items-stretch overflow-hidden rounded-lg border bg-surface',
            'focus-within:outline-2 focus-within:outline-offset-2',
            invalid
              ? 'border-danger-500 focus-within:outline-danger-500'
              : 'border-gray-200 hover:border-gray-300 focus-within:outline-primary',
            heights[size],
          )}
        >
          {leading && (
            <div className="flex items-center border-r border-gray-200 px-3 text-base text-gray-700">
              {leading}
            </div>
          )}
          {input}
          {trailing && (
            <div className="flex items-center border-l border-gray-200 px-3 text-base text-gray-700">
              {trailing}
            </div>
          )}
        </div>
      ) : (
        input
      )}
    </FieldWrapper>
  )
}
