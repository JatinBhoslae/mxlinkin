'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Bookmark,
  MapPin,
  Briefcase,
  Clock,
  CheckCircle2,
  X,
  ExternalLink,
  Sparkles,
} from 'lucide-react'

export interface JobItem {
  id: string
  title: string
  company: string
  companyLogo?: string | null
  location?: string | null
  employmentType: string
  jobType: string
  salaryMin?: number | null
  salaryMax?: number | null
  salaryCurrency?: string | null
  description?: string | null
  requiredSkills?: string[]
  createdAt?: string | Date | null
  applicationCount?: number
  matchedSkills?: string[]
  reasons?: string[]
  score?: number
}

export interface JobCardProps {
  // New structured prop
  job?: JobItem

  // Backward-compatible legacy flat props for other pages
  id?: string
  title?: string
  company?: string
  location?: string | null
  type?: string
  jobType?: string
  salaryMin?: number | null
  salaryMax?: number | null
  description?: string | null
  applicants?: number
  saved?: boolean

  // Interactive callbacks
  isSaved?: boolean
  isApplied?: boolean
  onToggleSave?: (jobId: string, willSave: boolean) => Promise<void> | void
  onApplyClick?: (job: JobItem) => void
  onDismiss?: (jobId: string) => void
  showDismiss?: boolean
  highlightReason?: string
  compact?: boolean
}

export function JobCard(props: JobCardProps) {
  const {
    job,
    id,
    title,
    company,
    location,
    type,
    jobType,
    salaryMin,
    salaryMax,
    description,
    applicants,
    saved: legacySaved,
    isSaved = false,
    isApplied = false,
    onToggleSave,
    onApplyClick,
    onDismiss,
    showDismiss = false,
    highlightReason,
    compact = false,
  } = props

  // Normalize into standard JobItem
  const activeJob: JobItem = job || {
    id: id || '',
    title: title || '',
    company: company || '',
    location: location || null,
    employmentType: type || 'FULL_TIME',
    jobType: jobType || 'ONSITE',
    salaryMin: salaryMin || null,
    salaryMax: salaryMax || null,
    description: description || null,
    createdAt: new Date(),
    applicationCount: applicants || 0,
  }

  const initialSaved = isSaved || Boolean(legacySaved)
  const [saved, setSaved] = useState(initialSaved)
  const [isSaving, setIsSaving] = useState(false)

  const handleSaveToggle = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const nextSaved = !saved
    setSaved(nextSaved)
    if (onToggleSave) {
      setIsSaving(true)
      try {
        await onToggleSave(activeJob.id, nextSaved)
      } catch (err) {
        setSaved(!nextSaved)
        console.error('Failed to update save status', err)
      } finally {
        setIsSaving(false)
      }
    }
  }

  const handleDismiss = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (onDismiss) {
      onDismiss(activeJob.id)
    }
  }

  const handleApply = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (onApplyClick) {
      onApplyClick(activeJob)
    }
  }

  // Format salary
  const formatSalary = () => {
    if (!activeJob.salaryMin && !activeJob.salaryMax) return null
    const curr = activeJob.salaryCurrency || 'USD'
    const symbol = curr === 'USD' ? '$' : `${curr} `

    const fmtNum = (n: number) => {
      if (n >= 1000) return `${Math.round(n / 1000)}K`
      return n.toLocaleString()
    }

    if (activeJob.salaryMin && activeJob.salaryMax) {
      return `${symbol}${fmtNum(activeJob.salaryMin)} - ${symbol}${fmtNum(activeJob.salaryMax)} / yr`
    }
    if (activeJob.salaryMin) {
      return `From ${symbol}${fmtNum(activeJob.salaryMin)} / yr`
    }
    if (activeJob.salaryMax) {
      return `Up to ${symbol}${fmtNum(activeJob.salaryMax)} / yr`
    }
    return null
  }

  // Format relative posting date
  const formatPostingDate = (dateVal?: string | Date | null) => {
    if (!dateVal) return 'Recently'
    try {
      const d = new Date(dateVal)
      if (isNaN(d.getTime())) return 'Recently'
      const now = new Date()
      const diffMs = now.getTime() - d.getTime()
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
      if (diffDays <= 0) return 'Posted today'
      if (diffDays === 1) return 'Posted 1 day ago'
      if (diffDays < 30) return `Posted ${diffDays} days ago`
      const diffMonths = Math.floor(diffDays / 30)
      return `Posted ${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`
    } catch {
      return 'Recently'
    }
  }

  // Format employment & workplace types
  const formatEmploymentType = (empType: string) => {
    return empType
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())
  }

  const formatJobType = (jt: string) => {
    if (jt === 'ONSITE') return 'On-site'
    if (jt === 'REMOTE') return 'Remote'
    if (jt === 'HYBRID') return 'Hybrid'
    return jt
  }

  const salaryString = formatSalary()
  const displayReason = highlightReason || (activeJob.reasons && activeJob.reasons.length > 0 ? activeJob.reasons[0] : null)

  if (compact) {
    return (
      <article className="group flex gap-3 border-b border-slate-200 py-2 last:border-b-0">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700">
          {activeJob.companyLogo ? <Image src={activeJob.companyLogo} alt={activeJob.company} width={48} height={48} className="h-full w-full object-contain" /> : activeJob.company.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={`/jobs/${activeJob.id}`} className="font-semibold text-[#0A66C2] hover:underline">{activeJob.title}</Link>
              <p className="mt-0.5 text-sm text-slate-900">{activeJob.company}</p>
              <p className="mt-1 text-sm text-slate-500">{[activeJob.location, formatJobType(activeJob.jobType)].filter(Boolean).join(' ? ')}</p>
              <p className="mt-1 text-sm text-slate-500">{formatEmploymentType(activeJob.employmentType)}{salaryString ? ` ? ${salaryString}` : ''}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={handleSaveToggle} disabled={isSaving} aria-label={saved ? 'Unsave job' : 'Save job'} title={saved ? 'Unsave job' : 'Save job'} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><Bookmark className={`h-5 w-5 ${saved ? 'fill-[#0A66C2] text-[#0A66C2]' : ''}`} /></button>
              {showDismiss && <button type="button" onClick={handleDismiss} aria-label="Dismiss recommendation" title="Dismiss job" className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}
            </div>
          </div>
          {displayReason && <p className="mt-2 flex items-center gap-1 text-xs text-emerald-700"><Sparkles className="h-3.5 w-3.5 shrink-0" />{displayReason}</p>}
          {activeJob.matchedSkills && activeJob.matchedSkills.length > 0 && <p className="mt-1 text-xs text-slate-500">Skills: {activeJob.matchedSkills.slice(0, 4).join(', ')}</p>}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">{formatPostingDate(activeJob.createdAt)}{typeof activeJob.applicationCount === 'number' && activeJob.applicationCount > 0 ? ` ? ${activeJob.applicationCount} applicant${activeJob.applicationCount === 1 ? '' : 's'}` : ''}</p>
            <div className="flex items-center gap-3"><Link href={`/jobs/${activeJob.id}`} className="text-xs font-semibold text-[#0A66C2] hover:underline">Details</Link>{isApplied ? <span className="text-xs font-semibold text-emerald-700">Applied</span> : <button type="button" onClick={handleApply} className="rounded-full border border-[#0A66C2] px-4 py-1 text-xs font-semibold text-[#0A66C2] hover:bg-blue-50">Apply</button>}</div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <div className={`group relative rounded-xl border border-[#E5E7EB] bg-white transition-all duration-200 hover:border-[#0A66C2]/40 hover:shadow-md ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-start gap-3.5">
        {/* Company Logo or Initials Badge */}
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-700 shadow-xs">
          {activeJob.companyLogo ? (
            <Image
              src={activeJob.companyLogo}
              alt={activeJob.company}
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-sm font-bold text-slate-700">
              {activeJob.company.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Job Info Center */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link
                href={`/jobs/${activeJob.id}`}
                className="text-base font-semibold text-[#0A66C2] hover:underline"
              >
                {activeJob.title}
              </Link>
              <p className="mt-0.5 text-sm font-medium text-slate-900">{activeJob.company}</p>
            </div>

            {/* Actions: Save & Dismiss */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleSaveToggle}
                disabled={isSaving}
                title={saved ? 'Unsave job' : 'Save job'}
                aria-label={saved ? 'Unsave job' : 'Save job'}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <Bookmark
                  className={`h-5 w-5 transition ${
                    saved ? 'fill-[#0A66C2] text-[#0A66C2]' : 'text-slate-500'
                  }`}
                />
              </button>

              {showDismiss && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  title="Dismiss job"
                  aria-label="Dismiss recommendation"
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Details Row */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            {activeJob.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>{activeJob.location}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
              <Briefcase className="h-3 w-3 text-slate-400" />
              <span>{formatEmploymentType(activeJob.employmentType)}</span>
            </span>
            <span className="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 font-medium text-[#0A66C2]">
              {formatJobType(activeJob.jobType)}
            </span>
            {salaryString && (
              <span className="font-semibold text-emerald-700">{salaryString}</span>
            )}
          </div>

          {/* Optional reason / match highlight badge */}
          {displayReason && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 border border-emerald-100">
              <Sparkles className="h-3 w-3 text-emerald-600 shrink-0" />
              <span>{displayReason}</span>
            </div>
          )}

          {/* Matched skills pill preview */}
          {activeJob.matchedSkills && activeJob.matchedSkills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activeJob.matchedSkills.slice(0, 4).map((sk) => (
                <span
                  key={sk}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  {sk}
                </span>
              ))}
            </div>
          )}

          {/* Bottom Row: Date & Apply Button */}
          <div className={`flex items-center justify-between border-t border-slate-100 text-xs ${compact ? 'mt-2 pt-2' : 'mt-3.5 pt-2.5'}`}>
            <span className="flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>{formatPostingDate(activeJob.createdAt)}</span>
              {typeof activeJob.applicationCount === 'number' && activeJob.applicationCount > 0 && (
                <span className="ml-1 text-slate-400">
                  · {activeJob.applicationCount} applicant{activeJob.applicationCount > 1 ? 's' : ''}
                </span>
              )}
            </span>

            <div className="flex items-center gap-2">
              <Link
                href={`/jobs/${activeJob.id}`}
                className="hidden sm:inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#0A66C2] transition"
              >
                <span>Details</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>

              {isApplied ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Applied</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleApply}
                  className="inline-flex items-center justify-center rounded-full bg-[#0A66C2] px-4 py-1.5 font-semibold text-white transition hover:bg-[#004182] shadow-xs cursor-pointer"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
