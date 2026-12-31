'use client'

import { useEffect } from 'react'

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      return
    }

    // Register service worker for PWA support
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/service-worker.js', {
          scope: '/',
          updateViaCache: 'none',
        })
        .then(registration => {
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
                console.log('[PWA] New version available')
                // Show update notification
                if (Notification.permission === 'granted') {
                  new Notification('MXLinkin Updated', {
                    body: 'A new version is available. Refresh the page to update.',
                    icon: '/favicon.ico',
                    badge: '/favicon.ico',
                    tag: 'pwa-update',
                  })
                }
              }
            })
          })
        })
        .catch(error => {
          console.error('[PWA] Service Worker registration failed:', error)
        })
    }

    // Request notification permission if not already granted
    if ('Notification' in window && Notification.permission === 'default') {
      // Optionally request permission - only if user has interacted
      const handleUserInteraction = async () => {
        if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission()
          if (permission === 'granted') {
            subscribeToPushNotifications()
          }
        }
        document.removeEventListener('click', handleUserInteraction)
      }
      // Only request on user interaction
      document.addEventListener('click', handleUserInteraction, { once: true })
    }
  }, [])

  return null
}

async function subscribeToPushNotifications() {
  try {
    const registration = await navigator.serviceWorker.ready
    
    // Check if already subscribed
    const existingSubscription = await registration.pushManager.getSubscription()
    if (existingSubscription) {
      console.log('[PWA] Already subscribed to push notifications')
      return
    }

    // Try to subscribe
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
    console.error('[PWA] Failed to subscribe to push notifications:', error)
  }
}
