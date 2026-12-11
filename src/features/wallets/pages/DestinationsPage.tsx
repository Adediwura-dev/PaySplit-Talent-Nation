import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { usePageMeta } from '@/lib/usePageMeta'
import { Button, Card, PlusIcon } from '@/components/ui'
import { KycGate } from '@/features/auth/components/KycGate'
import { BeneficiariesTab } from '@/features/beneficiaries/components/BeneficiariesTab'
import { cx } from '@/lib/cx'
import { WalletsTab } from '../components/WalletsTab'

type Tab = 'wallets' | 'beneficiaries'

const tabs: ReadonlyArray<[Tab, string]> = [
  ['wallets', 'Wallets'],
  ['beneficiaries', 'Beneficiary'],
]

/** Destinations: Wallets / Beneficiary tabs (docs/design/destinations). `?tab=` keeps the tab in the URL. */
export function Component() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'beneficiaries' ? 'beneficiaries' : 'wallets'
  usePageMeta(tab === 'wallets' ? 'Wallets · PaySplit' : 'Beneficiaries · PaySplit')
  const [createOpen, setCreateOpen] = useState(false)

  function selectTab(next: Tab) {
    setParams(next === 'wallets' ? {} : { tab: next }, { replace: true })
  }

  return (
    <>
      <PageHeader title="Destinations" crumbs={[{ label: 'Destinations' }]} />
      <KycGate featureLabel="create wallets and beneficiaries">
        <Card padding="sm" className="mt-6 grid gap-5 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Destination type"
              className="inline-flex rounded-full bg-gray-100 p-1 text-sm"
            >
              {tabs.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  id={`tab-${value}`}
                  aria-selected={tab === value}
                  aria-controls={`panel-${value}`}
                  onClick={() => selectTab(value)}
                  className={cx(
                    'focus-ring touch-target rounded-full px-4 py-2',
                    tab === value
                      ? 'bg-surface font-medium text-gray-900 shadow-xs'
                      : 'text-gray-700 hover:text-gray-900',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <Button onClick={() => setCreateOpen(true)} leadingIcon={<PlusIcon size={18} />}>
              {tab === 'wallets' ? 'Create Wallet' : 'Add beneficiary'}
            </Button>
          </div>
          <div
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            className="@container min-w-0"
          >
            {tab === 'wallets' ? (
              <WalletsTab
                createOpen={createOpen}
                onCreateClose={() => setCreateOpen(false)}
                onCreateOpen={() => setCreateOpen(true)}
              />
            ) : (
              <BeneficiariesTab
                addOpen={createOpen}
                onAddClose={() => setCreateOpen(false)}
                onAddOpen={() => setCreateOpen(true)}
              />
            )}
          </div>
        </Card>
      </KycGate>
    </>
  )
}
Component.displayName = 'DestinationsPage'
