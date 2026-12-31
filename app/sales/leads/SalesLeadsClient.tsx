'use client'

import { useState, useEffect } from 'react'
import { useFeatureAccess } from '@/contexts/PremiumContext'
import { UpgradePrompt } from '@/components/PremiumGate'
import Link from 'next/link'

interface SavedLead {
  id: string,
  userId: string,
  name: string,
  email: string,
  image: string | null,
  headline: string | null,
  location: string | null,
  currentTitle: string | null,
  currentCompany: string | null,
  notes: string | null,
  status: string | null,
  tags: string[],
  score: number,
  scoreGrade: string | null,
  priority: string | null,
  lastContactedAt: string | null,
  createdAt: string;
}

export function SalesLeadsClient() {
  const { hasAccess, loading: premiumLoading } = useFeatureAccess('sales_navigator')
  const [loading, setLoading] = useState(true)
  const [leads, setLeads] = useState<SavedLead[]>([])
  const [totalLeads, setTotalLeads] = useState(0)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterQuery, setFilterQuery] = useState('')
  const [filterLocation, setFilterLocation] = useState('')
  const [filterTag, setFilterTag] = useState('')
  const [filterMinScore, setFilterMinScore] = useState('')
  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('table')
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null)

  useEffect(() => {
    if (hasAccess) {
      fetchLeads()
    }
  }, [hasAccess, filterStatus, filterPriority, filterQuery, filterLocation, filterTag, filterMinScore])

  const fetchLeads = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStatus) params.append('status', filterStatus)
      if (filterPriority) params.append('priority', filterPriority)
      if (filterQuery) params.append('query', filterQuery)
      if (filterLocation) params.append('location', filterLocation)
      if (filterTag) params.append('tag', filterTag)
      if (filterMinScore) params.append('minScore', filterMinScore)
      params.append('limit', '50')

      const response = await fetch(`/api/sales/leads?${params}`)
      const data = await response.json()

      if (response.ok) {
        setLeads(data.leads)
        setTotalLeads(data.total)
      }
    } catch (error) {
      console.error('Failed to fetch leads:', error)
    } finally {
      setLoading(false)
    }
  }

  if (premiumLoading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#d6d6d6] border-t-[#0a66c2]" />
      </div>
    )
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-8">
        <div className="max-w-[1128px] mx-auto px-4 sm:px-6">
          <UpgradePrompt feature="sales_navigator" />
        </div>
      </div>
    )
  }

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case 'hot':
        return 'text-red-600 bg-red-50'
      case 'warm':
        return 'text-orange-600 bg-orange-50'
      case 'cold':
        return 'text-blue-600 bg-blue-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'new':
        return 'bg-blue-100 text-blue-800'
      case 'contacted':
        return 'bg-yellow-100 text-yellow-800'
      case 'qualified':
        return 'bg-green-100 text-green-800'
      case 'converted':
        return 'bg-purple-100 text-purple-800'
      case 'lost':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const updateLeadStatus = async (leadId: string, nextStatus: string) => {
    setUpdatingLeadId(leadId)
    try {
      const response = await fetch(`/api/sales/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })

      if (!response.ok) return

      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === leadId
            ? {
                ...lead,
                status: nextStatus,
              }
            : lead
        )
      )
    } catch (error) {
      console.error('Failed to update lead status:', error)
    } finally {
      setUpdatingLeadId(null)
    }
  }

  const statusColumns: Array<{ key: string; label: string }> = [
    { key: 'new', label: 'New' },
    { key: 'contacted', label: 'Contacted' },
    { key: 'qualified', label: 'Qualified' },
    { key: 'converted', label: 'Converted' },
    { key: 'lost', label: 'Lost' },
  ]

  const statsCards = [
    {
      label: 'Total Leads',
      value: totalLeads,
      valueClass: 'text-[#0a66c2]'
    },
    {
      label: 'Hot Leads',
      value: leads.filter((l) => l.priority === 'hot').length,
      valueClass: 'text-red-600'
    },
    {
      label: 'Converted',
      value: leads.filter((l) => l.status === 'converted').length,
      valueClass: 'text-emerald-700'
    },
    {
      label: 'New This Week',
      value: leads.filter(
        (l) =>
          new Date(l.createdAt) >
          new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      ).length,
      valueClass: 'text-violet-700'
    }
  ]

  return (
    <div className="min-h-screen flex-1 bg-[#f3f2ef] pb-10">
      {/* Header */}
      <div className="bg-white border-b border-[#d6d6d6]">
        <div className="max-w-[1128px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#191919]">Saved Leads</h1>
              <p className="text-[#666666] text-sm mt-1">
                Manage and track your sales prospects
              </p>
            </div>
            <Link
              href="/sales/leads/search"
              className="inline-flex items-center justify-center px-5 py-2.5 bg-[#0a66c2] text-white rounded-full hover:bg-[#004182] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
            >
              Find New Leads
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-[1128px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-4">
          {statsCards.map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-[#d6d6d6] p-5 shadow-sm transition-shadow hover:shadow-md">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#666666]">{stat.label}</div>
              <div className={`text-3xl font-semibold mt-2 ${stat.valueClass}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-[#d6d6d6] p-4 sm:p-5 mb-4 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#191919]">Filter saved leads</h2>
            <p className="text-xs text-[#666666] mt-1">Narrow your list by status, priority, or lead details.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#404040] mb-1.5">
                Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#cfcfcf] rounded-md bg-white text-[#191919] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
              >
                <option value="">All Statuses</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="converted">Converted</option>
                <option value="lost">Lost</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#404040] mb-1.5">
                Priority
              </label>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#cfcfcf] rounded-md bg-white text-[#191919] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
              >
                <option value="">All Priorities</option>
                <option value="hot">Hot</option>
                <option value="warm">Warm</option>
                <option value="cold">Cold</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#404040] mb-1.5">
                Name, email, headline
              </label>
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Search lead"
                className="w-full px-3 py-2.5 text-sm border border-[#cfcfcf] rounded-md bg-white text-[#191919] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#404040] mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                placeholder="e.g. London"
                className="w-full px-3 py-2.5 text-sm border border-[#cfcfcf] rounded-md bg-white text-[#191919] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#404040] mb-1.5">
                Tag
              </label>
              <input
                type="text"
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                placeholder="e.g. enterprise"
                className="w-full px-3 py-2.5 text-sm border border-[#cfcfcf] rounded-md bg-white text-[#191919] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#404040] mb-1.5">
                Min score
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={filterMinScore}
                onChange={(e) => setFilterMinScore(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 text-sm border border-[#cfcfcf] rounded-md bg-white text-[#191919] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-5 pt-4 border-t border-[#eeeeee]">
            <button
              onClick={() => {
                setFilterStatus('')
                setFilterPriority('')
                setFilterQuery('')
                setFilterLocation('')
                setFilterTag('')
                setFilterMinScore('')
              }}
              className="px-4 py-2 text-xs font-semibold rounded-full border border-[#0a66c2] text-[#0a66c2] hover:bg-[#e8f3ff] transition-colors"
            >
              Clear filters
            </button>

            <div className="flex items-center gap-2 pb-0.5">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-2 rounded-full text-xs font-semibold ${
                  viewMode === 'table'
                    ? 'bg-[#0a66c2] text-white'
                    : 'bg-white border border-[#d6d6d6] text-[#404040] hover:bg-[#f3f2ef]'
                }`}
              >
                Table
              </button>
              <button
                onClick={() => setViewMode('pipeline')}
                className={`px-3 py-2 rounded-full text-xs font-semibold ${
                  viewMode === 'pipeline'
                    ? 'bg-[#0a66c2] text-white'
                    : 'bg-white border border-[#d6d6d6] text-[#404040] hover:bg-[#f3f2ef]'
                }`}
              >
                Pipeline
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'table' ? (
          <div className="bg-white rounded-xl border border-[#d6d6d6] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
            <table className="min-w-[900px] w-full divide-y divide-[#eeeeee]">
            <thead className="bg-[#f8f9fa]">
              <tr>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#666666] uppercase tracking-wider">
                  Lead
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#666666] uppercase tracking-wider">
                  Score
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#666666] uppercase tracking-wider">
                  Priority
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#666666] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#666666] uppercase tracking-wider">
                  Last Contact
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#666666] uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
              <tbody className="bg-white divide-y divide-[#eeeeee]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-[#666666]">
                    Loading leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-[#666666]">
                    <div>
                      <p className="mb-4">No leads saved yet</p>
                      <Link
                        href="/sales/leads/search"
                        className="font-semibold text-[#0a66c2] hover:underline"
                      >
                        Search for leads
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="transition-colors hover:bg-[#f8fbff]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {lead.image ? (
                          <img
                            src={lead.image}
                            alt={lead.name}
                            className="w-10 h-10 rounded-full object-cover ring-1 ring-[#e0e0e0]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-[#e8f3ff] flex items-center justify-center text-[#0a66c2] font-semibold">
                            {lead.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <Link
                            href={`/sales/leads?leadId=${lead.userId}`}
                            className="font-semibold text-[#191919] hover:text-[#0a66c2] text-sm"
                          >
                            {lead.name}
                          </Link>
                          <p className="text-sm text-[#666666]">
                            {lead.currentTitle}
                            {lead.currentCompany && ` at ${lead.currentCompany}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#191919] text-sm">
                          {lead.scoreGrade}
                        </span>
                        <span className="text-sm text-[#666666]">
                          ({lead.score}/100)
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${getPriorityColor(
                          lead.priority
                        )}`}
                      >
                        {lead.priority?.toUpperCase() || 'N/A'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                          lead.status
                        )}`}
                      >
                        {lead.status || 'new'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-[#666666]">
                      {lead.lastContactedAt
                        ? new Date(lead.lastContactedAt).toLocaleDateString()
                        : 'Never'}
                    </td>
                    <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/sales/leads/${lead.userId}`}
                            className="text-[#0a66c2] hover:underline text-sm font-semibold"
                          >
                            View Details
                          </Link>
                          <select
                            value={lead.status || 'new'}
                            onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                            disabled={updatingLeadId === lead.id}
                            className="px-2.5 py-1.5 text-xs border border-[#cfcfcf] rounded-md bg-white text-[#191919] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="qualified">Qualified</option>
                            <option value="converted">Converted</option>
                            <option value="lost">Lost</option>
                          </select>
                        </div>
                    </td>
                  </tr>
                ))
              )}
              </tbody>
            </table>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1050px] grid-cols-5 gap-4">
            {statusColumns.map((column) => {
              const columnLeads = leads.filter((lead) => (lead.status || 'new') === column.key)

              return (
                <section key={column.key} className="bg-[#f8f9fa] rounded-xl border border-[#d6d6d6] p-3">
                  <div className="flex items-center justify-between mb-3 px-1">
                    <h3 className="text-sm font-semibold text-[#191919]">{column.label}</h3>
                    <span className="min-w-6 h-6 px-1 rounded-full bg-white border border-[#e0e0e0] text-xs text-[#666666] flex items-center justify-center">{columnLeads.length}</span>
                  </div>

                  <div className="space-y-2">
                    {columnLeads.length === 0 ? (
                      <p className="text-xs text-[#777777] px-1 py-2">No leads in this stage</p>
                    ) : (
                      columnLeads.map((lead) => (
                        <article key={lead.id} className="bg-white border border-[#e0e0e0] rounded-lg p-3 shadow-sm">
                          <p className="text-sm font-semibold text-[#191919]">{lead.name}</p>
                          <p className="text-xs text-[#666666] mt-0.5">
                            {lead.currentTitle}
                            {lead.currentCompany ? ` at ${lead.currentCompany}` : ''}
                          </p>
                          <p className="text-xs text-[#666666] mt-2">Score {lead.score}/100 ({lead.scoreGrade})</p>
                          <div className="mt-2">
                            <select
                              value={lead.status || 'new'}
                              onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                              disabled={updatingLeadId === lead.id}
                              className="w-full px-2.5 py-2 text-xs border border-[#cfcfcf] rounded-md bg-white text-[#191919] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
                            >
                              <option value="new">Move to New</option>
                              <option value="contacted">Move to Contacted</option>
                              <option value="qualified">Move to Qualified</option>
                              <option value="converted">Move to Converted</option>
                              <option value="lost">Move to Lost</option>
                            </select>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              )
            })}
          </div>
          </div>
        )}
      </div>
    </div>
  )
}
