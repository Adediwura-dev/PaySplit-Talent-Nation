import { makeStore } from '@/app/store'
import { kycApi } from '@/api/kyc'
import { authedState } from '@/test/render'
import {
  countriesFixture,
  identityDoneFixture,
  kycStatusFixture,
  profileDoneFixture,
} from './kycFixtures'
import {
  fetchCountries,
  fetchKycStatus,
  submitProfile,
  verifyLiveness,
  verifyNigeria,
} from './kycSlice'

vi.mock('@/api/kyc', () => ({
  kycApi: {
    countries: vi.fn(),
    status: vi.fn(),
    updateProfile: vi.fn(),
    verifyNigeria: vi.fn(),
    verifyInternational: vi.fn(),
    verifyLiveness: vi.fn(),
  },
}))

describe('kycSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads countries and status', async () => {
    vi.mocked(kycApi.countries).mockResolvedValue(countriesFixture)
    vi.mocked(kycApi.status).mockResolvedValue(kycStatusFixture())
    const store = makeStore({ preloadedState: authedState() })
    await Promise.all([store.dispatch(fetchCountries()), store.dispatch(fetchKycStatus())])
    expect(store.getState().kyc.countries.items).toHaveLength(2)
    expect(store.getState().kyc.status.data?.currentStep).toBe('profile')
    // onboarding from the status feeds the auth slice
    expect(store.getState().auth.onboarding?.nextStep).toBe('kyc')
  })

  it('advances the status after each step and surfaces step errors', async () => {
    vi.mocked(kycApi.updateProfile).mockResolvedValue(profileDoneFixture)
    vi.mocked(kycApi.verifyNigeria).mockRejectedValue({
      status: 422,
      code: 'NAME_MISMATCH',
      message: 'Name mismatch',
      network: false,
      offline: false,
    })
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(submitProfile({ countryCode: 'NG', phoneNumber: '803 456 7890' }))
    expect(store.getState().kyc.status.data?.currentStep).toBe('identity')
    const result = await store.dispatch(verifyNigeria({ method: 'bvn', idNumber: '00000000000' }))
    expect(verifyNigeria.rejected.match(result)).toBe(true)
    expect(store.getState().kyc.submit).toMatchObject({
      status: 'failed',
      error: { code: 'NAME_MISMATCH' },
    })
    expect(store.getState().kyc.status.data?.currentStep).toBe('identity')
  })

  it('keeps the approval copy after a successful liveness check', async () => {
    vi.mocked(kycApi.verifyLiveness).mockResolvedValue({
      ...identityDoneFixture,
      kycStatus: 'approved',
      currentStep: 'completed',
      message: 'Identity approved',
      detail: 'Your BVN and liveness check have been authenticated by the provider.',
    })
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(verifyLiveness(new Blob(['x'], { type: 'image/jpeg' })))
    expect(store.getState().kyc.approval?.message).toBe('Identity approved')
    expect(store.getState().kyc.status.data?.currentStep).toBe('completed')
  })
})
