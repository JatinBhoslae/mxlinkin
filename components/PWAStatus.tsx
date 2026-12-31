'use client'

import { useEffect, useState } from 'react'
import { WifiOff, Wifi, CheckCircle2 } from 'lucide-react'

export function PWAStatus() {
  const [isOnline, setIsOnline] = useState(true)
  const [isInstalled, setIsInstalled] = useState(false)
  const [swRegistered, setSwRegistered] = useState(false)

  useEffect(() => {
    // Check online status
    setIsOnline(navigator.onLine)

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Check if app is installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true)
    }

    // Check service worker registration
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        setSwRegistered(registrations.length > 0)
      })
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Show offline indicator when offline
  if (!isOnline) {
    return (
      <div className="fixed bottom-4 left-4 bg-red-50 text-red-800 rounded-lg px-4 py-2 flex items-center gap-2 text-sm border border-red-200 z-40">
        <WifiOff className="h-4 w-4" />
        <span>You're offline. Changes will sync when back online.</span>
      </div>
    )
  }

  // Show PWA status info in dev mode or when hovering
  return (
    <div className="fixed bottom-4 left-4 text-xs text-gray-600 max-w-xs z-40 group">
      {/* Always show a small indicator */}
      <div className="flex items-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
        {isInstalled && (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="h-3 w-3" />
            <span>Installed</span>
          </div>
        )}
        {swRegistered && (
          <div className="flex items-center gap-1 text-blue-600">
            <Wifi className="h-3 w-3" />
            <span>Offline Ready</span>
          </div>
        )}
      </div>

      {/* Expanded info on hover */}
      <div className="hidden group-hover:block absolute bottom-full mb-2 bg-gray-800 text-white p-2 rounded text-xs whitespace-nowrap">
        <div>Service Worker: {swRegistered ? '✓' : '✗'}</div>
        <div>Installed: {isInstalled ? '✓' : '✗'}</div>
        <div>Online: {isOnline ? '✓' : '✗'}</div>
      </div>
    </div>
  )
}
