import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/routes'
import { ChevronRightIcon, ChevronDownIcon } from '@/components/ui'

export interface StepFrameProps {
  title: string
  description: string
  onPrevious?: (() => void) | undefined
  /** Hide "Skip for now" (e.g. once verification is complete). */
  skippable?: boolean
  children: ReactNode
}

/** Right panel: "Previous" / "Skip" bar and the step body (docs/design/kyc/kyc.png). */
export function StepFrame({
  title,
  description,
  onPrevious,
  skippable = true,
  children,
}: StepFrameProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-surface">
      {(onPrevious || skippable) && (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
          {onPrevious ? (
            <button
              type="button"
              onClick={onPrevious}
              className="focus-ring inline-flex items-center gap-1 rounded text-gray-800 hover:text-gray-900"
            >
              <ChevronDownIcon size={16} className="rotate-90" /> Previous
            </button>
          ) : (
            <span />
          )}
          {skippable && (
            <Link
              to={paths.dashboard}
              className="focus-ring inline-flex items-center gap-1 rounded text-primary hover:underline"
            >
              Skip for now <ChevronRightIcon size={16} />
            </Link>
          )}
        </div>
      )}
      <div className="rounded-2xl border-t border-gray-200 px-5 py-8 sm:px-10 sm:py-12 lg:px-16">
        <h2 className="text-2xl font-medium text-gray-900 sm:text-3xl">{title}</h2>
        <p className="mt-2 text-gray-700">{description}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}
