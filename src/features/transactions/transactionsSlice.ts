import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import {
  EXPORT_ROW_LIMIT,
  transactionsApi,
  type Transaction,
  type TransactionDetail,
  type TransactionsQuery,
} from '@/api/transactions'
import type { Paginated } from '@/api/types'
import {
  idleMutation,
  idleResource,
  setFailed,
  setPending,
  setSucceeded,
  withApiError,
  type Mutation,
  type Resource,
  type ThunkConfig,
} from '@/app/resource'
import { csvRowCount, downloadBlob } from '@/lib/download'

export interface TransactionsState {
  /** One page of the ledger; `key` identifies the query so a stale response is discarded. */
  list: Resource<Paginated<Transaction>> & { key: string }
  /** The receipt being viewed, keyed by id for the same reason. */
  detail: Resource<TransactionDetail> & { id: string | null }
  exportStatus: Mutation
}

export const initialTransactionsState: TransactionsState = {
  list: { ...idleResource<Paginated<Transaction>>(), key: '' },
  detail: { ...idleResource<TransactionDetail>(), id: null },
  exportStatus: idleMutation(),
}

const queryKey = (query: TransactionsQuery) => JSON.stringify(query)

export const fetchTransactions = createAsyncThunk<
  Paginated<Transaction>,
  TransactionsQuery,
  ThunkConfig
>(
  'transactions/fetchList',
  withApiError((query) => transactionsApi.list(query)),
)

export const fetchTransaction = createAsyncThunk<TransactionDetail, string, ThunkConfig>(
  'transactions/fetchDetail',
  withApiError((id) => transactionsApi.get(id)),
)

export interface ExportStatementArgs {
  query: Omit<TransactionsQuery, 'page' | 'limit'>
  /** The list total for the same filters, used to tell the user when the file is truncated. */
  total: number
}

export interface ExportStatementResult {
  filename: string
  rows: number
  truncated: boolean
}

/**
 * Downloads the CSV exactly as the API sent it (no client-side CSV is generated, so there is
 * nothing to sanitise). An empty statement (header row only) is reported, not saved.
 */
export const exportStatement = createAsyncThunk<
  ExportStatementResult,
  ExportStatementArgs,
  ThunkConfig
>(
  'transactions/export',
  withApiError(async ({ query, total }) => {
    const file = await transactionsApi.export(query)
    const rows = csvRowCount(await file.blob.text())
    if (rows > 0) downloadBlob(file.blob, file.filename)
    return { filename: file.filename, rows, truncated: total > EXPORT_ROW_LIMIT }
  }),
)

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState: initialTransactionsState,
  reducers: {
    clearTransactionDetail(state) {
      state.detail = { ...idleResource<TransactionDetail>(), id: null }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactions.pending, (s, a) => {
        s.list.key = queryKey(a.meta.arg)
        setPending(s.list)
      })
      .addCase(fetchTransactions.fulfilled, (s, a) => {
        if (s.list.key !== queryKey(a.meta.arg)) return // stale response
        setSucceeded(s.list, a.payload)
      })
      .addCase(fetchTransactions.rejected, (s, a) => {
        if (s.list.key !== queryKey(a.meta.arg)) return
        setFailed(s.list, a.payload, a.error)
      })
      .addCase(fetchTransaction.pending, (s, a) => {
        if (s.detail.id !== a.meta.arg) s.detail.data = null
        s.detail.id = a.meta.arg
        setPending(s.detail)
      })
      .addCase(fetchTransaction.fulfilled, (s, a) => {
        if (s.detail.id !== a.meta.arg) return
        setSucceeded(s.detail, a.payload)
      })
      .addCase(fetchTransaction.rejected, (s, a) => {
        if (s.detail.id !== a.meta.arg) return
        setFailed(s.detail, a.payload, a.error)
      })
      .addCase(exportStatement.pending, (s) => {
        s.exportStatus = { status: 'loading', error: null }
      })
      .addCase(exportStatement.fulfilled, (s) => {
        s.exportStatus = { status: 'succeeded', error: null }
      })
      .addCase(exportStatement.rejected, (s, a) => {
        s.exportStatus = { status: 'failed', error: null }
        setFailed(s.exportStatus as Resource<never>, a.payload, a.error)
      })
  },
})

export const { clearTransactionDetail } = transactionsSlice.actions
export const transactionsReducer = transactionsSlice.reducer

type WithTransactions = { transactions: TransactionsState }
export const selectTransactionList = (state: WithTransactions) => state.transactions.list
export const selectTransactionDetail = (state: WithTransactions) => state.transactions.detail
export const selectExportStatus = (state: WithTransactions) => state.transactions.exportStatus
