"use client"

import { useNotificationPreferences } from '@/app/hooks/useNotifications'

export default function NotificationPreferences() {
  const { preferences, updatePreferences, loading } = useNotificationPreferences()

  if (!preferences) return <div className="p-4 text-gray-400">Loading preferences...</div>

  return (
    <form className="space-y-4 p-4">
      <h2 className="font-semibold text-lg text-gray-800 mb-2">Notification Preferences</h2>,
      {Object.entries(preferences).map(([key, value]) => (
        <div key={key} className="flex items-center justify-between">
          <label className="capitalize text-gray-700" htmlFor={key}>{key.replace(/([A-Z])/g, ' $1')}</label>
          <input
            id={key}
            type="checkbox"
            checked={!!value}
            disabled={loading}
            onChange={e => updatePreferences({ [key]: e.target.checked })}
            className="form-checkbox h-5 w-5 text-blue-600"
          />
        </div>
      ))}
    </form>
  )
}
