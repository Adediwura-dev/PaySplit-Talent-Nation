import type { ApiError } from '@/api/errors'
import { Button } from './Button'
import { Modal } from './Modal'

export interface ConfirmModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  loading: boolean
  error: ApiError | null
  onConfirm: () => void
  onClose: () => void
}

/** Yes / no dialog with loading and error states (same structure as the "Sign out of Paysplit?" modal). */
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  loading,
  error,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            size="lg"
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {error ? (
        <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {error.message}
        </p>
      ) : (
        <p className="sr-only">Confirm to continue.</p>
      )}
    </Modal>
  )
}
