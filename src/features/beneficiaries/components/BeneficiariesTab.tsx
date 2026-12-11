import { useEffect, useState } from 'react'
import { beneficiariesApi, type Beneficiary, type BeneficiaryDetail } from '@/api/beneficiaries'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Pagination,
  PlusIcon,
  Skeleton,
  UsersIcon,
  useToast,
} from '@/components/ui'
import { TableToolbar } from '@/features/transactions/components/TableToolbar'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import {
  clearBeneficiaryMutation,
  deleteBeneficiary,
  fetchBeneficiaries,
  selectBeneficiaryList,
  selectBeneficiaryMutation,
  setBeneficiariesQuery,
  updateBeneficiary,
} from '../beneficiariesSlice'
import { BeneficiaryModal } from './BeneficiaryModal'
import { BeneficiaryTable } from './BeneficiaryTable'

const statusTabs = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
] as const

export interface BeneficiariesTabProps {
  addOpen: boolean
  onAddOpen: () => void
  onAddClose: () => void
}

/** "All Beneficiary" table with pause / edit / delete (docs/design/destinations/destinations-2.png). */
export function BeneficiariesTab({ addOpen, onAddOpen, onAddClose }: BeneficiariesTabProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const list = useAppSelector(selectBeneficiaryList)
  const mutation = useAppSelector(selectBeneficiaryMutation)
  const [search, setSearch] = useState(list.query.search ?? '')
  const debouncedSearch = useDebouncedValue(search)
  const [editing, setEditing] = useState<BeneficiaryDetail | null>(null)
  const [deleting, setDeleting] = useState<Beneficiary | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    dispatch(setBeneficiariesQuery({ search: debouncedSearch || undefined, page: 1 }))
  }, [dispatch, debouncedSearch])
  const { query } = list
  useEffect(() => {
    void dispatch(fetchBeneficiaries(query))
  }, [dispatch, query])

  // The edit form needs the narration, which only the detail endpoint returns.
  async function openEdit(b: Beneficiary) {
    setBusyId(b.id)
    try {
      setEditing(await beneficiariesApi.get(b.id))
    } catch {
      toast({
        title: "Couldn't open this beneficiary",
        description: 'Check your connection and try again.',
        variant: 'error',
      })
    } finally {
      setBusyId(null)
    }
  }

  async function toggleStatus(b: Beneficiary) {
    setBusyId(b.id)
    const status = b.status === 'paused' ? 'active' : 'paused'
    const result = await dispatch(updateBeneficiary({ id: b.id, input: { status } }))
    setBusyId(null)
    if (updateBeneficiary.fulfilled.match(result)) {
      toast({
        title: status === 'paused' ? `${b.accountName} paused` : `${b.accountName} resumed`,
        description:
          status === 'paused'
            ? 'Splits will skip this beneficiary.'
            : 'Splits will include this beneficiary again.',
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
    if (!deleting) return
    const result = await dispatch(deleteBeneficiary(deleting.id))
    if (deleteBeneficiary.fulfilled.match(result)) {
      toast({ title: 'Beneficiary deleted', variant: 'success' })
      setDeleting(null)
    }
  }

  const rows = list.data?.data ?? null
  const filtered = (query.status !== undefined && query.status !== 'all') || Boolean(query.search)

  return (
    <Card as="section" aria-label="All Beneficiary" padding="sm" className="min-w-0 sm:p-5">
      <TableToolbar
        title="All Beneficiary"
        search={search}
        onSearchChange={setSearch}
        tabs={[...statusTabs]}
        tab={query.status ?? 'all'}
        onTabChange={(status) => dispatch(setBeneficiariesQuery({ status, page: 1 }))}
        tabsLabel="Filter beneficiaries"
      />
      <div className="mt-4" aria-busy={list.status === 'loading' || undefined}>
        {list.status === 'failed' ? (
          <ErrorState
            title="Couldn't load beneficiaries"
            message={list.error?.message}
            offline={list.error?.offline}
            onRetry={() => void dispatch(fetchBeneficiaries(query))}
          />
        ) : rows === null ? (
          <div className="grid gap-3 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<UsersIcon size={24} />}
            title={filtered ? 'No beneficiaries match' : 'No beneficiary yet'}
            description={
              filtered
                ? 'Try another search or status.'
                : 'Beneficiaries are people or accounts you send part of your salary to.'
            }
            action={
              filtered ? undefined : (
                <Button onClick={onAddOpen} leadingIcon={<PlusIcon size={18} />}>
                  Add beneficiary
                </Button>
              )
            }
          />
        ) : (
          <>
            <BeneficiaryTable
              rows={rows}
              busyId={busyId}
              onEdit={(b) => void openEdit(b)}
              onToggleStatus={(b) => void toggleStatus(b)}
              onDelete={(b) => {
                dispatch(clearBeneficiaryMutation())
                setDeleting(b)
              }}
            />
            {list.data && (
              <Pagination
                pagination={list.data.pagination}
                onPageChange={(page) => dispatch(setBeneficiariesQuery({ page }))}
                noun="beneficiaries"
                className="mt-4"
              />
            )}
          </>
        )}
      </div>

      <BeneficiaryModal open={addOpen} onClose={onAddClose} />
      <BeneficiaryModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        beneficiary={editing}
      />
      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete ${deleting.accountName}?` : 'Delete beneficiary?'}
        description="Future splits will no longer send money to this account. Its split rule is deleted too."
        confirmLabel="Delete beneficiary"
        destructive
        loading={mutation.status === 'loading'}
        error={mutation.status === 'failed' ? mutation.error : null}
        onConfirm={() => void confirmDelete()}
      />
    </Card>
  )
}
