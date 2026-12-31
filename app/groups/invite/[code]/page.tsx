'use client'

export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

type GroupInvite = {
  id: string,
  name: string,
  description: string | null
}

export default function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { data: session } = useSession()
  const router = useRouter()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [group, setGroup] = useState<GroupInvite | null>(null)

  useEffect(() => {
    params.then((p) => setCode(p.code))
  }, [params])

  const fetchGroupByInvite = useCallback(async () => {
    try {
      const res = await fetch(`/api/groups/invite/${code}`)
      if (res.ok) {
        const data = await res.json()
        setGroup(data)
      } else {
        setError('Invalid or expired invite link')
      }
    } catch (err) {
      setError('Failed to load group')
      console.error(err)
    }
  }, [code])

  const handleJoin = async () => {
    if (!session?.user?.id || !group) return
    setLoading(true)
    try {
      const res = await fetch(`/api/groups/${group.id}/join`, {
        method: 'POST'
      })
      if (res.ok) {
        router.push(`/groups/${group.id}`)
      } else {
        const err = await res.json()
        setError(err.error || 'Failed to join group')
      }

      } catch (err) {
      setError('An error occurred')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!code) return
    fetchGroupByInvite()
  }, [code, fetchGroupByInvite])

  if (!session?.user?.id) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow p-8 max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Join Group</h1>
          <p className="text-gray-600 mb-6">Sign in to accept this invite.</p>
          <Link href="/auth/signin" className="w-full">
            <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold">
              Sign In
            </button>
          </Link>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow p-8 max-w-md text-center">
          <p className="text-red-600 font-semibold mb-4">{error}</p>
          <Link href="/groups">
            <button className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300">
              Back to Groups
            </button>
          </Link>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 py-12 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow p-8 max-w-md">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{group.name}</h1>
        <p className="text-gray-600 mb-6">{group.description}</p>
        <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
          You&apos;re invited to join this group!
        </div>
        <button
          onClick={handleJoin}
          disabled={loading}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-semibold"
        >
          {loading ? 'Joining...' : 'Join Group'}
        </button>
      </div>
    </div>
  )
}