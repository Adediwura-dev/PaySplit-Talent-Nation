import type { Onboarding } from '@/api/types'
import { BriefcaseIcon, SplitIcon, UsersIcon, WalletIcon } from '@/components/ui'

export type SetupStep = 'income' | 'wallets' | 'recipients' | 'rules'

export interface SetupStepDef {
  key: SetupStep
  label: string
  sub: string
  icon: typeof BriefcaseIcon
  done: (o: Onboarding) => boolean
}

/** The four "Configure your Salary Partitions" steps, in order, with their checklist flag. */
export const steps: SetupStepDef[] = [
  {
    key: 'income',
    label: 'Income',
    sub: 'Salary Info',
    icon: BriefcaseIcon,
    done: (o) => o.setupChecklist.salaryDateSet,
  },
  {
    key: 'wallets',
    label: 'Wallets',
    sub: 'Savings Pocket',
    icon: WalletIcon,
    done: (o) => o.setupChecklist.hasWallet,
  },
  {
    key: 'recipients',
    label: 'Recipients',
    sub: 'Beneficiary',
    icon: UsersIcon,
    done: (o) => o.setupChecklist.hasBeneficiary,
  },
  {
    key: 'rules',
    label: 'Rules',
    sub: 'Split Strategy',
    icon: SplitIcon,
    done: (o) => o.setupChecklist.hasSplitRule,
  },
]

export function firstIncompleteStep(onboarding: Onboarding): SetupStep {
  return steps.find((s) => !s.done(onboarding))?.key ?? 'rules'
}
