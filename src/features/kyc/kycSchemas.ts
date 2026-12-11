import { z } from 'zod'

export const profileSchema = z.object({
  countryCode: z.string().min(1, 'Choose your country'),
  phoneNumber: z
    .string()
    .trim()
    .min(1, 'Enter your mobile number')
    .refine((v) => /^[+\d][\d\s()-]{5,19}$/.test(v) && v.replace(/\D/g, '').length >= 7, {
      message: 'Enter a valid mobile number',
    }),
})
export type ProfileForm = z.infer<typeof profileSchema>

export const nigeriaIdentitySchema = z.object({
  method: z.enum(['bvn', 'nin']),
  idNumber: z
    .string()
    .trim()
    .regex(/^\d{11}$/, 'Enter the 11-digit number'),
})
export type NigeriaIdentityForm = z.infer<typeof nigeriaIdentitySchema>

/** Strip the country dial code from a stored international number so the local part is editable. */
export function localPhone(phone: string | null, dialCode: string | undefined): string {
  if (!phone) return ''
  if (dialCode && phone.startsWith(dialCode)) return phone.slice(dialCode.length)
  return phone
}
