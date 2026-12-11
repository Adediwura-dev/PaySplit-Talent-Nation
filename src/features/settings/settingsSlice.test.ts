import { usersApi } from '@/api/users'
import { setupApi } from '@/api/setup'
import { splitRulesApi } from '@/api/splitRules'
import { makeStore } from '@/app/store'
import { authedState } from '@/test/render'
import { profileFixture } from './settingsFixtures'
import {
  fetchProfile,
  saveIncome,
  selectProfile,
  selectTogglesPending,
  toggleNotificationPreference,
  updatePersonalDetails,
  uploadProfileImage,
} from './settingsSlice'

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
vi.mock('@/api/setup', () => ({ setupApi: { upsertIncome: vi.fn() } }))
vi.mock('@/api/splitRules', () => ({ splitRulesApi: { summary: vi.fn() } }))

const apiError = (status: number, code: string) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: { status, data: { statusCode: status, error: 'Error', message: code, code } },
  })

async function storeWithProfile() {
  const store = makeStore({ preloadedState: authedState() })
  vi.mocked(usersApi.profile).mockResolvedValueOnce(profileFixture())
  await store.dispatch(fetchProfile())
  return store
}

describe('settingsSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('flips a notification toggle at once and keeps the server value on success', async () => {
    const store = await storeWithProfile()
    let resolve!: (v: never) => void
    vi.mocked(usersApi.updateNotificationPreferences).mockImplementationOnce(
      () => new Promise((r) => (resolve = r as never)),
    )
    const pending = store.dispatch(
      toggleNotificationPreference({ channel: 'sms', topic: 'splitCompleted', value: true }),
    )
    const prefs = () => selectProfile(store.getState()).data!.notificationPreferences.preferences
    expect(prefs().sms.splitCompleted).toBe(true)
    expect(selectTogglesPending(store.getState())['sms.splitCompleted']).toBe(true)
    const server = profileFixture().notificationPreferences
    server.preferences.sms.splitCompleted = true
    resolve(server as never)
    await pending
    expect(prefs().sms.splitCompleted).toBe(true)
    expect(selectTogglesPending(store.getState())).toEqual({})
    expect(usersApi.updateNotificationPreferences).toHaveBeenCalledWith({
      sms: { splitCompleted: true },
    })
  })

  it('rolls a toggle back when the PUT fails', async () => {
    const store = await storeWithProfile()
    vi.mocked(usersApi.updateNotificationPreferences).mockRejectedValueOnce(apiError(500, 'BOOM'))
    const result = await store.dispatch(
      toggleNotificationPreference({ channel: 'email', topic: 'transferUpdates', value: true }),
    )
    expect(toggleNotificationPreference.rejected.match(result)).toBe(true)
    const prefs = selectProfile(store.getState()).data!.notificationPreferences.preferences
    expect(prefs.email.transferUpdates).toBe(false)
    expect(selectTogglesPending(store.getState())).toEqual({})
  })

  it('updates the signed-in user when personal details change', async () => {
    const store = await storeWithProfile()
    const updated = profileFixture()
    updated.user.phoneNumber = '+2348031234567'
    vi.mocked(usersApi.updatePersonalDetails).mockResolvedValueOnce(updated)
    await store.dispatch(updatePersonalDetails({ phoneNumber: '+2348031234567' }))
    expect(store.getState().auth.user?.phoneNumber).toBe('+2348031234567')
    expect(selectProfile(store.getState()).data?.user.phoneNumber).toBe('+2348031234567')
  })

  it('reports over-allocation after saving income (and tolerates a failed summary)', async () => {
    const store = await storeWithProfile()
    const income = { ...profileFixture().income!, monthlyAmount: 50_000_000 as never }
    vi.mocked(setupApi.upsertIncome).mockResolvedValue({
      income,
      onboarding: profileFixture().onboarding,
    })
    vi.mocked(splitRulesApi.summary).mockResolvedValueOnce({ overAllocated: true } as never)
    const first = await store.dispatch(
      saveIncome({ employerName: 'X', monthlyAmount: income.monthlyAmount, paydayDay: 28 }),
    )
    expect(saveIncome.fulfilled.match(first) && first.payload.overAllocated).toBe(true)
    expect(store.getState().settings.incomeOverAllocated).toBe(true)
    vi.mocked(splitRulesApi.summary).mockRejectedValueOnce(apiError(500, 'BOOM'))
    const second = await store.dispatch(
      saveIncome({ employerName: 'X', monthlyAmount: income.monthlyAmount, paydayDay: 28 }),
    )
    expect(saveIncome.fulfilled.match(second) && second.payload.overAllocated).toBeNull()
  })

  it('stores the new image URL on the profile and the signed-in user', async () => {
    const store = await storeWithProfile()
    vi.mocked(usersApi.uploadProfileImage).mockResolvedValueOnce({
      message: 'ok',
      profileImageUrl: 'https://cdn.example/p.png',
    })
    await store.dispatch(
      uploadProfileImage(new File([new Uint8Array(4)], 'p.png', { type: 'image/png' })),
    )
    expect(store.getState().auth.user?.profileImageUrl).toBe('https://cdn.example/p.png')
    expect(selectProfile(store.getState()).data?.user.profileImageUrl).toBe(
      'https://cdn.example/p.png',
    )
  })
})
