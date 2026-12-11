import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { Button, ErrorState, Modal, ReceiptIcon, Skeleton } from '@/components/ui'
import { fetchTransaction, selectTransactionDetail } from '../transactionsSlice'
import { Receipt } from './Receipt'

export interface ReceiptModalProps {
  /** Transaction to show; `null` keeps the modal closed. */
  id: string | null
  onClose: () => void
}

/**
 * "Transaction Details" modal (docs/design/transactions/receipt-modal.png). The frame's "Export"
 * is "Export receipt": the browser's print dialog, where the user can save a PDF.
 */
export function ReceiptModal({ id, onClose }: ReceiptModalProps) {
  const dispatch = useAppDispatch()
  const detail = useAppSelector(selectTransactionDetail)

  useEffect(() => {
    if (id) void dispatch(fetchTransaction(id))
  }, [dispatch, id])

  const current = detail.id === id ? detail : null
  const transaction = current?.data ?? null
  const notFound = current?.status === 'failed' && current.error?.status === 404

  return (
    <Modal
      open={id !== null}
      onClose={onClose}
      title="Transaction Details"
      size="sm"
      footer={
        notFound ? (
          <Button variant="secondary" size="lg" fullWidth onClick={onClose}>
            Back to transactions
          </Button>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-gray-700">
              Opens the print dialog. Choose Save as PDF to download.
            </p>
            <Button
              variant="outline"
              size="md"
              disabled={!transaction}
              leadingIcon={<ReceiptIcon size={18} />}
              onClick={() => window.print()}
            >
              Export receipt
            </Button>
          </div>
        )
      }
    >
      {transaction ? (
        <Receipt transaction={transaction} />
      ) : notFound ? (
        <ErrorState
          title="Transaction not found"
          message="It may have been removed, or the link is incomplete."
        />
      ) : current?.status === 'failed' ? (
        <ErrorState
          title="Couldn't load this transaction"
          message={current.error?.message}
          offline={current.error?.offline}
          onRetry={() => id && void dispatch(fetchTransaction(id))}
        />
      ) : (
        <div className="grid gap-3" aria-busy="true">
          <Skeleton className="mx-auto h-5 w-40" />
          <Skeleton className="mx-auto h-10 w-48" />
          <Skeleton className="h-40" />
        </div>
      )}
    </Modal>
  )
}
