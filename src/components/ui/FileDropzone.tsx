import { useId, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { FieldWrapper } from './FieldWrapper'
import { describedBy } from './fieldUtils'
import { UploadIcon } from './icons'

export interface FileDropzoneProps {
  id?: string
  label: string
  hint?: string | undefined
  error?: string | undefined
  accept?: string
  /** Formats line under the prompt. */
  formats?: string
  required?: boolean
  disabled?: boolean
  /** Currently selected file, controlled by the parent. */
  file: File | null
  onFileChange: (file: File | null) => void
  /** Rendered instead of the drop prompt while a file is selected (e.g. an image preview). */
  preview?: ReactNode
  className?: string
}

/**
 * Click-or-drop file picker. The real <input type="file"> stays in the tree (visually hidden)
 * so keyboard users and screen readers get the native control; the drop area is decoration.
 */
export function FileDropzone({
  id: idProp,
  label,
  hint,
  error,
  accept = 'image/png,image/jpeg',
  formats = 'PNG, JPG (up to 2MB)',
  required,
  disabled,
  file,
  onFileChange,
  preview,
  className,
}: FileDropzoneProps) {
  const generated = useId()
  const id = idProp ?? generated
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const invalid = Boolean(error)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onFileChange(event.target.files?.[0] ?? null)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    onFileChange(event.dataTransfer.files?.[0] ?? null)
  }

  function clear() {
    onFileChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <FieldWrapper
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        required={required}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={handleChange}
        className="peer sr-only"
      />
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- the hidden input is the keyboard target; this area only adds pointer drop + click */}
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cx(
          'flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary',
          invalid
            ? 'border-danger-500'
            : dragging
              ? 'border-primary bg-brand-50'
              : 'border-gray-300 bg-surface hover:bg-gray-50',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        {file && preview ? (
          preview
        ) : (
          <>
            <span className="flex size-10 items-center justify-center rounded-full bg-gray-100 text-gray-800">
              <UploadIcon size={18} />
            </span>
            <p className="text-sm text-gray-800">
              <span className="font-semibold text-primary">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-gray-700">{formats}</p>
          </>
        )}
      </div>
      {file && (
        <div className="flex items-center justify-between gap-3 text-sm text-gray-700">
          <span className="truncate">{file.name}</span>
          <button
            type="button"
            onClick={clear}
            className="focus-ring shrink-0 rounded font-medium text-primary hover:underline"
          >
            Remove
          </button>
        </div>
      )}
    </FieldWrapper>
  )
}
