'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Search, MapPin, Briefcase, Building2 } from 'lucide-react'
import type { JobItem } from '@/components/JobCard'

type GuestJob = JobItem & { requirements?: string | null }

export default function GuestJobsClient({ jobs }: { jobs: JobItem[] }) {
  const [results, setResults] = useState<GuestJob[]>(jobs)
  const [companies, setCompanies] = useState<string[]>([])
  const [total, setTotal] = useState(jobs.length)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [offset, setOffset] = useState(0)
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState('all')
  const [company, setCompany] = useState('all')
  const detailsRef = useRef<HTMLElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(jobs[0]?.id ?? null)
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ limit: '50', offset: String(offset), q: query, location })
      if (company !== 'all') params.set('company', company)
      if (date !== 'all') params.set('postedWithin', date)
      try {
        const response = await fetch(`/api/jobs?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Jobs load nahi ho sake. Please dobara try karein.')
        const data = await response.json()
        setResults(data.jobs)
        setTotal(data.total)
        setCompanies(data.companies || [])
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Jobs load nahi ho sake.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 300)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query, location, company, date, offset])
  const filtered = results
  const selected = filtered.find(job => job.id === selectedId) || filtered[0]
  useEffect(() => { if (detailsRef.current) detailsRef.current.scrollTop = 0 }, [selected?.id])
  const loginUrl = selected ? `/auth/signin?callbackUrl=${encodeURIComponent(`/jobs/${selected.id}`)}` : '/auth/signin?callbackUrl=/jobs'

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6">
      <div className="flex flex-col overflow-hidden rounded-lg border border-shell-border bg-white shadow-sm sm:flex-row">
        <span className="hidden items-center border-r border-shell-border px-4 text-sm font-semibold text-gray-900 sm:flex">Jobs</span>
        <label className="flex flex-1 items-center gap-2 border-b border-shell-border px-4 sm:border-b-0 sm:border-r"><Briefcase className="h-4 w-4 shrink-0 text-slate-500" /><input aria-label="Search jobs" value={query} onChange={e => { setOffset(0); setQuery(e.target.value) }} placeholder="Job title, skill, or company" className="w-full min-w-0 bg-transparent py-3 text-sm outline-none" /></label>
        <label className="flex flex-1 items-center gap-2 px-4"><MapPin className="h-4 w-4 shrink-0 text-slate-500" /><input aria-label="Location" value={location} onChange={e => { setOffset(0); setLocation(e.target.value) }} placeholder="City or location" className="w-full min-w-0 bg-transparent py-3 text-sm outline-none" /><Search className="h-5 w-5 text-slate-500" /></label>
      </div>
      <div className="my-4 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="guest-job-date">Date posted</label><select id="guest-job-date" value={date} onChange={e => { setOffset(0); setDate(e.target.value) }} className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700"><option value="all">Date posted: Any time</option><option value="day">Past 24 hours</option><option value="week">Past week</option><option value="month">Past month</option></select>
        <label className="sr-only" htmlFor="guest-job-company">Company</label><select id="guest-job-company" value={company} onChange={e => { setOffset(0); setCompany(e.target.value) }} className="max-w-48 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700"><option value="all">All companies</option>{companies.map(name => <option key={name} value={name}>{name}</option>)}</select>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section aria-label="Job search results" className="overflow-hidden rounded-xl border border-shell-border bg-white">
          <div className="border-b border-shell-border px-5 py-4"><h1 className="font-semibold text-gray-900">Explore jobs</h1><p className="mt-1 text-sm text-slate-500">{total} job{total === 1 ? '' : 's'} found</p></div>
          {error && <p role="alert" className="px-5 py-3 text-sm text-red-700">{error}</p>}
          {loading ? <p className="px-5 py-8 text-center text-sm text-slate-500">Loading jobs...</p> : filtered.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate-500">No jobs found. Try a different search or filter.</p> : <div className="md:max-h-[70vh] md:overflow-y-auto">{filtered.map(job => <button key={job.id} onClick={() => setSelectedId(job.id)} aria-pressed={selected?.id === job.id} className={`flex w-full gap-3 border-b border-shell-border p-4 text-left last:border-b-0 hover:bg-blue-50 ${selected?.id === job.id ? 'border-l-4 border-l-blue-700 bg-blue-50' : 'border-l-4 border-l-transparent'}`}><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-shell-surface-muted text-blue-700"><Building2 className="h-6 w-6" /></span><span className="min-w-0"><span className="block font-semibold text-blue-700">{job.title}</span><span className="mt-1 block text-sm text-gray-800">{job.company}</span>{job.location && <span className="mt-1 block text-sm text-slate-500">{job.location}</span>}{job.createdAt && <span className="mt-2 block text-xs text-slate-500">{new Date(job.createdAt).toLocaleDateString()}</span>}</span></button>)}</div>}
          {total > 50 && <div className="flex items-center justify-between border-t border-shell-border p-3 text-sm"><button disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - 50))} className="text-blue-700 disabled:text-gray-400">Previous</button><span>{offset + 1} - {Math.min(offset + 50, total)} of {total}</span><button disabled={offset + 50 >= total || loading} onClick={() => setOffset(offset + 50)} className="text-blue-700 disabled:text-gray-400">Next</button></div>}
        </section>
        <section ref={detailsRef} aria-label="Job details" tabIndex={0} className="min-w-0 rounded-xl border border-shell-border bg-white p-5 sm:p-6 md:sticky md:top-20 md:h-[min(70vh,720px)] md:overflow-y-auto md:overscroll-contain">
          {selected ? <><div className="flex h-12 w-12 items-center justify-center rounded-lg bg-shell-surface-muted text-blue-700"><Building2 className="h-6 w-6" /></div><h2 className="mt-4 text-2xl font-bold text-gray-900">{selected.title}</h2><p className="mt-2 text-sm text-gray-700">{[selected.company, selected.location].filter(Boolean).join(' · ')}</p><p className="mt-2 text-sm text-slate-500">{[selected.createdAt ? new Date(selected.createdAt).toLocaleDateString() : '', selected.employmentType?.replaceAll('_', ' '), selected.jobType?.replaceAll('_', ' ')].filter(Boolean).join(' · ')}</p><div className="mt-5 flex flex-wrap gap-3"><Link href={loginUrl} className="rounded-full bg-blue-700 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-800">Sign in to apply</Link><Link href={`/jobs/${selected.id}`} className="rounded-full border border-blue-700 px-6 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">View job</Link></div><h3 className="mt-7 text-lg font-semibold text-gray-900">About the job</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{selected.description || 'No description provided.'}</p>{selected.requirements && <><h3 className="mt-6 text-lg font-semibold text-gray-900">Requirements</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{selected.requirements}</p></>}{(selected.salaryMin != null || selected.salaryMax != null) && <><h3 className="mt-6 text-lg font-semibold text-gray-900">Pay range</h3><p className="mt-2 text-sm text-gray-700">{selected.salaryCurrency || ''} {[selected.salaryMin, selected.salaryMax].filter(value => value != null).map(value => value!.toLocaleString()).join(' - ')}</p></>}{!!selected.requiredSkills?.length && <><h3 className="mt-6 font-semibold text-gray-900">Skills</h3><p className="mt-2 text-sm text-gray-700">{selected.requiredSkills.join(', ')}</p></>}</> : <p className="py-12 text-center text-sm text-slate-500">Select a job to see its details.</p>}
        </section>
      </div>
    </main>
  )
}
