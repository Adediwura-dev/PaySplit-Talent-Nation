import { useCallback, useSyncExternalStore } from 'react'

/**
 * True when the media query matches. `fallback` is used where `matchMedia` does not exist
 * (server rendering, jsdom) so the desktop layout is the default in tests.
 */
export function useMediaQuery(query: string, fallback = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = typeof window !== 'undefined' ? window.matchMedia?.(query) : undefined
      if (!media) return () => {}
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query],
  )
  const getSnapshot = useCallback(
    () => window.matchMedia?.(query)?.matches ?? fallback,
    [query, fallback],
  )
  return useSyncExternalStore(subscribe, getSnapshot, () => fallback)
}
