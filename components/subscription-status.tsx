'use client'

import { useEffect, useState } from 'react'
import { Check, X, AlertCircle, Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

interface SubscriptionData {
  tier: string
  expiresAt: string | null
  subscription: {
    id: string
    status: string
    currentPeriodStart: string
    currentPeriodEnd: string
    cancelAtPeriodEnd: boolean
    cancelAt: string | null
    priceId: string
    amount: number
    currency: string
  } | null
}

export default function SubscriptionStatus() {
  const [data, setData] = useState<SubscriptionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)
  const [resuming, setResuming] = useState(false)
  const [showCancelModal, setShowCancelModal] = useState(false)

  useEffect(() => {
    fetchSubscription()
  }, [])

  const fetchSubscription = async () => {
    try {
      const response = await fetch('/api/payments/subscription')
      if (response.ok) {
        const data = await response.json()
        setData(data)
      }
    } catch (error) {
      console.error('Failed to fetch subscription:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async () => {
    setCancelling(true)

    try {
      const response = await fetch('/api/payments/subscription', {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to cancel subscription')
      }

      await fetchSubscription()
      alert('Subscription cancelled. You will retain access until the end of the billing period.')
    } catch (error) {
      console.error('Cancel error:', error)
      alert('Failed to cancel subscription. Please try again.')
    } finally {
      setCancelling(false)
      setShowCancelModal(false)
    }
  }

  const handleResume = async () => {
    setResuming(true)

    try {
      const response = await fetch('/api/payments/subscription', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resume' }),
      })

      if (!response.ok) {
        throw new Error('Failed to resume subscription')
      }

      await fetchSubscription()
      alert('Subscription resumed successfully.')
    } catch (error) {
      console.error('Resume error:', error)
      alert('Failed to resume subscription. Please try again.')
    } finally {
      setResuming(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  if (!data || data.tier === 'FREE' || !data.subscription) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-2 text-gray-600">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm">
            You are currently on the <strong>Free</strong> plan.
          </p>
        </div>
      </div>
    )
  }

  const { subscription, tier, expiresAt } = data
  const renewDate = new Date(subscription.currentPeriodEnd)
  const amount = (subscription.amount / 100).toFixed(2)

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{tier}</h3>
            <p className="mt-1 text-sm text-gray-600">
              {subscription.status === 'active' ? 'Active' : subscription.status}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {subscription.status === 'active' ? (
              <Check className="h-5 w-5 text-green-600" />
            ) : (
              <X className="h-5 w-5 text-red-600" />
            )}
          </div>
        </div>

        <div className="mt-6 space-y-3 border-t border-gray-200 pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Amount</span>
            <span className="font-medium text-gray-900">
              ${amount} / month
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">
              {subscription.cancelAtPeriodEnd ? 'Access until' : 'Next billing date'}
            </span>
            <span className="font-medium text-gray-900">
              {renewDate.toLocaleDateString()}
            </span>
          </div>
          {subscription.cancelAtPeriodEnd && (
            <div className="rounded-md bg-yellow-50 p-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <p className="text-sm text-yellow-800">
                  Your subscription will end on {renewDate.toLocaleDateString()}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          {subscription.cancelAtPeriodEnd ? (
            <button
              onClick={handleResume}
              disabled={resuming}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resuming ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Resuming...
                </>
              ) : (
                'Resume Subscription'
              )}
            </button>
          ) : (
            <button
              onClick={() => setShowCancelModal(true)}
              disabled={cancelling}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                'Cancel Subscription'
              )}
            </button>
          )}
        </div>
      </div>

      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel subscription"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to cancel your subscription?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowCancelModal(false)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={cancelling}
          >
            Keep subscription
          </button>
          <button
            onClick={handleCancel}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={cancelling}
          >
            {cancelling ? 'Cancelling...' : 'Cancel subscription'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
