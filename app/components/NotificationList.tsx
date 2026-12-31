"use client"

import { useNotifications } from '@/app/hooks/useNotifications'
import { formatNotificationDisplay } from '@/lib/notifications-utils'

export default function NotificationList({ onClose }: { onClose?: () => void }) {
  const { notifications, loading, markAllAsRead } = useNotifications({ limit: 20, unreadOnly: false, autoRefresh: true })

  return (
    <div className="w-80 max-w-full bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200">
      <div className="flex items-center justify-between px-4 py-2 border-b">
        <span className="font-semibold text-gray-800">Notifications</span>
        <button
          className="text-xs text-blue-600 hover:underline"
          onClick={() => markAllAsRead()}
          disabled={loading}
        >
          Mark all as read
        </button>
      </div>
      <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">,
        {loading ? (
          <li className="p-4 text-center text-gray-400">Loading...</li>
        ) : notifications.length === 0 ? (
          <li className="p-4 text-center text-gray-400">No notifications</li>
        ) : notifications.map((n) => (
          <li key={n.id} className={`p-4 cursor-pointer hover:bg-gray-50 ${n.isRead ? '' : 'bg-blue-50'}`}
              onClick={onClose}>,
            {(() => {
              const d = formatNotificationDisplay(n)
              return (
                <div className="flex items-center gap-2">
                  <span className="text-lg">{d.icon}</span>
                  <div>
                    <div className="font-semibold text-gray-800">{d.title}</div>
                    <div className="text-gray-600 text-xs">{d.message}</div>
                    <div className="text-xs text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
                  </div>
                </div>
              )
            })()}
          </li>
        ))}
      </ul>
    </div>
  )
}
