import { initials } from '../settingsSchemas'
import { cx } from '@/lib/cx'

export interface AvatarProps {
  firstName: string | null
  lastName: string | null
  email?: string
  /** Server URL or a local object URL for the preview. */
  src: string | null
  size?: 'md' | 'lg'
  className?: string
}

const sizes = { md: 'size-16 text-xl', lg: 'size-28 text-3xl' } as const

/**
 * Profile photo with fallback initials. The image carries the person's name as alt text;
 * the initials are text, so both read the same to a screen reader.
 */
export function Avatar({
  firstName,
  lastName,
  email = '',
  src,
  size = 'lg',
  className,
}: AvatarProps) {
  const name = [firstName, lastName].filter(Boolean).join(' ')
  return (
    <span
      className={cx(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 font-semibold text-primary',
        sizes[size],
        className,
      )}
    >
      {src ? (
        <img src={src} alt={name || 'Your profile'} className="size-full object-cover" />
      ) : (
        <span role="img" aria-label={name ? `${name}'s initials` : 'Your initials'}>
          {initials(firstName, lastName, email)}
        </span>
      )}
    </span>
  )
}
