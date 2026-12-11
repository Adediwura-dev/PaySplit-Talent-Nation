import {
  ArrowRightIcon,
  Button,
  CelebrationMark,
  ListChecksIcon,
  Modal,
  ShieldCheckIcon,
} from '@/components/ui'

export interface WelcomeModalProps {
  open: boolean
  firstName: string | undefined
  onDashboard: () => void
  onKyc: () => void
}

const steps = [
  {
    step: 'Step 1',
    title: 'Profile & Identity Verification',
    detail: 'Biometric liveness and a BVN, NIN or ID document.',
    Icon: ShieldCheckIcon,
  },
  {
    step: 'Step 2',
    title: 'Setup Checklist',
    detail: 'Income, wallets, recipients and your first split rule.',
    Icon: ListChecksIcon,
  },
]

/** Shown once the password is set (docs/design/auth/welcome-modal.png). */
export function WelcomeModal({ open, firstName, onDashboard, onKyc }: WelcomeModalProps) {
  return (
    <Modal
      open={open}
      onClose={onDashboard}
      title={firstName ? `Welcome to PaySplit, ${firstName}` : 'Welcome to PaySplit'}
      description="Your account is ready. Two short steps unlock salary splitting."
      dismissible={false}
      layout="hero"
      size="sm"
      illustration={<CelebrationMark />}
      footer={
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="secondary" size="lg" onClick={onDashboard}>
            Go to Dashboard
          </Button>
          <Button size="lg" onClick={onKyc} trailingIcon={<ArrowRightIcon size={18} />}>
            Continue to KYC
          </Button>
        </div>
      }
    >
      <ol className="grid gap-3">
        {steps.map(({ step, title, detail, Icon }) => (
          <li
            key={step}
            className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-surface-subtle p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-primary">
              <Icon size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium text-gray-600">{step}</span>
              <span className="block font-medium text-gray-900">{title}</span>
              <span className="block text-sm text-gray-700">{detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </Modal>
  )
}
