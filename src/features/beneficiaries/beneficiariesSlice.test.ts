import {
  beneficiariesApi,
  type Beneficiary,
  type BeneficiaryDetail,
  type ResolvedAccount,
} from '@/api/beneficiaries'
import type { Paginated } from '@/api/types'
import { makeStore } from '@/app/store'
import { kobo } from '@/lib/money'
import {
  createBeneficiary,
  deleteBeneficiary,
  fetchBeneficiaries,
  resolveAccount,
  selectBeneficiaryList,
  selectResolve,
  updateBeneficiary,
} from './beneficiariesSlice'

vi.mock('@/api/beneficiaries', () => ({
  beneficiariesApi: {
    list: vi.fn(),
    get: vi.fn(),
    resolve: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    transactions: vi.fn(),
  },
}))
vi.mock('@/api/setup', () => ({
  setupApi: { progress: vi.fn().mockRejectedValue(new Error('x')) },
}))

export function beneficiaryFixture(overrides: Partial<Beneficiary> = {}): Beneficiary {
  return {
    id: 'b1',
    accountName: 'ADA OKAFOR',
    bankCode: '044',
    bankName: 'Access Bank',
    maskedAccountNumber: '*****6789',
    category: { id: 'c7', name: 'Family Support', slug: 'family-support' },
    status: 'active',
    nextSplitDate: '2026-12-28T00:00:00.000Z',
    createdAt: '2026-12-11T10:00:00.000Z',
    ...overrides,
  }
}

const detail = (overrides: Partial<BeneficiaryDetail> = {}): BeneficiaryDetail => ({
  ...beneficiaryFixture(),
  accountNumber: '0123456789',
  narration: 'Monthly support',
  totalAllocated: kobo(0),
  linkedRule: null,
  ...overrides,
})

const page = (items: Beneficiary[]): Paginated<Beneficiary> => ({
  data: items,
  pagination: { total: items.length, page: 1, limit: 10, pages: 1 },
})

describe('beneficiariesSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps only the lookup for the account currently typed', async () => {
    let resolveFirst: (r: ResolvedAccount) => void = () => undefined
    vi.mocked(beneficiariesApi.resolve).mockImplementationOnce(
      () => new Promise<ResolvedAccount>((res) => (resolveFirst = res)),
    )
    vi.mocked(beneficiariesApi.resolve).mockResolvedValueOnce({
      bankCode: '044',
      bankName: 'Access Bank',
      accountNumber: '0123456780',
      accountName: 'SECOND PERSON',
    })
    const store = makeStore()
    const first = store.dispatch(resolveAccount({ bankCode: '044', accountNumber: '0123456789' }))
    await store.dispatch(resolveAccount({ bankCode: '044', accountNumber: '0123456780' }))
    resolveFirst({
      bankCode: '044',
      bankName: 'Access Bank',
      accountNumber: '0123456789',
      accountName: 'FIRST PERSON',
    })
    await first
    const r = selectResolve(store.getState())
    expect(r.key).toBe('044:0123456780')
    expect(r.data?.accountName).toBe('SECOND PERSON')
  })

  it('adds a created beneficiary to the current page and bumps the total', async () => {
    vi.mocked(beneficiariesApi.list).mockResolvedValueOnce(
      page([beneficiaryFixture({ id: 'old' })]),
    )
    vi.mocked(beneficiariesApi.create).mockResolvedValueOnce(detail({ id: 'new' }))
    const store = makeStore()
    await store.dispatch(fetchBeneficiaries({ page: 1, limit: 10, status: 'all' }))
    await store.dispatch(
      createBeneficiary({ bankCode: '044', accountNumber: '0123456789', categoryId: 'c7' }),
    )
    const list = selectBeneficiaryList(store.getState()).data
    expect(list?.data.map((b) => b.id)).toEqual(['new', 'old'])
    expect(list?.pagination.total).toBe(2)
  })

  it('reflects a pause in the list row and removes deleted rows', async () => {
    vi.mocked(beneficiariesApi.list).mockResolvedValueOnce(page([beneficiaryFixture()]))
    vi.mocked(beneficiariesApi.update).mockResolvedValueOnce(detail({ status: 'paused' }))
    vi.mocked(beneficiariesApi.remove).mockResolvedValueOnce(undefined)
    const store = makeStore()
    await store.dispatch(fetchBeneficiaries({}))
    await store.dispatch(updateBeneficiary({ id: 'b1', input: { status: 'paused' } }))
    expect(selectBeneficiaryList(store.getState()).data?.data[0]?.status).toBe('paused')
    await store.dispatch(deleteBeneficiary('b1'))
    const list = selectBeneficiaryList(store.getState()).data
    expect(list?.data).toHaveLength(0)
    expect(list?.pagination.total).toBe(0)
  })
})
