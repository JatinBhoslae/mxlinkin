'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import {
  Bookmark,
  Briefcase,
  Clock,
  Calendar,
  Archive,
  MapPin,
  ChevronDown,
  Trash2,
  Search,
} from 'lucide-react'

export interface TrackerItem {
  id: string
  recordId: string
  type: 'saved' | 'application'
  jobId: string
  title: string
  company: string
  location: string | null
  employmentType: string
  jobType: string
  salaryMin: number | null
  salaryMax: number | null
  salaryCurrency: string | null
  jobStatus: string
  createdAt: string
  activityDate: string
  updatedAt?: string
  status: string
  statusCategory: 'saved' | 'inProgress' | 'applied' | 'interview' | 'archived'
  interviewsCount?: number
  interviews?: Array<{
    id: string
    scheduledDate: string
    status: string
    interviewType?: string
  }>
}

export interface JobTrackerCounts {
  saved: number
  inProgress: number
  applied: number
  interview: number
  archived: number
  total: number
}

export interface JobTrackerData {
  counts: JobTrackerCounts
  saved: TrackerItem[]
  inProgress: TrackerItem[]
  applied: TrackerItem[]
  interview: TrackerItem[]
  archived: TrackerItem[]
}

interface ApplicationsClientProps {
  initialData: JobTrackerData
  isAuthenticated: boolean
}

type TabKey = 'saved' | 'inProgress' | 'applied' | 'interview' | 'archived'
type SortOption = 'recent' | 'oldest' | 'posted'

const EMPLOYMENT_LABEL: Record<string, string> = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  CONTRACT: 'Contract',
  INTERNSHIP: 'Internship',
  TEMPORARY: 'Temporary',
  VOLUNTEER: 'Volunteer',
}

const JOB_TYPE_LABEL: Record<string, string> = {
  ONSITE: 'On-site',
  HYBRID: 'Hybrid',
  REMOTE: 'Remote',
}

function getRelativeTime(dateString: string): string {
  const diffMs = Date.now() - new Date(dateString).getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHours = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffDays > 30) {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  }
  if (diffDays > 0) return `${diffDays}d ago`
  if (diffHours > 0) return `${diffHours}h ago`
  if (diffMin > 0) return `${diffMin}m ago`
  return 'Just now'
}

function formatSalary(min: number | null, max: number | null, currency: string | null): string | null {
  if (!min && !max) return null
  const curr = currency || 'USD'
  const symbol = curr === 'USD' ? '$' : curr === 'EUR' ? '€' : curr === 'GBP' ? '£' : `${curr} `
  if (min && max) {
    return `${symbol}${min.toLocaleString()} - ${symbol}${max.toLocaleString()} / yr`
  }
  if (min) return `From ${symbol}${min.toLocaleString()} / yr`
  if (max) return `Up to ${symbol}${max.toLocaleString()} / yr`
  return null
}

export default function ApplicationsClient({
  initialData,
  isAuthenticated,
}: ApplicationsClientProps) {
  const [data, setData] = useState<JobTrackerData>(initialData)
  const [activeTab, setActiveTab] = useState<TabKey>('saved')
  const [sortOption, setSortOption] = useState<SortOption>('recent')
  const [removingId, setRemovingId] = useState<string | null>(null)

  // Remove saved job
  const handleRemoveSaved = async (jobId: string, recordId: string) => {
    setRemovingId(recordId)
    try {
      const res = await fetch(`/api/jobs/${jobId}/save`, {
        method: 'POST',
      })

      if (res.ok) {
        setData((prev) => {
          const updatedSaved = prev.saved.filter((s) => s.jobId !== jobId)
          return {
            ...prev,
            saved: updatedSaved,
            counts: {
              ...prev.counts,
              saved: updatedSaved.length,
              total: Math.max(0, prev.counts.total - 1),
            },
          }
        })
      }
    } catch (err) {
      console.error('Failed to remove saved job:', err)
    } finally {
      setRemovingId(null)
    }
  }

  // Active items for selected tab, sorted accordingly
  const currentItems = useMemo(() => {
    const list = [...(data[activeTab] || [])]

    if (sortOption === 'recent') {
      return list.sort((a, b) => new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime())
    } else if (sortOption === 'oldest') {
      return list.sort((a, b) => new Date(a.activityDate).getTime() - new Date(b.activityDate).getTime())
    } else if (sortOption === 'posted') {
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    }
    return list
  }, [data, activeTab, sortOption])

  // Tab definitions
  const tabs: Array<{ key: TabKey; label: string; count: number; icon: typeof Bookmark }> = [
    { key: 'saved', label: 'Saved', count: data.counts.saved, icon: Bookmark },
    { key: 'inProgress', label: 'In Progress', count: data.counts.inProgress, icon: Clock },
    { key: 'applied', label: 'Applied', count: data.counts.applied, icon: Briefcase },
    { key: 'interview', label: 'Interview', count: data.counts.interview, icon: Calendar },
    { key: 'archived', label: 'Archived', count: data.counts.archived, icon: Archive },
  ]

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center shadow-xs">
          <Briefcase className="mx-auto h-12 w-12 text-[#0A66C2] mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Sign in to view your Job Tracker</h2>
          <p className="mt-2 text-xs text-slate-600 max-w-md mx-auto">
            Keep track of jobs you have saved, applications you have submitted, and upcoming interviews in one place.
          </p>
          <div className="mt-6">
            <Link
              href="/auth/signin?callbackUrl=/applications"
              className="inline-block rounded-full bg-[#0A66C2] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 py-2 sm:py-4">
      {/* 1. Header Bar with Find More Jobs button */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Job Tracker</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track your saved opportunities, application statuses, and interview stages
          </p>
        </div>

        <div>
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 rounded-full border border-[#0A66C2] bg-white px-4 py-2 text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/60 transition shadow-2xs"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Find more jobs</span>
          </Link>
        </div>
      </div>

      {/* 2. Horizontal Category Tabs Bar */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-2xs overflow-hidden">
        <div className="flex overflow-x-auto border-b border-[#E5E7EB] scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key
            const Icon = tab.icon
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative flex items-center gap-2 px-5 py-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-[#0A66C2] border-b-2 border-[#0A66C2] bg-blue-50/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#0A66C2]' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                <span
                  className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? 'bg-[#0A66C2] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* 3. Controls & Sorting Bar */}
        <div className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between bg-slate-50/50 border-b border-slate-100">
          <p className="text-xs font-medium text-slate-600">
            Showing <strong className="text-slate-900">{currentItems.length}</strong>{' '}
            {currentItems.length === 1 ? 'job' : 'jobs'} in{' '}
            <strong className="text-slate-900">
              {tabs.find((t) => t.key === activeTab)?.label}
            </strong>
          </p>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Sort by:</span>
            <div className="relative">
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
                aria-label="Sort jobs by"
                className="appearance-none rounded-lg border border-slate-300 bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-slate-700 shadow-2xs hover:border-slate-400 focus:border-[#0A66C2] focus:outline-hidden"
              >
                <option value="recent">Most Recent Date</option>
                <option value="oldest">Oldest Date</option>
                <option value="posted">Job Posted Date</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>
        </div>

        {/* 4. Job List / Empty State */}
        <div className="p-4 sm:p-5">
          {currentItems.length === 0 ? (
            /* ================== EMPTY STATE ================== */
            <div className="py-12 sm:py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-4">
                {activeTab === 'saved' && <Bookmark className="h-8 w-8 text-slate-400" />}
                {activeTab === 'inProgress' && <Clock className="h-8 w-8 text-slate-400" />}
                {activeTab === 'applied' && <Briefcase className="h-8 w-8 text-slate-400" />}
                {activeTab === 'interview' && <Calendar className="h-8 w-8 text-slate-400" />}
                {activeTab === 'archived' && <Archive className="h-8 w-8 text-slate-400" />}
              </div>

              <h3 className="text-base font-bold text-slate-900">
                {activeTab === 'saved' && 'No saved jobs'}
                {activeTab === 'inProgress' && 'No applications in progress'}
                {activeTab === 'applied' && 'No applied jobs yet'}
                {activeTab === 'interview' && 'No interview stages yet'}
                {activeTab === 'archived' && 'No archived applications'}
              </h3>

              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                {activeTab === 'saved' &&
                  'Save interesting jobs from the job board to quickly compare, track, and apply to them later.'}
                {activeTab === 'inProgress' &&
                  'Draft job applications that you start but have not submitted will appear here.'}
                {activeTab === 'applied' &&
                  'Jobs that you submit applications for will appear here so you can monitor progress.'}
                {activeTab === 'interview' &&
                  'Applications that advance to interview scheduling will be organized in this stage.'}
                {activeTab === 'archived' &&
                  'Completed, withdrawn, or closed applications are kept here for your record.'}
              </p>

              <div className="mt-5">
                <Link
                  href="/jobs"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Find more jobs</span>
                </Link>
              </div>
            </div>
          ) : (
            /* ================== JOB CARDS LIST ================== */
            <div className="space-y-3.5">
              {currentItems.map((item) => {
                const salaryStr = formatSalary(item.salaryMin, item.salaryMax, item.salaryCurrency)
                const empTypeStr = EMPLOYMENT_LABEL[item.employmentType] || item.employmentType
                const jobTypeStr = JOB_TYPE_LABEL[item.jobType] || item.jobType

                return (
                  <div
                    key={`${item.type}-${item.id}`}
                    className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4.5 transition-all duration-200 hover:border-slate-300 hover:shadow-sm"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {/* Company Avatar / Logo */}
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-[#0A66C2] text-white text-base font-bold shadow-2xs">
                        {item.company ? item.company.slice(0, 2).toUpperCase() : 'CO'}
                      </div>

                      {/* Job details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/jobs/${item.jobId}`}
                            className="font-semibold text-slate-900 text-sm hover:text-[#0A66C2] hover:underline transition-colors truncate"
                          >
                            {item.title}
                          </Link>

                          {/* Status Badge */}
                          {item.type === 'saved' ? (
                            <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-semibold text-[#0A66C2]">
                              Saved
                            </span>
                          ) : item.status === 'SHORTLISTED' || (item.interviewsCount && item.interviewsCount > 0) ? (
                            <span className="rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[10px] font-semibold text-purple-700">
                              Interview
                            </span>
                          ) : item.status === 'APPLIED' || item.status === 'REVIEWED' ? (
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Applied
                            </span>
                          ) : item.status === 'DRAFT' ? (
                            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              In Progress
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              {item.status}
                            </span>
                          )}
                        </div>

                        {/* Company Name */}
                        <p className="text-xs font-medium text-slate-700 mt-0.5">
                          {item.company}
                        </p>

                        {/* Metadata row */}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          {item.location && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                              <span>{item.location}</span>
                            </div>
                          )}

                          {jobTypeStr && (
                            <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                              {jobTypeStr}
                            </span>
                          )}

                          {empTypeStr && (
                            <span>• {empTypeStr}</span>
                          )}

                          {salaryStr && (
                            <span className="text-slate-700 font-medium">• {salaryStr}</span>
                          )}
                        </div>

                        {/* Date tracker info */}
                        <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                          <span>
                            {item.type === 'saved' ? 'Saved' : 'Applied'}:{' '}
                            <strong className="text-slate-600 font-medium">
                              {new Date(item.activityDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </strong>
                          </span>
                          <span>•</span>
                          <span>Posted {getRelativeTime(item.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      {item.type === 'saved' ? (
                        <>
                          <button
                            type="button"
                            disabled={removingId === item.recordId}
                            onClick={() => handleRemoveSaved(item.jobId, item.recordId)}
                            aria-label="Remove from saved jobs"
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <Link
                            href={`/jobs/${item.jobId}`}
                            className="rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                          >
                            Apply
                          </Link>
                        </>
                      ) : (
                        <Link
                          href={`/jobs/${item.jobId}`}
                          className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                          View Job
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
