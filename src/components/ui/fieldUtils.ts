export function hintId(id: string) {
  return `${id}-hint`
}

export function errorId(id: string) {
  return `${id}-error`
}

/** aria-describedby value: the error when present, otherwise the hint. */
export function describedBy(id: string, hint?: string, error?: string) {
  const ids = [error ? errorId(id) : null, hint && !error ? hintId(id) : null].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

export const controlBase =
  'focus-ring w-full rounded-lg border bg-surface text-base text-gray-900 transition-colors ' +
  'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500'

export const controlBorder = (invalid: boolean) =>
  invalid
    ? 'border-danger-500 focus-visible:outline-danger-500'
    : 'border-gray-200 hover:border-gray-300'
