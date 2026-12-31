'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Phone, Video, PhoneCall, Clock, AlertCircle, ArrowRight, MessageCircle } from 'lucide-react'

type CallItem = {
  id: string
  callerName: string
  recipientName: string
  callType: 'audio' | 'video'
  status: 'active' | 'incoming' | 'ended'
  startedAt?: string
  endedAt?: string | null
  durationSeconds?: number
}

type CallsResponse = {
  calls: CallItem[]
  page: number
  pageSize: number
  total: number
}

function formatDate(value?: string) {
  if (!value) return 'Unknown time'
  return new Date(value).toLocaleString()
}

function formatDuration(seconds?: number) {
  if (!seconds || seconds <= 0) return 'No duration'
  const mins = Math.floor(seconds / 60)
  const rem = seconds % 60
  return `${mins}m ${rem}s`
}

export default function CallsHistoryPage() {
  const [calls, setCalls] = useState<CallItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      setError(null)

      try {
        const res = await fetch('/api/calls/history?page=1&pageSize=50', { cache: 'no-store' })
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}))
          throw new Error(payload.error || 'Failed to load call history')
        }
        const payload = (await res.json()) as CallsResponse
        setCalls(payload.calls || [])
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load call history'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    void run()
  }, [])

  const grouped = useMemo(() => {
    return calls.reduce<Record<string, CallItem[]>>((acc, call) => {
      const day = call.startedAt ? new Date(call.startedAt).toDateString() : 'Unknown'
      if (!acc[day]) acc[day] = []
      acc[day].push(call)
      return acc
    }, {})
  }, [calls])

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 w-full">
      <div className="flex items-end justify-between gap-4 px-1">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Call activity</h2>
          <p className="mt-1 text-sm text-slate-500">Your recent conversations will appear here.</p>
        </div>
        {!loading && !error && <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{calls.length} recent {calls.length === 1 ? 'call' : 'calls'}</span>}
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="mt-5 rounded-xl border border-gray-200 bg-white p-8 text-center shadow-xs">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-blue-600 border-r-transparent align-[-0.125em]" />
          <p className="mt-3 text-sm text-gray-500">Loading calls...</p>
        </div>
      ) : null}

      {/* Error State */}
      {error ? (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Empty State */}
      {!loading && !error && calls.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:py-16">
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600">
            <PhoneCall className="h-9 w-9" />
            <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-xl border-4 border-white bg-indigo-100 text-indigo-600"><Video className="h-4 w-4" /></span>
          </div>
          <h3 className="mt-6 text-lg font-bold text-slate-900">No calls yet</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">When you make or receive an audio or video call, you?ll find it here.</p>
          <Link href="/messaging" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0a66c2] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004182]">
            <MessageCircle className="h-4 w-4" /> Go to messaging <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}

      {/* Grouped Calls List */}
      {!loading && !error && calls.length > 0 ? (
        <div className="mt-5 space-y-5">
          {Object.entries(grouped).map(([day, dayCalls]) => (
            <section key={day} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-gray-100 bg-gray-50/70 px-5 py-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">{day}</h2>
              </div>
              <ul className="divide-y divide-gray-100">
                {dayCalls.map((call) => (
                  <li key={call.id} className="p-4 sm:p-5 transition-colors hover:bg-gray-50/60">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${call.callType === 'video'
                              ? 'bg-purple-50 text-purple-600'
                              : 'bg-blue-50 text-blue-600'
                            }`}
                        >
                          {call.callType === 'video' ? (
                            <Video className="h-5 w-5" />
                          ) : (
                            <Phone className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {call.callType === 'video' ? 'Video' : 'Audio'} call: {call.callerName} &rarr; {call.recipientName}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-gray-400" />
                              Started: {formatDate(call.startedAt)}
                            </span>
                            <span>Duration: {formatDuration(call.durationSeconds)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="self-start sm:self-center">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${call.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : call.status === 'incoming'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-gray-100 text-gray-700 border border-gray-200'
                            }`}
                        >
                          {call.status}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  )
}
