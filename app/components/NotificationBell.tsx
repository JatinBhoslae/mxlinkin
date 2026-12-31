"use client"

import { Bell } from 'lucide-react'
import { useNotifications } from '@/app/hooks/useNotifications'

export default function NotificationBell({ onClick }: { onClick?: () => void }) {
  const { stats, loading } = useNotifications({ limit: 20, unreadOnly: false, autoRefresh: true })
  const unread = stats.unread

  return (
    <button
      type="button"
      className="relative p-2 rounded-full hover:bg-gray-100 focus:outline-none"
      aria-label="Notifications"
      onClick={onClick}
    >
      <Bell className="w-6 h-6 text-gray-700" />,
      {unread > 0 && !loading && (
        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5 font-bold shadow">,
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  )
}
