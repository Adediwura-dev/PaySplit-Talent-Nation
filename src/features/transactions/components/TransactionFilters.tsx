import { useId } from 'react'
import { Button, Input, Select } from '@/components/ui'
import {
  hasActiveFilters,
  type DirectionFilter,
  type StatusFilter,
  type TransactionsFilters,
} from '../transactionsQuery'

export interface TransactionFiltersProps {
  filters: TransactionsFilters
  onChange: (patch: Partial<TransactionsFilters>) => void
  onClear: () => void
  dateError: string | null
}

const directionOptions: Array<{ value: DirectionFilter; label: string }> = [
  { value: 'all', label: 'In and out' },
  { value: 'in', label: 'Money in' },
  { value: 'out', label: 'Money out' },
]

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Any status' },
  { value: 'pending', label: 'Processing' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
  { value: 'reversed', label: 'Reversed' },
]

/** Direction / status / date-range filters under the toolbar (designed without Figma). */
export function TransactionFilters({
  filters,
  onChange,
  onClear,
  dateError,
}: TransactionFiltersProps) {
  const legendId = useId()
  return (
    <fieldset
      aria-labelledby={legendId}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end"
    >
      <legend id={legendId} className="sr-only">
        Filter transactions
      </legend>
      <Select
        label="Direction"
        size="md"
        options={directionOptions}
        value={filters.direction}
        onChange={(e) => onChange({ direction: e.target.value as DirectionFilter })}
      />
      <Select
        label="Status"
        size="md"
        options={statusOptions}
        value={filters.status}
        onChange={(e) => onChange({ status: e.target.value as StatusFilter })}
      />
      <Input
        label="From"
        type="date"
        size="md"
        value={filters.from}
        max={filters.to || undefined}
        onChange={(e) => onChange({ from: e.target.value })}
      />
      <Input
        label="To"
        type="date"
        size="md"
        value={filters.to}
        min={filters.from || undefined}
        onChange={(e) => onChange({ to: e.target.value })}
        error={dateError ?? undefined}
      />
      {hasActiveFilters(filters) && (
        <Button variant="secondary" size="md" onClick={onClear} className="lg:mb-0">
          Clear filters
        </Button>
      )}
    </fieldset>
  )
}
