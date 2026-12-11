import { ChevronLeftIcon, ChevronRightIcon } from './icons'
import { cx } from '@/lib/cx'
import type { Pagination as PageInfo } from '@/api/types'

export interface PaginationProps {
  pagination: PageInfo
  onPageChange: (page: number) => void
  /** Noun for the summary line: "Showing 10 of 2,045 activity entries". */
  noun?: string
  className?: string
}

function pageItems(page: number, pages: number): Array<number | 'gap'> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const items: Array<number | 'gap'> = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(pages - 1, page + 1)
  if (start > 2) items.push('gap')
  for (let p = start; p <= end; p++) items.push(p)
  if (end < pages - 1) items.push('gap')
  items.push(pages)
  return items
}

/** Table footer: summary line + numbered pages with prev / next (docs/design/transactions). */
export function Pagination({
  pagination,
  onPageChange,
  noun = 'entries',
  className,
}: PaginationProps) {
  const { page, pages, total, limit } = pagination
  const shown = total === 0 ? 0 : Math.min(limit, total - (page - 1) * limit)
  return (
    <nav
      aria-label="Pagination"
      className={cx(
        'flex flex-wrap items-center justify-between gap-3 text-sm text-gray-700',
        className,
      )}
    >
      <p>
        Showing {shown.toLocaleString('en-NG')} of {total.toLocaleString('en-NG')} {noun}
      </p>
      {pages > 1 && (
        <ul className="flex items-center gap-1">
          <li>
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              aria-label="Previous page"
              className="focus-ring touch-target flex size-9 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronLeftIcon size={16} />
            </button>
          </li>
          {pageItems(page, pages).map((item, i) =>
            item === 'gap' ? (
              <li key={`gap-${i}`} aria-hidden="true" className="px-1">
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Page ${item}`}
                  className={cx(
                    'focus-ring touch-target flex size-9 items-center justify-center rounded-full tabular-nums',
                    item === page
                      ? 'bg-gray-900 font-medium text-white'
                      : 'text-gray-800 hover:bg-gray-100',
                  )}
                >
                  {item}
                </button>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= pages}
              aria-label="Next page"
              className="focus-ring touch-target flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-800 hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronRightIcon size={16} />
            </button>
          </li>
        </ul>
      )}
    </nav>
  )
}
