import { ArrowRightIcon, Button, Modal, ShieldCheckIcon } from '@/components/ui'

export interface IdentityApprovedModalProps {
  open: boolean
  message: string
  detail: string
  onContinue: () => void
}

/** Shown after the liveness check passes. Needs Figma check (frame not supplied yet). */
export function IdentityApprovedModal({
  open,
  message,
  detail,
  onContinue,
}: IdentityApprovedModalProps) {
  return (
    <Modal
      open={open}
      onClose={onContinue}
      title={message || 'Identity approved'}
      description={detail}
      dismissible={false}
      size="sm"
      footer={
        <Button
          size="lg"
          fullWidth
          onClick={onContinue}
          trailingIcon={<ArrowRightIcon size={18} />}
        >
          Continue to dashboard
        </Button>
      }
    >
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success-50 text-success-700">
          <ShieldCheckIcon size={32} />
        </span>
        <p className="text-sm text-gray-700">
          Your salary account is being set up. Next, tell us about your income and create your first
          wallet so splits can start.
        </p>
      </div>
    </Modal>
  )
}
