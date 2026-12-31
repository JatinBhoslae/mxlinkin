'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { 
  Users, 
  Search,
  UserPlus,
  MessageSquare,
  CheckCircle,
  X
} from 'lucide-react'

interface Person {
  id: string,
  name: string,
  title: string,
  company: string,
  location: string,
  connectionDegree: '1st' | '2nd' | '3rd' | null,
  mutualConnections: number | null,
  isSelf: boolean,
  isDemo: boolean,
  image: string | null,
  banner: string | null,
  industry: string,
  connectionStatus: 'none' | 'pending' | 'connected',
  education: string,
  keywords: string[],
  isOpenToWork: boolean,
  isPremium: boolean
}

export function SearchPeopleClient() {
  const router = useRouter()
  const { data: session, status: sessionStatus } = useSession()
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [connectingId, setConnectingId] = useState<string | null>(null)
  const [dismissedIds, setDismissedIds] = useState<string[]>([])
  const [showAll, setShowAll] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')


  useEffect(() => {
    if (sessionStatus === 'loading') return
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetch('/api/search/people', { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('People could not be loaded')
        const data = await response.json()
        setPeople(data.people)
      })
      .catch(err => { if (err.name !== 'AbortError') setError('People load nahi ho sake. Please dobara try karein.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [sessionStatus])

  const handleConnect = async (personId: string) => {
    if (!session?.user?.id) {
      router.push('/auth/signin?callbackUrl=/feed')
      return
    }
    setConnectingId(personId)
    setError('')
    try {
      const response = await fetch('/api/network/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ toUserId: personId }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Connection request failed')
      setPeople(current => current.map(person => person.id === personId ? { ...person, connectionStatus: data.connection?.status === 'ACCEPTED' ? 'connected' : 'pending', ...(data.connection?.status === 'ACCEPTED' ? { connectionDegree: '1st' as const } : {}) } : person))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection request failed')
    } finally {
      setConnectingId(null)
    }
  }

  const handleMessage = (personId: string) => {
    if (!session?.user?.id) {
      router.push('/auth/signin?callbackUrl=/feed')
      return
    }
    router.push(`/messages?userId=${personId}`)
  }

  const getDegreeColor = (degree: string | null) => {
    switch (degree) {
      case '1st':
        return 'bg-green-100 text-green-700'
      case '2nd':
        return 'bg-blue-100 text-blue-700'
      case '3rd':
        return 'bg-gray-100 text-gray-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const filteredPeople = people.filter(person => {
    const nameParts = person.name.trim().split(/\s+/)
    const matchesFirstName = nameParts[0].toLowerCase().includes(firstName.trim().toLowerCase())
    const matchesLastName = nameParts.slice(1).join(' ').toLowerCase().includes(lastName.trim().toLowerCase())
    return matchesFirstName && matchesLastName && !dismissedIds.includes(person.id)
  })

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 py-6 w-full">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-1/3"></div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Users className="w-8 h-8 text-blue-700" />
          People Search
        </h1>
        <p className="text-gray-600">
          Find and connect with professionals
        </p>
      </div>

        <div className="mb-4 flex items-stretch overflow-hidden rounded-md border border-shell-border bg-white">
          <span className="flex shrink-0 items-center border-r border-shell-border px-3 text-sm font-semibold text-gray-900">People</span>
          <input aria-label="First name" type="text" placeholder="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="min-w-0 flex-1 border-r border-shell-border bg-transparent px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500" />
          <input aria-label="Last name" type="text" placeholder="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500" />
          <span className="flex items-center border-l border-shell-border px-3 text-gray-500"><Search className="h-4 w-4" aria-hidden="true" /></span>
        </div>

      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}

      {/* Results Count */}
      <div className="mb-2">
        <p className="text-gray-600">
          <span className="font-semibold text-gray-900">{filteredPeople.length}</span> result{filteredPeople.length !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* People List */}
      {filteredPeople.length > 15 && (
        <div className="mx-auto mb-2 flex max-w-[1000px] justify-end">
          <button onClick={() => setShowAll(!showAll)} className="text-sm font-semibold text-blue-700 hover:underline">{showAll ? 'Show less' : 'See all'}</button>
        </div>
      )}
      <div className="mx-auto grid max-w-[1000px] grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {(showAll ? filteredPeople : filteredPeople.slice(0, 15)).map(person => (
          <article key={person.id} className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-shell-border bg-shell-surface-strong">
            <Link href={sessionStatus === 'authenticated' ? `/profile/${person.id}` : `/auth/signin?callbackUrl=${encodeURIComponent(`/profile/${person.id}`)}`} onClick={sessionStatus === 'loading' ? (event) => event.preventDefault() : undefined} aria-label={`View profile for ${person.name}`} className="absolute inset-0 z-10 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700" />
            <div className="relative h-14 bg-shell-surface-muted" style={person.banner ? { backgroundImage: `url("${person.banner}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
              {person.connectionDegree && <span className={`absolute left-2 top-2 rounded-full px-2 py-1 text-xs font-semibold ${getDegreeColor(person.connectionDegree)}`}>{person.connectionDegree}</span>}
              <button type="button" onClick={() => setDismissedIds(ids => [...ids, person.id])} aria-label={`Dismiss ${person.name}`} className="absolute right-2 top-2 z-20 rounded-full bg-gray-800 p-1 text-white hover:bg-gray-700"><X className="h-4 w-4" /></button>
            </div>
            <div className="-mt-11 flex flex-1 flex-col items-center px-2 pb-2 text-center">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-blue-500 to-purple-500 text-2xl font-bold text-white">{person.image ? <img src={person.image} alt="" className="h-full w-full rounded-full object-cover" /> : person.name.charAt(0)}</div>
              <span className="mt-2 text-sm font-semibold leading-tight text-gray-900">{person.name}</span>
              <div className="mt-1 flex flex-wrap justify-center gap-x-2 gap-y-0">
                {person.isDemo && <span className="text-xs font-medium text-gray-500">Demo</span>}
                {person.isPremium && <span className="text-xs font-medium text-yellow-700">Premium</span>}
                {person.isOpenToWork && <span className="flex items-center gap-1 text-xs font-medium text-green-700"><CheckCircle className="h-3 w-3" />Open to Work</span>}
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-tight text-gray-600">{[person.title, person.company].filter(Boolean).join(' at ')}</p>
              <p className="mt-1 line-clamp-1 text-xs text-gray-500">{[person.location, person.education].filter(Boolean).join(' ? ')}</p>
              <div className="mt-1 flex flex-wrap justify-center gap-x-2 gap-y-0">
                {person.keywords.slice(0, 4).map(keyword => <span key={keyword} className="text-xs text-gray-500">{keyword}</span>)}
              </div>
              <div className="mt-auto w-full pt-2 text-left text-xs text-gray-500">
                {person.mutualConnections != null && person.mutualConnections > 0 && <p className="flex items-center gap-1"><Users className="h-3.5 w-3.5 shrink-0" />{person.mutualConnections} mutual connections</p>}
              </div>
              <div className="relative z-20 mt-2 flex w-full flex-col gap-2">
                {person.isSelf ? (
                  <Link href="/profile" className="w-full rounded-full border border-blue-700 px-3 py-1 text-center text-sm font-semibold text-blue-700 hover:bg-blue-50">Your profile</Link>
                ) : person.connectionStatus !== 'connected' ? (
                  <button onClick={() => handleConnect(person.id)} disabled={person.connectionStatus === 'pending' || connectingId === person.id} className="flex w-full items-center justify-center gap-1 rounded-full border border-blue-700 px-3 py-1 text-sm font-semibold text-blue-700 hover:bg-blue-50"><UserPlus className="h-4 w-4" />{person.connectionStatus === 'pending' ? 'Pending' : connectingId === person.id ? 'Sending...' : 'Connect'}</button>
                ) : (
                  <button onClick={() => handleMessage(person.id)} className="flex w-full items-center justify-center gap-1 rounded-full border border-blue-700 px-3 py-1 text-sm font-semibold text-blue-700 hover:bg-blue-50"><MessageSquare className="h-4 w-4" />Message</button>
                )}
                {/* {person.connectionDegree === '2nd' && (person.mutualConnections ?? 0) > 0 && <button className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-900 hover:bg-gray-50">Get Introduced</button>} */}
              </div>
            </div>
          </article>
        ))}
      </div>

      {filteredPeople.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No people found</h3>
          <p className="text-gray-600">
            Try adjusting your search or filters
          </p>
        </div>
      )}
    </main>
  )
}
