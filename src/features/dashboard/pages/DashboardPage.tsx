import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ApiError } from '@/api/errors'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { usePageMeta } from '@/lib/usePageMeta'
import { paths } from '@/app/routes'
import {
  Badge,
  buttonClasses,
  ErrorState,
  ExportIcon,
  FlaskIcon,
  PlusIcon,
  useToast,
} from '@/components/ui'
import { selectOnboarding, selectUser } from '@/features/auth/authSlice'
import {
  fetchNotifications,
  selectRecentNotifications,
} from '@/features/notifications/notificationsSlice'
import { formatDate, formatPercent } from '@/lib/format'
import { simulationEnabled } from '@/lib/env'
import { formatNaira, toNairaInputValue } from '@/lib/money'
import { BalanceCard } from '../components/BalanceCard'
import { CashFlowChart } from '../components/CashFlowChart'
import { DashboardHero } from '../components/DashboardHero'
import { OnboardingBanner } from '../components/OnboardingBanner'
import { PartitionCard } from '../components/PartitionCard'
import { RecentActivity } from '../components/RecentActivity'
import { SetupModal } from '../components/SetupModal'
import { SimulateCreditModal } from '../components/SimulateCreditModal'
import { StatCard } from '../components/StatCard'
import { WalletsPanel } from '../components/WalletsPanel'
import {
  fetchActivity,
  fetchCashFlow,
  fetchSummary,
  fetchWallets,
  saveIncome,
  selectActivity,
  selectCashFlow,
  selectDashboardWallets,
  selectIncomeSave,
  selectSetupModalOpen,
  selectSimulate,
  selectSummary,
  setActivityTab,
  setCashFlowRange,
  setSetupModalOpen,
  simulateCredit,
  type ActivityTab,
  type CashFlowRange,
} from '../dashboardSlice'

export function Component() {
  usePageMeta('Dashboard · PaySplit')
  const dispatch = useAppDispatch()
  const { toast } = useToast()
  const user = useAppSelector(selectUser)
  const onboarding = useAppSelector(selectOnboarding)
  const summary = useAppSelector(selectSummary)
  const cashFlow = useAppSelector(selectCashFlow)
  const activity = useAppSelector(selectActivity)
  const wallets = useAppSelector(selectDashboardWallets)
  const notifications = useAppSelector(selectRecentNotifications)
  const simulate = useAppSelector(selectSimulate)
  const incomeSave = useAppSelector(selectIncomeSave)
  const setupOpen = useAppSelector(selectSetupModalOpen)
  const autoShown = useAppSelector((s) => s.dashboard.setupModalAutoShown)
  const [simulateOpen, setSimulateOpen] = useState(false)

  useEffect(() => {
    void dispatch(fetchSummary())
    void dispatch(fetchNotifications())
    void dispatch(fetchWallets())
  }, [dispatch])

  useEffect(() => {
    void dispatch(fetchCashFlow(cashFlow.range))
  }, [dispatch, cashFlow.range])

  useEffect(() => {
    void dispatch(fetchActivity(activity.tab))
  }, [dispatch, activity.tab])

  // Auto-open the setup modal once per page load for verified users who have not finished setup.
  const data = summary.data
  useEffect(() => {
    if (!data || autoShown) return
    const o = data.onboarding
    if (o.kycStatus === 'approved' && !o.setupChecklist.completed) dispatch(setSetupModalOpen(true))
  }, [data, autoShown, dispatch])

  function refreshAll() {
    void dispatch(fetchSummary())
    void dispatch(fetchCashFlow(cashFlow.range))
    void dispatch(fetchActivity(activity.tab))
    void dispatch(fetchWallets())
    void dispatch(fetchNotifications())
  }

  async function handleSimulate(
    input: Parameters<typeof simulateCredit>[0],
  ): Promise<ApiError | null> {
    const result = await dispatch(simulateCredit(input))
    if (simulateCredit.fulfilled.match(result)) {
      const run = result.payload.splitRun
      setSimulateOpen(false)
      toast({
        title: `${formatNaira(result.payload.transaction.amount)} credited`,
        description: result.payload.autoSplit
          ? run?.status === 'failed'
            ? 'Automatic split ran but moved nothing: add an active split rule first.'
            : `Automatic split ${run?.status ?? 'started'}: ${formatNaira(run?.toWallets ?? result.payload.transaction.amount)} to wallets, ${formatNaira(run?.toBeneficiaries ?? result.payload.transaction.amount)} to beneficiaries.`
          : 'Below half your expected salary, so no automatic split ran.',
        variant: 'success',
      })
      refreshAll()
      return null
    }
    const error = result.payload ?? null
    if (error?.code === 'KYC_REQUIRED')
      return { ...error, message: 'Finish identity verification before simulating a credit.' }
    if (error?.code === 'SIMULATION_DISABLED')
      return { ...error, message: 'Simulation is switched off on this server.' }
    return error
  }

  async function handleSaveIncome(
    input: Parameters<typeof saveIncome>[0],
  ): Promise<ApiError | null> {
    const result = await dispatch(saveIncome(input))
    if (saveIncome.fulfilled.match(result)) {
      toast({ title: 'Salary details saved', variant: 'success' })
      void dispatch(fetchSummary())
      return null
    }
    return result.payload ?? null
  }

  const effectiveOnboarding = data?.onboarding ?? onboarding
  const kycApproved = effectiveOnboarding?.kycStatus === 'approved'
  const heroActions = (
    <>
      {simulationEnabled && kycApproved && (
        <button
          type="button"
          onClick={() => setSimulateOpen(true)}
          className={buttonClasses({
            variant: 'secondary',
            size: 'lg',
            className:
              'border-warning-500 bg-transparent text-white hover:bg-white/10 active:bg-white/15',
          })}
        >
          <FlaskIcon size={18} /> Simulate salary credit
          <Badge variant="warning" size="sm">
            Sandbox
          </Badge>
        </button>
      )}
      <Link
        to={paths.transactions}
        className={buttonClasses({
          variant: 'secondary',
          size: 'lg',
          className:
            'border-gray-700 bg-transparent text-white hover:bg-white/10 active:bg-white/15',
        })}
      >
        Export <ExportIcon size={18} />
      </Link>
      <Link
        to={paths.destinations}
        className={buttonClasses({
          variant: 'primary',
          size: 'lg',
          className: 'bg-brand-500 text-gray-900 hover:bg-brand-400 active:bg-brand-600',
        })}
      >
        <PlusIcon size={18} /> Create Wallet
      </Link>
    </>
  )

  return (
    <div className="-mt-6">
      <DashboardHero
        firstName={data?.firstName ?? user?.firstName ?? null}
        notifications={notifications}
        actions={heroActions}
      />

      {summary.status === 'failed' && !data ? (
        <div className="py-10">
          <ErrorState
            title="Couldn't load your dashboard"
            message={summary.error?.message}
            offline={summary.error?.offline}
            onRetry={() => void dispatch(fetchSummary())}
            retrying={summary.status !== 'failed'}
          />
        </div>
      ) : (
        <div className="grid gap-6 pt-6">
          {effectiveOnboarding && (
            <OnboardingBanner
              onboarding={effectiveOnboarding}
              onOpenSetup={() => dispatch(setSetupModalOpen(true))}
            />
          )}

          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
            <BalanceCard
              account={data?.salaryAccount ?? null}
              accountName={user ? `${user.firstName} ${user.lastName}` : null}
            />
            <StatCard
              title="Split Allocation"
              to={paths.splitRules}
              value={data ? formatNaira(data.splitAllocation.amount) : null}
              footer={
                data ? (
                  <>
                    <span>
                      {data.splitAllocation.activeRules === 0
                        ? 'No set rule'
                        : `${data.splitAllocation.activeRules} split${data.splitAllocation.activeRules === 1 ? '' : 's'} running`}
                    </span>
                    <span className="font-medium text-success-700">
                      {data.splitAllocation.activeRules
                        ? `${formatPercent(data.splitAllocation.percentOfSalary)} of Salary`
                        : '–'}
                    </span>
                  </>
                ) : null
              }
            />
            <StatCard
              title="Total in Wallets"
              to={paths.destinations}
              value={data ? formatNaira(data.wallets.total) : null}
              footer={
                data ? (
                  <>
                    <span>
                      {data.wallets.activeCount
                        ? `${data.wallets.activeCount} active wallet${data.wallets.activeCount === 1 ? '' : 's'}`
                        : 'Active wallets'}
                    </span>
                    <span className="font-medium text-gray-900">
                      {data.wallets.activeCount
                        ? `${data.wallets.withTargetCount} target wallet${data.wallets.withTargetCount === 1 ? '' : 's'}`
                        : 'No wallet created'}
                    </span>
                  </>
                ) : null
              }
            />
            <StatCard
              title="Expected Next Split Run"
              to={paths.splitRules}
              value={
                data ? (data.nextSplitRun.date ? formatDate(data.nextSplitRun.date) : '–') : null
              }
              footer={
                data ? (
                  <>
                    <span>Fund Status:</span>
                    <Badge
                      variant={data.nextSplitRun.fundStatus === 'available' ? 'success' : 'danger'}
                    >
                      {data.nextSplitRun.fundStatus === 'available' ? 'Available' : 'Unavailable'}
                    </Badge>
                  </>
                ) : null
              }
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <div className="grid min-w-0 gap-6">
              <CashFlowChart
                cashFlow={cashFlow.data}
                loading={cashFlow.status === 'loading'}
                range={cashFlow.range}
                onRangeChange={(r: CashFlowRange) => dispatch(setCashFlowRange(r))}
              />
              <RecentActivity
                tab={activity.tab}
                onTabChange={(t: ActivityTab) => dispatch(setActivityTab(t))}
                transactions={activity.data}
                loading={activity.status === 'loading'}
                error={activity.status === 'failed' ? activity.error : null}
                onRetry={() => void dispatch(fetchActivity(activity.tab))}
              />
            </div>
            <div className="grid content-start gap-6 [&>*]:min-w-0">
              <PartitionCard partition={data?.partition ?? null} />
              <WalletsPanel
                wallets={wallets.data}
                loading={wallets.status === 'loading'}
                error={wallets.status === 'failed' ? wallets.error : null}
                onRetry={() => void dispatch(fetchWallets())}
                onCreate={() => dispatch(setSetupModalOpen(true))}
              />
            </div>
          </div>
        </div>
      )}

      {effectiveOnboarding && (
        <SetupModal
          key={String(setupOpen)}
          open={setupOpen}
          onClose={() => dispatch(setSetupModalOpen(false))}
          onboarding={effectiveOnboarding}
          income={data?.income ?? null}
          savingIncome={incomeSave.status === 'loading'}
          onSaveIncome={handleSaveIncome}
        />
      )}
      {simulationEnabled && (
        <SimulateCreditModal
          open={simulateOpen}
          onClose={() => setSimulateOpen(false)}
          submitting={simulate.status === 'loading'}
          defaultAmount={toNairaInputValue(data?.income?.monthlyAmount ?? null) || '850000'}
          onSubmit={handleSimulate}
        />
      )}
    </div>
  )
}
Component.displayName = 'DashboardPage'
