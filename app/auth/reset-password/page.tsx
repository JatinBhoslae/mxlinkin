'use client'

import { FormEvent, Suspense, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const token = useMemo(() => searchParams?.get('token') || '', [searchParams])

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setStatusMessage('')

    if (!token) {
      setError('Missing reset token. Please use the reset link from your email.')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/auth/password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      })

      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Unable to reset password')
      } else {
        setStatusMessage('Password updated successfully. You can now sign in.')
        setPassword('')
        setConfirmPassword('')
      }
    } catch {
      setError('Unable to reset password')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Reset your password</h1>
          <p className="text-sm text-gray-600 mb-6">Choose a new password for your account.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="New password"
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:border-[#0a66c2] focus:outline-none"
            />

            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:border-[#0a66c2] focus:outline-none"
            />

            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            {statusMessage ? <p className="text-sm text-green-700">{statusMessage}</p> : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-[#0a66c2] text-white py-3 font-semibold hover:bg-[#004182] disabled:bg-gray-300"
            >
              {isSubmitting ? 'Updating...' : 'Update password'}
            </button>
          </form>

          <div className="mt-6 text-sm text-center">
            <Link href="/auth/signin" className="text-[#0a66c2] font-semibold hover:underline">
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  )
}
