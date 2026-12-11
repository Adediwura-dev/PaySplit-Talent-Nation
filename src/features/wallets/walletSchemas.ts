import { z } from 'zod'
import { parseNaira } from '@/lib/money'

export const ACCENT_COLORS = [
  'green',
  'orange',
  'purple',
  'blue',
  'red',
  'yellow',
  'teal',
  'pink',
] as const

export const walletSchema = z
  .object({
    name: z.string().trim().min(1, 'Give the wallet a name').max(60, 'Keep it under 60 characters'),
    categoryId: z.string().min(1, 'Choose a category'),
    accentColor: z.enum(ACCENT_COLORS),
    noTarget: z.boolean(),
    targetAmount: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.noTarget) return
    const kobo = parseNaira(v.targetAmount)
    if (kobo === null || kobo <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetAmount'],
        message: 'Enter a target amount, or tick "No Targeted Amount"',
      })
    }
  })

export type WalletFormValues = z.infer<typeof walletSchema>

export const moveFundsSchema = z.object({
  amount: z.string().refine((v) => (parseNaira(v) ?? 0) > 0, 'Enter an amount greater than ₦0'),
})
export type MoveFundsValues = z.infer<typeof moveFundsSchema>
