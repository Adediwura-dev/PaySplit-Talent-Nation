import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { SplitRule } from '@/api/splitRules'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Pagination,
  PlayIcon,
  PlusIcon,
  Skeleton,
  SplitIcon,
  useToast,
} from '@/components/ui'
import { KycGate } from '@/features/auth/components/KycGate'
import { TableToolbar } from '@/features/transactions/components/TableToolbar'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { usePageMeta } from '@/lib/usePageMeta'
import { AllocationSummaryCard } from '../components/AllocationSummaryCard'
import type { RulePreset } from '../components/RuleForm'
import { RuleModal } from '../components/RuleModal'
import { RuleTable } from '../components/RuleTable'
import { RunNowModal } from '../components/RunNowModal'
import { RunPreviewList } from '../components/RunPreview'
import {
  clearRuleMutation,
  deleteRule,
  fetchRuleDestinations,
  fetchRules,
  fetchRulesSummary,
  fetchSalaryAccount,
  selectRuleDestinations,
  selectRuleList,
  selectRuleMutation,
  selectRulesAccount,
  selectRulesSummary,
  setRulesQuery,
  updateRule,
} from '../rulesSlice'

const statusTabs = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
] as const

/** `?destination=wallet:<id>` / `beneficiary:<id>` (built by `paths.splitRuleFor`). */
function parseDestinationParam(value: string | null): RulePreset | null {
  if (!value) return null
  const [type, ...rest] = value.split(':')
  const id = rest.join(':')
  if ((type !== 'wallet' && type !== 'beneficiary') || !id) return null
  return { destinationType: type, destinationId: id }
}

/** Split Rules (docs/design/split-rules/split-rules.png) plus the "If split now" estimate and Run Now. */
export function Component() {
  usePageMeta('Split Rules · PaySplit')
  const [createOpen, setCreateOpen] = useState(false)
  const [createPreset, setCreatePreset] = useState<RulePreset | null>(null)
  const [runOpen, setRunOpen] = useState(false)
  // Wallet / beneficiary pages and forms land here with the destination in the URL; it is
  // consumed once (removed with `replace`) so a reload or Back does not reopen the modal.
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = useMemo(
    () => parseDestinationParam(searchParams.get('destination')),
    [searchParams],
  )
  const onRequestHandled = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('destination')
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])
  const onCreateOpen = useCallback((preset?: RulePreset) => {
    setCreatePreset(preset ?? null)
    setCreateOpen(true)
  }, [])
  const onCreateClose = useCallback(() => {
    setCreateOpen(false)
    setCreatePreset(null)
  }, [])

  return (
    <>
      <PageHeader
        title="Split Rules"
        crumbs={[{ label: 'Split Rules' }]}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => setRunOpen(true)}
              leadingIcon={<PlayIcon size={18} />}
            >
              Run split now
            </Button>
            <Button onClick={() => onCreateOpen()} leadingIcon={<PlusIcon size={18} />}>
              Add New Rule
            </Button>
          </>
        }
      />
      <KycGate featureLabel="create split rules">
        <RulesBody
          createOpen={createOpen}
          createPreset={createPreset}
          onCreateOpen={onCreateOpen}
          onCreateClose={onCreateClose}
          requested={requested}
          onRequestHandled={onRequestHandled}
          runOpen={runOpen}
          onRunClose={() => setRunOpen(false)}
        />
      </KycGate>
    </>
  )
}
Component.displayName = 'SplitRulesPage'

interface RulesBodyProps {
  createOpen: boolean
  createPreset: RulePreset | null
  onCreateOpen: (preset?: RulePreset) => void
  onCreateClose: () => void
  /** Destination named in the URL, resolved once the rules and destinations are known. */
  requested: RulePreset | null
  onRequestHandled: () => void
  runOpen: boolean
  onRunClose: () => void
}

/** Everything behind the KYC gate, so nothing is requested until the account is verified. */
function RulesBody({
  createOpen,
  createPreset,
  onCreateOpen,
  onCreateClose,
  requested,
  onRequestHandled,
  runOpen,
  onRunClose,
}: RulesBodyProps) {
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const list = useAppSelector(selectRuleList)
  const summary = useAppSelector(selectRulesSummary)
  const account = useAppSelector(selectRulesAccount)
  const destinations = useAppSelector(selectRuleDestinations)
  const mutation = useAppSelector(selectRuleMutation)
  const [search, setSearch] = useState(list.query.search ?? '')
  const debouncedSearch = useDebouncedValue(search)
  const [editing, setEditing] = useState<SplitRule | null>(null)
  const [deleting, setDeleting] = useState<SplitRule | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    void dispatch(fetchRulesSummary())
    void dispatch(fetchSalaryAccount())
    void dispatch(fetchRuleDestinations())
  }, [dispatch])
  useEffect(() => {
    dispatch(setRulesQuery({ search: debouncedSearch || undefined, page: 1 }))
  }, [dispatch, debouncedSearch])
  const { query } = list
  useEffect(() => {
    void dispatch(fetchRules(query))
  }, [dispatch, query])
  // A destination named in the URL is resolved against a fresh destinations list (the wallet
  // or beneficiary may have been created a moment ago). One rule per destination (409
  // DESTINATION_HAS_RULE), so an existing rule opens for editing instead of a second create
  // form (PRD FR-09 / FR-12 / FR-14).
  useEffect(() => {
    if (!requested) return
    let cancelled = false
    void dispatch(fetchRuleDestinations()).then((result) => {
      if (cancelled || !fetchRuleDestinations.fulfilled.match(result)) return
      const existing = result.payload.rules.find(
        (r) => r.destination.id === requested.destinationId,
      )
      if (existing) setEditing(existing)
      else onCreateOpen(requested)
      onRequestHandled()
    })
    return () => {
      cancelled = true
    }
  }, [dispatch, requested, onCreateOpen, onRequestHandled])

  async function toggleStatus(rule: SplitRule) {
    setBusyId(rule.id)
    const status = rule.status === 'paused' ? 'active' : 'paused'
    const result = await dispatch(updateRule({ id: rule.id, input: { status } }))
    setBusyId(null)
    if (updateRule.fulfilled.match(result)) {
      toast({
        title: status === 'paused' ? `${rule.name} paused` : `${rule.name} resumed`,
        description:
          status === 'paused'
            ? 'Split runs will ignore this rule until you resume it.'
            : 'Split runs include this rule again.',
        variant: 'success',
      })
    } else {
      toast({
        title: "Couldn't update the rule",
        description: result.payload?.message,
        variant: 'error',
      })
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    const result = await dispatch(deleteRule(deleting.id))
    if (deleteRule.fulfilled.match(result)) {
      toast({ title: 'Rule deleted', variant: 'success' })
      setDeleting(null)
    }
  }

  const rows = list.data?.data ?? null
  const filtered = (query.status !== undefined && query.status !== 'all') || Boolean(query.search)
  const allRules = destinations.data?.rules ?? []
  const activeRules = allRules.filter((r) => r.status === 'active')
  const balance = account.data?.balance ?? null

  return (
    <>
      <Card padding="sm" className="mt-6 grid gap-5 sm:p-5">
        <AllocationSummaryCard
          summary={summary.data}
          loading={summary.status === 'loading'}
          error={summary.status === 'failed' ? summary.error : null}
          onRetry={() => void dispatch(fetchRulesSummary())}
        />

        <Card as="section" aria-labelledby="preview-title" padding="sm" className="min-w-0 sm:p-5">
          <h2
            id="preview-title"
            className="flex flex-wrap items-center gap-2 text-lg text-gray-900"
          >
            If split now{' '}
            <span className="text-sm text-gray-700">(based on your current balance)</span>
            <Badge size="sm">Estimate</Badge>
          </h2>
          <div className="mt-3">
            {account.status === 'failed' ? (
              <ErrorState
                title="Couldn't load your balance"
                message={account.error?.message}
                offline={account.error?.offline}
                onRetry={() => void dispatch(fetchSalaryAccount())}
                className="py-6"
              />
            ) : destinations.status === 'failed' ? (
              <ErrorState
                title="Couldn't load your rules"
                message={destinations.error?.message}
                offline={destinations.error?.offline}
                onRetry={() => void dispatch(fetchRuleDestinations())}
                className="py-6"
              />
            ) : balance === null || !destinations.data ? (
              <div className="grid gap-3" aria-busy="true">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-16" />
              </div>
            ) : (
              <RunPreviewList rules={activeRules} balance={balance} />
            )}
          </div>
        </Card>

        <Card as="section" aria-label="All Salary Rules" padding="sm" className="min-w-0 sm:p-5">
          <TableToolbar
            title="All Salary Rules"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search rules"
            tabs={[...statusTabs]}
            tab={query.status ?? 'all'}
            onTabChange={(status) => dispatch(setRulesQuery({ status, page: 1 }))}
            tabsLabel="Filter rules"
          />
          <div className="mt-4" aria-busy={list.status === 'loading' || undefined}>
            {list.status === 'failed' ? (
              <ErrorState
                title="Couldn't load your rules"
                message={list.error?.message}
                offline={list.error?.offline}
                onRetry={() => void dispatch(fetchRules(query))}
              />
            ) : rows === null ? (
              <div className="grid gap-3 p-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <EmptyState
                icon={<SplitIcon size={24} />}
                title={filtered ? 'No rules match' : 'No split rules yet'}
                description={
                  filtered
                    ? 'Try another search or status.'
                    : 'Rules decide how much of each salary goes to which wallet or person. Create your first one to start splitting automatically.'
                }
                action={
                  filtered ? undefined : (
                    <Button onClick={() => onCreateOpen()} leadingIcon={<PlusIcon size={18} />}>
                      Create your first rule
                    </Button>
                  )
                }
              />
            ) : (
              <>
                <RuleTable
                  rows={rows}
                  busyId={busyId}
                  onToggleStatus={(r) => void toggleStatus(r)}
                  onEdit={setEditing}
                  onDelete={(r) => {
                    dispatch(clearRuleMutation())
                    setDeleting(r)
                  }}
                />
                {list.data && (
                  <Pagination
                    pagination={list.data.pagination}
                    onPageChange={(page) => dispatch(setRulesQuery({ page }))}
                    noun="rules"
                    className="mt-4"
                  />
                )}
              </>
            )}
          </div>
        </Card>
      </Card>

      <RuleModal open={createOpen} onClose={onCreateClose} preset={createPreset} />
      <RuleModal open={editing !== null} onClose={() => setEditing(null)} rule={editing} />
      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete ${deleting.name}?` : 'Delete rule?'}
        description="Future splits will no longer send this money. The destination keeps what it already received."
        confirmLabel="Delete rule"
        destructive
        loading={mutation.status === 'loading'}
        error={mutation.status === 'failed' ? mutation.error : null}
        onConfirm={() => void confirmDelete()}
      />
      <RunNowModal
        open={runOpen}
        onClose={onRunClose}
        rules={activeRules}
        onRetryBalance={() => void dispatch(fetchSalaryAccount())}
      />
    </>
  )
}
