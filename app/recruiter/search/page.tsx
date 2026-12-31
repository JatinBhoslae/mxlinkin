'use client'

export const dynamic = 'force-dynamic'

import { useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Search, MapPin, Briefcase, Star, Loader } from 'lucide-react'

interface Candidate {
  id: string;
  name: string;
  email: string;
  image?: string;
  profile?: {
    headline?: string;
    location?: string;
    bio?: string;
    experiences: Array<{
      title: string;
      company: string;
      startDate: string;
      endDate?: string;
      isCurrent: boolean;
    }>;
    skills: Array<{
      name: string;
    }>;
  };
}

export default function RecruiterSearchPage() {
  const { data: session } = useSession()
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [skills, setSkills] = useState('')
  const [minExp, setMinExp] = useState('')
  const [maxExp, setMaxExp] = useState('')
  const [jobType, setJobType] = useState('')
  const [currentTitle, setCurrentTitle] = useState('')
  const [currentCompany, setCurrentCompany] = useState('')
  const [school, setSchool] = useState('')
  const [profileLanguage, setProfileLanguage] = useState('')
  const [openToWorkOnly, setOpenToWorkOnly] = useState(false)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(false)
  const [offset, setOffset] = useState(0)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [searched, setSearched] = useState(false)
  const [savedSearches, setSavedSearches] = useState<
    Array<{
      id: string
      label: string
      query: string
      location: string
      skills: string
      minExp: string
      maxExp: string
      jobType: string
      currentTitle: string
      currentCompany: string
      school: string
      profileLanguage: string
      openToWorkOnly: boolean
      createdAt: string
    }>
  >(() => {
    if (typeof window === 'undefined') return []
    try {
      const raw = window.localStorage.getItem('recruiterSavedSearches')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const searchCandidates = useCallback(
    async (newOffset = 0) => {
      setLoading(true)
      try {
        const params = new URLSearchParams({
          limit: '20',
          offset: newOffset.toString(),
          ...(query && { query }),
          ...(location && { location }),
          ...(skills && { skills }),
          ...(minExp && { minExperience: minExp }),
          ...(maxExp && { maxExperience: maxExp }),
          ...(jobType && { jobType }),
          ...(currentTitle && { currentTitle }),
          ...(currentCompany && { currentCompany }),
          ...(school && { school }),
          ...(profileLanguage && { profileLanguage }),
          ...(openToWorkOnly && { openToWork: 'true' })
        })

        const res = await fetch(`/api/recruiter/candidates/search?${params}`)
        const data = await res.json()

        if (newOffset === 0) {
          setCandidates(data.candidates || [])
        } else {
          setCandidates((prev) => [...prev, ...(data.candidates || [])])
        }

        setTotal(data.total || 0)
        setHasMore(data.hasMore || false)
        setOffset(newOffset)
        setSearched(true)
      } catch (error) {
        console.error('Search error:', error)
      } finally {
        setLoading(false)
      }
    },
    [
      query,
      location,
      skills,
      minExp,
      maxExp,
      jobType,
      currentTitle,
      currentCompany,
      school,
      profileLanguage,
      openToWorkOnly,
    ]
  )

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    searchCandidates(0)
  }

  const handleLoadMore = () => {
    searchCandidates(offset + 20)
  }

  const persistSavedSearches = (
    items: Array<{
      id: string
      label: string
      query: string
      location: string
      skills: string
      minExp: string
      maxExp: string
      jobType: string
      currentTitle: string
      currentCompany: string
      school: string
      profileLanguage: string
      openToWorkOnly: boolean
      createdAt: string
    }>
  ) => {
    setSavedSearches(items)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('recruiterSavedSearches', JSON.stringify(items))
    }
  }

  const handleSaveCurrentSearch = () => {
    const label =
      query ||
      [location, skills, jobType]
        .filter(Boolean)
        .join(' · ') ||
      'Saved search'

    const next = [
      {
        id: crypto.randomUUID(),
        label,
        query,
        location,
        skills,
        minExp,
        maxExp,
        jobType,
        currentTitle,
        currentCompany,
        school,
        profileLanguage,
        openToWorkOnly,
        createdAt: new Date().toISOString(),
      },
      ...savedSearches,
    ].slice(0, 8)

    persistSavedSearches(next)
  }

  const applySavedSearch = (item: {
    id: string
    label: string
    query: string
    location: string
    skills: string
    minExp: string
    maxExp: string
    jobType: string
    currentTitle: string
    currentCompany: string
    school: string
    profileLanguage: string
    openToWorkOnly: boolean
    createdAt: string
  }) => {
    setQuery(item.query)
    setLocation(item.location)
    setSkills(item.skills)
    setMinExp(item.minExp)
    setMaxExp(item.maxExp)
    setJobType(item.jobType)
    setCurrentTitle(item.currentTitle)
    setCurrentCompany(item.currentCompany)
    setSchool(item.school)
    setProfileLanguage(item.profileLanguage)
    setOpenToWorkOnly(item.openToWorkOnly)
    setCandidates([])
    setSearched(false)
  }

  const removeSavedSearch = (id: string) => {
    persistSavedSearches(savedSearches.filter((item) => item.id !== id))
  }

  if (!session?.user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f3f2ef]">
        <p className="text-gray-600">Please sign in to search candidates</p>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            Find Candidates
          </h1>
          <p className="text-gray-600">
            Search and save candidates for your open positions
          </p>
        </div>

        {/* Search Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Query */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Name or Email
                </label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., San Francisco, CA"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Skills */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g., React, Node.js, Python"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Job Type */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Job Type
                </label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">All Job Types</option>
                  <option value="ONSITE">Onsite</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>

              {/* Min Experience */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Min Experience (years)
                </label>
                <input
                  type="number"
                  value={minExp}
                  onChange={(e) => setMinExp(e.target.value)}
                  placeholder="0"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Max Experience */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Max Experience (years)
                </label>
                <input
                  type="number"
                  value={maxExp}
                  onChange={(e) => setMaxExp(e.target.value)}
                  placeholder="50"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Current Title
                </label>
                <input
                  type="text"
                  value={currentTitle}
                  onChange={(e) => setCurrentTitle(e.target.value)}
                  placeholder="e.g., Engineering Manager"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Current Company
                </label>
                <input
                  type="text"
                  value={currentCompany}
                  onChange={(e) => setCurrentCompany(e.target.value)}
                  placeholder="e.g., Microsoft"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  School
                </label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="e.g., Stanford University"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Profile Language
                </label>
                <input
                  type="text"
                  value={profileLanguage}
                  onChange={(e) => setProfileLanguage(e.target.value)}
                  placeholder="e.g., English"
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={openToWorkOnly}
                onChange={(e) => setOpenToWorkOnly(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              Open to work only
            </label>

            {/* Search Button */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-6 py-2 rounded-full font-semibold transition disabled:opacity-50 text-sm"
              >
                <Search className="w-5 h-5" />
                {loading ? 'Searching...' : 'Search'}
              </button>
              <button
                type="button"
                onClick={handleSaveCurrentSearch}
                className="bg-white border border-gray-300 text-gray-900 px-6 py-2 rounded-full font-semibold hover:bg-gray-50 transition text-sm"
              >
                Save Search
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setLocation('')
                  setSkills('')
                  setJobType('')
                  setMinExp('')
                  setMaxExp('')
                  setCurrentTitle('')
                  setCurrentCompany('')
                  setSchool('')
                  setProfileLanguage('')
                  setOpenToWorkOnly(false)
                  setCandidates([])
                  setSearched(false)
                }}
                className="bg-gray-100 text-gray-900 px-6 py-2 rounded-full font-semibold hover:bg-gray-200 transition text-sm"
              >
                Clear
              </button>
            </div>

            {savedSearches.length > 0 && (
              <div className="pt-4 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-700 mb-2">Saved searches</p>
                <div className="flex flex-wrap gap-2">
                  {savedSearches.map((item) => (
                    <div key={item.id} className="inline-flex items-center gap-1 bg-gray-100 rounded-full pl-3 pr-1 py-1">
                      <button
                        type="button"
                        onClick={() => applySavedSearch(item)}
                        className="text-xs text-gray-800 hover:text-blue-700"
                      >
                        {item.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedSearch(item.id)}
                        className="text-xs text-gray-500 hover:text-red-600 px-1.5"
                        aria-label={`Remove ${item.label}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Results */}
        {searched && (
          <>
            <div className="mb-4 text-sm text-gray-600">
              Found {total} candidate{total !== 1 ? 's' : ''}
            </div>

            {candidates.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">
                  No candidates found. Try adjusting your search criteria.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {candidates.map((candidate) => (
                    <CandidateCard
                      key={candidate.id}
                      candidate={candidate}
                      onRefresh={() => searchCandidates(offset)}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="text-center mt-8">
                    <button
                      onClick={handleLoadMore}
                      disabled={loading}
                      className="bg-blue-700 hover:bg-blue-800 text-white px-6 py-2 rounded-full font-semibold transition disabled:opacity-50 text-sm"
                    >
                      {loading ? <Loader className="w-5 h-5 animate-spin" /> : 'Load More'}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function CandidateCard({
  candidate,
  onRefresh
}: {
  candidate: Candidate,
  onRefresh: () => void
}) {
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      if (saved) {
        await fetch(`/api/recruiter/candidates/${candidate.id}`, {
          method: 'DELETE'
        })
        setSaved(false)
      } else {
        const res = await fetch('/api/recruiter/candidates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateId: candidate.id })
        })

        if (res.ok) {
          setSaved(true)
        }
      }
    } catch (error) {
      console.error('Error saving candidate:', error)
    } finally {
      setSaving(false)
    }
  }
  const currentRole = candidate.profile?.experiences[0]
  const skills = candidate.profile?.skills || []

  return (
    <div className="bg-white rounded-lg border border-gray-200 hover:shadow-sm transition p-6">
      <div className="flex items-start justify-between">
                  <div className="flex gap-4 flex-1">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold overflow-hidden">
              {candidate.image ? (
                <img
                  src={candidate.image}
                  alt={candidate.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                candidate.name?.charAt(0).toUpperCase()
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">
              {candidate.name}
            </h3>
            {candidate.profile?.headline && (
              <p className="text-sm text-gray-600">
                {candidate.profile.headline}
              </p>
            )}
            {/* Current Role */}
            {currentRole && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                <Briefcase className="w-4 h-4" />
                {currentRole.title} at {currentRole.company}
              </div>
            )}
            {/* Location */}
            {candidate.profile?.location && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                <MapPin className="w-4 h-4" />
                {candidate.profile.location}
              </div>
            )}
            {/* Skills */}
            {skills.length > 0 && (
              <div className="flex gap-2 flex-wrap mt-3">
                {skills.slice(0, 5).map((skill) => (
                  <span
                    key={skill.name}
                    className="inline-block px-2 py-1 text-xs border border-gray-300 text-gray-700 rounded-full"
                  >
                    {skill.name}
                  </span>
                ))}
                {skills.length > 5 && (
                  <span className="text-xs text-gray-600 py-1">
                    +{skills.length - 5} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 ml-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className={`p-2 rounded-full transition ${
              saved
                ? 'bg-yellow-100 text-yellow-600'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Star className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
          </button>
          <Link
            href={`/profile/${candidate.id}`}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full text-sm font-semibold transition"
          >
            View Profile
          </Link>
        </div>
      </div>
    </div>
  )
}