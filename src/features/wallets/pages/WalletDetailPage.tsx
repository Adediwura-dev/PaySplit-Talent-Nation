import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageMeta } from '@/lib/usePageMeta'
import { paths } from '@/app/routes'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  ArrowLeftIcon,
  Button,
  buttonClasses,
  Card,
  ConfirmModal,
  EditIcon,
  ErrorState,
  MoveIcon,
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
import { MoveFundsModal } from '../components/MoveFundsModal'
import { progressFill } from '../walletStyles'
import { WalletModal } from '../components/WalletModal'
import {
  clearWalletMutation,
  deleteWallet,
  fetchWallet,
  fetchWalletTransactions,
  selectWalletDetail,
  selectWalletMutation,
  selectWalletTransactions,
  setTransactionsQuery,
} from '../walletsSlice'

const filterTabs = [
  { value: 'all', label: 'All' },
  { value: 'allocated', label: 'Allocated' },
  { value: 'moved', label: 'Moved' },
] as const

interface StatProps {
  label: string
  value: string | null
  sub: string
}

function Stat({ label, value, sub }: StatProps) {
  return (
    <div className="rounded-2xl bg-linear-to-b from-brand-50 to-surface p-5">
      <p className="text-lg text-gray-900">{label}</p>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
        {value ?? <Skeleton className="h-9 w-32" />}
      </p>
      <p className="mt-2 text-sm text-gray-700">{sub}</p>
    </div>
  )
}

/** Wallet detail (docs/design/destinations/destinations-1.png). */
export function Component() {
  const { id = '' } = useParams()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { toast } = useToast()
  const detail = useAppSelector(selectWalletDetail)
  usePageMeta(`${detail.data?.name ?? 'Wallet'} · PaySplit`)
  const transactions = useAppSelector(selectWalletTransactions)
  const mutation = useAppSelector(selectWalletMutation)
  const [editOpen, setEditOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)

  useEffect(() => {
    void dispatch(fetchWallet(id))
  }, [dispatch, id])
  useEffect(() => {
    dispatch(setTransactionsQuery({ search: debouncedSearch || undefined, page: 1 }))
  }, [dispatch, debouncedSearch])
  const { query } = transactions
  useEffect(() => {
    void dispatch(fetchWalletTransactions({ id, query }))
  }, [dispatch, id, query])

  const wallet = detail.id === id ? detail.data : null
  const loading = detail.status === 'loading' && !wallet
  const progress = wallet ? Math.max(0, Math.min(100, wallet.progressPercent ?? 0)) : 0

  function reload() {
    void dispatch(fetchWallet(id))
    void dispatch(fetchWalletTransactions({ id, query }))
  }

  async function confirmDelete() {
    const result = await dispatch(deleteWallet(id))
    if (deleteWallet.fulfilled.match(result)) {
      toast({ title: 'Wallet deleted', variant: 'success' })
      navigate(paths.destinations)
    }
  }

  return (
    <KycGate featureLabel="manage wallets">
      <PageHeader
        title="Destinations"
        crumbs={[
          { label: 'Destinations', to: paths.destinations },
          { label: wallet?.name ?? 'Wallet' },
        ]}
      />
      <Card as="section" aria-labelledby="wallet-title" padding="sm" className="mt-6 sm:p-5">
        {detail.status === 'failed' && !wallet ? (
          <ErrorState
            title="Couldn't load this wallet"
            message={detail.error?.message}
            offline={detail.error?.offline}
            onRetry={() => void dispatch(fetchWallet(id))}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link
                  to={paths.destinations}
                  aria-label="Back to destinations"
                  className="focus-ring touch-target flex size-9 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100"
                >
                  <ArrowLeftIcon size={20} />
                </Link>
                <h2 id="wallet-title" className="text-xl font-medium text-gray-900">
                  {wallet?.name ?? <Skeleton className="h-6 w-40" />}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    dispatch(clearWalletMutation())
                    setDeleteOpen(true)
                  }}
                  disabled={!wallet}
                  leadingIcon={<TrashIcon size={18} />}
                >
                  Delete
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setEditOpen(true)}
                  disabled={!wallet}
                  leadingIcon={<EditIcon size={18} />}
                >
                  Edit Wallet
                </Button>
                <Button
                  onClick={() => setMoveOpen(true)}
                  disabled={!wallet || wallet.stats.availableBalance <= 0}
                  leadingIcon={<MoveIcon size={18} />}
                >
                  Move
                </Button>
              </div>
            </div>

            <div
              className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4"
              aria-busy={loading || undefined}
            >
              <Stat
                label="Available Balance"
                value={wallet ? formatNaira(wallet.stats.availableBalance) : null}
                sub="Available in wallet"
              />
              <Stat
                label="Total Allocated"
                value={wallet ? formatNaira(wallet.stats.totalAllocated) : null}
                sub="Cumulative salary split"
              />
              <Stat
                label="Total Moved back"
                value={wallet ? formatNaira(wallet.stats.totalMovedBack) : null}
                sub="Transferred to main salary"
              />
              <div className="rounded-2xl bg-linear-to-b from-brand-50 to-surface p-5">
                <p className="text-lg text-gray-900">Goal Progress Target</p>
                {!wallet ? (
                  <Skeleton className="mt-6 h-5" />
                ) : wallet.targetAmount === null ? (
                  <p className="mt-5 text-sm text-gray-700">
                    No target set. Edit the wallet to add one.
                  </p>
                ) : (
                  <>
                    <div className="mt-6 flex items-center justify-between text-sm">
                      <span className="text-gray-800">
                        Target: {formatNaira(wallet.targetAmount)}
                      </span>
                      <span className="font-medium text-gray-900">{formatPercent(progress)}</span>
                    </div>
                    <div
                      className="mt-2 h-5 overflow-hidden rounded-full bg-gray-200"
                      role="progressbar"
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Goal progress"
                    >
                      <div className={progressFill} style={{ width: `${progress}%` }} />
                    </div>
                  </>
                )}
              </div>
            </div>

            <h3 className="mt-6 text-lg text-gray-900">Linked Rule</h3>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 p-4">
              {wallet?.linkedRule ? (
                <>
                  <div>
                    <p className="text-sm text-gray-700">Allocation Method/Value</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {wallet.linkedRule.method === 'percentage'
                        ? formatPercent(wallet.linkedRule.value)
                        : formatNaira(kobo(wallet.linkedRule.value))}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700">
                    {wallet.linkedRule.updatedAt && (
                      <span>Last Modified: {formatDate(wallet.linkedRule.updatedAt)}</span>
                    )}
                    <Link
                      to={wallet ? paths.splitRuleFor('wallet', wallet.id) : paths.splitRules}
                      className={buttonClasses({ variant: 'outline' })}
                    >
                      <RefreshIcon size={18} /> Reconfigure Rule
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-gray-700">
                    {wallet ? (
                      'No split rule sends money to this wallet yet.'
                    ) : (
                      <Skeleton className="h-4 w-48" />
                    )}
                  </p>
                  <Link
                    to={wallet ? paths.splitRuleFor('wallet', wallet.id) : paths.splitRules}
                    className={buttonClasses({ variant: 'outline' })}
                  >
                    Create a rule
                  </Link>
                </>
              )}
            </div>

            <div className="mt-6">
              <TableToolbar
                title="Wallet Transaction History"
                search={search}
                onSearchChange={setSearch}
                tabs={[...filterTabs]}
                tab={query.filter ?? 'all'}
                onTabChange={(filter) => dispatch(setTransactionsQuery({ filter, page: 1 }))}
                tabsLabel="Filter wallet history"
              />
              <div className="mt-4">
                <TransactionTable
                  rows={transactions.data?.data ?? null}
                  pagination={transactions.data?.pagination ?? null}
                  loading={transactions.status === 'loading'}
                  error={transactions.status === 'failed' ? transactions.error : null}
                  onRetry={() => void dispatch(fetchWalletTransactions({ id, query }))}
                  onPageChange={(page) => dispatch(setTransactionsQuery({ page }))}
                  emptyDescription="Splits into this wallet and money moved out will show up here."
                  caption="Wallet transaction history"
                />
              </div>
            </div>
          </>
        )}
      </Card>

      {wallet && (
        <>
          <WalletModal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            wallet={wallet}
            onSaved={() => void dispatch(fetchWallet(id))}
          />
          <MoveFundsModal
            open={moveOpen}
            onClose={() => setMoveOpen(false)}
            wallet={wallet}
            onMoved={reload}
          />
          <ConfirmModal
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            title={`Delete ${wallet.name}?`}
            description="Only an empty wallet can be deleted. Its split rule is deleted too."
            confirmLabel="Delete wallet"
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
Component.displayName = 'WalletDetailPage'
