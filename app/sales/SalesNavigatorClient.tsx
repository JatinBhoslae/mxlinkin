'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { LeadCard } from '@/components/LeadCard'
import { Search, Plus, Users, ListFilter } from 'lucide-react'

interface ApiLead {
  id: string
  userId: string
  name?: string | null
  email?: string | null
  image?: string | null
  headline?: string | null
  location?: string | null
  currentTitle?: string | null
  currentCompany?: string | null
  notes?: string | null
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSED' | 'NURTURING'
  tags?: string[]
  lastContactedAt?: string | null
  // legacy nested shape (if any older client still returns it)
  user?: {
    name?: string | null
    image?: string | null
    email?: string | null
  }
  title?: string | null
  company?: string | null
}

interface LeadList {
  id: string
  name: string
  description: string
  leadCount: number
  isShared: boolean
  createdAt: string
}

function normalizeLead(lead: ApiLead) {
  const name = lead.user?.name || lead.name || 'Unknown lead'
  const email = lead.user?.email || lead.email || ''
  const image = lead.user?.image || lead.image || undefined
  return {
    id: lead.id,
    userId: lead.userId,
    title: lead.title || lead.currentTitle || lead.headline || undefined,
    company: lead.company || lead.currentCompany || undefined,
    location: lead.location || undefined,
    notes: lead.notes || undefined,
    status: lead.status,
    tags: Array.isArray(lead.tags) ? lead.tags : [],
    lastContactedAt: lead.lastContactedAt || undefined,
    user: { name, email, image },
  }
}

export function SalesNavigatorClient() {
  const [activeTab, setActiveTab] = useState<'leads' | 'lists'>('leads')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [leads, setLeads] = useState<ReturnType<typeof normalizeLead>[]>([])
  const [leadLists, setLeadLists] = useState<LeadList[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeTab === 'leads') {
      fetchLeads()
    } else {
      fetchLeadLists()
    }
  }, [activeTab, statusFilter])

  const fetchLeads = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') {
        params.append('status', statusFilter)
      }

      const response = await fetch(`/api/sales/leads?${params}`)
      const data = await response.json()
      const raw: ApiLead[] = Array.isArray(data.leads) ? data.leads : []
      setLeads(raw.map(normalizeLead))
    } catch (error) {
      console.error('Failed to fetch leads:', error)
      setLeads([])
    } finally {
      setLoading(false)
    }
  }

  const fetchLeadLists = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/sales/lead-lists')
      const data = await response.json()
      setLeadLists(data.lists || [])
    } catch (error) {
      console.error('Failed to fetch lead lists:', error)
      setLeadLists([])
    } finally {
      setLoading(false)
    }
  }

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return leads
    return leads.filter((lead) =>
      (lead.user.name || '').toLowerCase().includes(q) ||
      (lead.company || '').toLowerCase().includes(q) ||
      (lead.user.email || '').toLowerCase().includes(q) ||
      (lead.title || '').toLowerCase().includes(q)
    )
  }, [leads, searchQuery])

  return (
    <main className="min-h-full w-full max-w-[1128px] mx-auto px-4 sm:px-6 py-6">
      <div className="mb-4 rounded-xl border border-[rgba(0,0,0,0.08)] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[#0a66c2] text-xs font-semibold tracking-wide uppercase mb-2">
            <Users className="h-3.5 w-3.5" />
            Sales Navigator
          </div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-[rgba(0,0,0,0.9)]">
            My leads
          </h1>
          <p className="text-sm text-[rgba(0,0,0,0.6)] mt-1">
            Organize prospects and keep your outreach moving.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 text-sm text-[rgba(0,0,0,0.6)] bg-[#f3f2ef] rounded-full px-3.5 py-2">
          <span className="font-semibold text-[rgba(0,0,0,0.9)]">{leads.length}</span>
          <span>saved leads</span>
        </div>
        </div>
      </div>

      <div className="flex space-x-1 mb-4 border-b border-[rgba(0,0,0,0.12)] bg-white rounded-t-xl px-3">
        <button
          onClick={() => setActiveTab('leads')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === 'leads'
              ? 'border-[#0a66c2] text-[#0a66c2]'
              : 'border-transparent text-[rgba(0,0,0,0.6)] hover:text-[#0a66c2]'
          }`}
        >
          My Leads
        </button>
        <button
          onClick={() => setActiveTab('lists')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            activeTab === 'lists'
              ? 'border-[#0a66c2] text-[#0a66c2]'
              : 'border-transparent text-[rgba(0,0,0,0.6)] hover:text-[#0a66c2]'
          }`}
        >
          Lead Lists
        </button>
      </div>

      {loading && (
        <div className="text-center py-16 bg-white rounded-xl border border-[rgba(0,0,0,0.08)] shadow-sm">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#e7e5df] border-t-[#0a66c2]" />
          <p className="mt-3 text-sm text-[rgba(0,0,0,0.6)]">Loading leads…</p>
        </div>
      )}

      {!loading && activeTab === 'leads' && (
        <>
          <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.08)] p-4 sm:p-5 mb-4 shadow-sm">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-[rgba(0,0,0,0.9)]">Search and filter leads</h2>
            </div>
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-[rgba(0,0,0,0.45)]" />
                <input
                  type="text"
                  placeholder="Search by name, title, company, or email"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 text-sm border border-[rgba(0,0,0,0.18)] rounded-md bg-white text-[rgba(0,0,0,0.9)] placeholder:text-[rgba(0,0,0,0.45)] focus:outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2]"
                />
              </div>
              <div className="relative">
                <ListFilter className="absolute left-3 top-3 h-4 w-4 text-[rgba(0,0,0,0.45)] pointer-events-none" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full md:w-auto pl-9 pr-8 py-2.5 text-sm border border-[rgba(0,0,0,0.18)] rounded-md bg-white text-[rgba(0,0,0,0.9)] focus:outline-none focus:border-[#0a66c2] focus:ring-1 focus:ring-[#0a66c2] appearance-none min-w-[160px]"
                >
                  <option value="ALL">All Status</option>
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="QUALIFIED">Qualified</option>
                  <option value="PROPOSED">Proposed</option>
                  <option value="NURTURING">Nurturing</option>
                </select>
              </div>
              <Link
                href="/sales/leads/search"
                className="bg-[#0a66c2] text-white px-5 py-2.5 rounded-full font-semibold text-sm hover:bg-[#004182] transition-colors flex items-center justify-center space-x-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Lead</span>
              </Link>
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.08)] p-10 sm:p-12 text-center shadow-sm">
              <p className="text-[rgba(0,0,0,0.6)]">No leads found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLeads.map((lead) => (
                <LeadCard
                  key={lead.id}
                  {...lead}
                  tags={lead.tags || []}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!loading && activeTab === 'lists' && (
        <>
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              className="bg-[#0a66c2] text-white px-5 py-2.5 rounded-full font-semibold text-sm hover:bg-[#004182] transition-colors inline-flex items-center space-x-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" />
              <span>Create New List</span>
            </button>
          </div>

          {leadLists.length === 0 ? (
            <div className="bg-white rounded-xl border border-[rgba(0,0,0,0.08)] p-10 sm:p-12 text-center shadow-sm">
              <p className="text-[rgba(0,0,0,0.6)]">No lead lists yet. Create one to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leadLists.map((list) => (
                <div
                  key={list.id}
                  className="bg-white rounded-xl border border-[rgba(0,0,0,0.08)] p-5 hover:shadow-md transition-shadow shadow-sm"
                >
                  <h3 className="font-semibold text-[rgba(0,0,0,0.9)] mb-1">{list.name}</h3>
                  {list.description && (
                    <p className="text-sm text-[rgba(0,0,0,0.6)] mb-3">{list.description}</p>
                  )}
                  <div className="flex justify-between items-center text-sm text-[rgba(0,0,0,0.6)]">
                    <span>{list.leadCount} leads</span>
                    {list.isShared && (
                      <span className="bg-[#eaf4ff] text-[#0a66c2] px-2 py-0.5 rounded-full text-xs font-semibold">
                        Shared
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  )
}
