'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  X,
  ChevronRight,
  ArrowLeft,
  Briefcase,
  MapPin,
  Laptop,
  Clock,
  Sparkles,
  GraduationCap,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react'

export interface UserJobPreferences {
  openToWork: boolean
  openToWorkRoles: string[]
  openToWorkLocations: string[]
  openToWorkJobTypes: string[]
  openToWorkRemote: boolean | null
}

export interface UserQualifications {
  skills: string[]
  experience: { title: string; company: string } | null
  education: { degree: string | null; school: string } | null
}

interface JobPreferencesClientProps {
  initialPreferences: UserJobPreferences
  initialQualifications: UserQualifications
  isAuthenticated: boolean
}

// Employment type label mapping
const EMPLOYMENT_TYPE_MAP: Record<string, string> = {
  FULL_TIME: 'Full-time',
  PART_TIME: 'Part-time',
  CONTRACT: 'Contract',
  INTERNSHIP: 'Internship',
  TEMPORARY: 'Temporary',
  VOLUNTEER: 'Volunteer',
}

const COMMON_ROLES = [
  'Software Engineer',
  'Frontend Developer',
  'Full Stack Developer',
  'Backend Engineer',
  'Product Manager',
  'UI/UX Designer',
  'Data Analyst',
]

const COMMON_LOCATIONS = [
  'San Francisco, CA',
  'New York, NY',
  'Seattle, WA',
  'Bengaluru, India',
  'London, UK',
  'Remote',
]

const WORKPLACE_OPTIONS = ['On-site', 'Hybrid', 'Remote']
const JOB_TYPE_OPTIONS = ['Full-time', 'Contract', 'Part-time', 'Internship']

export function JobPreferencesClient({
  initialPreferences,
  initialQualifications,
  isAuthenticated,
}: JobPreferencesClientProps) {
  const router = useRouter()

  // Main preferences state
  const [preferences, setPreferences] = useState<UserJobPreferences>(initialPreferences)
  const [view, setView] = useState<'overview' | 'edit'>('overview')

  // Edit draft state
  const [draftOpenToWork, setDraftOpenToWork] = useState(preferences.openToWork)
  const [draftRoles, setDraftRoles] = useState<string[]>(preferences.openToWorkRoles)
  const [draftLocations, setDraftLocations] = useState<string[]>(preferences.openToWorkLocations)
  const [draftJobTypes, setDraftJobTypes] = useState<string[]>(preferences.openToWorkJobTypes)
  const [draftWorkplaceTypes, setDraftWorkplaceTypes] = useState<string[]>(() => {
    const list: string[] = []
    if (preferences.openToWorkRemote === true) list.push('Remote')
    // Extract any existing workplace tags if present in types
    preferences.openToWorkJobTypes.forEach((t) => {
      const lower = t.toLowerCase()
      if (lower.includes('hybrid') && !list.includes('Hybrid')) list.push('Hybrid')
      if (lower.includes('on-site') && !list.includes('On-site')) list.push('On-site')
    })
    return list.length > 0 ? list : ['Hybrid', 'Remote']
  })

  // Inputs for adding new chips
  const [roleInput, setRoleInput] = useState('')
  const [locationInput, setLocationInput] = useState('')

  // UI status
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDelete) {
          setConfirmDelete(false)
        } else if (view === 'edit') {
          setView('overview')
        } else {
          router.push('/jobs')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmDelete, view, router])

  // Helper to normalize formatted lists without empty values or stray commas
  const formatList = (items: string[]): string => {
    const cleaned = items.map((i) => i.trim()).filter(Boolean)
    return cleaned.length > 0 ? cleaned.join(', ') : 'Not specified'
  }

  // Format job types nicely
  const formatJobTypes = (types: string[]): string => {
    const formatted = types
      .map((t) => EMPLOYMENT_TYPE_MAP[t.toUpperCase()] || t)
      .map((t) => t.trim())
      .filter(Boolean)
    return formatted.length > 0 ? formatted.join(', ') : 'Not specified'
  }

  // Handle adding a role
  const handleAddRole = (roleToAdd?: string) => {
    const val = (roleToAdd || roleInput).trim()
    if (!val) return
    if (!draftRoles.some((r) => r.toLowerCase() === val.toLowerCase())) {
      setDraftRoles((prev) => [...prev, val])
    }
    setRoleInput('')
  }

  // Handle removing a role
  const handleRemoveRole = (role: string) => {
    setDraftRoles((prev) => prev.filter((r) => r !== role))
  }

  // Handle adding a location
  const handleAddLocation = (locToAdd?: string) => {
    const val = (locToAdd || locationInput).trim()
    if (!val) return
    if (!draftLocations.some((l) => l.toLowerCase() === val.toLowerCase())) {
      setDraftLocations((prev) => [...prev, val])
    }
    setLocationInput('')
  }

  // Handle removing a location
  const handleRemoveLocation = (loc: string) => {
    setDraftLocations((prev) => prev.filter((l) => l !== loc))
  }

  // Toggle workplace option
  const toggleWorkplace = (item: string) => {
    setDraftWorkplaceTypes((prev) =>
      prev.includes(item) ? prev.filter((w) => w !== item) : [...prev, item]
    )
  }

  // Toggle job type option
  const toggleJobType = (item: string) => {
    setDraftJobTypes((prev) =>
      prev.includes(item) ? prev.filter((jt) => jt !== item) : [...prev, item]
    )
  }

  // Save preferences to the database via existing /api/profile/open-to-work
  const handleSavePreferences = async () => {
    setSaving(true)
    setErrorMsg(null)

    const isRemote = draftWorkplaceTypes.includes('Remote')
    const cleanedRoles = draftRoles.map((r) => r.trim()).filter(Boolean)
    const cleanedLocations = draftLocations.map((l) => l.trim()).filter(Boolean)
    const cleanedJobTypes = draftJobTypes.map((j) => j.trim()).filter(Boolean)

    try {
      const res = await fetch('/api/profile/open-to-work', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          openToWork: draftOpenToWork,
          openToWorkRoles: cleanedRoles,
          openToWorkLocations: cleanedLocations,
          openToWorkJobTypes: cleanedJobTypes,
          openToWorkRemote: isRemote,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to save preferences')
      }

      const updated = {
        openToWork: draftOpenToWork,
        openToWorkRoles: cleanedRoles,
        openToWorkLocations: cleanedLocations,
        openToWorkJobTypes: cleanedJobTypes,
        openToWorkRemote: isRemote,
      }

      setPreferences(updated)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
      setView('overview')
    } catch (err) {
      console.error('Error saving job preferences:', err)
      setErrorMsg('Failed to save your preferences. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // Clear / Delete all preferences
  const handleClearPreferences = async () => {
    setSaving(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/profile/open-to-work', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          openToWork: false,
          openToWorkRoles: [],
          openToWorkLocations: [],
          openToWorkJobTypes: [],
          openToWorkRemote: null,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to clear preferences')
      }

      const emptyPrefs: UserJobPreferences = {
        openToWork: false,
        openToWorkRoles: [],
        openToWorkLocations: [],
        openToWorkJobTypes: [],
        openToWorkRemote: null,
      }

      setPreferences(emptyPrefs)
      setDraftOpenToWork(false)
      setDraftRoles([])
      setDraftLocations([])
      setDraftJobTypes([])
      setDraftWorkplaceTypes([])
      setConfirmDelete(false)
      setView('overview')
    } catch (err) {
      console.error('Error clearing preferences:', err)
      setErrorMsg('Failed to reset preferences. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-64px)] w-full">
      {/* Background visual backdrop representing the Jobs workspace */}
      <div className="mx-auto max-w-7xl px-4 py-8 blur-xs pointer-events-none select-none opacity-40">
        <div className="h-6 w-48 rounded-md bg-slate-200 mb-6" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <div className="h-64 rounded-xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-32 rounded-xl bg-slate-200" />
            <div className="h-32 rounded-xl bg-slate-200" />
          </div>
        </div>
      </div>

      {/* 1. Subtle dark overlay behind modal */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) router.push('/jobs')
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-2xs transition-opacity duration-200"
      >
        {/* 2. Preferences Modal Container */}
        <div
          role="dialog"
          aria-modal="true"
          className="relative flex w-full max-w-2xl max-h-[88vh] flex-col rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl transition-all duration-200 overflow-hidden"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4.5 bg-white shrink-0">
            <div className="flex items-center gap-2">
              {view === 'edit' && (
                <button
                  type="button"
                  onClick={() => setView('overview')}
                  className="mr-1 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  {view === 'edit' ? 'Edit Job Preferences' : 'Preferences'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {view === 'edit'
                    ? 'Update your target roles, locations, and workplace types'
                    : 'Manage your job seeking interests and career qualifications'}
                </p>
              </div>
            </div>

            {/* Close Button in top-right */}
            <button
              type="button"
              onClick={() => router.push('/jobs')}
              className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              aria-label="Close preferences"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Success Banner */}
          {saveSuccess && (
            <div className="flex items-center gap-2 bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 text-xs font-semibold text-emerald-800">
              <Check className="h-4 w-4 text-emerald-600" />
              Preferences successfully updated in your profile!
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="flex items-center gap-2 bg-rose-50 border-b border-rose-200 px-6 py-2.5 text-xs font-semibold text-rose-800">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              {errorMsg}
            </div>
          )}

          {/* Independent Vertical Scroll Area */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {!isAuthenticated ? (
              <div className="py-12 text-center">
                <Briefcase className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                <h3 className="text-base font-bold text-slate-900">Sign in to customize preferences</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Sign in to your MXLinkin account to set personalized job titles, locations, and view matches.
                </p>
                <Link
                  href="/auth/signin?callbackUrl=/jobs/preferences"
                  className="mt-4 inline-block rounded-full bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                >
                  Sign In
                </Link>
              </div>
            ) : view === 'overview' ? (
              /* ================== OVERVIEW MODE ================== */
              <div className="space-y-6">
                {/* SECTION 1: MY INTERESTS */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">My Interests</h3>
                      <p className="text-xs text-slate-500">
                        Preferences that guide your job matches and recruiter discovery
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftOpenToWork(preferences.openToWork)
                        setDraftRoles(preferences.openToWorkRoles)
                        setDraftLocations(preferences.openToWorkLocations)
                        setDraftJobTypes(preferences.openToWorkJobTypes)
                        setView('edit')
                      }}
                      className="text-xs font-semibold text-[#0A66C2] hover:underline"
                    >
                      Edit
                    </button>
                  </div>

                  {/* Horizontal Rows with Descriptions and Chevron */}
                  <div className="divide-y divide-slate-100 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden shadow-2xs">
                    {/* Row 1: Job titles */}
                    <button
                      type="button"
                      onClick={() => {
                        setDraftRoles(preferences.openToWorkRoles)
                        setView('edit')
                      }}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#0A66C2]">
                          <Briefcase className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Job titles
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                            {formatList(preferences.openToWorkRoles)}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </button>

                    {/* Row 2: Preferred locations */}
                    <button
                      type="button"
                      onClick={() => {
                        setDraftLocations(preferences.openToWorkLocations)
                        setView('edit')
                      }}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Preferred locations
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                            {formatList(preferences.openToWorkLocations)}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </button>

                    {/* Row 3: Workplace types */}
                    <button
                      type="button"
                      onClick={() => setView('edit')}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <Laptop className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Workplace types
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {preferences.openToWorkRemote === true
                              ? 'Remote preferred'
                              : preferences.openToWorkRemote === false
                              ? 'On-site preferred'
                              : 'On-site, Hybrid, Remote'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </button>

                    {/* Row 4: Job types (Employment types) */}
                    <button
                      type="button"
                      onClick={() => setView('edit')}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                          <Clock className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Employment types
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {formatJobTypes(preferences.openToWorkJobTypes)}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </button>

                    {/* Row 5: Open to work status */}
                    <button
                      type="button"
                      onClick={() => setView('edit')}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            preferences.openToWork
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                              Open to work status
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                preferences.openToWork
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {preferences.openToWork ? 'Active' : 'Off'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {preferences.openToWork
                              ? 'Open to opportunities — Highlighted to recruiters and members'
                              : 'Private — Only you see your job preferences'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </button>
                  </div>
                </div>

                {/* SECTION 2: MY QUALIFICATIONS */}
                <div>
                  <div className="mb-2.5">
                    <h3 className="text-sm font-bold text-slate-900">My Qualifications</h3>
                    <p className="text-xs text-slate-500">
                      Your profile qualifications power personalized job recommendations
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden shadow-2xs">
                    {/* Skills */}
                    <Link
                      href="/profile"
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Skills
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                            {initialQualifications.skills.length > 0
                              ? initialQualifications.skills.slice(0, 8).join(' · ') +
                                (initialQualifications.skills.length > 8
                                  ? ` (+${initialQualifications.skills.length - 8} more)`
                                  : '')
                              : 'No skills listed on your profile'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </Link>

                    {/* Work Experience */}
                    <Link
                      href="/profile"
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                          <Briefcase className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Work experience
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-1 leading-relaxed">
                            {initialQualifications.experience
                              ? `${initialQualifications.experience.title} at ${initialQualifications.experience.company}`
                              : 'No experience listed on your profile'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </Link>

                    {/* Education */}
                    <Link
                      href="/profile"
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80 group"
                    >
                      <div className="flex items-start gap-3 min-w-0 pr-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-[#0A66C2] transition-colors">
                            Education
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-1 leading-relaxed">
                            {initialQualifications.education
                              ? `${initialQualifications.education.degree || 'Degree'} • ${initialQualifications.education.school}`
                              : 'No education listed on your profile'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 shrink-0 transition" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              /* ================== EDIT MODE ================== */
              <div className="space-y-5">
                {/* 1. Open to Work Switch */}
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-slate-50/50 p-4">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Open to work</span>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Signal to recruiters and companies that you are actively seeking new opportunities.
                    </p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center shrink-0">
                    <input
                      type="checkbox"
                      checked={draftOpenToWork}
                      onChange={(e) => setDraftOpenToWork(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="h-6 w-11 rounded-full bg-slate-300 peer-checked:bg-[#0A66C2] peer-focus:outline-hidden after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full"></div>
                  </label>
                </div>

                {/* 2. Job Titles */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Job titles
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Add the specific roles you are looking to be matched with.
                  </p>

                  {/* Active chips */}
                  <div className="flex flex-wrap gap-1.5 mb-2.5 min-h-[30px]">
                    {draftRoles.map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-medium text-[#0A66C2]"
                      >
                        {role}
                        <button
                          type="button"
                          onClick={() => handleRemoveRole(role)}
                          className="hover:text-blue-900 focus:outline-hidden"
                          aria-label={`Remove ${role}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                    {draftRoles.length === 0 && (
                      <span className="text-xs text-slate-400 italic">No job titles added yet.</span>
                    )}
                  </div>

                  {/* Input field */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddRole()
                        }
                      }}
                      placeholder="e.g. Senior Software Engineer"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:outline-hidden focus:ring-1 focus:ring-[#0A66C2]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddRole()}
                      className="rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Suggestions */}
                  <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[11px] text-slate-500">Popular:</span>
                    {COMMON_ROLES.slice(0, 4).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleAddRole(r)}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 hover:bg-blue-50 hover:text-[#0A66C2] transition"
                      >
                        + {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Preferred Locations */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Preferred locations
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Cities, regions, or remote where you prefer to work.
                  </p>

                  {/* Active chips */}
                  <div className="flex flex-wrap gap-1.5 mb-2.5 min-h-[30px]">
                    {draftLocations.map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-800"
                      >
                        {loc}
                        <button
                          type="button"
                          onClick={() => handleRemoveLocation(loc)}
                          className="hover:text-emerald-950 focus:outline-hidden"
                          aria-label={`Remove ${loc}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                    {draftLocations.length === 0 && (
                      <span className="text-xs text-slate-400 italic">No locations added yet.</span>
                    )}
                  </div>

                  {/* Input field */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddLocation()
                        }
                      }}
                      placeholder="e.g. San Francisco, CA or Remote"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:outline-hidden focus:ring-1 focus:ring-[#0A66C2]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddLocation()}
                      className="rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Suggestions */}
                  <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[11px] text-slate-500">Popular:</span>
                    {COMMON_LOCATIONS.slice(0, 4).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => handleAddLocation(l)}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition"
                      >
                        + {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Workplace Types */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Workplace types
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Select all workplace environments you are open to.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {WORKPLACE_OPTIONS.map((wp) => {
                      const selected = draftWorkplaceTypes.includes(wp)
                      return (
                        <button
                          key={wp}
                          type="button"
                          onClick={() => toggleWorkplace(wp)}
                          className={`rounded-full px-4 py-1.5 text-xs font-medium border transition ${
                            selected
                              ? 'border-[#0A66C2] bg-blue-50 text-[#0A66C2] font-semibold'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {selected ? `✓ ${wp}` : wp}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 5. Employment Types */}
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    Employment types
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Select the job arrangements that fit your schedule.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {JOB_TYPE_OPTIONS.map((jt) => {
                      const selected = draftJobTypes.includes(jt)
                      return (
                        <button
                          key={jt}
                          type="button"
                          onClick={() => toggleJobType(jt)}
                          className={`rounded-full px-4 py-1.5 text-xs font-medium border transition ${
                            selected
                              ? 'border-[#0A66C2] bg-blue-50 text-[#0A66C2] font-semibold'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {selected ? `✓ ${jt}` : jt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer Controls */}
          {isAuthenticated && (
            <div className="flex items-center justify-between border-t border-[#E5E7EB] px-6 py-3.5 bg-slate-50/50 shrink-0">
              {view === 'overview' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline transition"
                  >
                    Reset all preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftOpenToWork(preferences.openToWork)
                      setDraftRoles(preferences.openToWorkRoles)
                      setDraftLocations(preferences.openToWorkLocations)
                      setDraftJobTypes(preferences.openToWorkJobTypes)
                      setView('edit')
                    }}
                    className="rounded-full bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                  >
                    Edit Preferences
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline transition"
                  >
                    Clear all fields
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setView('overview')}
                      className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSavePreferences}
                      className="flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs disabled:opacity-60"
                    >
                      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Save Preferences
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for Reset / Delete */}
      {confirmDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2.5 text-red-600 mb-2">
              <Trash2 className="h-5 w-5" />
              <h3 className="text-sm font-bold text-slate-900">Reset Job Preferences?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will clear your preferred job titles, locations, and workplace types from your profile. You can re-add them at any time.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleClearPreferences}
                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition"
              >
                {saving ? 'Resetting...' : 'Yes, Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

