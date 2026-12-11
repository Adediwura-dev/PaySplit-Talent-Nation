/**
 * Shared response types. The contract (docs/openapi.yaml) has no response schemas, so these
 * were derived from real sandbox responses in docs/api-samples/ (see docs/api-notes.md).
 */

export interface Pagination {
  total: number
  page: number
  limit: number
  pages: number
}

export interface Paginated<T> {
  data: T[]
  pagination: Pagination
}

export interface PageQuery {
  page?: number
  limit?: number
}

export type KycStatus = 'not_started' | 'in_progress' | 'pending' | 'approved' | 'rejected'
export type KycStepStatus = 'not_started' | 'pending' | 'passed' | 'failed'

/** docs/api-samples/auth.me.json */
export interface User {
  id: string
  createdAt: string
  updatedAt: string
  email: string
  firstName: string
  lastName: string
  phoneNumber: string | null
  countryCode: string | null
  currencyCode: string | null
  profileImageUrl: string | null
  isEmailVerified: boolean
  passwordSetAt: string | null
  kycStatus: KycStatus
  isActive: boolean
  lastLoginAt: string | null
  role: 'user' | string
}

export interface SetupChecklist {
  salaryDateSet: boolean
  hasWallet: boolean
  hasBeneficiary: boolean
  hasSplitRule: boolean
  completed: boolean
}

export type OnboardingNextStep = 'kyc' | 'setup' | 'dashboard' | string

/** Returned by login, /auth/me, /setup/progress, /dashboard/summary, /kyc/status. */
export interface Onboarding {
  emailVerified: boolean
  passwordSet: boolean
  profileCompleted: boolean
  kycStatus: KycStatus
  kyc: { identityStatus: KycStepStatus; livenessStatus: KycStepStatus }
  setupChecklist: SetupChecklist
  progress: {
    signupCompleted: boolean
    kycCompleted: boolean
    setupCompleted: boolean
    percent: number
  }
  nextStep: OnboardingNextStep
}

/** docs/api-samples/categories.list.json */
export interface Category {
  id: string
  name: string
  slug: string
}

/** docs/api-samples/kyc.countries.json */
export interface Country {
  code: string
  name: string
  dialCode: string
  currency: string
  region: 'nigeria' | 'international'
  methods: Array<'bvn' | 'nin' | 'passport' | 'drivers_license'>
}
