import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RouteObject } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { setupApi } from '@/api/setup'
import { splitRulesApi } from '@/api/splitRules'
import { usersApi } from '@/api/users'
import { authedState, renderRoutes } from '@/test/render'
import { profileFixture } from '../settingsFixtures'
import { Component as SettingsPage } from './SettingsPage'

vi.setConfig({ testTimeout: 15_000 })

vi.mock('@/api/users', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
  ...(await importOriginal()),
  usersApi: {
    profile: vi.fn(),
    updatePersonalDetails: vi.fn(),
    updateNotificationPreferences: vi.fn(),
    uploadProfileImage: vi.fn(),
    removeProfileImage: vi.fn(),
  },
}))
vi.mock('@/api/auth', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
  ...(await importOriginal()),
  authApi: { changePassword: vi.fn(), logout: vi.fn() },
}))
vi.mock('@/api/setup', () => ({ setupApi: { upsertIncome: vi.fn() } }))
vi.mock('@/api/splitRules', () => ({ splitRulesApi: { summary: vi.fn() } }))
vi.mock('@/api/wallets', () => ({ walletsApi: { list: vi.fn().mockResolvedValue([]) } }))

const apiError = (status: number, code: string, message = code) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: { status, data: { statusCode: status, error: 'Error', message, code } },
  })

const routes: RouteObject[] = [
  { path: '/settings', element: <SettingsPage /> },
  { path: '/sign-in', element: <h1>Sign in</h1> },
]

function setup(profile = profileFixture()) {
  vi.mocked(usersApi.profile).mockResolvedValue(profile)
  return renderRoutes(routes, { initialEntries: ['/settings'], preloadedState: authedState() })
}

describe('SettingsPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the profile, masked account number and locked names', async () => {
    setup()
    expect(await screen.findByRole('heading', { name: 'Ada Okafor' })).toBeInTheDocument()
    expect(screen.getByText('Tier 2')).toBeInTheDocument()
    expect(screen.getByText('******6789')).toBeInTheDocument()
    expect(screen.queryByText('0123456789')).toBeNull()
    expect(screen.getByLabelText('First name')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Email address')).toHaveAttribute('readonly')
    expect(screen.getByText(/password/i, { selector: 'p' })).toBeInTheDocument()
  })

  it('sends only the changed field and maps INVALID_PHONE onto the phone field', async () => {
    const updated = profileFixture()
    updated.user.phoneNumber = '+2348031234567'
    vi.mocked(usersApi.updatePersonalDetails)
      .mockRejectedValueOnce(apiError(422, 'INVALID_PHONE'))
      .mockResolvedValueOnce(updated)
    setup()
    const phone = await screen.findByLabelText('Phone number')
    await userEvent.clear(phone)
    await userEvent.type(phone, '+2348031234567')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(
      await screen.findByText(/valid phone number in international format/),
    ).toBeInTheDocument()
    expect(usersApi.updatePersonalDetails).toHaveBeenCalledWith({ phoneNumber: '+2348031234567' })
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect((await screen.findAllByText('Details saved')).length).toBeGreaterThan(0)
  })

  it('explains NAME_LOCKED in plain language on the name field', async () => {
    const unlocked = profileFixture({ namesLocked: false })
    vi.mocked(usersApi.updatePersonalDetails).mockRejectedValueOnce(
      apiError(
        409,
        'NAME_LOCKED',
        'Your name is verified against your ID and can no longer be changed.',
      ),
    )
    setup(unlocked)
    const first = await screen.findByLabelText('First name')
    await userEvent.clear(first)
    await userEvent.type(first, 'Adaeze')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText(/verified against your ID/)).toBeInTheDocument()
    expect(usersApi.updatePersonalDetails).toHaveBeenCalledWith({ firstName: 'Adaeze' })
  })

  it('toggles a notification preference and rolls back with a toast on failure', async () => {
    vi.mocked(usersApi.updateNotificationPreferences).mockRejectedValueOnce(apiError(500, 'BOOM'))
    setup()
    const toggle = await screen.findByRole('switch', { name: 'Transfer updates' })
    expect(toggle).not.toBeChecked()
    await userEvent.click(toggle)
    expect((await screen.findAllByText("Couldn't save that preference")).length).toBeGreaterThan(0)
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'Transfer updates' })).not.toBeChecked(),
    )
    expect(usersApi.updateNotificationPreferences).toHaveBeenCalledWith({
      email: { transferUpdates: true },
    })
  })

  it('saves income and warns when the rules now exceed the salary', async () => {
    const profile = profileFixture()
    vi.mocked(setupApi.upsertIncome).mockResolvedValue({
      income: { ...profile.income!, monthlyAmount: 50_000_000 as never },
      onboarding: profile.onboarding,
    })
    vi.mocked(splitRulesApi.summary).mockResolvedValue({ overAllocated: true } as never)
    setup(profile)
    const amount = await screen.findByLabelText('Monthly salary amount')
    await userEvent.clear(amount)
    await userEvent.type(amount, '500,000')
    expect(screen.getByText(/Changing your salary changes your planned split/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save salary details' }))
    expect(
      await screen.findByText('Your split rules now plan more than your salary.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Review your split rules' })).toHaveAttribute(
      'href',
      '/split-rules',
    )
    expect(setupApi.upsertIncome).toHaveBeenCalledWith({
      employerName: 'Talent Nation',
      monthlyAmount: 50_000_000,
      paydayDay: 28,
    })
  })

  it('changes the password, keeps the new token and handles a wrong current password', async () => {
    vi.mocked(authApi.changePassword)
      .mockRejectedValueOnce(apiError(401, 'INVALID_CURRENT_PASSWORD'))
      .mockResolvedValueOnce({
        accessToken: 'new-token',
        tokenType: 'Bearer',
        expiresIn: 86400,
        user: profileFixture().user,
        onboarding: profileFixture().onboarding,
      })
    const { store } = setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Change password' }))
    const dialog = screen.getByRole('dialog', { name: 'Change password' })
    await userEvent.type(within(dialog).getByLabelText('Current password'), 'Wrong#Pass1')
    await userEvent.type(within(dialog).getByLabelText('New password'), 'NewP@ssword2')
    expect(within(dialog).getByText('At least 8 characters')).toHaveClass('text-success-700')
    await userEvent.type(within(dialog).getByLabelText('Confirm new password'), 'NewP@ssword2')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Update password' }))
    expect(
      await within(dialog).findByText('Your current password is incorrect.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('New password')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )

    await userEvent.clear(within(dialog).getByLabelText('Current password'))
    await userEvent.type(within(dialog).getByLabelText('Current password'), 'OldP@ssword1')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Update password' }))
    expect((await screen.findAllByText('Password changed')).length).toBeGreaterThan(0)
    expect(store.getState().auth.token).toBe('new-token')
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Change password' })).toBeNull(),
    )
  })

  it('rejects a bad image before upload and uploads a valid one', async () => {
    vi.mocked(usersApi.uploadProfileImage).mockResolvedValueOnce({
      message: 'ok',
      profileImageUrl: 'https://cdn.example/p.png',
    })
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Change profile photo' }))
    const dialog = screen.getByRole('dialog', { name: 'Change profile photo' })
    const input = within(dialog).getByLabelText('Choose a photo')
    // Browsers still allow "All files" in the picker, so the accept filter is bypassed here.
    await userEvent.upload(
      input,
      new File([new Uint8Array(10)], 'x.svg', { type: 'image/svg+xml' }),
      {
        applyAccept: false,
      },
    )
    expect(await within(dialog).findByText('Use a PNG, JPG or WebP image.')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Upload photo' })).toBeDisabled()
    await userEvent.upload(input, new File([new Uint8Array(10)], 'me.png', { type: 'image/png' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Upload photo' }))
    expect((await screen.findAllByText('Profile photo updated')).length).toBeGreaterThan(0)
    expect(usersApi.uploadProfileImage).toHaveBeenCalledTimes(1)
  })

  it('signs out from the settings page', async () => {
    vi.mocked(authApi.logout).mockResolvedValue({ message: 'bye' })
    const { router } = setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign out' }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
  })
})
