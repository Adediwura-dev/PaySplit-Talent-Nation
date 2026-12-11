import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PlusIcon,
  Skeleton,
  WalletIcon,
} from '@/components/ui'
import { TableToolbar } from '@/features/transactions/components/TableToolbar'
import { TransactionTable } from '@/features/transactions/components/TransactionTable'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import {
  fetchWalletActivity,
  fetchWallets,
  selectWalletActivity,
  selectWalletList,
  setActivityQuery,
} from '../walletsSlice'
import { WalletCard } from './WalletCard'
import { WalletModal } from './WalletModal'

const directionTabs = [
  { value: 'all', label: 'All' },
  { value: 'in', label: 'Money in' },
  { value: 'out', label: 'Money out' },
] as const

export interface WalletsTabProps {
  createOpen: boolean
  onCreateOpen: () => void
  onCreateClose: () => void
}

/** Wallet cards + "All Wallet Activity" table (docs/design/destinations/destinations.png). */
export function WalletsTab({ createOpen, onCreateOpen, onCreateClose }: WalletsTabProps) {
  const dispatch = useAppDispatch()
  const list = useAppSelector(selectWalletList)
  const activity = useAppSelector(selectWalletActivity)
  const [search, setSearch] = useState(activity.query.search ?? '')
  const debouncedSearch = useDebouncedValue(search)

  useEffect(() => {
    void dispatch(fetchWallets())
  }, [dispatch])

  useEffect(() => {
    dispatch(setActivityQuery({ search: debouncedSearch || undefined, page: 1 }))
  }, [dispatch, debouncedSearch])

  const { query } = activity
  useEffect(() => {
    void dispatch(fetchWalletActivity(query))
  }, [dispatch, query])

  return (
    <div className="grid gap-6 [&>*]:min-w-0">
      <section aria-label="Wallets" aria-busy={list.status === 'loading' || undefined}>
        {list.status === 'failed' ? (
          <ErrorState
            title="Couldn't load wallets"
            message={list.error?.message}
            offline={list.error?.offline}
            onRetry={() => void dispatch(fetchWallets())}
          />
        ) : list.data === null ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-56 rounded-2xl" />
            ))}
          </div>
        ) : list.data.length === 0 ? (
          <EmptyState
            icon={<WalletIcon size={24} />}
            title="No wallet yet"
            description="Wallets are savings pockets your salary is split into. Create your first one."
            action={
              <Button onClick={onCreateOpen} leadingIcon={<PlusIcon size={18} />}>
                Create Wallet
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.data.map((w) => (
              <li key={w.id} className="min-w-0">
                <WalletCard wallet={w} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card as="section" aria-label="All Wallet Activity" padding="sm" className="min-w-0 sm:p-5">
        <TableToolbar
          title="All Wallet Activity"
          search={search}
          onSearchChange={setSearch}
          tabs={[...directionTabs]}
          tab={query.direction ?? 'all'}
          onTabChange={(direction) => dispatch(setActivityQuery({ direction, page: 1 }))}
          tabsLabel="Filter wallet activity"
        />
        <div className="mt-4">
          <TransactionTable
            rows={activity.data?.data ?? null}
            pagination={activity.data?.pagination ?? null}
            loading={activity.status === 'loading'}
            error={activity.status === 'failed' ? activity.error : null}
            onRetry={() => void dispatch(fetchWalletActivity(query))}
            onPageChange={(page) => dispatch(setActivityQuery({ page }))}
            emptyDescription="Money moving into or out of your wallets will show up here."
            caption="All wallet activity"
          />
        </div>
      </Card>

      <WalletModal open={createOpen} onClose={onCreateClose} />
    </div>
  )
}
