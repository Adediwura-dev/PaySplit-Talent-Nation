import { client } from './client'
import type { Country, KycStatus, KycStepStatus, Onboarding } from './types'

export type KycStep = 'profile' | 'identity' | 'liveness' | 'completed'
export type NigeriaIdMethod = 'bvn' | 'nin'
export type InternationalDocumentType = 'passport' | 'drivers_license'

/** docs/api-samples/kyc.status.json, kyc.status.completed.json */
export interface KycStatusResponse {
  kycStatus: KycStatus
  currentStep: KycStep
  steps: {
    profile: {
      completed: boolean
      countryCode: string | null
      phoneNumber: string | null
      currencyCode: string | null
    }
    identity: {
      status: KycStepStatus
      region: 'nigeria' | 'international' | null
      method: NigeriaIdMethod | InternationalDocumentType | null
      maskedIdNumber: string | null
      failureReason: string | null
      attemptsRemaining: number
      retryAvailableAt: string | null
    }
    liveness: {
      status: KycStepStatus
      failureReason: string | null
      attemptsRemaining: number
      retryAvailableAt: string | null
    }
  }
  onboarding: Onboarding
}

/** docs/api-samples/kyc.liveness.json: the status plus the copy for the "Identity Approved" modal. */
export interface LivenessResponse extends KycStatusResponse {
  message: string
  detail: string
}

export interface UpdateProfileInput {
  countryCode: string
  phoneNumber: string
}

export interface NigeriaIdentityInput {
  method: NigeriaIdMethod
  idNumber: string
}

export interface InternationalIdentityInput {
  documentType: InternationalDocumentType
  front: File
  back?: File | undefined
}

export const kycApi = {
  countries: () => client.get<Country[]>('/kyc/countries').then((r) => r.data),

  status: () => client.get<KycStatusResponse>('/kyc/status').then((r) => r.data),

  updateProfile: (input: UpdateProfileInput) =>
    client.put<KycStatusResponse>('/kyc/profile', input).then((r) => r.data),

  verifyNigeria: (input: NigeriaIdentityInput) =>
    client.post<KycStatusResponse>('/kyc/identity/nigeria', input).then((r) => r.data),

  verifyInternational: ({ documentType, front, back }: InternationalIdentityInput) => {
    const form = new FormData()
    form.append('documentType', documentType)
    form.append('front', front)
    if (back) form.append('back', back)
    // Uploads get a longer timeout than JSON calls.
    return client
      .post<KycStatusResponse>('/kyc/identity/international', form, { timeout: 60_000 })
      .then((r) => r.data)
  },

  verifyLiveness: (selfie: Blob, fileName = 'selfie.jpg') => {
    const form = new FormData()
    form.append('selfie', selfie, fileName)
    return client
      .post<LivenessResponse>('/kyc/liveness', form, { timeout: 60_000 })
      .then((r) => r.data)
  },
}
