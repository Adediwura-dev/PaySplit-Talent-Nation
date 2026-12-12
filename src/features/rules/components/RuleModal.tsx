import { useId } from 'react'
import type { ApiError } from '@/api/errors'
import type { CreateSplitRuleInput, SplitRule } from '@/api/splitRules'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, Modal, useToast } from '@/components/ui'
import { createRule, selectRuleMutation, updateRule } from '../rulesSlice'
import { RuleForm, type RulePreset } from './RuleForm'

export interface RuleModalProps {
  open: boolean
  onClose: () => void
  /** Present = edit mode (designed without Figma: the Create Split Rule frame reused). */
  rule?: SplitRule | null
  /** Create mode: preselect this destination (opened from its detail page or form). */
  preset?: RulePreset | null
  onSaved?: (rule: SplitRule) => void
}

/** "Create Split Rule" (docs/design/split-rules/create-rule-modal.png) / "Edit Split Rule". */
export function RuleModal({ open, onClose, rule, preset, onSaved }: RuleModalProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const mutation = useAppSelector(selectRuleMutation)
  const formId = useId()
  const saving = mutation.status === 'loading'
  const editing = Boolean(rule)

  async function handleSubmit(input: CreateSplitRuleInput): Promise<ApiError | null> {
    const result = rule
      ? await dispatch(updateRule({ id: rule.id, input }))
      : await dispatch(createRule(input))
    if (createRule.fulfilled.match(result) || updateRule.fulfilled.match(result)) {
      toast({
        title: editing ? 'Rule updated' : 'Split rule activated',
        description: `${result.payload.name} sends ${result.payload.displayValue} to ${result.payload.destination.name} every pay cycle.`,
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
      title={editing ? 'Edit Split Rule' : 'Create Split Rule'}
      description={
        editing
          ? 'Change where this part of your salary goes, or how much.'
          : 'Configure automatic distribution of incoming funds according to this rule.'
      }
      size="md"
      footer={
        <Button size="lg" type="submit" form={formId} fullWidth loading={saving}>
          {editing ? 'Save changes' : 'Activate Split Rule'}
        </Button>
      }
    >
      {open && (
        <RuleForm
          id={formId}
          initial={rule ?? null}
          preset={preset ?? null}
          onSubmit={handleSubmit}
        />
      )}
    </Modal>
  )
}
