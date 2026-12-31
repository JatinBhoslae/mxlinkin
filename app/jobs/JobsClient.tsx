'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  Briefcase,
  SlidersHorizontal,
  X,
  Sparkles,
  CheckCircle2,
  Clock,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { JobCard, JobItem } from '@/components/JobCard'
import { JobsUserProfile } from '@/components/JobsLeftSidebar'

export interface JobsInitialData {
  jobs: JobItem[]
  savedJobIds: string[]
  appliedJobIds: string[]
  userProfile?: JobsUserProfile | null
  userSkills?: string[]
  openToWorkRoles?: string[]
  openToWorkLocations?: string[]
  openToWorkJobTypes?: string[]
}

interface JobsClientProps {
  initialData?: JobsInitialData
}

export function JobsClient({ initialData }: JobsClientProps) {
  const { data: session } = useSession()
  const router = useRouter()

  // Base jobs from DB (passed via SSR)
  const [allJobs, setAllJobs] = useState<JobItem[]>(initialData?.jobs || [])
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(
    new Set(initialData?.savedJobIds || [])
  )
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(
    new Set(initialData?.appliedJobIds || [])
  )
  const [dismissedJobIds, setDismissedJobIds] = useState<Set<string>>(new Set())

  // Recently viewed jobs tracked via localStorage
  const [recentViewedIds, setRecentViewedIds] = useState<string[]>([])

  // Section toggles
  const [showAllPreferenceJobs, setShowAllPreferenceJobs] = useState(false)

  // Apply Modal state
  const [applyingJob, setApplyingJob] = useState<JobItem | null>(null)
  const [coverLetter, setCoverLetter] = useState('')
  const [isSubmittingApp, setIsSubmittingApp] = useState(false)
  const [appError, setAppError] = useState('')
  const [appSuccess, setAppSuccess] = useState(false)

  // Load dismissed jobs & recently viewed from localStorage
  useEffect(() => {
    try {
      const storedDismissed = localStorage.getItem('mxlinkin_dismissed_jobs')
      if (storedDismissed) {
        setDismissedJobIds(new Set(JSON.parse(storedDismissed)))
      }
      const storedRecent = localStorage.getItem('mxlinkin_recent_jobs')
      if (storedRecent) {
        setRecentViewedIds(JSON.parse(storedRecent))
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  // If no initialData or user navigates dynamically, fetch jobs
  useEffect(() => {
    if (!initialData?.jobs || initialData.jobs.length === 0) {
      void (async () => {
        try {
          const res = await fetch('/api/jobs?limit=50')
          if (res.ok) {
            const data = await res.json()
            if (data?.jobs) {
              setAllJobs(data.jobs)
            }
          }
        } catch (err) {
          console.error('Error fetching jobs:', err)
        }
      })()
    }
  }, [initialData])

  // Track job view
  const trackJobView = useCallback((jobId: string) => {
    try {
      setRecentViewedIds((prev) => {
        const next = [jobId, ...prev.filter((id) => id !== jobId)].slice(0, 10)
        localStorage.setItem('mxlinkin_recent_jobs', JSON.stringify(next))
        return next
      })
    } catch {
      // ignore
    }
  }, [])

  // Handle Save / Unsave toggle
  const handleToggleSave = async (jobId: string, willSave: boolean) => {
    if (!session?.user?.id) {
      router.push('/auth/signin')
      return
    }

    setSavedJobIds((prev) => {
      const next = new Set(prev)
      if (willSave) next.add(jobId)
      else next.delete(jobId)
      return next
    })

    try {
      await fetch(`/api/jobs/${jobId}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ save: willSave }),
      })
    } catch (err) {
      console.error('Save error:', err)
    }
  }

  // Handle Dismiss job recommendation
  const handleDismissJob = (jobId: string) => {
    setDismissedJobIds((prev) => {
      const next = new Set(prev).add(jobId)
      try {
        localStorage.setItem('mxlinkin_dismissed_jobs', JSON.stringify(Array.from(next)))
      } catch {
        // ignore
      }
      return next
    })
  }

  // Open Apply modal
  const handleOpenApply = (job: JobItem) => {
    if (!session?.user?.id) {
      router.push('/auth/signin')
      return
    }
    trackJobView(job.id)
    setApplyingJob(job)
    setCoverLetter('')
    setAppError('')
    setAppSuccess(false)
  }

  // Submit Application
  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applyingJob || !session?.user?.id) return

    setIsSubmittingApp(true)
    setAppError('')
    try {
      const res = await fetch(`/api/jobs/${applyingJob.id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverLetter }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit application')
      }

      setAppliedJobIds((prev) => new Set(prev).add(applyingJob.id))
      setAppSuccess(true)
      setTimeout(() => {
        setApplyingJob(null)
        setAppSuccess(false)
      }, 1500)
    } catch (err) {
      setAppError(err instanceof Error ? err.message : 'Application failed')
    } finally {
      setIsSubmittingApp(false)
    }
  }

  // Base visible jobs (excluding dismissed)
  const activeJobs = useMemo(() => {
    return allJobs
      .filter((job) => !dismissedJobIds.has(job.id))
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
  }, [allJobs, dismissedJobIds])

  // Section A: Jobs based on User Preferences
  const preferenceJobs = useMemo(() => {
    const roles = initialData?.openToWorkRoles?.map((r) => r.toLowerCase()) || []
    const locations = initialData?.openToWorkLocations?.map((l) => l.toLowerCase()) || []
    const jobTypes = initialData?.openToWorkJobTypes?.map((t) => t.toUpperCase()) || []

    if (roles.length === 0 && locations.length === 0 && jobTypes.length === 0) {
      return []
    }

    return activeJobs.filter((job) => {
      const titleLower = job.title.toLowerCase()
      const locLower = (job.location || '').toLowerCase()

      const roleMatch = roles.length === 0 || roles.some((r) => titleLower.includes(r))
      const locMatch = locations.length === 0 || locations.some((l) => locLower.includes(l))
      const typeMatch = jobTypes.length === 0 || jobTypes.includes(job.jobType)

      return roleMatch && locMatch && typeMatch
    })
  }, [activeJobs, initialData])

  // Section B: Jobs that match User Profile (Headline, skills, experience)
  const profileMatchedJobs = useMemo(() => {
    const headlineLower = (initialData?.userProfile?.headline || '').toLowerCase()
    const userLocation = (initialData?.userProfile?.location || '').toLowerCase()
    const userSkills = (initialData?.userSkills || []).map((s) => s.toLowerCase())

    const preferenceIds = new Set(preferenceJobs.map((j) => j.id))

    return activeJobs
      .filter((job) => !preferenceIds.has(job.id))
      .map((job) => {
        const titleLower = job.title.toLowerCase()
        const jobLocLower = (job.location || '').toLowerCase()
        const jobSkillsLower = (job.requiredSkills || []).map((s) => s.toLowerCase())

        const matchedSkills = userSkills.filter((s) => jobSkillsLower.includes(s))
        let matchReason = ''

        if (headlineLower && headlineLower.split(/[|\s,-]+/).some((w) => w.length > 3 && titleLower.includes(w))) {
          matchReason = 'Title aligns with your profile headline'
        } else if (matchedSkills.length > 0) {
          matchReason = `Matched skills: ${matchedSkills.slice(0, 3).join(', ')}`
        } else if (userLocation && jobLocLower.includes(userLocation)) {
          matchReason = 'Location matches your profile'
        } else if (job.jobType === 'REMOTE') {
          matchReason = 'Remote opportunity matching your field'
        }

        return {
          ...job,
          matchedSkills,
          reasons: matchReason ? [matchReason] : [],
        }
      })
      .filter((job) => (job.reasons && job.reasons.length > 0) || (job.matchedSkills && job.matchedSkills.length > 0))
  }, [activeJobs, preferenceJobs, initialData])

  // Section C: Remaining Recommended Jobs (Avoid duplicates)
  const remainingRecommendedJobs = useMemo(() => {
    const shownIds = new Set([
      ...preferenceJobs.map((j) => j.id),
      ...profileMatchedJobs.map((j) => j.id),
    ])
    return activeJobs.filter((job) => !shownIds.has(job.id))
  }, [activeJobs, preferenceJobs, profileMatchedJobs])

  // Section D: Recently viewed jobs
  const recentlyViewedJobs = useMemo(() => {
    if (recentViewedIds.length === 0) return []
    const map = new Map(allJobs.map((j) => [j.id, j]))
    return recentViewedIds.map((id) => map.get(id)).filter(Boolean) as JobItem[]
  }, [recentViewedIds, allJobs])

  return (
    <div className="space-y-3">
      {/* QA: expose the existing job posting and company directory routes on all signed-in viewport sizes. */}
      <div className="flex flex-wrap gap-2 rounded-lg border bg-white p-3"><Link href="/jobs/post" className="rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white">Post a free job</Link><Link href="/companies" className="rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2]">Company pages</Link></div>
      {/* SECTION A: Jobs Based on Your Preferences */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-3 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Jobs based on your preferences
            </h2>
              <p className="text-xs text-slate-500">
                Roles tailored to your desired job titles, locations, and workplace types
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/jobs/preferences"
                className="text-xs font-semibold text-[#0A66C2] hover:underline"
              >
                Edit preferences
              </Link>
              {preferenceJobs.length > 2 && (
                <button
                  type="button"
                  onClick={() => setShowAllPreferenceJobs((prev) => !prev)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  {showAllPreferenceJobs ? 'Show less' : 'See all'}
                </button>
              )}
            </div>
          </div>

          <div className="mt-1">
            {preferenceJobs.length > 0 ? (
              (showAllPreferenceJobs ? preferenceJobs : preferenceJobs.slice(0, 3)).map((job) => (
                <JobCard
                  compact
                  key={`pref-${job.id}`}
                  job={job}
                  isSaved={savedJobIds.has(job.id)}
                  isApplied={appliedJobIds.has(job.id)}
                  onToggleSave={handleToggleSave}
                  onApplyClick={handleOpenApply}
                  onDismiss={handleDismissJob}
                  showDismiss
                  highlightReason="Matches your job preferences"
                />
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <SlidersHorizontal className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-2 text-sm font-semibold text-slate-800">
                  No jobs match your current preferences
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                  Set or expand your target job titles, preferred workplace types, and locations to receive instant matches.
                </p>
                <Link
                  href="/jobs/preferences"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                >
                  <span>Update Job Preferences</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* SECTION B: Jobs That Match Your Profile */}
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Jobs that match your profile
              </h2>
              <p className="text-xs text-slate-500">
                Recommendations calculated from your skills, experience, and headline
              </p>
            </div>
            <Link
              href="/profile"
              className="text-xs font-semibold text-[#0A66C2] hover:underline"
            >
              Update profile
            </Link>
          </div>

          <div className="mt-1">
            {profileMatchedJobs.length > 0 ? (
              profileMatchedJobs.map((job) => (
                <JobCard
                  compact
                  key={`prof-${job.id}`}
                  job={job}
                  isSaved={savedJobIds.has(job.id)}
                  isApplied={appliedJobIds.has(job.id)}
                  onToggleSave={handleToggleSave}
                  onApplyClick={handleOpenApply}
                  onDismiss={handleDismissJob}
                  showDismiss
                />
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-2 text-sm font-semibold text-slate-800">
                  No profile matches found
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                  Add more skills and recent experience to your profile to let MXLinkin match relevant roles automatically.
                </p>
                <Link
                  href="/profile"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E5E7EB] px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <span>Edit Profile Skills</span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* SECTION C: Recommended Jobs / Explore All Opportunities */}
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Explore more opportunities
              </h2>
              <p className="text-xs text-slate-500">
                Open positions across tech, design, engineering, and sales
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {remainingRecommendedJobs.length} role{remainingRecommendedJobs.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-1">
            {remainingRecommendedJobs.length > 0 ? (
              remainingRecommendedJobs.map((job) => (
                <JobCard
                  compact
                  key={`rec-${job.id}`}
                  job={job}
                  isSaved={savedJobIds.has(job.id)}
                  isApplied={appliedJobIds.has(job.id)}
                  onToggleSave={handleToggleSave}
                  onApplyClick={handleOpenApply}
                  onDismiss={handleDismissJob}
                  showDismiss={false}
                />
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <Briefcase className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-2 text-sm font-semibold text-slate-800">
                  No additional jobs found
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Check back soon as new opportunities are posted regularly.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* SECTION D: Recently Viewed Jobs */}
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recently viewed jobs
              </h2>
              <p className="text-xs text-slate-500">
                Jobs you have viewed during this session
              </p>
            </div>
            {recentlyViewedJobs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRecentViewedIds([])
                  try {
                    localStorage.removeItem('mxlinkin_recent_jobs')
                  } catch {
                    // ignore
                  }
                }}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear history
              </button>
            )}
          </div>

          <div className="mt-1">
            {recentlyViewedJobs.length > 0 ? (
              recentlyViewedJobs.map((job) => (
                <JobCard
                  compact
                  key={`recent-${job.id}`}
                  job={job}
                  isSaved={savedJobIds.has(job.id)}
                  isApplied={appliedJobIds.has(job.id)}
                  onToggleSave={handleToggleSave}
                  onApplyClick={handleOpenApply}
                  showDismiss={false}
                />
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <Clock className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-2 text-sm font-semibold text-slate-800">
                  No recently viewed jobs
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  When you inspect or open details for any job listing, it will automatically appear here for quick access.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Quick Apply Modal */}
      {applyingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Apply to {applyingJob.company}
                </h3>
                <p className="text-sm font-semibold text-[#0A66C2]">
                  {applyingJob.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSubmitApplication} className="mt-4 space-y-4">
              {appSuccess ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 animate-bounce" />
                  <h4 className="mt-3 text-base font-bold text-slate-900">
                    Application Submitted!
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Your profile and application have been sent to {applyingJob.company}.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200/60">
                    <p className="font-semibold text-slate-900">
                      Applicant Information:
                    </p>
                    <p className="mt-1">{session?.user?.name || 'Authenticated Member'}</p>
                    <p className="text-slate-500">{session?.user?.email}</p>
                  </div>

                  <div>
                    <label
                      htmlFor="coverLetter"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Note to Hiring Team (Optional)
                    </label>
                    <textarea
                      id="coverLetter"
                      rows={4}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Highlight relevant experience, key skills, or why you're interested in this role..."
                      className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-slate-50/50 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
                    />
                  </div>

                  {appError && (
                    <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{appError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setApplyingJob(null)}
                      disabled={isSubmittingApp}
                      className="rounded-full px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingApp}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#004182] transition disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmittingApp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Submit Application</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
