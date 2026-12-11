import { z } from 'zod'
import { PROFILE_IMAGE_MAX_BYTES, PROFILE_IMAGE_TYPES } from '@/api/users'
import { validateImageFile } from '@/lib/files'
import { parseNaira, type Kobo } from '@/lib/money'
import { nameSchema, passwordSchema } from '@/lib/validation'

export const personalDetailsSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  /** Optional; international (+234…) or the local format of the KYC country. */
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (/^\+?[\d\s()-]{6,20}$/.test(v) && v.replace(/\D/g, '').length >= 7),
      { message: 'Enter a valid phone number' },
    ),
})
export type PersonalDetailsForm = z.infer<typeof personalDetailsSchema>

/** Only the fields that differ from the saved values are sent with PATCH. */
export function changedFields<T extends Record<string, string>>(saved: T, current: T): Partial<T> {
  const diff: Partial<T> = {}
  for (const key of Object.keys(current) as Array<keyof T>) {
    if (current[key] !== saved[key]) diff[key] = current[key]
  }
  return diff
}

export const incomeSchema = z.object({
  employerName: z
    .string()
    .trim()
    .min(2, 'Enter your employer (at least 2 characters)')
    .max(120, 'Must be 120 characters or fewer'),
  /** Naira text; converted with parseNaira on submit. */
  monthlyAmount: z
    .string()
    .trim()
    .min(1, 'Enter your monthly salary')
    .refine((v) => {
      const kobo = parseNaira(v)
      return kobo !== null && kobo >= 100
    }, 'Enter an amount of at least ₦1'),
  paydayDay: z
    .string()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 31, 'Choose a day'),
})
export type IncomeForm = z.infer<typeof incomeSchema>

export function incomeFromForm(values: IncomeForm): {
  employerName: string
  monthlyAmount: Kobo
  paydayDay: number
} {
  return {
    employerName: values.employerName.trim(),
    monthlyAmount: parseNaira(values.monthlyAmount) as Kobo,
    paydayDay: Number(values.paydayDay),
  }
}

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: 'Choose a password different from your current one',
    path: ['newPassword'],
  })
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>

export interface PasswordRequirement {
  label: string
  met: boolean
}

/** The signup rules as a live checklist (same regexes as `passwordSchema`). */
export function passwordRequirements(value: string): PasswordRequirement[] {
  return [
    { label: 'At least 8 characters', met: value.length >= 8 },
    { label: 'An uppercase letter', met: /[A-Z]/.test(value) },
    { label: 'A lowercase letter', met: /[a-z]/.test(value) },
    { label: 'A number', met: /[0-9]/.test(value) },
    { label: 'A special character', met: /[^A-Za-z0-9]/.test(value) },
  ]
}

/**
 * Client-side check before the upload (contract: PNG, JPG or WebP, max 5MB). SVG and other
 * types are refused here and again by the API (422 INVALID_IMAGE).
 */
export function validateProfileImage(file: File): string | null {
  return validateImageFile(file, { maxBytes: PROFILE_IMAGE_MAX_BYTES, types: PROFILE_IMAGE_TYPES })
}

/** "Ada Okafor" → "AO"; falls back to the first letter of the email. */
export function initials(firstName: string | null, lastName: string | null, email = ''): string {
  const letters = [firstName, lastName]
    .map((part) => part?.trim().charAt(0).toUpperCase() ?? '')
    .join('')
  return letters || email.charAt(0).toUpperCase() || '?'
}
