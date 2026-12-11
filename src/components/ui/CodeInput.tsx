import { useEffect, useId, useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cx } from '@/lib/cx'

export interface CodeInputProps {
  /** Accessible name for the group, e.g. "Verification code". */
  label: string
  value: string
  onChange: (value: string) => void
  length?: number
  error?: string | undefined
  name?: string
  /** Move focus to the first box when the step appears (the previous step's button is gone). */
  focusOnMount?: boolean
  disabled?: boolean
}

/**
 * One box per digit (docs/design/auth/verify-code-modal.png). Typing advances, Backspace goes
 * back, pasting fills the boxes; the form value stays a single string.
 */
export function CodeInput({
  label,
  value,
  onChange,
  length = 6,
  error,
  name,
  focusOnMount = false,
  disabled = false,
}: CodeInputProps) {
  const groupId = useId()
  const errorId = `${groupId}-error`
  const refs = useRef<Array<HTMLInputElement | null>>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')

  useEffect(() => {
    if (focusOnMount) refs.current[0]?.focus()
  }, [focusOnMount])

  function focusBox(i: number) {
    refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()
  }

  function setDigit(i: number, digit: string) {
    const next = digits.slice()
    next[i] = digit
    onChange(next.join('').slice(0, length))
  }

  function handleInput(i: number, raw: string) {
    const clean = raw.replace(/\D/g, '')
    if (!clean) {
      setDigit(i, '')
      return
    }
    if (clean.length > 1) {
      // Autofill or a multi-character input: spread from this box.
      const merged = (value.slice(0, i) + clean).slice(0, length)
      onChange(merged)
      focusBox(merged.length)
      return
    }
    setDigit(i, clean)
    focusBox(i + 1)
  }

  function handleKeyDown(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault()
      setDigit(i - 1, '')
      focusBox(i - 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      focusBox(i - 1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      focusBox(i + 1)
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    e.preventDefault()
    onChange(pasted)
    focusBox(pasted.length)
  }

  return (
    <div>
      <div
        role="group"
        aria-label={label}
        aria-describedby={error ? errorId : undefined}
        className="flex justify-between gap-2 sm:gap-3"
      >
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            pattern="[0-9]*"
            maxLength={length}
            value={d}
            name={i === 0 ? name : undefined}
            disabled={disabled}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-invalid={error ? true : undefined}
            onChange={(e) => handleInput(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={cx(
              'focus-ring h-14 w-full min-w-0 rounded-xl border bg-surface text-center text-2xl font-medium text-gray-900 tabular-nums',
              error ? 'border-danger-500' : 'border-gray-200 focus:border-brand-500',
            )}
          />
        ))}
      </div>
      {error && (
        <p id={errorId} aria-live="polite" className="mt-2 text-sm text-danger-700">
          {error}
        </p>
      )}
    </div>
  )
}
