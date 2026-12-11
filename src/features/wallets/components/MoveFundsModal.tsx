import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import type { WalletDetail } from '@/api/wallets'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, Modal, MoneyInput, MoveIcon, useToast } from '@/components/ui'
import { formatNaira, kobo, parseNaira } from '@/lib/money'
import { moveFundsSchema, type MoveFundsValues } from '../walletSchemas'
import { moveWalletFunds, selectWalletMutation } from '../walletsSlice'

export interface MoveFundsModalProps {
  open: boolean
  onClose: () => void
  wallet: WalletDetail
  onMoved: () => void
}

/** "Move" money from a wallet back to the salary account (designed without Figma). */
export function MoveFundsModal({ open, onClose, wallet, onMoved }: MoveFundsModalProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectWalletMutation)
  const formId = useId()
  const saving = mutation.status === 'loading'
  const { control, handleSubmit, setError, formState } = useForm<MoveFundsValues>({
    resolver: zodResolver(moveFundsSchema),
    defaultValues: { amount: '' },
  })
  const available = wallet.stats.availableBalance

  async function submit(values: MoveFundsValues) {
    const amount = parseNaira(values.amount)
    if (amount === null) return
    if (amount > available) {
      setError('amount', {
        type: 'validate',
        message: `Only ${formatNaira(available)} is available in this wallet`,
      })
      return
    }
    const result = await dispatch(moveWalletFunds({ id: wallet.id, amount }))
    if (moveWalletFunds.fulfilled.match(result)) {
      toast({ title: `${formatNaira(amount)} moved to your salary account`, variant: 'success' })
      onMoved()
      onClose()
      return
    }
    const error = result.payload
    const serverAvailable = error?.details?.available
    if (error?.code === 'INSUFFICIENT_BALANCE' && Number.isInteger(serverAvailable)) {
      setError('amount', {
        type: 'server',
        message: `Only ${formatNaira(kobo(serverAvailable as number))} is available in this wallet`,
      })
    } else {
      setError('amount', {
        type: 'server',
        message: error?.message ?? 'Something went wrong. Try again.',
      })
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title="Move money back"
      description={`Transfer from ${wallet.name} to your salary account. Available: ${formatNaira(available)}.`}
      size="sm"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            size="lg"
            type="submit"
            form={formId}
            loading={saving}
            leadingIcon={<MoveIcon size={18} />}
          >
            Move
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit(submit)} noValidate>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <MoneyInput
              label="Amount"
              placeholder="e.g 50,000"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              error={formState.errors.amount?.message}
            />
          )}
        />
      </form>
    </Modal>
  )
}
