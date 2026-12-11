import { Button, CelebrationMark, Modal } from '@/components/ui'

export interface IdentityApprovedModalProps {
  open: boolean
  message: string
  detail: string
  onContinue: () => void
}

/** Shown after the liveness check passes (docs/design/kyc/identity-approved-modal.png). */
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
      title={message || 'Identity Approved'}
      description={detail}
      dismissible={false}
      layout="hero"
      size="sm"
      footer={
        <Button size="lg" fullWidth onClick={onContinue}>
          Continue to Setup Checklist
        </Button>
      }
    >
      <CelebrationMark />
    </Modal>
  )
}
