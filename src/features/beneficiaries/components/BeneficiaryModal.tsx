import { useId } from 'react'
import type {
  BeneficiaryDetail,
  CreateBeneficiaryInput,
  UpdateBeneficiaryInput,
} from '@/api/beneficiaries'
import type { ApiError } from '@/api/errors'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, Modal, useToast } from '@/components/ui'
import {
  createBeneficiary,
  selectBeneficiaryMutation,
  updateBeneficiary,
} from '../beneficiariesSlice'
import { AddBeneficiaryForm, EditBeneficiaryForm } from './BeneficiaryForm'

export interface BeneficiaryModalProps {
  open: boolean
  onClose: () => void
  /** Present = edit mode. */
  beneficiary?: BeneficiaryDetail | null
  onSaved?: (beneficiary: BeneficiaryDetail) => void
}

/** "Add Recipient/Beneficiary" / "Edit Beneficiary" (designed without Figma: onboarding step-3 form in a modal). */
export function BeneficiaryModal({ open, onClose, beneficiary, onSaved }: BeneficiaryModalProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectBeneficiaryMutation)
  const formId = useId()
  const saving = mutation.status === 'loading'
  const editing = Boolean(beneficiary)

  async function handleAdd(input: CreateBeneficiaryInput): Promise<ApiError | null> {
    const result = await dispatch(createBeneficiary(input))
    if (createBeneficiary.fulfilled.match(result)) {
      toast({
        title: 'Beneficiary added',
        description: `${result.payload.accountName} can now receive splits.`,
        variant: 'success',
      })
      onSaved?.(result.payload)
      onClose()
      return null
    }
    return result.payload ?? null
  }

  async function handleEdit(input: UpdateBeneficiaryInput): Promise<ApiError | null> {
    if (!beneficiary) return null
    const result = await dispatch(updateBeneficiary({ id: beneficiary.id, input }))
    if (updateBeneficiary.fulfilled.match(result)) {
      toast({ title: 'Beneficiary updated', variant: 'success' })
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
      title={editing ? 'Edit Beneficiary' : 'Add Recipient/Beneficiary'}
      description={
        editing
          ? 'Change the category, narration or pause transfers.'
          : 'A person or account that receives part of your salary.'
      }
      size="md"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="lg" type="submit" form={formId} loading={saving}>
            {editing ? 'Save changes' : 'Add beneficiary'}
          </Button>
        </div>
      }
    >
      {open &&
        (beneficiary ? (
          <EditBeneficiaryForm id={formId} beneficiary={beneficiary} onSubmit={handleEdit} />
        ) : (
          <AddBeneficiaryForm id={formId} onSubmit={handleAdd} />
        ))}
    </Modal>
  )
}
