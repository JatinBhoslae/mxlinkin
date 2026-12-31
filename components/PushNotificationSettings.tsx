'use client'

import { forwardRef, useEffect, useImperativeHandle, useState } from 'react'
import { useToast } from '@/components/ui/Toast'

type NotificationType = 'messages' | 'jobs' | 'network' | 'learning'

interface NotificationPreferences {
  messages: boolean
  jobs: boolean
  network: boolean
  learning: boolean
  pushEnabled: boolean
}

export interface PushSettingsHandle { apply: () => Promise<void> }

export const PushNotificationSettings = forwardRef<PushSettingsHandle, { messages: boolean; jobs: boolean; network: boolean; learning: boolean; onTypeChange: (type: NotificationType, value: boolean) => void }>(function PushNotificationSettings({ messages, jobs, network, learning, onTypeChange }, ref) {
  const { showToast } = useToast()
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    messages: true,
    jobs: true,
    network: true,
    learning: true,
    pushEnabled: false,
  })
  const [loading, setLoading] = useState(false)
  const [pushSupported, setPushSupported] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [desiredSubscribed, setDesiredSubscribed] = useState(false)

  useEffect(() => {
    // Check if push notifications are supported
    const supported = 'serviceWorker' in navigator && 'PushManager' in window
    setPushSupported(supported)

    if (supported) {
      checkSubscriptionStatus()
      loadPreferences()
    }
  }, [])

  const checkSubscriptionStatus = async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/')
      if (!registration) return
      const subscription = await registration.pushManager.getSubscription()
      setIsSubscribed(!!subscription)
      setDesiredSubscribed(!!subscription)
    } catch (error) {
      console.error('Failed to check subscription status:', error)
    }
  }

  const loadPreferences = async () => {
    try {
      const response = await fetch('/api/notifications/preferences')
      if (response.ok) {
        const data = await response.json()
        // Extract preferences from response
        const prefs = data.preferences || data
        setPreferences({
          messages: prefs.pushNewMessages ?? true,
          jobs: prefs.pushJobAlerts ?? true,
          network: prefs.network ?? true,
          learning: prefs.learning ?? true,
          pushEnabled: isSubscribed,
        })
      }
    } catch (error) {
      console.error('Failed to load preferences:', error)
    }
  }

  const handleTogglePreference = (type: NotificationType) => {
    const values = { messages, jobs, network, learning }
    onTypeChange(type, !values[type])
  }

  useImperativeHandle(ref, () => ({ apply: async () => {
    if (desiredSubscribed === isSubscribed) return
    await handleTogglePushNotifications()
  } }))

  const handleTogglePushNotifications = async () => {
    if (!pushSupported) {
      throw new Error('Push notifications are not supported on this device')
    }

    setLoading(true)

    try {
      if (isSubscribed) {
        // Unsubscribe
        const registration = await navigator.serviceWorker.getRegistration('/')
        if (!registration) { setIsSubscribed(false); return }
        const subscription = await registration.pushManager.getSubscription()
        if (subscription) {
          await subscription.unsubscribe()
          await fetch('/api/notifications/push/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(subscription),
          })
          setIsSubscribed(false)
          setPreferences({ ...preferences, pushEnabled: false })
          showToast('Push notifications disabled', 'success')
        }
      } else {
        // Subscribe
        const permission = await Notification.requestPermission()
        if (permission !== 'granted') {
          throw new Error('You need to allow notifications in your browser settings')
        }

        const keyResponse = await fetch('/api/notifications/push/public-key')
        if (!keyResponse.ok) throw new Error('Push notifications are not configured on this server')
        const { publicKey } = await keyResponse.json()
        await navigator.serviceWorker.register('/service-worker.js', { scope: '/' })
        const registration = await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('Service worker could not start. Refresh and try again.')), 10000))])
        const existing = await registration.pushManager.getSubscription()
        const subscription = existing || await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: publicKey,
        })

        const response = await fetch('/api/notifications/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: subscription.toJSON() }),
        })
        if (!response.ok) { await subscription.unsubscribe(); throw new Error('Could not register this device') }

        setIsSubscribed(true)
        setPreferences({ ...preferences, pushEnabled: true })
        showToast('Push notifications enabled', 'success')
      }
    } catch (error) {
      console.error('Failed to toggle push notifications:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Notification Settings
        </h3>

        {pushSupported ? (
          <div className="space-y-4">
            {/* Push Notifications Toggle */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900">Push Notifications</h4>
                <p className="text-sm text-gray-600">
                  {desiredSubscribed
                    ? (isSubscribed ? 'Push notifications enabled on this device' : 'Save preferences to enable push notifications')
                    : 'Enable to receive notifications on your device'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={desiredSubscribed}
                aria-label="Enable push notifications on this device"
                onClick={() => setDesiredSubscribed(current => !current)}
                disabled={loading}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  desiredSubscribed
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-gray-300 hover:bg-gray-400'
                } disabled:opacity-50`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    desiredSubscribed ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Notification Types */}
            {desiredSubscribed && (
              <div className="mt-6 space-y-3 pt-6 border-t border-gray-200">
                <h4 className="font-medium text-gray-900 mb-4">
                  Notification Types
                </h4>

                {/* Messages */}
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-medium text-gray-900">Messages</h5>
                    <p className="text-sm text-gray-600">
                      When you receive new messages
                    </p>
                  </div>
                  <button
                    onClick={() => handleTogglePreference('messages')}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      messages
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        messages ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Jobs */}
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-medium text-gray-900">Job Alerts</h5>
                    <p className="text-sm text-gray-600">
                      When new jobs match your preferences
                    </p>
                  </div>
                  <button
                    onClick={() => handleTogglePreference('jobs')}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      jobs
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        jobs ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Network */}
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-medium text-gray-900">
                      Network Updates
                    </h5>
                    <p className="text-sm text-gray-600">
                      Profile views, connection requests, and mentions
                    </p>
                  </div>
                  <button
                    onClick={() => handleTogglePreference('network')}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      network
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        network ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Learning */}
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-medium text-gray-900">Learning</h5>
                    <p className="text-sm text-gray-600">
                      Course recommendations and learning updates
                    </p>
                  </div>
                  <button
                    onClick={() => handleTogglePreference('learning')}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      learning
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        learning ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              Push notifications are not supported on this device or browser.
            </p>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">About Notifications</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• You will receive notifications even when the app is closed</li>
          <li>• Notifications are sent to your device only</li>
          <li>• You can customize notification types anytime</li>
          <li>• Your browser may show a notification permission request</li>
        </ul>
      </div>
    </div>
  )
})
