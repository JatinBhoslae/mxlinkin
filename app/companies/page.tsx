'use client'

export const dynamic = 'force-dynamic'

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import Link from 'next/link'
import { Building2, MapPin, Plus, Search, Users } from 'lucide-react'
import { companyDirectory, toCompanySummary, type CompanyApiRecord, type CompanySummary } from '@/lib/company-directory'
import { useSession } from 'next-auth/react'

interface CompanyListApiResponse {
  companies: CompanyApiRecord[]
  total: number
}

const industries = ['Technology', 'Finance', 'Healthcare', 'Education', 'Manufacturing']
const sizes = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001-10000', '10001+']
const locations = ['San Francisco, CA', 'New York, NY', 'Austin, TX', 'Remote', 'London, UK']

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanySummary[]>(companyDirectory)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [selectedIndustry, setSelectedIndustry] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('')
  const [following, setFollowing] = useState<string[]>([])
  const [followPending, setFollowPending] = useState<string[]>([])
  const { data: session, status: sessionStatus } = useSession()
  const currentUserId = session?.user?.id

  useEffect(() => {
    const controller = new AbortController()

    const loadCompanies = async () => {
      try {
        const records: CompanyApiRecord[] = []
        let total = 0
        const pageSize = 100

        do {
          const response = await fetch(
            `/api/companies?limit=${pageSize}&offset=${records.length}`,
            { signal: controller.signal }
          )
          if (!response.ok) {
            throw new Error(`Company request failed with status ${response.status}`)
          }

          const data = await response.json() as CompanyListApiResponse
          records.push(...data.companies)
          total = data.total
          if (data.companies.length === 0) break
        } while (records.length < total)

        const apiCompanies = records.map(toCompanySummary)
        const apiCompanyIds = new Set(apiCompanies.map((company) => company.id))
        setCompanies([
          ...apiCompanies,
          ...companyDirectory.filter((company) => !apiCompanyIds.has(company.id))
        ])
        setLoadError('')
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Failed to load companies:', error)
        setLoadError('Unable to load the latest companies. Showing available companies instead.')
      }
    }

    void loadCompanies()
    return () => controller.abort()
  }, [])

  // Load the companies the current user follows from the server
  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !currentUserId) return

    const controller = new AbortController()
    const loadFollowing = async () => {
      try {
        const records: CompanyApiRecord[] = []
        let total = 0
        const pageSize = 100

        do {
          const response = await fetch(
            `/api/companies?limit=${pageSize}&offset=${records.length}`,
            { signal: controller.signal }
          )
          if (!response.ok) break

          const data = await response.json() as CompanyListApiResponse
          records.push(...data.companies)
          total = data.total
          if (data.companies.length === 0) break
        } while (records.length < total)

        if (!controller.signal.aborted) {
          setFollowing(records.filter((c) => c.isFollowing).map((c) => c.id))
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Failed to load followed companies:', error)
        }
      }
    }

    void loadFollowing()
    return () => controller.abort()
  }, [sessionStatus, currentUserId])

  const handleToggleFollow = async (companyId: string) => {
    if (!currentUserId) return
    const isCurrentlyFollowing = following.includes(companyId)

    // Optimistic update
    setFollowing((current) => (
      isCurrentlyFollowing
        ? current.filter((id) => id !== companyId)
        : [...current, companyId]
    ))
    setFollowPending((current) => [...current, companyId])

    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}/follow`, {
        method: isCurrentlyFollowing ? 'DELETE' : 'POST'
      })

      if (!response.ok) {
        // Revert on failure
        setFollowing((current) => (
          isCurrentlyFollowing
            ? [...current, companyId]
            : current.filter((id) => id !== companyId)
        ))
      }
    } catch (error) {
      console.error('Error updating company follow:', error)
      setFollowing((current) => (
        isCurrentlyFollowing
          ? [...current, companyId]
          : current.filter((id) => id !== companyId)
      ))
    } finally {
      setFollowPending((current) => current.filter((id) => id !== companyId))
    }
  }

  const filtered = useMemo(() => {
    return companies.filter((company) => {
      const searchText = `${company.name} ${company.tagline} ${company.description} ${company.industry} ${company.location}`.toLowerCase()
      if (query && !searchText.includes(query.toLowerCase())) {
        return false
      }
      if (selectedIndustry && company.industry !== selectedIndustry) {
        return false
      }
      if (selectedSize && !company.size.replaceAll(',', '').startsWith(selectedSize)) {
        return false
      }
      if (selectedLocation && company.location !== selectedLocation) {
        return false
      }
      return true
    })
  }, [companies, query, selectedIndustry, selectedSize, selectedLocation])

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
      <Header />

      <main className="platform-shell w-full flex-1 py-6 sm:py-8">
        <div className="mx-auto max-w-[1128px]">
          <div className="mb-5">
            <p className="mb-1 text-sm font-medium text-slate-500">Discover</p>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Companies</h1>
              <Link
                href="/companies/create"
                className="inline-flex items-center gap-2 rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Create a company page
              </Link>
            </div>
          </div>

          {loadError && (
            <p role="status" className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {loadError}
            </p>
          )}

          <section aria-label="Search companies" className="mb-5 rounded-lg border border-[#d9d9d9] bg-white p-4 sm:p-5">
            <label htmlFor="company-search" className="mb-3 block text-sm font-semibold text-slate-800">
              Find a company to follow
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-600" />
              <input
                id="company-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by company name, keyword, or industry"
                className="platform-input w-full rounded-md py-3 pl-11 pr-4 text-sm placeholder:text-slate-500"
              />
            </div>
          </section>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside aria-label="Company filters" className="rounded-lg border border-[#d9d9d9] bg-white p-4">
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="font-semibold text-slate-900">Filters</h2>
                {(selectedIndustry || selectedSize || selectedLocation) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIndustry('')
                      setSelectedSize('')
                      setSelectedLocation('')
                    }}
                    className="text-sm font-semibold text-[#0a66c2] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              <label htmlFor="industry-filter" className="mb-1.5 block text-sm font-medium text-slate-700">Industry</label>
              <select
                id="industry-filter"
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="platform-input mb-4 w-full rounded-md px-3 py-2.5 text-sm"
              >
                <option value="">All industries</option>
                {industries.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
              </select>

              <label htmlFor="size-filter" className="mb-1.5 block text-sm font-medium text-slate-700">Company size</label>
              <select
                id="size-filter"
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="platform-input mb-4 w-full rounded-md px-3 py-2.5 text-sm"
              >
                <option value="">Any size</option>
                {sizes.map((size) => <option key={size} value={size}>{size} employees</option>)}
              </select>

              <label htmlFor="location-filter" className="mb-1.5 block text-sm font-medium text-slate-700">Location</label>
              <select
                id="location-filter"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="platform-input w-full rounded-md px-3 py-2.5 text-sm"
              >
                <option value="">All locations</option>
                {locations.map((location) => <option key={location} value={location}>{location}</option>)}
              </select>
            </aside>

            <section aria-label="Company results">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-slate-700">{filtered.length} companies</h2>
                <span className="text-sm text-slate-500">Recommended</span>
              </div>
              <div className="overflow-hidden rounded-lg border border-[#d9d9d9] bg-white">
                {filtered.map((company, index) => {
                  const isFollowing = following.includes(company.id)
                  const isPending = followPending.includes(company.id)
                  return (
                    <article
                      key={company.id}
                      className={`flex items-start gap-4 p-4 sm:p-5 ${index > 0 ? 'border-t border-slate-200' : ''}`}
                    >
                      <Link
                        href={`/companies/${company.id}`}
                        aria-label={`${company.name} company page`}
                        className="flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50 text-[#0a66c2] transition-colors hover:bg-blue-50"
                      >
                        {company.logo ? (
                          <img src={company.logo} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Building2 aria-hidden="true" className="h-8 w-8" />
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link href={`/companies/${company.id}`} className="font-semibold text-[#0a66c2] hover:underline">
                          {company.name}
                        </Link>
                        <p className="mt-1 text-sm text-slate-700">{company.tagline}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span>{company.industry}</span>
                          <span className="hidden text-slate-400 sm:inline" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1"><MapPin aria-hidden="true" className="h-3.5 w-3.5" />{company.location}</span>
                          <span className="hidden text-slate-400 sm:inline" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1"><Users aria-hidden="true" className="h-3.5 w-3.5" />{company.size}</span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600">
                          {company.followerCount.toLocaleString()} followers · {company.jobCount} open jobs
                        </p>
                        <button
                          type="button"
                          aria-pressed={isFollowing}
                          disabled={isPending}
                          onClick={() => handleToggleFollow(company.id)}
                          className={`mt-3 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                            isFollowing
                              ? 'border-slate-500 text-slate-600 hover:border-slate-700 hover:bg-slate-50'
                              : 'border-[#0a66c2] text-[#0a66c2] hover:bg-blue-50'
                          }`}
                        >
                          {isPending ? 'Following...' : isFollowing ? 'Following' : '+ Follow'}
                        </button>
                      </div>
                    </article>
                  )
                })}

                {filtered.length === 0 && (
                  <div className="px-6 py-12 text-center">
                    <Building2 aria-hidden="true" className="mx-auto mb-3 h-9 w-9 text-slate-400" />
                    <h3 className="font-semibold text-slate-900">No companies found</h3>
                    <p className="mt-1 text-sm text-slate-600">Try changing your search or filters.</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer variant="compact" className="border-t border-[#ece7dd] bg-[#f4f2ee] pt-2 pb-4" />
    </div>
  )
}
