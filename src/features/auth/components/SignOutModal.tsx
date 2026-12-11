import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/hooks'
import { paths } from '@/app/routes'
import { Button, Modal } from '@/components/ui'
import { logout } from '../authSlice'

export interface SignOutModalProps {
  open: boolean
  onClose: () => void
}

/**
 * "Sign out of Paysplit?" (contract + style guide). `logout` calls POST /auth/logout, then
 * clears Redux and both storages even if that request fails; other tabs follow via the
 * storage event.
 */
export function SignOutModal({ open, onClose }: SignOutModalProps) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    await dispatch(logout())
    setSigningOut(false)
    onClose()
    navigate(paths.signIn, { replace: true })
  }

  return (
    <Modal
      open={open}
      onClose={() => !signingOut && onClose()}
      title="Sign out of Paysplit?"
      description="You'll need to sign in again to see your dashboard."
      size="sm"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose} disabled={signingOut}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void handleSignOut()} loading={signingOut}>
            Sign out
          </Button>
        </div>
      }
    >
      <p className="text-sm text-gray-700">This signs you out on all your devices.</p>
    </Modal>
  )
}
