import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { ApiError } from '@/api/errors'
import { Button, FlaskIcon, Input, Modal, MoneyInput } from '@/components/ui'
import { applyFieldErrors } from '@/lib/formErrors'
import { parseNaira, type Kobo } from '@/lib/money'

const schema = z.object({
  amount: z.string().refine((v) => (parseNaira(v) ?? 0) > 0, 'Enter an amount greater than ₦0'),
  senderName: z.string().trim().max(80, 'Keep it under 80 characters'),
  narration: z.string().trim().max(120, 'Keep it under 120 characters'),
})
type Form = z.infer<typeof schema>

export interface SimulateCreditModalProps {
  open: boolean
  onClose: () => void
  submitting: boolean
  /** Default to the configured monthly salary so a split auto-runs. */
  defaultAmount: string
  onSubmit: (input: {
    amount: Kobo
    senderName?: string
    narration?: string
  }) => Promise<ApiError | null>
}

/** Sandbox-only control, shown when VITE_ENABLE_SIMULATION=true. */
export function SimulateCreditModal({
  open,
  onClose,
  submitting,
  defaultAmount,
  onSubmit,
}: SimulateCreditModalProps) {
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    values: { amount: defaultAmount, senderName: 'Acme Ltd', narration: 'Monthly salary' },
  })
  const { control, register, handleSubmit, setError, formState } = form

  async function submit(values: Form) {
    const amount = parseNaira(values.amount)
    if (amount === null) return
    const error = await onSubmit({
      amount,
      ...(values.senderName ? { senderName: values.senderName } : {}),
      ...(values.narration ? { narration: values.narration } : {}),
    })
    if (error && !applyFieldErrors(error, setError, ['amount', 'senderName', 'narration'])) {
      setError('amount', { type: 'server', message: error.message })
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      title="Simulate a salary credit"
      description="Sandbox only: fakes your employer paying salary into your PaySplit account. Amounts of at least half your expected salary trigger an automatic split."
      size="sm"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            size="lg"
            type="submit"
            form="simulate-credit-form"
            loading={submitting}
            leadingIcon={<FlaskIcon size={18} />}
          >
            Credit account
          </Button>
        </div>
      }
    >
      <form
        id="simulate-credit-form"
        onSubmit={handleSubmit(submit)}
        noValidate
        className="grid gap-4"
      >
        <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700">
          Testing feature. No real money moves.
        </p>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <MoneyInput
              label="Amount"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              error={formState.errors.amount?.message}
            />
          )}
        />
        <Input
          label="Sender name"
          hint='Shown as "Transfer from …"'
          error={formState.errors.senderName?.message}
          {...register('senderName')}
        />
        <Input
          label="Narration"
          error={formState.errors.narration?.message}
          {...register('narration')}
        />
      </form>
    </Modal>
  )
}
