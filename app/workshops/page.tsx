'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { CalendarDays, Users, PlusCircle } from 'lucide-react'

interface Workshop {
  id: string
  title: string
  description: string
  scheduledFor: string
  duration: number
  maxAttendees: number
  category: string | null
  status: string
  hostId: string
  host: {
    id: string
    name: string | null
    profile?: { photoUrl?: string | null; headline?: string | null } | null
  }
  _count: {
    attendees: number
  }
}

export default function WorkshopsPage() {
  const { data: session } = useSession()
  const [workshops, setWorkshops] = useState<Workshop[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newWorkshop, setNewWorkshop] = useState({
    title: '',
    description: '',
    scheduledFor: '',
    duration: 60,
    maxAttendees: 100,
    category: 'Professional Development',
    isRecorded: true,
  })

  const loadWorkshops = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/workshops')
      const data = await response.json()
      setWorkshops(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to load workshops:', error)
      setWorkshops([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWorkshops()
  }, [])

  const myHostedCount = useMemo(() => {
    const currentUserId = session?.user?.id
    if (!currentUserId) return 0
    return workshops.filter((w) => w.hostId === currentUserId).length
  }, [workshops, session?.user?.id])

  const handleJoin = async (workshopId: string) => {
    try {
      const response = await fetch(`/api/workshops/${workshopId}/join`, { method: 'POST' })
      if (response.ok) {
        await loadWorkshops()
      }
    } catch (error) {
      console.error('Failed to join workshop:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const response = await fetch('/api/workshops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newWorkshop,
          scheduledFor: new Date(newWorkshop.scheduledFor).toISOString(),
        }),
      })

      if (response.ok) {
        setNewWorkshop({
          title: '',
          description: '',
          scheduledFor: '',
          duration: 60,
          maxAttendees: 100,
          category: 'Professional Development',
          isRecorded: true,
        })
        await loadWorkshops()
      }
    } catch (error) {
      console.error('Failed to create workshop:', error)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-6xl mx-auto px-4 space-y-4">
        <header className="bg-white rounded-lg border border-gray-200 p-5">
          <h1 className="text-xl font-semibold text-gray-900">Workshops</h1>
          <p className="text-sm text-gray-600 mt-1">Browse, host, and join professional workshops with recordings.</p>
          <div className="mt-3 text-xs text-gray-500">You are hosting {myHostedCount} workshop(s).</div>
        </header>

        <section className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3 inline-flex items-center gap-2">
            <PlusCircle className="w-4 h-4" />
            Host a workshop
          </h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              value={newWorkshop.title}
              onChange={(e) => setNewWorkshop((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Workshop title"
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <input
              required
              type="datetime-local"
              value={newWorkshop.scheduledFor}
              onChange={(e) => setNewWorkshop((prev) => ({ ...prev, scheduledFor: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <textarea
              value={newWorkshop.description}
              onChange={(e) => setNewWorkshop((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Description"
              className="px-3 py-2 border border-gray-300 rounded text-sm md:col-span-2 min-h-24"
            />
            <input
              type="number"
              min={15}
              value={newWorkshop.duration}
              onChange={(e) => setNewWorkshop((prev) => ({ ...prev, duration: parseInt(e.target.value || '60', 10) }))}
              placeholder="Duration (minutes)"
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <input
              type="number"
              min={1}
              value={newWorkshop.maxAttendees}
              onChange={(e) => setNewWorkshop((prev) => ({ ...prev, maxAttendees: parseInt(e.target.value || '100', 10) }))}
              placeholder="Max attendees"
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <button
              disabled={creating}
              type="submit"
              className="md:col-span-2 px-4 py-2 rounded-full bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Workshop'}
            </button>
          </form>
        </section>

        <section className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-lg border border-gray-200 p-6 text-gray-600">Loading workshops...</div>
          ) : workshops.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-6 text-gray-600">No workshops yet.</div>
          ) : (
            workshops.map((workshop) => (
              <article key={workshop.id} className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900">{workshop.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{workshop.description || 'No description provided.'}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    {new Date(workshop.scheduledFor).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {workshop._count?.attendees || 0}/{workshop.maxAttendees}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-xs text-gray-500">Hosted by {workshop.host?.name || 'Unknown host'}</p>
                  <button
                    onClick={() => handleJoin(workshop.id)}
                    className="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-semibold text-gray-800"
                  >
                    Join workshop
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  )
}
