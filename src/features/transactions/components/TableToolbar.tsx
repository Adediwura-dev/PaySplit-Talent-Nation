import { useId } from 'react'
import { SearchIcon } from '@/components/ui'
import { cx } from '@/lib/cx'

export interface ToolbarTab<T extends string> {
  value: T
  label: string
}

export interface TableToolbarProps<T extends string> {
  title: string
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  tabs?: ToolbarTab<T>[]
  tab?: T
  onTabChange?: (tab: T) => void
  tabsLabel?: string
}

/** Card header row: title, search field and pill tabs (frames: every list page). */
export function TableToolbar<T extends string>({
  title,
  search,
  onSearchChange,
  searchPlaceholder = 'Search',
  tabs,
  tab,
  onTabChange,
  tabsLabel,
}: TableToolbarProps<T>) {
  const searchId = useId()
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <h2 className="text-lg text-gray-900">{title}</h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            {searchPlaceholder}
          </label>
          <SearchIcon
            size={18}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-500"
          />
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="focus-ring h-11 w-full rounded-lg border border-gray-200 bg-surface pr-3 pl-10 text-sm text-gray-900 placeholder:text-gray-500 sm:w-44"
          />
        </div>
        {tabs && tabs.length > 0 && (
          <div
            role="tablist"
            aria-label={tabsLabel}
            className="inline-flex flex-wrap rounded-full border border-gray-200 p-1 text-sm"
          >
            {tabs.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => onTabChange?.(t.value)}
                className={cx(
                  'focus-ring touch-target rounded-full px-3 py-1.5',
                  tab === t.value
                    ? 'bg-gray-100 font-medium text-gray-900'
                    : 'text-gray-700 hover:text-gray-900',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
