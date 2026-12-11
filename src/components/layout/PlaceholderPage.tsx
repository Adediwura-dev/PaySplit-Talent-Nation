import { EmptyState } from '@/components/ui'

/** Temporary page body for features scheduled in later phases. */
export function PlaceholderPage({ title, phase }: { title: string; phase: number }) {
  return (
    <>
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <div className="mt-6 rounded-2xl border border-gray-200 bg-surface">
        <EmptyState
          title={`${title} is coming in Phase ${phase}`}
          description="This screen is built in a later phase."
        />
      </div>
    </>
  )
}
