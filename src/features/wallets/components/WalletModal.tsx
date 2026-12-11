import { useId } from 'react'
import type { ApiError } from '@/api/errors'
import type { CreateWalletInput, Wallet } from '@/api/wallets'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, Modal, useToast } from '@/components/ui'
import { createWallet, selectWalletMutation, updateWallet } from '../walletsSlice'
import { WalletForm } from './WalletForm'

export interface WalletModalProps {
  open: boolean
  onClose: () => void
  /** Present = edit mode. */
  wallet?: Wallet | null
  onSaved?: (wallet: Wallet) => void
}

/** "Create New Wallet" / "Edit Wallet" (designed without Figma: the onboarding step-2 form in a modal). */
export function WalletModal({ open, onClose, wallet, onSaved }: WalletModalProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectWalletMutation)
  const formId = useId()
  const saving = mutation.status === 'loading'
  const editing = Boolean(wallet)

  async function handleSubmit(input: CreateWalletInput): Promise<ApiError | null> {
    const result = wallet
      ? await dispatch(updateWallet({ id: wallet.id, input }))
      : await dispatch(createWallet(input))
    if (createWallet.fulfilled.match(result) || updateWallet.fulfilled.match(result)) {
      toast({
        title: editing ? 'Wallet updated' : 'Wallet created',
        description: `${result.payload.name} is ready for splits.`,
        variant: 'success',
      })
      onSaved?.(result.payload)
      onClose()
      return null
    }
    return result.payload ?? null
  }

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={editing ? 'Edit Wallet' : 'Create New Wallet'}
      description={
        editing
          ? 'Rename the wallet, change its category, colour or target.'
          : 'A savings pocket your salary is split into.'
      }
      size="md"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="lg" type="submit" form={formId} loading={saving}>
            {editing ? 'Save changes' : 'Create Wallet'}
          </Button>
        </div>
      }
    >
      {open && <WalletForm id={formId} initial={wallet ?? null} onSubmit={handleSubmit} />}
    </Modal>
  )
}
