import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address')
  .email('Enter a valid email address')

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'This field is required')
  .max(60, 'Must be 60 characters or fewer')

/** Contract: min 8 characters, must include uppercase, lowercase, digit and special character. */
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[0-9]/, 'Include a number')
  .regex(/[^A-Za-z0-9]/, 'Include a special character')

export const verificationCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code')

export const signUpDetailsSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
})
export type SignUpDetails = z.infer<typeof signUpDetailsSchema>

export const verifyCodeSchema = z.object({ code: verificationCodeSchema })
export type VerifyCodeForm = z.infer<typeof verifyCodeSchema>

export const createPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
export type CreatePasswordForm = z.infer<typeof createPasswordSchema>

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})
export type SignInForm = z.infer<typeof signInSchema>

export const forgotPasswordSchema = z.object({ email: emailSchema })
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>
