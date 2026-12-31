'use client'

export const dynamic = 'force-dynamic'

import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

interface Job {
  id: string;
  title: string;
  company: string;
  location: string | null;
  employmentType: string;
  jobType: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  poster: {
    id: string;
    name: string | null;
    image: string | null;
    email: string | null;
  };
}

interface ResumeSummary {
  name?: string;
  email?: string;
  phone?: string;
  headline?: string;
  location?: string;
  links: string[];
  skills: string[];
}

export default function JobDetailPage() {
  const params = useParams() || {}
  const router = useRouter()
  const { data: session } = useSession()
  const jobId = params?.jobId as string
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [applying, setApplying] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [applied, setApplied] = useState(false)
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [resumeParsing, setResumeParsing] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [resumeText, setResumeText] = useState('')
  const [resumeSummary, setResumeSummary] = useState<ResumeSummary | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showAlertForm, setShowAlertForm] = useState(false)
  const [alertTitle, setAlertTitle] = useState('')
  const [alertKeywords, setAlertKeywords] = useState('')
  const [creatingAlert, setCreatingAlert] = useState(false)

  const fetchJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`)
      if (res.ok) {
        setJob(await res.json())
      } else {
        setError('Job not found')
      }
    } catch (err) {
      setError('Failed to load job details')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => {
    if (jobId) fetchJob()
  }, [jobId, fetchJob])

  useEffect(() => {
    if (!session?.user?.id || !jobId) return
    const checkSaved = async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}/save`)
        const data = await res.json()
        setIsSaved(data.saved)
      } catch (err) {
        console.error('Check saved error:', err)
      }
    }
    checkSaved()
  }, [session?.user?.id, jobId])

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session?.user?.id) {
      router.push('/auth/signin')
      return
    }

    setApplying(true)
    setError('')
    try {
      const res = await fetch(`/api/jobs/${jobId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverLetter })
      })

      if (res.ok) {
        setApplied(true)
        setCoverLetter('')
      } else {
        setError('Failed to submit application')
      }
    } catch (err) {
      setError('An error occurred')
      console.error(err)
    } finally {
      setApplying(false)
    }
  }
  const buildCoverLetterFromSummary = (summary: ResumeSummary, text: string) => {
    const lines: string[] = []
    if (summary.name) lines.push(`Name: ${summary.name}`)
    if (summary.email) lines.push(`Email: ${summary.email}`)
    if (summary.phone) lines.push(`Phone: ${summary.phone}`)
    if (summary.headline) lines.push(`Headline: ${summary.headline}`)
    if (summary.location) lines.push(`Location: ${summary.location}`)

    const skills = summary.skills.slice(0, 8).join(', ')
    const excerpt = text.split('\n').slice(0, 4).join(' ').slice(0, 320)

    return `Hi there,\n\nHere is a quick summary of my background extracted from my resume:\n${lines.join('\n')}\n\nKey skills: ${skills || 'See attached resume'}\n\nHighlights: ${excerpt || 'See attached resume for details.'}\n\nThanks for your consideration!`
  }

  const handleToggleSave = async () => {
    if (!session?.user?.id) {
      router.push('/auth/signin')
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`/api/jobs/${jobId}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ save: !isSaved })
      })

      if (res.ok) {
        setIsSaved(!isSaved)
      }
    } catch (err) {
      console.error('Save toggle error:', err)
    } finally {
      setSaving(false)
    }
  }
  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!alertTitle.trim()) return

    setCreatingAlert(true)
    try {
      const res = await fetch('/api/jobs/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: alertTitle,
          keywords: alertKeywords.split(',').map((k) => k.trim()).filter(Boolean),
          frequency: 'WEEKLY'
        })
      })

      if (res.ok) {
        setAlertTitle('')
        setAlertKeywords('')
        setShowAlertForm(false)
      }
    } catch (err) {
      console.error('Create alert error:', err)
    } finally {
      setCreatingAlert(false)
    }
  }
  const handleResumeParse = async () => {
    if (!resumeFile) {
      setResumeError('Please choose a PDF or DOCX resume first.')
      return
    }

    setResumeParsing(true)
    setResumeError('')
    try {
      const formData = new FormData()
      formData.append('file', resumeFile)

      const res = await fetch('/api/resume/parse', {
        method: 'POST',
        body: formData
      })

      const payload = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(payload.error || 'Unable to parse resume right now.')
      }

      setResumeSummary(payload.summary)
      setResumeText(payload.text)

      if (!coverLetter && payload.summary) {
        setCoverLetter(buildCoverLetterFromSummary(payload.summary, payload.text || ''))
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse resume'
      setResumeError(message)
    } finally {
      setResumeParsing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[1128px] mx-auto px-6">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              <div className="h-40 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[1128px] mx-auto px-6">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <p className="text-red-600">{error}</p>
            <Link href="/jobs">
              <button className="mt-4 px-4 py-2 bg-blue-700 text-white rounded-full">Back to Jobs</button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">
        <Link href="/jobs" className="text-blue-700 hover:underline mb-6 inline-block text-sm font-semibold">
          ← Back to Jobs
        </Link>

        <div className="grid grid-cols-12 gap-6">
          {/* Main Content */}
          <div className="col-span-12 lg:col-span-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="mb-6">
                <h1 className="text-2xl font-semibold text-gray-900 mb-2">{job.title}</h1>
                <p className="text-base text-gray-600 mb-4">{job.company}</p>

                <div className="flex gap-3 mb-6">
                  <span className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-full text-xs font-semibold">
                    {job.employmentType.replace(/_/g, '-')}
                  </span>
                  <span className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-full text-xs font-semibold">
                    {job.jobType}
                  </span>
                  {job.location && (
                    <span className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-full text-xs font-semibold">
                      {job.location}
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-500">
                  Posted on {new Date(job.createdAt).toLocaleDateString()}
                </p>
              </div>

              {/* Description */}
              <div className="mb-8">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">Job Description</h2>
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap">{job.description || 'No description provided'}</p>
                </div>
              </div>

              {/* Posted By */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">About the Hiring Manager</h3>
                <Link href={`/profiles/${job.poster.id}`}>
                  <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition cursor-pointer border border-gray-200">
                    <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                      {job.poster.name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{job.poster.name || 'Unknown'}</p>
                      <p className="text-sm text-gray-600">{job.poster.email}</p>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Sidebar - Apply */}
          <div className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-8">
              {applied ? (
                <div className="text-center">
                  <div className="text-green-600 text-4xl mb-2">✓</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Application Sent</h3>
                  <p className="text-gray-600 mb-4">Thank you for applying! The hiring manager will review your application.</p>
                  <Link href="/jobs">
                    <button className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200">
                      Browse More Jobs
                    </button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900">Apply Now</h3>
                    <button
                      type="button"
                      onClick={handleToggleSave}
                      disabled={saving}
                      className="text-2xl text-gray-700"
                      title={isSaved ? 'Remove from saved' : 'Save job'}
                    >
                      {isSaved ? '♥' : '♡'}
                    </button>
                  </div>

                  {session?.user?.id && !applied && (
                    <button
                      type="button"
                      onClick={() => setShowAlertForm(!showAlertForm)}
                      className="w-full px-3 py-2 bg-amber-50 text-amber-700 rounded-full hover:bg-amber-100 text-sm font-semibold"
                    >
                      {showAlertForm ? 'Cancel Alert' : '🔔 Create Alert'}
                    </button>
                  )}
                  {showAlertForm && (
                    <form onSubmit={handleCreateAlert} className="p-3 bg-amber-50 rounded-lg space-y-2">
                      <input
                        type="text"
                        placeholder="Alert name (e.g., 'Senior Dev roles')"
                        value={alertTitle}
                        onChange={(e) => setAlertTitle(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-amber-200 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-200"
                      />
                      <input
                        type="text"
                        placeholder="Keywords (comma separated, optional)"
                        value={alertKeywords}
                        onChange={(e) => setAlertKeywords(e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-amber-200 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-200"
                      />
                      <button
                        type="submit"
                        disabled={creatingAlert || !alertTitle.trim()}
                        className="w-full px-2 py-1 bg-amber-600 text-white rounded text-sm font-semibold hover:bg-amber-700 disabled:bg-gray-300"
                      >
                        {creatingAlert ? 'Creating...' : 'Create Alert'}
                      </button>
                    </form>
                  )}
                  {!session?.user?.id && (
                    <p className="text-sm text-gray-600">
                      <Link href="/auth/signin" className="text-blue-600 hover:underline">
                        Sign in
                      </Link>
                      {' '}to apply
                    </p>
                  )}
                  {session?.user?.id && job.poster.id !== session.user.id && (
                    <>
                      <div className="space-y-3">
                        <label className="text-sm font-semibold text-gray-800">Upload resume (PDF or DOCX)</label>
                        <input
                          type="file"
                          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={(event) => {
                            const file = event.target.files?.[0]
                            setResumeFile(file ?? null)
                            setResumeError('')
                          }}
                          className="block w-full text-sm text-gray-700 file:mr-4 file:rounded-full file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                        />

                        <div className="flex gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={handleResumeParse}
                            disabled={!resumeFile || resumeParsing}
                            className="px-4 py-2 bg-blue-50 text-blue-700 rounded-full hover:bg-blue-100 disabled:bg-gray-100 disabled:text-gray-500 text-sm font-semibold"
                          >
                            {resumeParsing ? 'Parsing…' : 'Parse Resume'}
                          </button>

                          {resumeSummary && (
                            <button
                              type="button"
                              onClick={() =>
                                resumeSummary && setCoverLetter(buildCoverLetterFromSummary(resumeSummary, resumeText))
                              }
                              className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full hover:bg-emerald-100 text-sm font-semibold"
                            >
                              Use parsed summary
                            </button>
                          )}
                        </div>

                        {resumeError && <p className="text-sm text-red-600">{resumeError}</p>}
                        {resumeSummary && (
                          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold text-gray-800">Parsed contact</p>
                              <span className="text-xs text-gray-500">Private to you</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-sm text-gray-700">
                              {resumeSummary.name && <span><strong>Name:</strong> {resumeSummary.name}</span>} {resumeSummary.email && <span><strong>Email:</strong> {resumeSummary.email}</span>} {resumeSummary.phone && <span><strong>Phone:</strong> {resumeSummary.phone}</span>} {resumeSummary.headline && <span><strong>Headline:</strong> {resumeSummary.headline}</span>} {resumeSummary.location && <span><strong>Location:</strong> {resumeSummary.location}</span>}
                            </div>

                            {resumeSummary.links?.length > 0 && (
                              <div className="text-sm text-gray-700">
                                <p className="font-semibold mb-1">Links</p>
                                <ul className="list-disc pl-5 space-y-1">
                                  {resumeSummary.links.slice(0, 3).map((link) => (
                                    <li key={link} className="break-all text-blue-700">{link}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {resumeSummary.skills?.length > 0 && (
                              <div className="text-sm text-gray-700">
                                <p className="font-semibold mb-1">Skills</p>
                                <div className="flex flex-wrap gap-2">
                                  {resumeSummary.skills.slice(0, 10).map((skill) => (
                                    <span key={skill} className="px-2 py-1 bg-white rounded border border-gray-200 text-xs font-medium">
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                            {resumeText && (
                              <div className="text-xs text-gray-600 bg-white border border-gray-200 rounded p-2 max-h-40 overflow-y-auto">
                                {resumeText.slice(0, 1000)}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <textarea
                        placeholder="Cover letter (optional)"
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                        rows={6}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
                      />

                      <button
                        type="submit"
                        disabled={applying}
                        className="w-full px-6 py-3 bg-blue-700 text-white rounded-full hover:bg-blue-800 disabled:bg-gray-400 transition font-semibold"
                      >
                        {applying ? 'Submitting...' : 'Submit Application'}
                      </button>
                    </>
                  )}
                  {session?.user?.id && job.poster.id === session.user.id && (
                    <p className="text-sm text-gray-600">This is your job posting.</p>
                  )}
                  {error && (
                    <p className="text-sm text-red-600">{error}</p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
