import {
  changedFields,
  changePasswordSchema,
  incomeFromForm,
  incomeSchema,
  initials,
  passwordRequirements,
  personalDetailsSchema,
  validateProfileImage,
} from './settingsSchemas'

const file = (name: string, type: string, size: number) =>
  new File([new Uint8Array(size)], name, { type })

describe('personalDetailsSchema', () => {
  it('accepts international and local phone numbers, or none', () => {
    expect(
      personalDetailsSchema.safeParse({
        firstName: 'Ada',
        lastName: 'Okafor',
        phoneNumber: '+234 803 456 7890',
      }).success,
    ).toBe(true)
    expect(
      personalDetailsSchema.safeParse({
        firstName: 'Ada',
        lastName: 'Okafor',
        phoneNumber: '08034567890',
      }).success,
    ).toBe(true)
    expect(
      personalDetailsSchema.safeParse({ firstName: 'Ada', lastName: 'Okafor', phoneNumber: '' })
        .success,
    ).toBe(true)
  })
  it('rejects junk phone numbers and empty names', () => {
    const bad = personalDetailsSchema.safeParse({
      firstName: 'Ada',
      lastName: 'Okafor',
      phoneNumber: '12',
    })
    expect(bad.success).toBe(false)
    expect(
      personalDetailsSchema.safeParse({ firstName: '', lastName: 'Okafor', phoneNumber: '' })
        .success,
    ).toBe(false)
  })
})

describe('changedFields', () => {
  it('returns only the keys that differ', () => {
    const saved = { firstName: 'Ada', lastName: 'Okafor', phoneNumber: '+2348030000000' }
    expect(changedFields(saved, { ...saved, phoneNumber: '+2348031234567' })).toEqual({
      phoneNumber: '+2348031234567',
    })
    expect(changedFields(saved, saved)).toEqual({})
  })
})

describe('incomeSchema', () => {
  it('converts naira text to kobo and the payday to a number', () => {
    const parsed = incomeSchema.parse({
      employerName: ' Talent Nation ',
      monthlyAmount: '850,000.50',
      paydayDay: '31',
    })
    expect(incomeFromForm(parsed)).toEqual({
      employerName: 'Talent Nation',
      monthlyAmount: 85_000_050,
      paydayDay: 31,
    })
  })
  it('rejects amounts under ₦1, bad days and short employer names', () => {
    expect(
      incomeSchema.safeParse({ employerName: 'A', monthlyAmount: '1', paydayDay: '1' }).success,
    ).toBe(false)
    expect(
      incomeSchema.safeParse({ employerName: 'Acme', monthlyAmount: '0.50', paydayDay: '1' })
        .success,
    ).toBe(false)
    expect(
      incomeSchema.safeParse({ employerName: 'Acme', monthlyAmount: '10', paydayDay: '32' })
        .success,
    ).toBe(false)
    expect(
      incomeSchema.safeParse({ employerName: 'Acme', monthlyAmount: 'abc', paydayDay: '1' })
        .success,
    ).toBe(false)
  })
})

describe('changePasswordSchema', () => {
  const valid = {
    currentPassword: 'OldP@ssword1',
    newPassword: 'NewP@ssword2',
    confirmPassword: 'NewP@ssword2',
  }
  it('accepts a strong, confirmed, different password', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true)
  })
  it('flags mismatch on confirmPassword and reuse on newPassword', () => {
    const mismatch = changePasswordSchema.safeParse({ ...valid, confirmPassword: 'x' })
    expect(mismatch.success).toBe(false)
    if (!mismatch.success) expect(mismatch.error.issues[0]?.path).toEqual(['confirmPassword'])
    const same = changePasswordSchema.safeParse({
      ...valid,
      newPassword: valid.currentPassword,
      confirmPassword: valid.currentPassword,
    })
    expect(same.success).toBe(false)
    if (!same.success) expect(same.error.issues.some((i) => i.path[0] === 'newPassword')).toBe(true)
  })
  it('enforces the signup strength rules', () => {
    expect(
      changePasswordSchema.safeParse({
        ...valid,
        newPassword: 'weakweak',
        confirmPassword: 'weakweak',
      }).success,
    ).toBe(false)
  })
})

describe('passwordRequirements', () => {
  it('tracks each rule live', () => {
    expect(passwordRequirements('').every((r) => !r.met)).toBe(true)
    expect(passwordRequirements('Abcdefg1!').every((r) => r.met)).toBe(true)
    expect(passwordRequirements('abcdefg1!').find((r) => r.label.includes('uppercase'))?.met).toBe(
      false,
    )
  })
})

describe('validateProfileImage', () => {
  it('accepts PNG, JPG and WebP up to 5MB', () => {
    expect(validateProfileImage(file('a.png', 'image/png', 10))).toBeNull()
    expect(validateProfileImage(file('a.jpeg', 'image/jpeg', 5 * 1024 * 1024))).toBeNull()
    expect(validateProfileImage(file('a.webp', 'image/webp', 10))).toBeNull()
  })
  it('rejects SVG, other types, empty and oversized files', () => {
    expect(validateProfileImage(file('a.svg', 'image/svg+xml', 10))).toMatch(/PNG, JPG or WebP/)
    expect(validateProfileImage(file('a.png', 'image/svg+xml', 10))).toMatch(/PNG, JPG or WebP/)
    expect(validateProfileImage(file('a.gif', 'image/gif', 10))).toMatch(/PNG, JPG or WebP/)
    expect(validateProfileImage(file('a.png', 'image/png', 0))).toMatch(/empty/)
    expect(validateProfileImage(file('a.png', 'image/png', 5 * 1024 * 1024 + 1))).toMatch(
      /under 5 MB/,
    )
  })
})

describe('initials', () => {
  it('uses the first letters, then the email, then a placeholder', () => {
    expect(initials('Ada', 'Okafor')).toBe('AO')
    expect(initials(null, null, 'zed@example.com')).toBe('Z')
    expect(initials(null, null)).toBe('?')
  })
})
