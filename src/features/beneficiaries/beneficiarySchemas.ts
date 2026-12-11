import { z } from 'zod'

export const addBeneficiarySchema = z.object({
  bankCode: z.string().min(1, 'Choose a bank'),
  accountNumber: z.string().regex(/^\d{10}$/, 'Enter the 10-digit account number'),
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().trim().max(100, 'Keep it under 100 characters'),
})
export type AddBeneficiaryValues = z.infer<typeof addBeneficiarySchema>

export const editBeneficiarySchema = z.object({
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().trim().max(100, 'Keep it under 100 characters'),
  status: z.enum(['active', 'paused']),
})
export type EditBeneficiaryValues = z.infer<typeof editBeneficiarySchema>
