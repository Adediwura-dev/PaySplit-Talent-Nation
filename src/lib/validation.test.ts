import { passwordSchema, verificationCodeSchema, createPasswordSchema } from './validation'

describe('validation schemas', () => {
  it('enforces the contract password policy', () => {
    expect(passwordSchema.safeParse('P@ssw0rd').success).toBe(true)
    expect(passwordSchema.safeParse('password').success).toBe(false)
    expect(passwordSchema.safeParse('PASSWORD1!').success).toBe(false)
    expect(passwordSchema.safeParse('Passw0rd').success).toBe(false)
    expect(passwordSchema.safeParse('P@ss1').success).toBe(false)
  })

  it('requires exactly six digits for codes', () => {
    expect(verificationCodeSchema.safeParse('184269').success).toBe(true)
    expect(verificationCodeSchema.safeParse('18426').success).toBe(false)
    expect(verificationCodeSchema.safeParse('18426a').success).toBe(false)
  })

  it('requires matching confirmation', () => {
    const r = createPasswordSchema.safeParse({ password: 'P@ssw0rd', confirmPassword: 'P@ssw0rd!' })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.path).toEqual(['confirmPassword'])
  })
})
