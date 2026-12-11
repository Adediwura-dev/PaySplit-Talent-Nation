import { useState } from 'react'
import { parseNaira, type Kobo } from '@/lib/money'
import { Input, type InputProps } from './Input'

export interface MoneyInputProps extends Omit<
  InputProps,
  'type' | 'value' | 'onChange' | 'leading' | 'inputMode'
> {
  /** Naira text as typed (controlled). Convert with `parseNaira` on submit. */
  value: string
  onChange: (value: string) => void
}

/**
 * Naira text field: shows the ₦ prefix, accepts digits, commas and up to 2 decimals, and
 * re-formats with thousands separators on blur. The form keeps the string; money becomes
 * kobo only via `parseNaira`, never via float arithmetic.
 */
export function MoneyInput({ value, onChange, onBlur, ...rest }: MoneyInputProps) {
  const [focused, setFocused] = useState(false)
  const display = focused ? value : prettify(value)
  return (
    <Input
      {...rest}
      type="text"
      inputMode="decimal"
      value={display}
      leading={
        <span className="text-gray-800" aria-hidden="true">
          ₦
        </span>
      }
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        setFocused(false)
        onBlur?.(e)
      }}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
    />
  )
}

function prettify(raw: string): string {
  const kobo = parseNaira(raw)
  if (kobo === null) return raw
  return formatForInput(kobo)
}

function formatForInput(amount: Kobo): string {
  const whole = Math.trunc(amount / 100)
  const fraction = amount % 100
  const grouped = whole.toLocaleString('en-NG')
  return fraction === 0 ? grouped : `${grouped}.${String(fraction).padStart(2, '0')}`
}
