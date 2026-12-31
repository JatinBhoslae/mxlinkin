'use client'

import { useEffect } from 'react'
import { useToast } from '@/components/ui'
import { flushOfflineQueue } from '@/lib/offlineActionQueue'

export function OfflineSyncManager() {
  const { showToast } = useToast()

  useEffect(() => {
    let syncInFlight = false

    const runSync = async () => {
      if (syncInFlight || !navigator.onLine) {
        return
      }

      syncInFlight = true
      try {
        const result = await flushOfflineQueue()

        if (result.processed > 0) {
          showToast(
            `${result.processed} offline action${result.processed > 1 ? 's' : ''} synced`,
            'success'
          )
        }

        if (result.failed > 0) {
          showToast(
            `${result.failed} offline action${result.failed > 1 ? 's' : ''} failed after retries`,
            'warning'
          )
        }
      } finally {
        syncInFlight = false
      }
    }

    const onOnline = () => {
      void runSync()
    }

    window.addEventListener('online', onOnline)

    const interval = window.setInterval(() => {
      void runSync()
    }, 30_000)

    void runSync()

    return () => {
      window.removeEventListener('online', onOnline)
      window.clearInterval(interval)
    }
  }, [showToast])

  return null
}
