'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Trash2, MessageSquare, MapPin, Briefcase, Loader } from 'lucide-react'

interface SavedCandidate {
  id: string;
  candidateId: string;
  savedAt: string;
  notes?: string;
  candidate: {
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
  };
}

export default function SavedCandidatesPage() {
  const { data: session } = useSession()
  const [candidates, setCandidates] = useState<SavedCandidate[]>([])
  const [loading, setLoading] = useState(true)
  const [offset, setOffset] = useState(0)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)

  useEffect(() => {
    fetchSavedCandidates()
  }, [])

  const fetchSavedCandidates = async (newOffset = 0) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/recruiter/candidates?limit=20&offset=${newOffset}`)
      const data = await res.json()

      if (newOffset === 0) {
        setCandidates(data.candidates || [])
      } else {
        setCandidates((prev) => [...prev, ...(data.candidates || [])])
      }

      setTotal(data.total || 0)
      setHasMore(data.hasMore || false)
      setOffset(newOffset)
    } catch (error) {
      console.error('Error fetching saved candidates:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async (id: string) => {
    try {
      await fetch(`/api/recruiter/candidates/${id}`, {
        method: 'DELETE'
      })
      setCandidates((prev) => prev.filter((c) => c.id !== id))
      setTotal((prev) => prev - 1)
    } catch (error) {
      console.error('Error removing candidate:', error)
    }
  }

  const handleLoadMore = () => {
    fetchSavedCandidates(offset + 20)
  }

  if (!session?.user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f3f2ef]">
        <p className="text-sm text-[#666666]">Please sign in to view saved candidates</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6 sm:py-8">
      <div className="mx-auto max-w-[1128px] px-4 sm:px-6">
        {/* Header */}
        <div className="mb-4 rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#0a66c2]">
                Recruiter workspace
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-[#191919]">
                Saved Candidates
              </h1>
              <p className="mt-1 text-sm text-[#666666]">
                {total} candidate{total !== 1 ? 's' : ''} saved
              </p>
            </div>
            <Link
              href="/recruiter/search"
              className="inline-flex items-center justify-center rounded-full bg-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
            >
              Search Candidates
            </Link>
          </div>
        </div>

        {/* Loading State */}
        {loading && candidates.length === 0 && (
          <div className="flex items-center justify-center rounded-xl border border-[#d6d6d6] bg-white py-12 shadow-sm">
            <Loader className="h-8 w-8 animate-spin text-[#0a66c2]" />
          </div>
        )}

        {/* Empty State */}
        {!loading && candidates.length === 0 && (
          <div className="rounded-xl border border-[#d6d6d6] bg-white p-10 text-center shadow-sm sm:p-12">
            <h3 className="mb-2 text-lg font-semibold text-[#191919]">
              No saved candidates yet
            </h3>
            <p className="mb-5 text-sm text-[#666666]">
              Search for candidates and save them to your list
            </p>
            <Link
              href="/recruiter/search"
              className="inline-flex items-center justify-center rounded-full bg-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
            >
              Start Searching
            </Link>
          </div>
        )}

        {/* Candidates */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {candidates.map((saved) => (
            <SavedCandidateCard
              key={saved.id}
              saved={saved}
              onRemove={() => handleRemove(saved.id)}
            />
          ))}
        </div>

        {/* Load More */}
        {hasMore && (
          <div className="mt-8 text-center">
            <button
              onClick={handleLoadMore}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <Loader className="h-5 w-5 animate-spin" /> : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function SavedCandidateCard({
  saved,
  onRemove
}: {
  saved: SavedCandidate,
  onRemove: () => void
}) {
  const { candidate } = saved
  const currentRole = candidate.profile?.experiences[0]
  const skills = candidate.profile?.skills || []

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#d6d6d6] bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="h-1.5 bg-[#0a66c2]" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start gap-3">
          <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-full bg-[#e8f3ff] text-lg font-semibold text-[#0a66c2] ring-1 ring-[#e0e0e0]">
            {candidate.image ? (
              <img
                src={candidate.image}
                alt={candidate.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                {candidate.name?.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-[#191919]">
              {candidate.name}
            </h3>
            {candidate.profile?.headline && (
              <p className="mt-0.5 line-clamp-2 text-sm text-[#666666]">
                {candidate.profile.headline}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 min-h-12 space-y-2 text-sm text-[#666666]">
          {currentRole && (
            <div className="flex items-start gap-2">
              <Briefcase className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#777777]" />
              <span className="line-clamp-2">{currentRole.title} at {currentRole.company}</span>
            </div>
          )}
          {candidate.profile?.location && (
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#777777]" />
              <span className="line-clamp-2">{candidate.profile.location}</span>
            </div>
          )}
        </div>

        {skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {skills.slice(0, 4).map((skill) => (
              <span
                key={skill.name}
                className="rounded-full bg-[#f3f2ef] px-3 py-1 text-xs font-medium text-[#404040]"
              >
                {skill.name}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="self-center text-xs text-[#666666]">
                +{skills.length - 4} more
              </span>
            )}
          </div>
        )}

        {saved.notes && (
          <p className="mt-4 line-clamp-3 rounded-lg bg-[#f8f9fa] p-3 text-sm text-[#555555]">
            {saved.notes}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#eeeeee] pt-4">
          <p className="text-xs text-[#777777]">
            Saved {formatDate(saved.savedAt)}
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={`/profile/${candidate.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0a66c2] px-3 py-1.5 text-xs font-semibold text-[#0a66c2] transition-colors hover:bg-[#e8f3ff]"
              title="View Profile"
            >
              <MessageSquare className="h-4 w-4" />
              Profile
            </Link>
            <button
              onClick={onRemove}
              className="rounded-full bg-[#f3f2ef] p-2 text-[#666666] transition-colors hover:bg-red-50 hover:text-red-600"
              title="Remove"
              aria-label={`Remove ${candidate.name} from saved candidates`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
