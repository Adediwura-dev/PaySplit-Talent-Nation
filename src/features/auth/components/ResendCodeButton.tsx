import { useEffect, useState } from 'react'
import { Button } from '@/components/ui'

export interface ResendCodeButtonProps {
  /** Seconds the backend asked us to wait (resendAvailableInSeconds). */
  cooldownSeconds: number
  onResend: () => Promise<void> | void
  busy?: boolean
}

/** "Didn't get a code? Click to resend", with the countdown the contract drives. */
export function ResendCodeButton({
  cooldownSeconds,
  onResend,
  busy = false,
}: ResendCodeButtonProps) {
  const [remaining, setRemaining] = useState(cooldownSeconds)
  const [seenCooldown, setSeenCooldown] = useState(cooldownSeconds)

  // Reset the countdown when the backend hands us a new cooldown (adjusting state during render).
  if (cooldownSeconds !== seenCooldown) {
    setSeenCooldown(cooldownSeconds)
    setRemaining(cooldownSeconds)
  }

  useEffect(() => {
    if (remaining <= 0) return
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000)
    return () => clearInterval(id)
  }, [remaining])

  return (
    <p className="text-sm text-gray-700">
      Didn&apos;t get a code?{' '}
      {remaining > 0 ? (
        <span aria-live="polite">Resend in {remaining}s</span>
      ) : (
        <Button variant="link" onClick={onResend} loading={busy} className="text-sm">
          Click to resend
        </Button>
      )}
    </p>
  )
}
