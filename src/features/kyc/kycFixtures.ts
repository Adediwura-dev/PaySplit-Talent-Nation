import type { KycStatusResponse } from '@/api/kyc'
import type { Country, Onboarding } from '@/api/types'

/** Test fixtures mirroring docs/api-samples/kyc.*.json. */
export const countriesFixture: Country[] = [
  {
    code: 'NG',
    name: 'Nigeria',
    dialCode: '+234',
    currency: 'NGN',
    region: 'nigeria',
    methods: ['bvn', 'nin'],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    currency: 'GBP',
    region: 'international',
    methods: ['passport', 'drivers_license'],
  },
]

export const onboardingFixture: Onboarding = {
  emailVerified: true,
  passwordSet: true,
  profileCompleted: false,
  kycStatus: 'not_started',
  kyc: { identityStatus: 'not_started', livenessStatus: 'not_started' },
  setupChecklist: {
    salaryDateSet: false,
    hasWallet: false,
    hasBeneficiary: false,
    hasSplitRule: false,
    completed: false,
  },
  progress: { signupCompleted: true, kycCompleted: false, setupCompleted: false, percent: 34 },
  nextStep: 'kyc',
}

export function kycStatusFixture(overrides: Partial<KycStatusResponse> = {}): KycStatusResponse {
  return {
    kycStatus: 'not_started',
    currentStep: 'profile',
    steps: {
      profile: { completed: false, countryCode: null, phoneNumber: null, currencyCode: null },
      identity: {
        status: 'not_started',
        region: null,
        method: null,
        maskedIdNumber: null,
        failureReason: null,
        attemptsRemaining: 3,
        retryAvailableAt: null,
      },
      liveness: {
        status: 'not_started',
        failureReason: null,
        attemptsRemaining: 5,
        retryAvailableAt: null,
      },
    },
    onboarding: onboardingFixture,
    ...overrides,
  }
}

export const profileDoneFixture = kycStatusFixture({
  currentStep: 'identity',
  steps: {
    ...kycStatusFixture().steps,
    profile: {
      completed: true,
      countryCode: 'NG',
      phoneNumber: '+2348030000000',
      currencyCode: 'NGN',
    },
  },
})

export const identityDoneFixture = kycStatusFixture({
  kycStatus: 'in_progress',
  currentStep: 'liveness',
  steps: {
    ...profileDoneFixture.steps,
    identity: {
      status: 'passed',
      region: 'nigeria',
      method: 'bvn',
      maskedIdNumber: '*******2222',
      failureReason: null,
      attemptsRemaining: 2,
      retryAvailableAt: null,
    },
  },
})
