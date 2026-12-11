import { CheckIcon } from './icons'

/**
 * Starburst backdrop with a large check in a dark-to-blue circle: the "Identity Approved" and
 * "Welcome to PaySplit" modals (docs/design/kyc/identity-approved-modal.png, auth/welcome-modal.png).
 */
export function CelebrationMark() {
  return (
    <div className="relative flex h-56 items-center justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[conic-gradient(from_0deg,#f4f4f4_0deg,#ffffff_20deg,#f4f4f4_40deg,#ffffff_60deg,#f4f4f4_80deg,#ffffff_100deg,#f4f4f4_120deg,#ffffff_140deg,#f4f4f4_160deg,#ffffff_180deg,#f4f4f4_200deg,#ffffff_220deg,#f4f4f4_240deg,#ffffff_260deg,#f4f4f4_280deg,#ffffff_300deg,#f4f4f4_320deg,#ffffff_340deg,#f4f4f4_360deg)] [mask-image:radial-gradient(circle,black_30%,transparent_70%)]"
      />
      <span className="relative flex size-36 items-center justify-center rounded-full bg-linear-to-b from-gray-900 via-gray-900/80 to-brand-500 text-white shadow-lg">
        <CheckIcon size={64} strokeWidth={3} />
      </span>
    </div>
  )
}
