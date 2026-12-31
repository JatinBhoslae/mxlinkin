'use client'

import { useEffect, useState } from 'react'
import { Trash2, RotateCw, HardDrive } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  flushOfflineQueue,
  getOfflineQueueStats,
  subscribeOfflineQueue,
} from '@/lib/offlineActionQueue'

export function PWASettings() {
  const [cacheSize, setCacheSize] = useState(0)
  const [isClearing, setIsClearing] = useState(false)
  const [clearMessage, setClearMessage] = useState('')
  const [queuedActions, setQueuedActions] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)

  useEffect(() => {
    calculateCacheSize()
    const stats = getOfflineQueueStats()
    setQueuedActions(stats.queued)

    const unsubscribe = subscribeOfflineQueue(() => {
      const next = getOfflineQueueStats()
      setQueuedActions(next.queued)
    })

    return unsubscribe
  }, [])

  const calculateCacheSize = async () => {
    if (!navigator.storage?.estimate) return

    try {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate()
      setCacheSize(Math.round(usage / 1024 / 1024)) // Convert to MB
    } catch (error) {
      console.error('Failed to estimate cache size:', error)
    }
  }

  const handleClearCache = async () => {
    setIsClearing(true)
    setClearMessage('Clearing cache...')

    try {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map((name) => caches.delete(name)))
      setCacheSize(0)
      setClearMessage('✓ Cache cleared successfully')
      
      setTimeout(() => setClearMessage(''), 3000)
    } catch (error) {
      console.error('Failed to clear cache:', error)
      setClearMessage('✗ Failed to clear cache')
    } finally {
      setIsClearing(false)
    }
  }

  const handlePersistStorage = async () => {
    if (!navigator.storage?.persist) return

    try {
      const persistent = await navigator.storage.persist()
      if (persistent) {
        setClearMessage('✓ Storage persistence granted')
      } else {
        setClearMessage('⚠ Storage persistence denied')
      }
      setTimeout(() => setClearMessage(''), 3000)
    } catch (error) {
      console.error('Failed to request persistent storage:', error)
    }
  }

  const handleUnregisterServiceWorker = async () => {
    if (!('serviceWorker' in navigator)) return

    try {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((reg) => reg.unregister()))
      setClearMessage('✓ Service Worker unregistered')
      window.location.reload()
    } catch (error) {
      console.error('Failed to unregister service worker:', error)
    }
  }

  const handleSyncQueuedActions = async () => {
    setIsSyncing(true)
    try {
      const result = await flushOfflineQueue()
      setQueuedActions(result.remaining)

      if (result.processed > 0) {
        setClearMessage(`✓ Synced ${result.processed} queued action${result.processed > 1 ? 's' : ''}`)
      } else if (!navigator.onLine) {
        setClearMessage('⚠ You are offline. Reconnect to sync queued actions.')
      } else {
        setClearMessage('No queued actions were ready to sync')
      }

      if (result.failed > 0) {
        setClearMessage(`⚠ ${result.failed} action${result.failed > 1 ? 's' : ''} failed after retries`)
      }

      setTimeout(() => setClearMessage(''), 3000)
    } catch (error) {
      console.error('Failed to sync queued actions:', error)
      setClearMessage('✗ Failed to sync queued actions')
      setTimeout(() => setClearMessage(''), 3000)
    } finally {
      setIsSyncing(false)
    }
  }

  const deepLinks = [
    { label: 'Scheduled posts', href: '/feed/scheduled' },
    { label: 'Language preferences', href: '/settings/language' },
    { label: 'Workshops', href: '/workshops' },
    { label: 'Mentions', href: '/mentions' },
    { label: 'AI assistant', href: '/ai/assistant' },
  ]

  const copyDeepLink = async (href: string) => {
    try {
      const absolute = `${window.location.origin}${href}`
      await navigator.clipboard.writeText(absolute)
      setClearMessage(`✓ Copied ${absolute}`)
      setTimeout(() => setClearMessage(''), 3000)
    } catch (error) {
      console.error('Failed to copy deep link:', error)
      setClearMessage('✗ Failed to copy deep link')
      setTimeout(() => setClearMessage(''), 3000)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Offline & Storage</h3>
        <p className="text-sm text-gray-600">
          Manage your offline experience and cached data.
        </p>
      </div>

      <div className="space-y-4">
        {/* Cache Size Info */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <HardDrive className="h-5 w-5 text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-900">Cache Storage</p>
              <p className="text-xs text-gray-600">{cacheSize} MB used locally</p>
            </div>
          </div>
          <Button
            onClick={handleClearCache}
            disabled={isClearing || cacheSize === 0}
            variant="secondary"
            className="text-xs"
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Clear
          </Button>
        </div>

        {/* Persistent Storage */}
        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-100">
          <div>
            <p className="text-sm font-medium text-gray-900">Persistent Storage</p>
            <p className="text-xs text-gray-600">
              Prevent your offline data from being cleared by the browser
            </p>
          </div>
          <Button
            onClick={handlePersistStorage}
            variant="primary"
            className="text-xs"
          >
            <RotateCw className="h-3 w-3 mr-1" />
            Enable
          </Button>
        </div>

        {/* Service Worker Status */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm font-medium text-gray-900">Service Worker</p>
            <p className="text-xs text-gray-600">
              Powers offline functionality and caching
            </p>
          </div>
          <Button
            onClick={handleUnregisterServiceWorker}
            variant="outline"
            className="text-xs"
          >
            Unregister
          </Button>
        </div>

        <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-100">
          <div>
            <p className="text-sm font-medium text-gray-900">Queued Offline Actions</p>
            <p className="text-xs text-gray-600">
              {queuedActions} pending action{queuedActions !== 1 ? 's' : ''} waiting to sync
            </p>
          </div>
          <Button
            onClick={handleSyncQueuedActions}
            disabled={isSyncing || queuedActions === 0}
            variant="primary"
            className="text-xs"
          >
            <RotateCw className="h-3 w-3 mr-1" />
            {isSyncing ? 'Syncing...' : 'Sync now'}
          </Button>
        </div>

        {/* Status Message */}
        {clearMessage && (
          <div className="text-xs text-center p-3 rounded-lg bg-gray-100 text-gray-700">
            {clearMessage}
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-xs text-gray-700">
        <p className="font-medium text-gray-900 mb-2">💡 About Offline Support</p>
        <ul className="list-disc list-inside space-y-1 text-gray-600">
          <li>Your profile and recent activity are cached for offline access</li>
          <li>Messages and posts will sync when you're back online</li>
          <li>Enable persistent storage to protect your offline data</li>
        </ul>
      </div>

      <div className="mt-4 p-4 bg-white border border-gray-200 rounded-lg text-xs text-gray-700">
        <p className="font-medium text-gray-900 mb-2">🔗 Deep-link shortcuts</p>
        <div className="space-y-2">
          {deepLinks.map((link) => (
            <div key={link.href} className="flex items-center justify-between gap-3">
              <a href={link.href} className="text-blue-700 hover:text-blue-800 font-semibold">
                {link.label}
              </a>
              <button
                onClick={() => copyDeepLink(link.href)}
                className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                Copy link
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
