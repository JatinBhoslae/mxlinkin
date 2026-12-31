'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Heart } from 'lucide-react'

interface SavedJob {
  id: string,
  jobId: string,
  savedAt: string,
  job: {
    id: string,
    title: string,
    company: string,
    description: string,
    location: string,
    jobType: string,
    salary?: string
  }
}

export default function SavedJobsPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchSavedJobs()
  }, [session, page])

  const fetchSavedJobs = async () => {
    try {
      setLoading(true)
      const res = await fetch(
        `/api/jobs/saved?limit=20&offset=${(page - 1) * 20}`
      )
      const data = await res.json()
      
      if (page === 1) {
        setSavedJobs(data.jobs)
      } else {
        setSavedJobs(prev => [...prev, ...data.jobs])
      }
      
      setHasMore(data.jobs.length === 20)
    } catch (error) {
      console.error('Failed to fetch saved jobs:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleRemoveSaved = async (jobId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/save`, {
        method: 'POST'
      })
      if (res.ok) {
        setSavedJobs(savedJobs.filter(s => s.jobId !== jobId))
      }
    } catch (error) {
      console.error('Failed to remove saved job:', error)
    }
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f3f2ef]">
        <p className="text-gray-500">Redirecting to login...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">
            Saved Jobs
          </h1>
          <p className="text-sm text-gray-600">Jobs you've bookmarked for later</p>
        </div>

        {loading && savedJobs.length === 0 ? (
          <div className="text-center py-12 bg-white border border-gray-200 rounded-lg">
            <p className="text-gray-500">Loading saved jobs...</p>
          </div>
        ) : savedJobs.length === 0 ? (
          <div className="text-center py-12 bg-white border border-gray-200 rounded-lg">
            <p className="text-gray-500 mb-4">
              No saved jobs yet
            </p>
            <Link
              href="/jobs"
              className="text-blue-600 hover:underline"
            >
              Browse jobs
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {savedJobs.map(saved => (
                <div
                  key={saved.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Link
                        href={`/jobs/${saved.jobId}`}
                        className="text-xl font-semibold text-blue-600 hover:underline"
                      >
                        {saved.job.title}
                      </Link>
                      <p className="text-gray-600">
                        {saved.job.company}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-sm text-gray-600">
                        <span>{saved.job.location}</span>
                        <span>•</span>
                        <span>{saved.job.jobType}</span>
                        {saved.job.salary && (
                          <>
                            <span>•</span>
                            <span>{saved.job.salary}</span>
                          </>
                        )}
                      </div>
                      <p className="mt-3 text-gray-700 line-clamp-2">
                        {saved.job.description}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveSaved(saved.jobId)}
                      className="ml-4 p-2 text-red-500 hover:bg-red-50 rounded-full transition"
                      aria-label="Remove from saved"
                    >
                      <Heart size={20} fill="currentColor" />
                    </button>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500">
                      Saved on {new Date(saved.savedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}