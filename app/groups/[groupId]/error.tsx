'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function GroupDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Group detail page error:', error)
  }, [error])

  return (
    <div className="min-h-screen bg-[#f3f2ef] px-4 py-20">
      <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold text-gray-900">We hit an issue loading this group</h1>
        <p className="mt-2 text-sm text-gray-600">
          Please try again. If the issue persists, return to Groups and reopen the page.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Try again
          </button>
          <Link
            href="/groups"
            className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Back to groups
          </Link>
        </div>
      </div>
    </div>
  )
}
