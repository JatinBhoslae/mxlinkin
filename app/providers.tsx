'use client'

import React, { ReactNode, useEffect } from 'react'
import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react'
import { PremiumProvider } from '@/contexts/PremiumContext'
import { ToastProvider } from '@/components/ui'
import { SocketProvider } from '@/components/SocketProvider'
import { OfflineSyncManager } from '@/components/OfflineSyncManager'
import { ProfileImagesProvider } from '@/contexts/ProfileImagesContext'

export function SessionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'

    if (!isLocalhost || !('serviceWorker' in navigator)) {
      return
    }

    // Local prod restarts can change chunk hashes; clear SW/cache to avoid stale asset requests.
    navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        await Promise.all(registrations.map((registration) => registration.unregister()))

        if ('caches' in window) {
          const cacheKeys = await caches.keys()
          await Promise.all(cacheKeys.map((cacheKey) => caches.delete(cacheKey)))
        }
      })
      .catch((error) => {
        console.warn('Service worker cleanup failed on localhost:', error)
      })
  }, [])

  return (
    <NextAuthSessionProvider>
      <ProfileImagesProvider>
      <ToastProvider>
        <PremiumProvider>
          <SocketProvider>
            <OfflineSyncManager />
            {children}
          </SocketProvider>
        </PremiumProvider>
      </ToastProvider>
      </ProfileImagesProvider>
    </NextAuthSessionProvider>
  )
}
