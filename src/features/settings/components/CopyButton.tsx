import { CopyIcon, useToast } from '@/components/ui'

export interface CopyButtonProps {
  value: string
  /** What is copied, for the accessible name and toast: "account number". */
  label: string
  className?: string
}

/** Copies `value` to the clipboard and confirms with a toast (same copy as the dashboard). */
export function CopyButton({ value, label, className }: CopyButtonProps) {
  const { toast } = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      toast({
        title: 'Copied',
        description: `${capitalise(label)} copied to clipboard.`,
        variant: 'success',
      })
    } catch {
      toast({
        title: "Couldn't copy",
        description: `Select the ${label} and copy it manually.`,
        variant: 'error',
      })
    }
  }
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`Copy ${label}`}
      className={`focus-ring touch-target flex size-8 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-gray-900 ${className ?? ''}`}
    >
      <CopyIcon size={16} />
    </button>
  )
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
