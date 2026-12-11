import { client } from './client'
import type { Kobo } from '@/lib/money'
import type { Category } from './types'

export type AccentColor =
  'green' | 'orange' | 'purple' | 'blue' | 'red' | 'yellow' | 'teal' | 'pink'

/** docs/api-samples/wallets.list.json, wallets.create.json */
export interface Wallet {
  id: string
  name: string
  category: Category
  accentColor: AccentColor
  accentHex: string
  targetAmount: Kobo | null
  balance: Kobo
  progressPercent: number | null
  currency: string
  createdAt: string
  updatedAt: string
}

export const walletsApi = {
  list: () => client.get<Wallet[]>('/wallets').then((r) => r.data),
}
