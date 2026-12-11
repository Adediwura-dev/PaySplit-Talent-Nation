import { setupApi } from '@/api/setup'
import { walletsApi, type WalletDetail } from '@/api/wallets'
import { makeStore } from '@/app/store'
import { kobo } from '@/lib/money'
import { onboardingFixture, walletFixture } from '@/features/dashboard/dashboardFixtures'
import { authedState } from '@/test/render'
import {
  createWallet,
  deleteWallet,
  fetchWallet,
  fetchWallets,
  moveWalletFunds,
  selectWalletDetail,
  selectWalletList,
  selectWalletMutation,
} from './walletsSlice'

vi.mock('@/api/wallets', () => ({
  walletsApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
    activity: vi.fn(),
    transactions: vi.fn(),
    accentColors: vi.fn(),
  },
}))
vi.mock('@/api/setup', () => ({ setupApi: { progress: vi.fn() } }))

const detailFixture = (id: string): WalletDetail => ({
  ...walletFixture({ id, name: `Wallet ${id}` }),
  stats: { availableBalance: kobo(1_000), totalAllocated: kobo(1_000), totalMovedBack: kobo(0) },
  linkedRule: null,
})

const apiError = (status: number, code: string, details?: Record<string, unknown>) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: {
      status,
      data: { statusCode: status, error: 'Error', message: code, code, ...details },
    },
  })

describe('walletsSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads the list and records failures as ApiError', async () => {
    vi.mocked(walletsApi.list).mockResolvedValueOnce([walletFixture()])
    const store = makeStore()
    await store.dispatch(fetchWallets())
    expect(selectWalletList(store.getState())).toMatchObject({ status: 'succeeded' })
    expect(selectWalletList(store.getState()).data).toHaveLength(1)

    vi.mocked(walletsApi.list).mockRejectedValueOnce(new Error('boom'))
    await store.dispatch(fetchWallets())
    const list = selectWalletList(store.getState())
    expect(list.status).toBe('failed')
    expect(list.error).toMatchObject({ message: expect.any(String) })
  })

  it('prepends a created wallet and refreshes the onboarding checklist', async () => {
    vi.mocked(walletsApi.list).mockResolvedValueOnce([walletFixture({ id: 'old' })])
    vi.mocked(walletsApi.create).mockResolvedValueOnce(walletFixture({ id: 'new', name: 'Rent' }))
    vi.mocked(setupApi.progress).mockResolvedValueOnce(
      onboardingFixture({
        setupChecklist: {
          salaryDateSet: true,
          hasWallet: true,
          hasBeneficiary: false,
          hasRule: false,
        },
      } as never),
    )
    const store = makeStore({ preloadedState: authedState() })
    await store.dispatch(fetchWallets())
    const result = await store.dispatch(
      createWallet({ name: 'Rent', categoryId: 'c1', accentColor: 'green', targetAmount: null }),
    )
    expect(createWallet.fulfilled.match(result)).toBe(true)
    expect(selectWalletList(store.getState()).data?.map((w) => w.id)).toEqual(['new', 'old'])
    expect(selectWalletMutation(store.getState()).status).toBe('succeeded')
    expect(setupApi.progress).toHaveBeenCalledTimes(1)
    expect(store.getState().auth.onboarding?.setupChecklist.hasWallet).toBe(true)
  })

  it('surfaces 409 WALLET_NAME_TAKEN as the mutation error', async () => {
    vi.mocked(walletsApi.create).mockRejectedValueOnce(apiError(409, 'WALLET_NAME_TAKEN'))
    const store = makeStore()
    const result = await store.dispatch(
      createWallet({ name: 'Dup', categoryId: 'c1', accentColor: 'green', targetAmount: null }),
    )
    expect(createWallet.rejected.match(result) && result.payload?.code).toBe('WALLET_NAME_TAKEN')
    expect(selectWalletMutation(store.getState())).toMatchObject({
      status: 'failed',
      error: { status: 409, code: 'WALLET_NAME_TAKEN' },
    })
  })

  it('ignores a stale detail response after navigating to another wallet', async () => {
    let resolveA: (w: WalletDetail) => void = () => undefined
    vi.mocked(walletsApi.get).mockImplementationOnce(
      () => new Promise<WalletDetail>((res) => (resolveA = res)),
    )
    vi.mocked(walletsApi.get).mockResolvedValueOnce(detailFixture('b'))
    const store = makeStore()
    const a = store.dispatch(fetchWallet('a'))
    await store.dispatch(fetchWallet('b'))
    resolveA(detailFixture('a'))
    await a
    expect(selectWalletDetail(store.getState()).data?.id).toBe('b')
  })

  it('removes a deleted wallet from the list and clears its detail', async () => {
    vi.mocked(walletsApi.list).mockResolvedValueOnce([
      walletFixture({ id: 'w1' }),
      walletFixture({ id: 'w2' }),
    ])
    vi.mocked(walletsApi.get).mockResolvedValueOnce(detailFixture('w1'))
    vi.mocked(walletsApi.remove).mockResolvedValueOnce(undefined)
    const store = makeStore()
    await store.dispatch(fetchWallets())
    await store.dispatch(fetchWallet('w1'))
    await store.dispatch(deleteWallet('w1'))
    expect(selectWalletList(store.getState()).data?.map((w) => w.id)).toEqual(['w2'])
    expect(selectWalletDetail(store.getState()).data).toBeNull()
  })

  it('keeps the server "available" amount on INSUFFICIENT_BALANCE', async () => {
    vi.mocked(walletsApi.move).mockRejectedValueOnce(
      apiError(422, 'INSUFFICIENT_BALANCE', { available: 5000 }),
    )
    const store = makeStore()
    const result = await store.dispatch(moveWalletFunds({ id: 'w1', amount: kobo(10_000) }))
    expect(moveWalletFunds.rejected.match(result) && result.payload?.details?.available).toBe(5000)
  })
})
