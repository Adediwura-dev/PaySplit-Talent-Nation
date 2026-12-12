import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageMeta } from '@/lib/usePageMeta'
import { paths } from '@/app/routes'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  ArrowLeftIcon,
  Badge,
  Button,
  buttonClasses,
  Card,
  ConfirmModal,
  CopyIcon,
  EditIcon,
  ErrorState,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  Skeleton,
  TrashIcon,
  useToast,
} from '@/components/ui'
import { KycGate } from '@/features/auth/components/KycGate'
import { TableToolbar } from '@/features/transactions/components/TableToolbar'
import { TransactionTable } from '@/features/transactions/components/TransactionTable'
import { formatDate, formatPercent } from '@/lib/format'
import { formatNaira, kobo } from '@/lib/money'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import {
  clearBeneficiaryMutation,
  deleteBeneficiary,
  fetchBeneficiary,
  fetchBeneficiaryTransactions,
  selectBeneficiaryDetail,
  selectBeneficiaryMutation,
  selectBeneficiaryTransactions,
  setBeneficiaryTransactionsQuery,
  updateBeneficiary,
} from '../beneficiariesSlice'
import { BeneficiaryModal } from '../components/BeneficiaryModal'

const backTo = `${paths.destinations}?tab=beneficiaries`

/** Beneficiary detail (docs/design/destinations/destinations-3.png). */
export function Component() {
  const { id = '' } = useParams()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { toast } = useToast()
  const detail = useAppSelector(selectBeneficiaryDetail)
  usePageMeta(`${detail.data?.accountName ?? 'Beneficiary'} · PaySplit`)
  const transactions = useAppSelector(selectBeneficiaryTransactions)
  const mutation = useAppSelector(selectBeneficiaryMutation)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  useEffect(() => {
    void dispatch(fetchBeneficiary(id))
  }, [dispatch, id])
  useEffect(() => {
    dispatch(setBeneficiaryTransactionsQuery({ search: debouncedSearch || undefined, page: 1 }))
  }, [dispatch, debouncedSearch])
  const { query } = transactions
  useEffect(() => {
    void dispatch(fetchBeneficiaryTransactions({ id, query }))
  }, [dispatch, id, query])

  const b = detail.id === id ? detail.data : null
  const paused = b?.status === 'paused'

  async function copyAccount() {
    if (!b) return
    try {
      await navigator.clipboard.writeText(b.accountNumber)
      toast({
        title: 'Copied',
        description: 'Account number copied to clipboard.',
        variant: 'success',
      })
    } catch {
      toast({
        title: "Couldn't copy",
        description: 'Select the number and copy it manually.',
        variant: 'error',
      })
    }
  }

  async function toggleStatus() {
    if (!b) return
    const status = paused ? 'active' : 'paused'
    const result = await dispatch(updateBeneficiary({ id, input: { status } }))
    if (updateBeneficiary.fulfilled.match(result)) {
      toast({
        title: status === 'paused' ? 'Transfers paused' : 'Transfers resumed',
        variant: 'success',
      })
    } else {
      toast({
        title: "Couldn't update beneficiary",
        description: result.payload?.message,
        variant: 'error',
      })
    }
  }

  async function confirmDelete() {
    const result = await dispatch(deleteBeneficiary(id))
    if (deleteBeneficiary.fulfilled.match(result)) {
      toast({ title: 'Beneficiary deleted', variant: 'success' })
      navigate(backTo)
    }
  }

  return (
    <KycGate featureLabel="manage beneficiaries">
      <PageHeader
        title="Destinations"
        crumbs={[{ label: 'Destinations', to: backTo }, { label: b?.accountName ?? 'Beneficiary' }]}
      />
      <Card as="section" aria-labelledby="beneficiary-title" padding="sm" className="mt-6 sm:p-5">
        {detail.status === 'failed' && !b ? (
          <ErrorState
            title="Couldn't load this beneficiary"
            message={detail.error?.message}
            offline={detail.error?.offline}
            onRetry={() => void dispatch(fetchBeneficiary(id))}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={backTo}
                  aria-label="Back to destinations"
                  className="focus-ring touch-target flex size-9 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100"
                >
                  <ArrowLeftIcon size={20} />
                </Link>
                <h2 id="beneficiary-title" className="text-xl font-medium text-gray-900">
                  {b?.accountName ?? <Skeleton className="h-6 w-40" />}
                </h2>
                {b && (
                  <Badge variant={paused ? 'warning' : 'success'} dot>
                    {paused ? 'Paused' : 'Active'}
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    dispatch(clearBeneficiaryMutation())
                    setDeleteOpen(true)
                  }}
                  disabled={!b}
                  leadingIcon={<TrashIcon size={18} />}
                >
                  Delete
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void toggleStatus()}
                  disabled={!b || mutation.status === 'loading'}
                  leadingIcon={paused ? <PlayIcon size={18} /> : <PauseIcon size={18} />}
                >
                  {paused ? 'Resume' : 'Pause'}
                </Button>
                <Button
                  onClick={() => setEditOpen(true)}
                  disabled={!b}
                  leadingIcon={<EditIcon size={18} />}
                >
                  Edit
                </Button>
              </div>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.3fr)]">
              <div className="grid content-start gap-4">
                <div className="rounded-2xl bg-linear-to-b from-brand-50 to-surface p-5">
                  <p className="text-lg text-gray-900">Total Allocated</p>
                  <p className="mt-5 text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
                    {b ? formatNaira(b.totalAllocated) : <Skeleton className="h-9 w-32" />}
                  </p>
                  <p className="mt-2 text-sm text-gray-700">Cumulative salary split</p>
                  <h3 className="mt-6 text-lg text-gray-900">Linked Rule</h3>
                  <div className="mt-3 rounded-xl border border-gray-200 bg-surface p-4">
                    {b?.linkedRule ? (
                      <>
                        <p className="text-sm text-gray-700">Allocation Method &amp; Value</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {b.linkedRule.method === 'percentage'
                            ? formatPercent(b.linkedRule.value)
                            : formatNaira(kobo(b.linkedRule.value))}
                        </p>
                        <Link
                          to={b ? paths.splitRuleFor('beneficiary', b.id) : paths.splitRules}
                          className={buttonClasses({
                            variant: 'outline',
                            fullWidth: true,
                            className: 'mt-3',
                          })}
                        >
                          <RefreshIcon size={18} /> Reconfigure Rule
                        </Link>
                        {b.linkedRule.updatedAt && (
                          <p className="mt-3 text-sm text-gray-700">
                            Last Modified: {formatDate(b.linkedRule.updatedAt)}
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-gray-700">
                          {b ? (
                            'No split rule sends money here yet.'
                          ) : (
                            <Skeleton className="h-4 w-40" />
                          )}
                        </p>
                        <Link
                          to={b ? paths.splitRuleFor('beneficiary', b.id) : paths.splitRules}
                          className={buttonClasses({
                            variant: 'outline',
                            fullWidth: true,
                            className: 'mt-3',
                          })}
                        >
                          Create a rule
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-700">Account Number:</p>
                      <p className="font-mono text-2xl text-gray-900 sm:text-3xl">
                        {b?.accountNumber ?? <Skeleton className="h-8 w-40" />}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyAccount()}
                      disabled={!b}
                      aria-label="Copy account number"
                      className="focus-ring touch-target flex size-9 shrink-0 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100"
                    >
                      <CopyIcon size={20} />
                    </button>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm">
                    <div>
                      <dt className="text-gray-700">Account Name:</dt>
                      <dd className="font-medium text-gray-900">{b?.accountName}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-700">Bank Name:</dt>
                      <dd className="font-medium text-gray-900">{b?.bankName}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-700">Category</dt>
                      <dd className="font-medium text-gray-900">{b?.category.name}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-700">Narration:</dt>
                      <dd className="font-medium text-gray-900">{b ? b.narration || '–' : ''}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-gray-200 p-4 sm:p-5">
                <TableToolbar
                  title="Transfer History"
                  search={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search transfers"
                />
                <div className="mt-4">
                  <TransactionTable
                    rows={transactions.data?.data ?? null}
                    pagination={transactions.data?.pagination ?? null}
                    loading={transactions.status === 'loading'}
                    error={transactions.status === 'failed' ? transactions.error : null}
                    onRetry={() => void dispatch(fetchBeneficiaryTransactions({ id, query }))}
                    onPageChange={(page) => dispatch(setBeneficiaryTransactionsQuery({ page }))}
                    emptyTitle="No transfers yet"
                    emptyDescription="Transfers to this beneficiary will show up here after the next split."
                    noun="transfers"
                    caption="Transfer history"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </Card>

      {b && (
        <>
          <BeneficiaryModal open={editOpen} onClose={() => setEditOpen(false)} beneficiary={b} />
          <ConfirmModal
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            title={`Delete ${b.accountName}?`}
            description="Future splits will no longer send money to this account. Its split rule is deleted too."
            confirmLabel="Delete beneficiary"
            destructive
            loading={mutation.status === 'loading'}
            error={mutation.status === 'failed' ? mutation.error : null}
            onConfirm={() => void confirmDelete()}
          />
        </>
      )}
    </KycGate>
  )
}
Component.displayName = 'BeneficiaryDetailPage'
