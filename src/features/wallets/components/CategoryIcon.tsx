import type { JSX } from 'react'
import {
  AlertCircleIcon,
  BriefcaseIcon,
  HomeIcon,
  IdCardIcon,
  PlaneIcon,
  ShieldCheckIcon,
  UsersIcon,
  WalletIcon,
  type IconProps,
} from '@/components/ui'

const icons: Record<string, (props: IconProps) => JSX.Element> = {
  vacation: PlaneIcon,
  emergency: AlertCircleIcon,
  savings: WalletIcon,
  investment: BriefcaseIcon,
  'rent-housing': HomeIcon,
  'family-support': UsersIcon,
  'tax-compliance': ShieldCheckIcon,
  education: IdCardIcon,
}

export interface CategoryIconProps extends IconProps {
  slug: string
}

/** Icon per category slug (GET /categories); falls back to the wallet icon. */
export function CategoryIcon({ slug, ...props }: CategoryIconProps) {
  const Icon = icons[slug] ?? WalletIcon
  return <Icon {...props} />
}
