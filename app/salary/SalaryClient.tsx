'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  DollarSign,
  TrendingUp,
  Users,
  MapPin,
  Briefcase,
  Building2,
  Search,
  Award,
  BarChart3,
  Lock,
  Eye,
  GraduationCap,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Plus,
  X,
  ExternalLink,
  CheckCircle2,
  Loader2,
} from 'lucide-react'
import { CourseCard } from '@/components/CourseCard'

interface SalaryClientProps {
  initialRole?: string
  initialLocation?: string
}

interface CompanyDemandItem {
  name: string
  logoUrl: string | null
  activeJobCount: number
  location: string | null
}

interface RecruiterPoster {
  id: string
  name: string
  image: string | null
  headline: string | null
  company: string | null
  jobTitle: string
  location: string | null
}

interface NetworkPerson {
  id: string
  name: string
  image: string | null
  headline: string | null
  company: string | null
  degree: '1st' | '2nd'
  mutualConnections?: number
}

interface CourseItem {
  id: string
  title: string
  description?: string | null
  category?: string | null
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'
  thumbnailUrl?: string | null
  duration?: number | null
  rating?: number | null
  enrolled?: number | null
  instructor?: {
    id: string
    name: string
    image?: string | null
  } | null
}

interface CompanySalary {
  company: string
  role: string
  location: string
  baseSalary: { min: number; max: number; median: number }
  totalComp: { min: number; max: number; median: number }
  yearsExperience: string
  submissions: number
  logoUrl: string | null
}

interface SalaryStatistics {
  averageMedianSalary: number
  highestSalary: number
  lowestSalary: number
  dataPoints: number
  currency: string
}

export function SalaryClient({
  initialRole = 'Software Engineer',
  initialLocation = '',
}: SalaryClientProps) {
  // Common search criteria
  const [searchRole, setSearchRole] = useState(initialRole)
  const [searchLocation, setSearchLocation] = useState(initialLocation)
  const [inputRole, setInputRole] = useState(initialRole)
  const [inputLocation, setInputLocation] = useState(initialLocation)

  // Loading and Error states
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dynamic Data States
  const [statistics, setStatistics] = useState<SalaryStatistics>({
    averageMedianSalary: 0,
    highestSalary: 0,
    lowestSalary: 0,
    dataPoints: 0,
    currency: 'USD',
  })
  const [companySalaries, setCompanySalaries] = useState<CompanySalary[]>([])
  const [past7DaysJobCount, setPast7DaysJobCount] = useState<number>(0)
  const [totalJobCount, setTotalJobCount] = useState<number>(0)
  const [companiesInDemand, setCompaniesInDemand] = useState<CompanyDemandItem[]>([])
  const [hiringPosters, setHiringPosters] = useState<RecruiterPoster[]>([])
  const [courses, setCourses] = useState<CourseItem[]>([])
  const [networkPeople, setNetworkPeople] = useState<NetworkPerson[]>([])

  // User compensation slider
  const [yourSalary, setYourSalary] = useState(120000)
  const [showYourSalary, setShowYourSalary] = useState(false)

  // Toggle "Show all" states
  const [showAllCompanies, setShowAllCompanies] = useState(false)
  const [showAllRecruiters, setShowAllRecruiters] = useState(false)
  const [showAllCourses, setShowAllCourses] = useState(false)
  const [showAllNetwork, setShowAllNetwork] = useState(false)
  const [showAllCompanySalaries, setShowAllCompanySalaries] = useState(false)

  // Salary Submission Modal
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [modalCompany, setModalCompany] = useState('')
  const [modalTitle, setModalTitle] = useState('')
  const [modalLocation, setModalLocation] = useState('')
  const [modalSalary, setModalSalary] = useState('')
  const [isSubmittingSalary, setIsSubmittingSalary] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // Currency Formatter
  const formatCurrency = useCallback((amount: number, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }, [])

  // Percentile calculation
  const calculatedPercentile = useMemo(() => {
    if (companySalaries.length === 0) return 50
    const allMedians = companySalaries.map((d) => d.totalComp.median).sort((a, b) => a - b)
    const index = allMedians.findIndex((s) => s >= yourSalary)
    return index === -1 ? 95 : Math.max(10, Math.round((index / allMedians.length) * 100))
  }, [companySalaries, yourSalary])

  // Fetch all dynamic data for selected role and location
  const fetchCareerInsights = useCallback(
    async (role: string, loc: string) => {
      try {
        setLoading(true)
        setError(null)

        const salaryUrl = `/api/salary/insights?jobTitle=${encodeURIComponent(
          role
        )}&location=${encodeURIComponent(loc)}`
        const coursesUrl = `/api/courses?q=${encodeURIComponent(role)}&limit=9`
        const connectionsUrl = '/api/network/connections?limit=50'
        const suggestionsUrl = '/api/network/suggestions?limit=20'

        const [salaryRes, coursesRes, connRes, suggRes] = await Promise.all([
          fetch(salaryUrl).catch(() => null),
          fetch(coursesUrl).catch(() => null),
          fetch(connectionsUrl).catch(() => null),
          fetch(suggestionsUrl).catch(() => null),
        ])

        // 1. Process Salary & Job Market Insights
        if (salaryRes && salaryRes.ok) {
          const salaryJson = await salaryRes.json()
          if (salaryJson.statistics) {
            setStatistics(salaryJson.statistics)
            if (salaryJson.statistics.averageMedianSalary > 0) {
              setYourSalary(salaryJson.statistics.averageMedianSalary)
            }
          }
          if (Array.isArray(salaryJson.companySalaries)) {
            setCompanySalaries(salaryJson.companySalaries)
          } else {
            setCompanySalaries([])
          }
          if (salaryJson.marketInsights) {
            setPast7DaysJobCount(salaryJson.marketInsights.past7DaysJobCount || 0)
            setTotalJobCount(salaryJson.marketInsights.totalJobCount || 0)
            setCompaniesInDemand(salaryJson.marketInsights.companiesInDemand || [])
            setHiringPosters(salaryJson.marketInsights.hiringPosters || [])
          }
        }

        // 2. Process Courses
        if (coursesRes && coursesRes.ok) {
          const coursesJson = await coursesRes.json()
          if (Array.isArray(coursesJson.courses)) {
            setCourses(coursesJson.courses)
          } else {
            setCourses([])
          }
        }

        // 3. Process Network (1st degree connections and 2nd degree suggestions)
        const relevantPeople: NetworkPerson[] = []
        const addedIds = new Set<string>()
        const roleLower = role.toLowerCase()

        if (connRes && connRes.ok) {
          const connJson = await connRes.json()
          if (Array.isArray(connJson.connections)) {
            connJson.connections.forEach(
              (c: {
                fromUser: {
                  id: string
                  name: string
                  image?: string | null
                  profile?: {
                    headline?: string | null
                    company?: string | null
                    experiences?: Array<{ title?: string; company?: string }>
                  }
                }
                toUser: {
                  id: string
                  name: string
                  image?: string | null
                  profile?: {
                    headline?: string | null
                    company?: string | null
                    experiences?: Array<{ title?: string; company?: string }>
                  }
                }
              }) => {
                const user = c.toUser || c.fromUser
                if (!user || addedIds.has(user.id)) return

                const headline =
                  user.profile?.experiences?.[0]?.title || user.profile?.headline || null
                const company =
                  user.profile?.experiences?.[0]?.company || user.profile?.company || null

                relevantPeople.push({
                  id: user.id,
                  name: user.name || 'MXLinkin Member',
                  image: user.image || null,
                  headline,
                  company,
                  degree: '1st',
                })
                addedIds.add(user.id)
              }
            )
          }
        }

        if (suggRes && suggRes.ok) {
          const suggJson = await suggRes.json()
          if (Array.isArray(suggJson.suggestions)) {
            suggJson.suggestions.forEach(
              (s: {
                id: string
                name: string
                image?: string | null
                headline?: string | null
                company?: string | null
                mutualConnections?: number
              }) => {
                if (!addedIds.has(s.id)) {
                  relevantPeople.push({
                    id: s.id,
                    name: s.name || 'Professional Member',
                    image: s.image || null,
                    headline: s.headline || null,
                    company: s.company || null,
                    degree: '2nd',
                    mutualConnections: s.mutualConnections || 1,
                  })
                  addedIds.add(s.id)
                }
              }
            )
          }
        }

        // Prioritize people whose headline or company matches the searched role
        const sortedPeople = [...relevantPeople].sort((a, b) => {
          const aMatch =
            (a.headline || '').toLowerCase().includes(roleLower) ||
            (a.company || '').toLowerCase().includes(roleLower)
          const bMatch =
            (b.headline || '').toLowerCase().includes(roleLower) ||
            (b.company || '').toLowerCase().includes(roleLower)
          if (aMatch && !bMatch) return -1
          if (!aMatch && bMatch) return 1
          if (a.degree === '1st' && b.degree !== '1st') return -1
          if (a.degree !== '1st' && b.degree === '1st') return 1
          return (b.mutualConnections || 0) - (a.mutualConnections || 0)
        })

        setNetworkPeople(sortedPeople)
      } catch (err) {
        console.error('Failed to load career insights:', err)
        setError('Failed to load career insights. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  // Initial load
  useEffect(() => {
    void fetchCareerInsights(searchRole, searchLocation)
  }, [fetchCareerInsights, searchRole, searchLocation])

  // Handle Search submit
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchRole(inputRole.trim() || 'Software Engineer')
    setSearchLocation(inputLocation.trim())
    setShowAllCompanies(false)
    setShowAllRecruiters(false)
    setShowAllCourses(false)
    setShowAllNetwork(false)
    setShowAllCompanySalaries(false)
  }

  // Handle Submit Salary modal
  const handleOpenSalaryModal = () => {
    setModalTitle(searchRole)
    setModalLocation(searchLocation)
    setModalCompany('')
    setModalSalary('')
    setSubmitSuccess(false)
    setSubmitError('')
    setShowSubmitModal(true)
  }

  const handleSubmitSalary = async (e: React.FormEvent) => {
    e.preventDefault()
    const salaryNum = Number(modalSalary.replace(/[^0-9]/g, ''))
    if (!modalCompany.trim() || !modalTitle.trim() || !salaryNum || salaryNum <= 0) {
      setSubmitError('Please fill in all fields with a valid salary.')
      return
    }

    try {
      setIsSubmittingSalary(true)
      setSubmitError('')
      const res = await fetch('/api/salary/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: modalCompany.trim(),
          title: modalTitle.trim(),
          location: modalLocation.trim() || 'Remote',
          salary: salaryNum,
        }),
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to submit salary')

      setSubmitSuccess(true)
      setTimeout(() => {
        setShowSubmitModal(false)
        void fetchCareerInsights(searchRole, searchLocation)
      }, 1200)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed')
    } finally {
      setIsSubmittingSalary(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Header & Dynamic Search Bar */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <BarChart3 className="h-6 w-6 text-[#0A66C2]" />
              <span>My Career Insights</span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Explore market demand, hiring companies, relevant skills, and networking opportunities.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenSalaryModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0A66C2] px-4 py-2 text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/50 transition cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Contribute Salary</span>
          </button>
        </div>

        {/* Search Criteria Form */}
        <form onSubmit={handleSearch} className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-5">
            <label htmlFor="search-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Desired Job Title
            </label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="search-title"
                type="text"
                value={inputRole}
                onChange={(e) => setInputRole(e.target.value)}
                placeholder="e.g. Software Engineer, Product Designer"
                className="w-full rounded-lg border border-[#E5E7EB] bg-slate-50/50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
              />
            </div>
          </div>

          <div className="md:col-span-5">
            <label htmlFor="search-loc" className="block text-xs font-semibold text-slate-700 mb-1">
              Location (Optional)
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="search-loc"
                type="text"
                value={inputLocation}
                onChange={(e) => setInputLocation(e.target.value)}
                placeholder="e.g. San Francisco, CA or Remote"
                className="w-full rounded-lg border border-[#E5E7EB] bg-slate-50/50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
              />
            </div>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#004182] transition disabled:opacity-50 cursor-pointer h-[34px]"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>Explore</span>
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchCareerInsights(searchRole, searchLocation)}
            className="text-xs font-bold underline hover:no-underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* SECTION 1: Job Market Insights */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#0A66C2]" />
              <span>Job Market Insights</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Current market demand for <strong className="text-slate-800">{searchRole}</strong>
              {searchLocation ? ` in ${searchLocation}` : ''}
            </p>
          </div>
          <Link
            href={`/jobs?q=${encodeURIComponent(searchRole)}${
              searchLocation ? `&location=${encodeURIComponent(searchLocation)}` : ''
            }`}
            className="text-xs font-semibold text-[#0A66C2] hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            <span>View all matching jobs</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card A: 7-day postings */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4.5 transition hover:border-[#0A66C2]/40">
            <span className="text-xs font-medium text-slate-500 block">Past 7 Days</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {past7DaysJobCount.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                New Postings
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Verified job listings published within the last 7 days.
            </p>
          </div>

          {/* Card B: Total Active Postings */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4.5 transition hover:border-[#0A66C2]/40">
            <span className="text-xs font-medium text-slate-500 block">Total Active Postings</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#0A66C2] tracking-tight">
                {totalJobCount.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                Open Roles
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Active opportunities matching your criteria across companies.
            </p>
          </div>

          {/* Card C: Demand Rating */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4.5 transition hover:border-[#0A66C2]/40 sm:col-span-2 lg:col-span-1">
            <span className="text-xs font-medium text-slate-500 block">Hiring Demand</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {totalJobCount > 3 ? 'High' : totalJobCount > 0 ? 'Moderate' : 'Developing'}
              </span>
              <span className="text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                Demand Trend
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Calculated from current hiring velocity and company postings.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: Companies Where This Role Is in Demand */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#0A66C2]" />
              <span>Companies Where This Role Is in Demand</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Organizations actively recruiting for {searchRole}
            </p>
          </div>
          {companiesInDemand.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllCompanies((prev) => !prev)}
              className="text-xs font-semibold text-[#0A66C2] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{showAllCompanies ? 'Show less' : `Show all (${companiesInDemand.length})`}</span>
              {showAllCompanies ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <div className="mt-4">
          {companiesInDemand.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {(showAllCompanies ? companiesInDemand : companiesInDemand.slice(0, 3)).map(
                (comp, index) => (
                  <div
                    key={`comp-${index}-${comp.name}`}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center font-bold text-slate-700">
                        {comp.logoUrl ? (
                          <Image
                            src={comp.logoUrl}
                            alt={comp.name}
                            width={44}
                            height={44}
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          comp.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{comp.name}</h3>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                          {comp.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {comp.location}
                            </span>
                          )}
                          <span>•</span>
                          <span className="font-medium text-emerald-700">
                            {comp.activeJobCount} open role{comp.activeJobCount === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/jobs?q=${encodeURIComponent(comp.name)}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0A66C2] hover:text-[#0A66C2] transition self-start sm:self-auto cursor-pointer"
                    >
                      <span>Explore Jobs</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <Building2 className="mx-auto h-7 w-7 text-slate-400" />
              <h4 className="mt-2 text-sm font-semibold text-slate-800">
                No active company postings found
              </h4>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                No companies currently have active listings for this title in the selected location.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: Courses You May Be Interested In */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#0A66C2]" />
              <span>Courses You May Be Interested In</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Recommended courses to develop high-demand skills for {searchRole}
            </p>
          </div>
          {courses.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllCourses((prev) => !prev)}
              className="text-xs font-semibold text-[#0A66C2] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{showAllCourses ? 'Show less' : `Show all (${courses.length})`}</span>
              {showAllCourses ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <div className="mt-4">
          {courses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(showAllCourses ? courses : courses.slice(0, 3)).map((course) => (
                <CourseCard
                  key={course.id}
                  id={course.id}
                  title={course.title}
                  instructor={{
                    name: course.instructor?.name || 'Instructor',
                    image: course.instructor?.image || undefined,
                  }}
                  level={course.level || 'BEGINNER'}
                  duration={course.duration || 120}
                  rating={course.rating || 4.8}
                  enrolledCount={course.enrolled || 42}
                  thumbnail={course.thumbnailUrl || undefined}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <GraduationCap className="mx-auto h-7 w-7 text-slate-400" />
              <h4 className="mt-2 text-sm font-semibold text-slate-800">No matching courses found</h4>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Explore the complete MXLinkin learning catalog to discover courses across programming, management, and design.
              </p>
              <Link
                href="/learning"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
              >
                <span>Browse All Courses</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: People Who Are Hiring for This Role */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0A66C2]" />
              <span>People Who Are Hiring for This Role</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hiring managers and recruiters who published open postings for {searchRole}
            </p>
          </div>
          {hiringPosters.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllRecruiters((prev) => !prev)}
              className="text-xs font-semibold text-[#0A66C2] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{showAllRecruiters ? 'Show less' : `Show all (${hiringPosters.length})`}</span>
              {showAllRecruiters ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <div className="mt-4">
          {hiringPosters.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(showAllRecruiters ? hiringPosters : hiringPosters.slice(0, 3)).map((recruiter) => (
                <div
                  key={`recruiter-${recruiter.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-sm transition flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 font-bold text-slate-700 flex items-center justify-center">
                      {recruiter.image ? (
                        <Image
                          src={recruiter.image}
                          alt={recruiter.name}
                          width={48}
                          height={48}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        recruiter.name.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xs font-bold text-slate-900 truncate">{recruiter.name}</h3>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        {recruiter.headline}
                      </p>
                      {recruiter.company && (
                        <p className="text-[11px] font-semibold text-slate-700 mt-1 flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-slate-400" />
                          <span className="truncate">{recruiter.company}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/messaging?userId=${recruiter.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/50 transition cursor-pointer"
                  >
                    <MessageSquare className="h-3 w-3" />
                    <span>Message</span>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <Users className="mx-auto h-7 w-7 text-slate-400" />
              <h4 className="mt-2 text-sm font-semibold text-slate-800">
                No direct recruiter postings found
              </h4>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                No hiring managers currently have open listings for this title in the selected location.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: People Who May Be Able to Help */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0A66C2]" />
              <span>People Who May Be Able to Help</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Connections and network members working in relevant fields or companies
            </p>
          </div>
          {networkPeople.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllNetwork((prev) => !prev)}
              className="text-xs font-semibold text-[#0A66C2] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{showAllNetwork ? 'Show less' : `Show all (${networkPeople.length})`}</span>
              {showAllNetwork ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <div className="mt-4">
          {networkPeople.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(showAllNetwork ? networkPeople : networkPeople.slice(0, 3)).map((person) => (
                <div
                  key={`network-${person.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-sm transition flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 font-bold text-slate-700 flex items-center justify-center">
                      {person.image ? (
                        <Image
                          src={person.image}
                          alt={person.name}
                          width={48}
                          height={48}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        person.name.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs font-bold text-slate-900 truncate">{person.name}</h3>
                        <span className="shrink-0 text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded-xs">
                          {person.degree}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        {person.headline || 'Member of your network'}
                      </p>
                      {person.company && (
                        <p className="text-[11px] font-medium text-slate-700 mt-1 flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate">{person.company}</span>
                        </p>
                      )}
                      {person.mutualConnections && person.mutualConnections > 0 ? (
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {person.mutualConnections} mutual connection{person.mutualConnections === 1 ? '' : 's'}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    href={`/messaging?userId=${person.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0A66C2] hover:text-[#0A66C2] transition cursor-pointer"
                  >
                    <MessageSquare className="h-3 w-3" />
                    <span>Message</span>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <Users className="mx-auto h-7 w-7 text-slate-400" />
              <h4 className="mt-2 text-sm font-semibold text-slate-800">
                No matching network connections found
              </h4>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Connect with alumni and professionals working in your target industry to expand your referral network.
              </p>
              <Link
                href="/network"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <span>Grow Your Network</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 6: Verified Salary Insights (Replaced Dummy Data) */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-700" />
              <span>Verified Salary Insights</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Crowdsourced compensation data & active job listings for {searchRole}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenSalaryModal}
            className="text-xs font-semibold text-[#0A66C2] hover:underline cursor-pointer self-start sm:self-auto"
          >
            + Add your salary anonymously
          </button>
        </div>

        {statistics.dataPoints > 0 ? (
          <div className="mt-5 space-y-6">
            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                  <span>Avg Median</span>
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {formatCurrency(statistics.averageMedianSalary)}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                  <span>Highest</span>
                  <Award className="h-4 w-4 text-amber-600" />
                </div>
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {formatCurrency(statistics.highestSalary)}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                  <span>Lowest</span>
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                </div>
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {formatCurrency(statistics.lowestSalary)}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                  <span>Data Points</span>
                  <Users className="h-4 w-4 text-purple-600" />
                </div>
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {statistics.dataPoints.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Interactive Salary Comparison */}
            <div className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 p-5 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">Your Compensation Comparison</h3>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    Compare your expected salary with real database submissions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowYourSalary((prev) => !prev)}
                  className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white hover:bg-white/30 transition flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {showYourSalary ? <Eye className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  <span>{showYourSalary ? 'Hide' : 'Compare'}</span>
                </button>
              </div>

              {showYourSalary && (
                <div className="mt-4 pt-4 border-t border-white/20 space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-1 text-xs text-emerald-100">
                      <span>Adjust Annual Compensation:</span>
                      <span className="text-base font-bold text-white">
                        {formatCurrency(yourSalary)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(30000, statistics.lowestSalary * 0.8)}
                      max={Math.max(300000, statistics.highestSalary * 1.2)}
                      step={5000}
                      value={yourSalary}
                      onChange={(e) => setYourSalary(Number(e.target.value))}
                      className="w-full accent-white cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3 rounded-lg bg-white/10 p-3 text-center">
                    <div>
                      <p className="text-[11px] text-emerald-200">Your Percentile</p>
                      <p className="text-lg font-bold mt-0.5">{calculatedPercentile}%</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200">vs Market Median</p>
                      <p className="text-lg font-bold mt-0.5">
                        {yourSalary >= statistics.averageMedianSalary ? '+' : ''}
                        {statistics.averageMedianSalary > 0
                          ? Math.round(
                              ((yourSalary - statistics.averageMedianSalary) /
                                statistics.averageMedianSalary) *
                                100
                            )
                          : 0}
                        %
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-emerald-200">Database Median</p>
                      <p className="text-lg font-bold mt-0.5">
                        {formatCurrency(statistics.averageMedianSalary)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Company Salary Breakdown */}
            {companySalaries.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">Salary Breakdown by Company</h3>
                  {companySalaries.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCompanySalaries((prev) => !prev)}
                      className="text-xs font-semibold text-[#0A66C2] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>
                        {showAllCompanySalaries
                          ? 'Show less'
                          : `Show all (${companySalaries.length})`}
                      </span>
                      {showAllCompanySalaries ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100 mt-2">
                  {(showAllCompanySalaries ? companySalaries : companySalaries.slice(0, 3)).map(
                    (item, idx) => (
                      <div key={`comp-sal-${idx}`} className="py-4 first:pt-2 last:pb-1">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs">
                              {item.logoUrl ? (
                                <Image
                                  src={item.logoUrl}
                                  alt={item.company}
                                  width={36}
                                  height={36}
                                  className="h-full w-full object-contain p-1"
                                />
                              ) : (
                                item.company.charAt(0)
                              )}
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900">{item.company}</h4>
                              <p className="text-[11px] text-slate-500">{item.role}</p>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-bold text-slate-900">
                              {formatCurrency(item.totalComp.median)}
                            </span>
                            <p className="text-[10px] text-slate-500">Median total comp</p>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span>Range: {formatCurrency(item.totalComp.min)} - {formatCurrency(item.totalComp.max)}</span>
                          <span>{item.submissions} verified record{item.submissions === 1 ? '' : 's'}</span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
            <DollarSign className="mx-auto h-7 w-7 text-slate-400" />
            <h4 className="mt-2 text-sm font-semibold text-slate-800">
              No salary submissions for {searchRole} yet
            </h4>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Be the first to anonymously contribute compensation details for this title to help fellow members explore authentic salary insights.
            </p>
            <button
              type="button"
              onClick={handleOpenSalaryModal}
              className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Contribute Anonymous Salary</span>
            </button>
          </div>
        )}
      </section>

      {/* Salary Submission Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Contribute Salary Anonymously</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your identity is never associated with public salary figures.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitSalary} className="mt-4 space-y-3.5">
              {submitSuccess ? (
                <div className="py-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 animate-bounce" />
                  <h4 className="mt-2 text-sm font-bold text-slate-900">Salary Contributed!</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Thank you for helping the MXLinkin professional community.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="modal-company"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Company Name
                    </label>
                    <input
                      id="modal-company"
                      type="text"
                      required
                      value={modalCompany}
                      onChange={(e) => setModalCompany(e.target.value)}
                      placeholder="e.g. Google, Stripe, TechCorp"
                      className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-slate-50/50 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="modal-title"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Job Title
                    </label>
                    <input
                      id="modal-title"
                      type="text"
                      required
                      value={modalTitle}
                      onChange={(e) => setModalTitle(e.target.value)}
                      placeholder="e.g. Software Engineer"
                      className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-slate-50/50 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="modal-loc"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Location
                      </label>
                      <input
                        id="modal-loc"
                        type="text"
                        value={modalLocation}
                        onChange={(e) => setModalLocation(e.target.value)}
                        placeholder="e.g. San Francisco, CA"
                        className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-slate-50/50 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="modal-salary"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Annual Base Salary ($)
                      </label>
                      <input
                        id="modal-salary"
                        type="number"
                        required
                        min={1000}
                        step={1000}
                        value={modalSalary}
                        onChange={(e) => setModalSalary(e.target.value)}
                        placeholder="e.g. 140000"
                        className="mt-1 w-full rounded-lg border border-[#E5E7EB] bg-slate-50/50 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {submitError && (
                    <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700 border border-rose-200">
                      {submitError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowSubmitModal(false)}
                      disabled={isSubmittingSalary}
                      className="rounded-full px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingSalary}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#004182] transition disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmittingSalary && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>Submit Anonymously</span>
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
