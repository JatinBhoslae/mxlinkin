'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')
    setStatusMessage('')

    try {
      const response = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Unable to request password reset')
      } else {
        setStatusMessage(data.message || 'If an account exists, a reset email has been sent.')
      }
    } catch {
      setError('Unable to request password reset')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Forgot your password?</h1>
          <p className="text-sm text-gray-600 mb-6">Enter your email and we will send a reset link.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              className="w-full rounded-md border border-gray-300 px-4 py-3 focus:border-[#0a66c2] focus:outline-none"
            />

            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            {statusMessage ? <p className="text-sm text-green-700">{statusMessage}</p> : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-[#0a66c2] text-white py-3 font-semibold hover:bg-[#004182] disabled:bg-gray-300"
            >
              {isSubmitting ? 'Sending...' : 'Send reset link'}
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
