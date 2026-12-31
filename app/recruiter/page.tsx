'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Briefcase, Clock, MapPin, Plus, Search, Star } from 'lucide-react'

import { PlatformAppShell } from '@/components/PlatformAppShell'

interface Candidate {
  id: string
  name: string
  image?: string
  headline: string
  location: string
  skills: string[]
  experience: string
  savedAt?: string
  isSaved: boolean
}

interface RecruiterSearchCandidate {
  id: string
  name: string
  email: string
  image?: string
  profile?: {
    headline?: string
    location?: string
    experiences?: Array<{
      title: string
      company: string
      startDate: string
      endDate?: string
      isCurrent: boolean
    }>
    skills?: Array<{
      name: string
    }>
  }
}

const demoCandidates: Candidate[] = [
  {
    id: 'demo-candidate-1',
    name: 'Ava Martinez',
    headline: 'Senior Product Designer at Figma',
    location: 'San Francisco, CA',
    skills: ['Design Systems', 'Figma', 'Prototyping', 'User Research', 'Design Ops'],
    experience: '8 years',
    isSaved: true,
  },
  {
    id: 'demo-candidate-2',
    name: 'Daniel Kim',
    headline: 'Staff Frontend Engineer at Stripe',
    location: 'Seattle, WA',
    skills: ['React', 'TypeScript', 'Next.js', 'Performance', 'Accessibility'],
    experience: '10 years',
    isSaved: false,
  },
  {
    id: 'demo-candidate-3',
    name: 'Priya Shah',
    headline: 'Growth Marketing Lead at Notion',
    location: 'New York, NY',
    skills: ['Growth Strategy', 'Lifecycle', 'SEO', 'Analytics', 'Experiments'],
    experience: '7 years',
    isSaved: true,
  },
  {
    id: 'demo-candidate-4',
    name: 'Marcus Johnson',
    headline: 'AI Solutions Architect at Anthropic',
    location: 'Austin, TX',
    skills: ['LLM Systems', 'Python', 'MLOps', 'AWS', 'RAG'],
    experience: '11 years',
    isSaved: false,
  },
]

function mapExperienceLabel(experience: string) {
  switch (experience) {
    case 'entry':
      return '2 years'
    case 'mid':
      return '5 years'
    case 'senior':
      return '8 years'
    case 'lead':
      return '12 years'
    default:
      return '5 years'
  }
}

function mapExperienceFilter(experience: string) {
  switch (experience) {
    case 'entry':
      return '1'
    case 'mid':
      return '3'
    case 'senior':
      return '6'
    case 'lead':
      return '10'
    default:
      return ''
  }
}

function normalizeCandidate(candidate: RecruiterSearchCandidate): Candidate {
  const currentExperience = candidate.profile?.experiences?.find((item) => item.isCurrent)
    ?? candidate.profile?.experiences?.[0]

  return {
    id: candidate.id,
    name: candidate.name,
    image: candidate.image,
    headline:
      candidate.profile?.headline
      ?? (currentExperience ? `${currentExperience.title} at ${currentExperience.company}` : candidate.email),
    location: candidate.profile?.location ?? 'Location not specified',
    skills: candidate.profile?.skills?.map((skill) => skill.name) ?? [],
    experience: currentExperience?.isCurrent ? 'Current role' : 'Experienced candidate',
    isSaved: false,
  }
}

export default function RecruiterPage() {
  const [activeTab, setActiveTab] = useState<'candidates' | 'saved' | 'searches'>('candidates')
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isShowingDemoData, setIsShowingDemoData] = useState(false)
  const [filters, setFilters] = useState({
    skill: '',
    location: '',
    experience: 'any'
  })

  useEffect(() => {
    fetchCandidates()
  }, [filters])

  const fetchCandidates = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filters.skill) params.append('skills', filters.skill)
      if (filters.location) params.append('location', filters.location)
      const minExperience = mapExperienceFilter(filters.experience)
      if (minExperience) params.append('minExperience', minExperience)
      params.append('limit', '8')

      const response = await fetch(`/api/recruiter/candidates/search?${params}`)
      const data = await response.json()
      const nextCandidates = Array.isArray(data.candidates)
        ? data.candidates.map(normalizeCandidate)
        : []

      if (nextCandidates.length > 0) {
        setCandidates(nextCandidates)
        setIsShowingDemoData(false)
      } else {
        setCandidates(
          demoCandidates.map((candidate) => ({
            ...candidate,
            experience: filters.experience === 'any' ? candidate.experience : mapExperienceLabel(filters.experience),
          }))
        )
        setIsShowingDemoData(true)
      }
    } catch (error) {
      console.error('Failed to fetch candidates:', error)
      setCandidates(demoCandidates)
      setIsShowingDemoData(true)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveCandidate = async (candidateId: string) => {
    if (candidateId.startsWith('demo-candidate-')) {
      setCandidates(
        candidates.map((candidate) =>
          candidate.id === candidateId
            ? { ...candidate, isSaved: !candidate.isSaved }
            : candidate
        )
      )
      return
    }

    try {
      const response = await fetch(`/api/recruiter/candidates/${candidateId}/save`, {
        method: 'POST'
      })

      if (response.ok) {
        setCandidates(
          candidates.map((candidate) =>
            candidate.id === candidateId
              ? { ...candidate, isSaved: !candidate.isSaved }
              : candidate
          )
        )
      }
    } catch (error) {
      console.error('Failed to save candidate:', error)
    }
  }

  const visibleCandidates = candidates.filter((candidate) => {
    if (!searchQuery) return true

    const normalizedQuery = searchQuery.toLowerCase()
    return (
      candidate.name.toLowerCase().includes(normalizedQuery) ||
      candidate.headline.toLowerCase().includes(normalizedQuery) ||
      candidate.location.toLowerCase().includes(normalizedQuery) ||
      candidate.skills.some((skill) => skill.toLowerCase().includes(normalizedQuery))
    )
  })

  return (
    <PlatformAppShell showSidebar={false}>
      <main className="mx-auto w-full max-w-[1128px] px-4 pb-10 sm:px-6">
        <div className="mb-4 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#0a66c2]">Talent solutions</p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#191919]">Recruiter</h1>
            <p className="mt-1 text-sm text-[#666666]">Find, connect with, and shortlist the right candidates.</p>
          </div>
          <Link
            href="/recruiter/search"
            className="inline-flex items-center gap-2 rounded-full bg-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            New Search
          </Link>
        </div>

        <div className="mb-4 flex space-x-2 rounded-t-xl border-b border-[#d6d6d6] bg-white px-3">
          {['candidates', 'saved', 'searches'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as 'candidates' | 'saved' | 'searches')}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                activeTab === tab
                  ? 'border-[#0a66c2] text-[#0a66c2]'
                  : 'border-transparent text-[#666666] hover:text-[#0a66c2]'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="mb-4 rounded-xl border border-[#d6d6d6] bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#191919]">Find candidates</h2>
            <p className="mt-1 text-xs text-[#666666]">Search by profile details and refine your results.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
              <input
                type="text"
                placeholder="Search candidates..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full rounded-md border border-[#cfcfcf] bg-white py-2.5 pl-10 pr-4 text-sm text-[#191919] placeholder:text-[#777777] focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
              />
            </div>

            <input
              type="text"
              placeholder="Skill"
              value={filters.skill}
              onChange={(event) => setFilters({ ...filters, skill: event.target.value })}
              className="rounded-md border border-[#cfcfcf] bg-white px-4 py-2.5 text-sm text-[#191919] placeholder:text-[#777777] focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
            />

            <input
              type="text"
              placeholder="Location"
              value={filters.location}
              onChange={(event) => setFilters({ ...filters, location: event.target.value })}
              className="rounded-md border border-[#cfcfcf] bg-white px-4 py-2.5 text-sm text-[#191919] placeholder:text-[#777777] focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
            />

            <select
              value={filters.experience}
              onChange={(event) => setFilters({ ...filters, experience: event.target.value })}
              className="rounded-md border border-[#cfcfcf] bg-white px-4 py-2.5 text-sm text-[#191919] focus:border-[#0a66c2] focus:outline-none focus:ring-2 focus:ring-[#0a66c2]/20"
            >
              <option value="any">Any Experience</option>
              <option value="entry">Entry Level</option>
              <option value="mid">Mid Level</option>
              <option value="senior">Senior</option>
              <option value="lead">Leadership</option>
            </select>
          </div>
        </div>

        {isShowingDemoData && (
          <div className="mb-4 rounded-lg border border-[#c4ddf2] bg-[#e8f3ff] px-4 py-3 text-sm text-[#164b75]">
            No recruiter candidates are seeded in this workspace yet, so demo profiles are shown here.
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#d6d6d6] bg-white py-12 text-center shadow-sm">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#e7e5df] border-t-[#0a66c2]"></div>
            <p className="mt-3 text-sm text-[#666666]">Loading candidates...</p>
          </div>
        ) : visibleCandidates.length === 0 ? (
          <div className="rounded-xl border border-[#d6d6d6] bg-white p-10 text-center shadow-sm sm:p-12">
            <Briefcase className="mx-auto mb-4 h-10 w-10 text-[#777777]" />
            <p className="text-sm text-[#666666]">No candidates found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleCandidates.map((candidate) => (
              <div
                key={candidate.id}
                className="rounded-xl border border-[#d6d6d6] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
              >
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
                  <div className="flex w-full flex-1 items-start gap-3 sm:gap-4">
                    {candidate.image && (
                      <img
                        src={candidate.image}
                        alt={candidate.name}
                        className="h-14 w-14 rounded-full object-cover ring-1 ring-[#e0e0e0] sm:h-16 sm:w-16"
                      />
                    )}

                    <div className="flex-1">
                      <h3 className="font-semibold text-[#191919]">{candidate.name}</h3>
                      <p className="text-sm text-[#666666]">{candidate.headline}</p>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#666666]">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4 text-[#777777]" />
                          {candidate.location}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-[#777777]" />
                          {candidate.experience}
                        </div>
                      </div>

                      {candidate.skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {candidate.skills.slice(0, 5).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-[#f3f2ef] px-3 py-1 text-xs font-medium text-[#404040]"
                            >
                              {skill}
                            </span>
                          ))}
                          {candidate.skills.length > 5 && (
                            <span className="self-center text-xs text-[#666666]">
                              +{candidate.skills.length - 5}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                    <button
                      onClick={() => handleSaveCandidate(candidate.id)}
                      aria-label={candidate.isSaved ? 'Remove from saved candidates' : 'Save candidate'}
                      className={`rounded-full p-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2 ${
                        candidate.isSaved
                          ? 'bg-[#fff8e5] text-[#b8860b]'
                          : 'bg-[#f3f2ef] text-[#666666] hover:bg-[#e8e6e1]'
                      }`}
                    >
                      <Star
                        className="h-5 w-5"
                        fill={candidate.isSaved ? 'currentColor' : 'none'}
                      />
                    </button>
                    <Link
                      href={`/profile/${candidate.id}`}
                      className="rounded-full bg-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
                    >
                      View Profile
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </PlatformAppShell>
  )
}
