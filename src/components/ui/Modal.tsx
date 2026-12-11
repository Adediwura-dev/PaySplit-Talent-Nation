import { useEffect, useId, useRef, type ReactNode, type SyntheticEvent } from 'react'
import { cx } from '@/lib/cx'
import { CloseIcon } from './icons'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** Hide the close button and ignore Escape / backdrop clicks (use for mandatory steps). */
  dismissible?: boolean
  /** `hero`: illustration (children) first, then the title and description centred under it. */
  layout?: 'default' | 'hero'
  /** Hero layout only: rendered above the centred title; children then follow the title. */
  illustration?: ReactNode
  className?: string
}

const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' } as const

/**
 * Built on the native <dialog>: focus is trapped in the dialog and the page behind is inert,
 * Escape closes (via onCancel), and focus returns to the opener when it closes.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  dismissible = true,
  layout = 'default',
  illustration,
  className,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault()
    if (dismissible) onClose()
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (dismissible && event.target === ref.current) onClose()
  }

  return (
    // Backdrop click is a pointer-only convenience; keyboard users close with Escape or the Close button.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={cx(
        'm-auto w-[calc(100%-2rem)] rounded-3xl bg-surface p-0 text-gray-900 shadow-xl',
        // Bottom sheet on small screens: full width, pinned to the bottom, square bottom corners.
        'max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none',
        'backdrop:bg-overlay backdrop:backdrop-blur-xs',
        'max-h-[calc(100dvh-2rem)] overflow-hidden max-sm:max-h-[calc(100dvh-1rem)]',
        sizes[size],
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <header
            className={cx(
              'flex items-start justify-between gap-4 px-6',
              layout === 'hero' ? 'absolute top-0 right-0 pt-4' : 'pt-6 pb-4',
            )}
          >
            <div className={cx('min-w-0', layout === 'hero' && 'sr-only')}>
              <h2 id={titleId} className="text-2xl font-semibold text-gray-900">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1 text-sm text-gray-700">
                  {description}
                </p>
              )}
            </div>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="focus-ring touch-target -mt-1 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              >
                <CloseIcon />
              </button>
            )}
          </header>
          <div
            className={cx(
              'min-h-0 flex-1 overflow-y-auto',
              layout === 'hero' ? 'pb-6' : 'px-6 pb-6',
            )}
          >
            {layout === 'hero' ? (illustration ?? children) : children}
            {layout === 'hero' && (
              <div className="px-6 pt-5 text-center" aria-hidden="true">
                <p className="text-2xl font-medium text-gray-900">{title}</p>
                {description && <p className="mt-2 text-base text-gray-700">{description}</p>}
              </div>
            )}
            {layout === 'hero' && illustration && <div className="px-6 pt-6">{children}</div>}
          </div>
          {footer && <footer className="border-t border-gray-200 px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
