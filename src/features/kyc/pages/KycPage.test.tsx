import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { kycApi } from '@/api/kyc'
import { authedState, renderRoutes } from '@/test/render'
import {
  countriesFixture,
  identityDoneFixture,
  kycStatusFixture,
  profileDoneFixture,
} from '../kycFixtures'
import { Component as KycPage } from './KycPage'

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
vi.mock('@/api/auth', () => ({
  authApi: { me: vi.fn().mockResolvedValue({ user: {}, onboarding: {} }) },
}))

const routes: RouteObject[] = [
  { path: '/kyc', element: <KycPage /> },
  { path: '/dashboard', element: <h1>Dashboard</h1> },
]

function setup(status = kycStatusFixture()) {
  vi.mocked(kycApi.countries).mockResolvedValue(countriesFixture)
  vi.mocked(kycApi.status).mockResolvedValue(status)
  return renderRoutes(routes, { initialEntries: ['/kyc'], preloadedState: authedState() })
}

describe('KycPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })

  it('shows a skeleton, then the profile step driven by the status', async () => {
    setup()
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Profile Basics' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Profile Basics')
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('NG')
  })

  it('shows an error state with retry when the status fails to load', async () => {
    vi.mocked(kycApi.countries).mockResolvedValue(countriesFixture)
    vi.mocked(kycApi.status).mockRejectedValueOnce({
      status: 500,
      code: 'HTTP_500',
      message: 'Server error',
      network: false,
      offline: false,
    })
    renderRoutes(routes, { initialEntries: ['/kyc'], preloadedState: authedState() })
    expect(await screen.findByText("Couldn't load your verification status")).toBeInTheDocument()
    vi.mocked(kycApi.status).mockResolvedValue(kycStatusFixture())
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Profile Basics' })).toBeInTheDocument()
  })

  it('submits the profile and moves to the identity step', async () => {
    vi.mocked(kycApi.updateProfile).mockResolvedValue(profileDoneFixture)
    setup()
    await screen.findByRole('heading', { name: 'Profile Basics' })
    await userEvent.type(screen.getByLabelText('Mobile Phone Number'), '803 456 7890')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(kycApi.updateProfile).toHaveBeenCalledWith({
      countryCode: 'NG',
      phoneNumber: '803 456 7890',
    })
    expect(
      await screen.findByRole('heading', { name: 'Select Verification Region' }),
    ).toBeInTheDocument()
    // Nigeria allowed, international not, based on the country's methods
    expect(screen.getByRole('radio', { name: /Nigeria Identity/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /International ID/ })).toBeDisabled()
  })

  it('verifies a BVN and shows provider errors on the field', async () => {
    vi.mocked(kycApi.verifyNigeria)
      .mockRejectedValueOnce({
        status: 422,
        code: 'NAME_MISMATCH',
        message: 'mismatch',
        network: false,
        offline: false,
      })
      .mockResolvedValueOnce(identityDoneFixture)
    setup(profileDoneFixture)
    await screen.findByRole('heading', { name: 'Select Verification Region' })
    const field = screen.getByLabelText('BVN number')
    await userEvent.type(field, '123')
    await userEvent.click(screen.getByRole('button', { name: 'Verify BVN' }))
    expect(await screen.findByText('Enter the 11-digit number')).toBeInTheDocument()
    expect(kycApi.verifyNigeria).not.toHaveBeenCalled()

    await userEvent.clear(field)
    await userEvent.type(field, '00000000000')
    await userEvent.click(screen.getByRole('button', { name: 'Verify BVN' }))
    expect(
      await screen.findByText(/does not match the name on your PaySplit account/),
    ).toBeInTheDocument()

    await userEvent.clear(field)
    await userEvent.type(field, '22222222222')
    await userEvent.click(screen.getByRole('button', { name: 'Verify BVN' }))
    expect(kycApi.verifyNigeria).toHaveBeenLastCalledWith({
      method: 'bvn',
      idNumber: '22222222222',
    })
    expect(
      await screen.findByRole('heading', { name: 'Biometric Liveness Verification' }),
    ).toBeInTheDocument()
  })

  it('shows the back-of-document upload only for a driver’s licence and validates files', async () => {
    const gbProfile = {
      ...profileDoneFixture,
      steps: {
        ...profileDoneFixture.steps,
        profile: {
          completed: true,
          countryCode: 'GB',
          phoneNumber: '+447000000000',
          currencyCode: 'GBP',
        },
      },
    }
    setup(gbProfile)
    await screen.findByRole('heading', { name: 'Select Verification Region' })
    expect(screen.getByRole('radio', { name: /International ID/ })).toBeChecked()
    expect(screen.queryByLabelText(/Back of document/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: "Driver's License" }))
    expect(screen.getByLabelText(/Front of document/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Back of document/)).toBeInTheDocument()

    const tooBig = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText(/Front of document/), tooBig)
    expect(await screen.findByText(/under 2 MB/)).toBeInTheDocument()
    expect(screen.queryByAltText('Preview of the uploaded document')).not.toBeInTheDocument()

    const ok = new File([new Uint8Array(10)], 'front.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText(/Front of document/), ok)
    expect(await screen.findByAltText('Preview of the uploaded document')).toHaveAttribute(
      'src',
      'blob:preview',
    )
  })

  it('submits an uploaded selfie when no camera is available and shows the approved modal', async () => {
    vi.mocked(kycApi.verifyLiveness).mockResolvedValue({
      ...identityDoneFixture,
      kycStatus: 'approved',
      currentStep: 'completed',
      message: 'Identity approved',
      detail: 'Your BVN and liveness check have been authenticated by the provider.',
    })
    const { router } = setup(identityDoneFixture)
    await screen.findByRole('heading', { name: 'Biometric Liveness Verification' })
    // jsdom has no mediaDevices, so the upload fallback is shown
    const selfie = new File([new Uint8Array(10)], 'me.jpg', { type: 'image/jpeg' })
    await userEvent.upload(screen.getByLabelText(/^Selfie/), selfie)
    await userEvent.click(await screen.findByRole('button', { name: 'Use this photo' }))
    expect(kycApi.verifyLiveness).toHaveBeenCalledWith(selfie)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Identity approved' })).toBeInTheDocument()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Continue to Setup Checklist' }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
  })

  it('explains a 409 from liveness in plain words', async () => {
    vi.mocked(kycApi.verifyLiveness).mockRejectedValue({
      status: 409,
      code: 'HTTP_409',
      message: 'Conflict',
      network: false,
      offline: false,
    })
    setup(identityDoneFixture)
    await screen.findByRole('heading', { name: 'Biometric Liveness Verification' })
    await userEvent.upload(
      screen.getByLabelText(/^Selfie/),
      new File([new Uint8Array(10)], 'me.jpg', { type: 'image/jpeg' }),
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Use this photo' }))
    expect(
      await screen.findAllByText(/Finish the identity step before the liveness check/),
    ).not.toHaveLength(0)
  })
})
