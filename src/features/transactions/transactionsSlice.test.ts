import { transactionsApi } from '@/api/transactions'
import { makeStore } from '@/app/store'
import { transactionFixture } from '@/features/dashboard/dashboardFixtures'
import * as download from '@/lib/download'
import {
  exportStatement,
  fetchTransaction,
  fetchTransactions,
  selectExportStatus,
  selectTransactionDetail,
  selectTransactionList,
} from './transactionsSlice'

vi.mock('@/api/transactions', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
  ...(await importOriginal()),
  transactionsApi: { list: vi.fn(), get: vi.fn(), export: vi.fn() },
}))

const apiError = (status: number, code: string) =>
  Object.assign(new Error(code), {
    isAxiosError: true,
    response: { status, data: { statusCode: status, error: 'Error', message: code, code } },
  })

const CSV = 'Reference,Amount\r\n"PAY-1","1.00"\r\n"PAY-2","2.00"\r\n'

describe('transactionsSlice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps only the latest list response when queries overlap', async () => {
    const store = makeStore()
    let resolveFirst!: (v: never) => void
    vi.mocked(transactionsApi.list)
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve as never)))
      .mockResolvedValueOnce({
        data: [transactionFixture({ id: 'second' })],
        pagination: { total: 1, page: 2, limit: 10, pages: 2 },
      })
    const first = store.dispatch(fetchTransactions({ page: 1, limit: 10 }))
    await store.dispatch(fetchTransactions({ page: 2, limit: 10 }))
    resolveFirst({
      data: [transactionFixture({ id: 'first' })],
      pagination: { total: 1, page: 1, limit: 10, pages: 2 },
    } as never)
    await first
    expect(selectTransactionList(store.getState()).data?.data[0]?.id).toBe('second')
  })

  it('records a 404 on the detail so the modal can say "not found"', async () => {
    const store = makeStore()
    vi.mocked(transactionsApi.get).mockRejectedValue(apiError(404, 'TRANSACTION_NOT_FOUND'))
    await store.dispatch(fetchTransaction('missing'))
    expect(selectTransactionDetail(store.getState())).toMatchObject({
      id: 'missing',
      status: 'failed',
      error: { status: 404, code: 'TRANSACTION_NOT_FOUND' },
    })
  })

  it('downloads the statement untouched and reports the row count and truncation', async () => {
    const store = makeStore()
    const blob = new Blob([CSV], { type: 'text/csv' })
    vi.mocked(transactionsApi.export).mockResolvedValue({ blob, filename: 'statement.csv' })
    const save = vi.spyOn(download, 'downloadBlob').mockImplementation(() => {})

    const result = await store.dispatch(
      exportStatement({ query: { type: 'wallet' }, total: 6_000 }),
    )
    expect(transactionsApi.export).toHaveBeenCalledWith({ type: 'wallet' })
    expect(exportStatement.fulfilled.match(result)).toBe(true)
    expect(result.payload).toEqual({ filename: 'statement.csv', rows: 2, truncated: true })
    expect(save).toHaveBeenCalledWith(blob, 'statement.csv')
    expect(selectExportStatus(store.getState()).status).toBe('succeeded')
    save.mockRestore()
  })

  it('does not save an empty statement and surfaces API errors', async () => {
    const store = makeStore()
    const save = vi.spyOn(download, 'downloadBlob').mockImplementation(() => {})
    vi.mocked(transactionsApi.export).mockResolvedValueOnce({
      blob: new Blob(['Reference,Amount\r\n'], { type: 'text/csv' }),
      filename: 'empty.csv',
    })
    const empty = await store.dispatch(exportStatement({ query: {}, total: 0 }))
    expect(empty.payload).toEqual({ filename: 'empty.csv', rows: 0, truncated: false })
    expect(save).not.toHaveBeenCalled()

    vi.mocked(transactionsApi.export).mockRejectedValueOnce(apiError(400, 'INVALID_DATE_RANGE'))
    const failed = await store.dispatch(exportStatement({ query: {}, total: 3 }))
    expect(exportStatement.rejected.match(failed)).toBe(true)
    expect(selectExportStatus(store.getState())).toMatchObject({
      status: 'failed',
      error: { code: 'INVALID_DATE_RANGE' },
    })
    save.mockRestore()
  })
})
