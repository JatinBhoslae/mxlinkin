'use client'

import { useEffect, useState } from 'react'

interface PWAInstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const [pwaSupported, setPwaSupported] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<PWAInstallPrompt | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      return
    }

    // Check PWA support
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setPwaSupported(true)
      registerServiceWorker()
    }

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true)
    }

    // Listen for install prompt
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    // Listen for app installed
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const registerServiceWorker = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/',
        updateViaCache: 'none',
      })
      console.log('[PWA] Service Worker registered:', registration)

      // Check for updates periodically
      setInterval(() => {
        registration.update()
      }, 60 * 1000) // Check every minute

      // Listen for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (!newWorker) return

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'activated') {
            // Show update notification
            console.log('[PWA] New version available')
            showUpdateNotification()
          }
        })
      })
    } catch (error) {
      console.error('[PWA] Service Worker registration failed:', error)
    }
  }

  const handleBeforeInstallPrompt = (event: Event) => {
    console.log('[PWA] Install prompt available')
    event.preventDefault()
    setInstallPrompt(event as PWAInstallPrompt)
  }

  const handleAppInstalled = () => {
    console.log('[PWA] App installed')
    setInstallPrompt(null)
    setIsInstalled(true)
  }

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      console.log('[PWA] Notifications not supported')
      return
    }

    if (Notification.permission === 'granted') {
      return
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        subscribeUserToPush()
      }
    }
  }

  const subscribeUserToPush = async () => {
    try {
      const registration = await navigator.serviceWorker.ready

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      })

      // Send subscription to server
      await fetch('/api/notifications/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      })

      console.log('[PWA] Push notifications enabled')
    } catch (error) {
      console.error('[PWA] Failed to subscribe to push:', error)
    }
  }

  const showUpdateNotification = () => {
    if (Notification.permission === 'granted') {
      new Notification('MXLinkin Updated', {
        body: 'A new version is available. Refresh the page to update.',
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'pwa-update',
      })
    }
  }

  return (
    <>
      {children}
      {pwaSupported && !isInstalled && installPrompt && (
        <PWAInstallPrompt prompt={installPrompt} />
      )}
    </>
  )
}

function PWAInstallPrompt({ prompt }: { prompt: PWAInstallPrompt }) {
  const [isVisible, setIsVisible] = useState(true)

  if (!isVisible) return null

  const handleInstall = async () => {
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    console.log('[PWA] User response:', outcome)
    setIsVisible(false)
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-sm z-50">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 mb-1">Install MXLinkin App</h3>
          <p className="text-sm text-gray-600 mb-3">
            Install our app for quick access to your professional network
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleInstall}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              Install
            </button>
            <button
              onClick={() => setIsVisible(false)}
              className="px-4 py-2 bg-gray-100 text-gray-900 rounded-lg text-sm font-medium hover:bg-gray-200"
            >
              Later
            </button>
          </div>
        </div>
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-gray-600 flex-shrink-0"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
