'use client'

import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronRight,
  CircleHelp,
  FileText,
  Loader2,
  MapPin,
  Monitor,
  Sparkles,
  Users,
} from 'lucide-react'

export function PostJobClient() {
  const router = useRouter()
  const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    location: '',
    employmentType: 'FULL_TIME',
    jobType: 'HYBRID',
    description: ''
  })

  if (!session?.user?.id) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-xl border border-[#e5e1d8] bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[#edf3f8] text-[#0a66c2]">
            <BriefcaseBusiness size={26} />
          </div>
          <h1 className="text-xl font-semibold text-slate-950">Sign in to post a job</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
            Reach qualified candidates and manage applicants from one place.
          </p>
          <Link href="/auth/signin" className="mt-6 inline-flex">
            <button className="rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#004182]">
              Sign In
            </button>
          </Link>
        </div>
      </div>
    )
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (res.ok) {
        const job = await res.json()
        router.push(`/jobs/${job.id}`)
      } else {
        setError('Failed to post job')
      }

    } catch (err) {
      setError('An error occurred')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1128px]">
      <Link
        href="/jobs"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0a66c2] hover:underline"
      >
        <ArrowLeft size={16} />
        Back to Jobs
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden overflow-hidden rounded-xl border border-[#e5e1d8] bg-white lg:block">
          <div className="border-b border-[#e5e1d8] px-5 py-5">
            <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-[#edf3f8] text-[#0a66c2]">
              <BriefcaseBusiness size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-900">Job post</p>
            <p className="mt-1 text-xs text-slate-500">Create and publish</p>
          </div>

          <nav className="py-2">
            {[
              { icon: FileText, label: 'Job details', active: true },
              { icon: Users, label: 'Hiring team' },
              { icon: Monitor, label: 'Screening' },
            ].map(({ icon: Icon, label, active }) => (
              <button
                key={label}
                type="button"
                className={`flex w-full items-center gap-3 border-l-[3px] px-5 py-3 text-left text-sm ${
                  active
                    ? 'border-[#0a66c2] bg-[#edf3f8] font-semibold text-slate-950'
                    : 'border-transparent text-slate-600'
                }`}
              >
                <Icon size={17} />
                {label}
                {active && <Check size={14} className="ml-auto text-[#0a66c2]" />}
              </button>
            ))}
          </nav>

          <div className="border-t border-[#e5e1d8] p-4">
            <p className="text-xs font-semibold text-slate-500">POSTING AS</p>
            <p className="mt-2 truncate text-sm font-semibold text-slate-900">
              {session.user.name || 'Your company'}
            </p>
          </div>
        </aside>

        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,680px)_260px]">
          <main className="overflow-hidden rounded-xl border border-[#e5e1d8] bg-white">
            <div className="border-b border-[#e5e1d8] px-5 py-5 sm:px-7">
              <h1 className="text-[22px] font-semibold leading-tight text-slate-950">
                Create a job post
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Connect your opening with relevant professionals on MXLinkin.
              </p>
            </div>

            {error && (
              <div className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700 sm:px-7">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="divide-y divide-[#e5e1d8]">
              <div className="space-y-6 px-5 py-6 sm:px-7">
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <BriefcaseBusiness size={18} className="text-[#0a66c2]" />
                    <h2 className="font-semibold text-slate-950">Basic information</h2>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="title" className="mb-2 block text-sm font-semibold text-slate-700">
                        Job title <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="title"
                        type="text"
                        name="title"
                        required
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="e.g. Senior Software Engineer"
                        className="platform-input h-11 w-full rounded-md px-3.5 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="company" className="mb-2 block text-sm font-semibold text-slate-700">
                        Company <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Building2
                          size={17}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="company"
                          type="text"
                          name="company"
                          required
                          value={formData.company}
                          onChange={handleChange}
                          placeholder="e.g. Acme Corp"
                          className="platform-input h-11 w-full rounded-md pl-10 pr-3.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="location" className="mb-2 block text-sm font-semibold text-slate-700">
                        Location <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin
                          size={17}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="location"
                          type="text"
                          name="location"
                          required
                          value={formData.location}
                          onChange={handleChange}
                          placeholder="e.g. San Francisco, CA or Remote"
                          className="platform-input h-11 w-full rounded-md pl-10 pr-3.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                <div className="border-t border-[#e5e1d8]" />

                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <Monitor size={18} className="text-[#0a66c2]" />
                    <h2 className="font-semibold text-slate-950">Employment details</h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="employmentType" className="mb-2 block text-sm font-semibold text-slate-700">
                        Employment type
                      </label>
                      <select
                        id="employmentType"
                        name="employmentType"
                        value={formData.employmentType}
                        onChange={handleChange}
                        className="platform-input h-11 w-full rounded-md px-3.5 text-sm"
                      >
                        <option value="FULL_TIME">Full-time</option>
                        <option value="PART_TIME">Part-time</option>
                        <option value="CONTRACT">Contract</option>
                        <option value="INTERNSHIP">Internship</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="jobType" className="mb-2 block text-sm font-semibold text-slate-700">
                        Workplace type
                      </label>
                      <select
                        id="jobType"
                        name="jobType"
                        value={formData.jobType}
                        onChange={handleChange}
                        className="platform-input h-11 w-full rounded-md px-3.5 text-sm"
                      >
                        <option value="ONSITE">On-site</option>
                        <option value="REMOTE">Remote</option>
                        <option value="HYBRID">Hybrid</option>
                      </select>
                    </div>
                  </div>
                </section>

                <div className="border-t border-[#e5e1d8]" />

                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <FileText size={18} className="text-[#0a66c2]" />
                    <h2 className="font-semibold text-slate-950">Job description</h2>
                  </div>
                  <label htmlFor="description" className="mb-2 block text-sm font-semibold text-slate-700">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={9}
                    maxLength={5000}
                    placeholder="Describe the role, responsibilities, qualifications and what makes this opportunity stand out..."
                    className="platform-input w-full resize-y rounded-md px-3.5 py-3 text-sm leading-6"
                  />
                  <p className="mt-1.5 text-right text-xs text-slate-400">
                    {formData.description.length.toLocaleString()} / 5,000
                  </p>
                </section>
              </div>

              <div className="sticky bottom-0 flex items-center justify-between border-t border-[#e5e1d8] bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
                <Link
                  href="/jobs"
                  className="rounded-full px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-w-32 items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004182] disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Posting...
                    </>
                  ) : (
                    'Post job'
                  )}
                </button>
              </div>
            </form>
          </main>

          <aside className="hidden space-y-4 xl:block">
            <div className="rounded-xl border border-[#e5e1d8] bg-white p-5">
              <div className="mb-3 flex items-center gap-2 text-slate-950">
                <Sparkles size={18} className="text-[#0a66c2]" />
                <h2 className="text-sm font-semibold">Tips for a great post</h2>
              </div>
              <ul className="space-y-3 text-sm leading-5 text-slate-600">
                <li className="flex gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-[#0a66c2]" />
                  Use a clear, specific job title.
                </li>
                <li className="flex gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-[#0a66c2]" />
                  Include salary and key benefits when possible.
                </li>
                <li className="flex gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-[#0a66c2]" />
                  Explain the role and expected responsibilities.
                </li>
              </ul>
            </div>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl border border-[#e5e1d8] bg-white px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              <CircleHelp size={18} className="text-slate-500" />
              <span>Need help posting?</span>
              <ChevronRight size={16} className="ml-auto text-slate-400" />
            </button>
          </aside>
        </div>
      </div>
    </div>
  )
}
