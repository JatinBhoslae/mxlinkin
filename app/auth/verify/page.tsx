'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

function VerifyEmailContent() {
  const searchParams = useSearchParams()
  const token = useMemo(() => searchParams?.get('token') || '', [searchParams])

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Verifying your email...')

  useEffect(() => {
    async function verifyEmail() {
      if (!token) {
        setStatus('error')
        setMessage('Missing verification token.')
        return
      }

      try {
        const response = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        })

        const data = await response.json()
        if (!response.ok) {
          setStatus('error')
          setMessage(data.error || 'Verification failed.')
          return
        }

        setStatus('success')
        setMessage('Email verified successfully. You can now sign in.')
      } catch {
        setStatus('error')
        setMessage('Verification failed. Please try again.')
      }
    }

    verifyEmail()
  }, [token])

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-lg p-8 shadow-sm text-center">
          <h1 className="text-2xl font-semibold text-gray-900 mb-4">Email verification</h1>
          <p className={status === 'error' ? 'text-red-600' : 'text-gray-700'}>{message}</p>

          {status === 'loading' ? (
            <div className="mt-4 flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0a66c2]"></div>
            </div>
          ) : (
            <div className="mt-6">
              <Link href="/auth/signin" className="text-[#0a66c2] font-semibold hover:underline">
                Go to sign in
              </Link>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  )
}
