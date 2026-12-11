import { WifiOffIcon } from '@/components/ui'
import { useOnlineStatus } from './useOnlineStatus'

export function OfflineBanner() {
  const online = useOnlineStatus()
  if (online) return null
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-gray-900 px-4 py-2 text-sm text-white"
    >
      <WifiOffIcon size={16} />
      You're offline. Some actions won't work until your connection returns.
    </div>
  )
}
