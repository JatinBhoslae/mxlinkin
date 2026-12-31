'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Modal } from '@/components/ui/Modal'
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  MoreHorizontal,
  UserMinus,
  Check,
  X,
  Users,
  Loader2,
  ExternalLink,
  Building2,
  MapPin,
  Plus,
} from 'lucide-react'

interface ConnectionUser {
  id: string
  name?: string | null
  image?: string | null
  email?: string | null
  profile?: {
    headline?: string | null
    company?: string | null
    location?: string | null
    openToWork?: boolean | null
    experiences?: Array<{
      title?: string | null
      company?: string | null
    }> | null
  } | null
}

interface ConnectionApiResponse {
  id: string
  fromUserId: string
  toUserId: string
  status: string
  acceptedAt?: string | null
  createdAt: string
  fromUser?: ConnectionUser | null
  toUser?: ConnectionUser | null
}

interface DisplayConnection {
  id: string
  userId: string
  name: string
  email: string
  headline: string
  company: string
  location: string
  avatar: string
  openToWork: boolean
  connectedDate: string
}

interface CompanyItem {
  id?: string
  name: string
  logoUrl?: string | null
  industry?: string | null
  count: number
}

interface LocationItem {
  name: string
  count: number
}

type SortOption = 'recent' | 'name-asc' | 'name-desc' | 'company'

const SORT_OPTIONS: Array<{ id: SortOption; label: string }> = [
  { id: 'recent', label: 'Recently added' },
  { id: 'name-asc', label: 'First name (A-Z)' },
  { id: 'name-desc', label: 'First name (Z-A)' },
  { id: 'company', label: 'Company' },
]

function getInitials(name?: string | null): string {
  if (!name) return 'U'
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function formatConnectedDate(dateStr?: string | null): string {
  if (!dateStr) return 'recently'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return 'recently'
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function ConnectionsClient() {
  const router = useRouter()
  const { data: session } = useSession()

  const [connections, setConnections] = useState<DisplayConnection[]>([])
  const [totalCount, setTotalCount] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Filter states (committed active filters)
  const [selectedLocations, setSelectedLocations] = useState<string[]>([])
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([])
  const [sortBy, setSortBy] = useState<SortOption>('recent')

  // Temporary draft states inside dropdowns
  const [tempSelectedLocations, setTempSelectedLocations] = useState<string[]>([])
  const [tempSelectedCompanies, setTempSelectedCompanies] = useState<string[]>([])

  // Search queries inside the dropdowns
  const [locationSearch, setLocationSearch] = useState('')
  const [companySearch, setCompanySearch] = useState('')

  // Companies catalog loaded from database
  const [companiesCatalog, setCompaniesCatalog] = useState<Array<{
    id: string
    name: string
    logoUrl?: string | null
    industry?: string | null
  }>>([])

  // Dropdown open/close states
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false)
  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false)
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)

  // Remove connection modal state
  const [pendingRemoveConnection, setPendingRemoveConnection] = useState<{
    id: string
    name: string
  } | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  // References for click-outside detection
  const locationRef = useRef<HTMLDivElement>(null)
  const companyRef = useRef<HTMLDivElement>(null)
  const sortRef = useRef<HTMLDivElement>(null)
  const locationInputRef = useRef<HTMLInputElement>(null)
  const companyInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (locationRef.current && !locationRef.current.contains(target)) {
        setLocationDropdownOpen(false)
      }
      if (companyRef.current && !companyRef.current.contains(target)) {
        setCompanyDropdownOpen(false)
      }
      if (sortRef.current && !sortRef.current.contains(target)) {
        setSortDropdownOpen(false)
      }
      if (activeMenuId) {
        const isMenuClick = (e.target as HTMLElement).closest('[data-connection-menu]')
        if (!isMenuClick) {
          setActiveMenuId(null)
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [activeMenuId])

  // Fetch connections from real API
  const fetchConnections = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/network/connections?limit=100&page=1')
      if (!res.ok) {
        setConnections([])
        setTotalCount(0)
        return
      }

      const data = await res.json()
      const rawList: ConnectionApiResponse[] = data.connections || []
      const currentUserId = session?.user?.id

      const displayList: DisplayConnection[] = rawList.map((conn) => {
        const isFromMe = conn.fromUserId === currentUserId
        const otherUser = isFromMe ? conn.toUser : conn.fromUser

        const profile = otherUser?.profile
        const experience = profile?.experiences?.[0]
        const fallbackHeadline = experience?.title
          ? `${experience.title}${experience.company ? ` at ${experience.company}` : ''}`
          : ''

        return {
          id: conn.id,
          userId: otherUser?.id || '',
          name: otherUser?.name || 'MXLinkin Member',
          email: otherUser?.email || '',
          headline:
            profile?.headline ||
            fallbackHeadline ||
            (profile?.company ? `Professional at ${profile.company}` : 'MXLinkin member'),
          company: profile?.company || experience?.company || '',
          location: profile?.location || '',
          avatar: otherUser?.image || '',
          openToWork: Boolean(profile?.openToWork),
          connectedDate: conn.acceptedAt || conn.createdAt,
        }
      })

      setConnections(displayList)
      setTotalCount(
        typeof data.pagination?.total === 'number' ? data.pagination.total : displayList.length,
      )
    } catch (error) {
      console.error('Failed to fetch connections:', error)
      setConnections([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  // Fetch company catalog for logos & industry details
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await fetch('/api/companies?limit=50')
        if (!res.ok) return
        const data = await res.json()
        if (Array.isArray(data.companies)) {
          setCompaniesCatalog(data.companies)
        }
      } catch (err) {
        console.error('Failed to fetch company catalog:', err)
      }
    }

    void fetchCompanies()
  }, [])

  useEffect(() => {
    void fetchConnections()
  }, [fetchConnections])

  // Extract all available locations with connection counts
  const availableLocations = useMemo<LocationItem[]>(() => {
    const map = new Map<string, number>()

    connections.forEach((c) => {
      const loc = c.location?.trim()
      if (loc) {
        map.set(loc, (map.get(loc) || 0) + 1)
      }
    })

    // Include any manually selected locations so they appear as checked
    tempSelectedLocations.forEach((loc) => {
      if (!map.has(loc)) {
        map.set(loc, 0)
      }
    })

    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [connections, tempSelectedLocations])

  // Filtered location options based on dropdown search input
  const filteredLocationOptions = useMemo<LocationItem[]>(() => {
    const q = locationSearch.trim().toLowerCase()
    if (!q) return availableLocations
    return availableLocations.filter((loc) => loc.name.toLowerCase().includes(q))
  }, [availableLocations, locationSearch])

  const canAddCustomLocation = useMemo(() => {
    const q = locationSearch.trim()
    if (!q) return false
    return !availableLocations.some((loc) => loc.name.toLowerCase() === q.toLowerCase())
  }, [availableLocations, locationSearch])

  // Extract all available companies with logos, industry, and counts
  const availableCompanies = useMemo<CompanyItem[]>(() => {
    const map = new Map<string, { count: number; logoUrl?: string | null; industry?: string | null; id?: string }>()

    // 1. From connections
    connections.forEach((c) => {
      const comp = c.company?.trim()
      if (comp) {
        const existing = map.get(comp) || { count: 0 }
        map.set(comp, { ...existing, count: existing.count + 1 })
      }
    })

    // 2. From database company catalog
    companiesCatalog.forEach((cat) => {
      const name = cat.name.trim()
      const existing = map.get(name) || { count: 0 }
      map.set(name, {
        id: cat.id,
        count: existing.count,
        logoUrl: cat.logoUrl || existing.logoUrl,
        industry: cat.industry || existing.industry,
      })
    })

    // 3. Include any manually selected companies
    tempSelectedCompanies.forEach((comp) => {
      if (!map.has(comp)) {
        map.set(comp, { count: 0 })
      }
    })

    return Array.from(map.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [connections, companiesCatalog, tempSelectedCompanies])

  // Filtered company options based on dropdown search input
  const filteredCompanyOptions = useMemo<CompanyItem[]>(() => {
    const q = companySearch.trim().toLowerCase()
    if (!q) return availableCompanies
    return availableCompanies.filter(
      (comp) =>
        comp.name.toLowerCase().includes(q) ||
        (comp.industry && comp.industry.toLowerCase().includes(q)),
    )
  }, [availableCompanies, companySearch])

  const canAddCustomCompany = useMemo(() => {
    const q = companySearch.trim()
    if (!q) return false
    return !availableCompanies.some((comp) => comp.name.toLowerCase() === q.toLowerCase())
  }, [availableCompanies, companySearch])

  // Main Filter & Sort Logic
  const filteredConnections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return connections
      .filter((c) => {
        const matchesQuery =
          !query ||
          c.name.toLowerCase().includes(query) ||
          c.headline.toLowerCase().includes(query) ||
          c.company.toLowerCase().includes(query) ||
          c.location.toLowerCase().includes(query)

        const matchesLocation =
          selectedLocations.length === 0 ||
          selectedLocations.some(
            (loc) => c.location && c.location.toLowerCase().includes(loc.toLowerCase()),
          )

        const matchesCompany =
          selectedCompanies.length === 0 ||
          selectedCompanies.some(
            (comp) => c.company && c.company.toLowerCase().includes(comp.toLowerCase()),
          )

        return matchesQuery && matchesLocation && matchesCompany
      })
      .sort((a, b) => {
        if (sortBy === 'recent') {
          return new Date(b.connectedDate).getTime() - new Date(a.connectedDate).getTime()
        }
        if (sortBy === 'name-asc') {
          return a.name.localeCompare(b.name)
        }
        if (sortBy === 'name-desc') {
          return b.name.localeCompare(a.name)
        }
        if (sortBy === 'company') {
          return (a.company || '').localeCompare(b.company || '')
        }
        return 0
      })
  }, [connections, searchQuery, selectedLocations, selectedCompanies, sortBy])

  // Handlers for Location Filter
  const toggleLocation = (locName: string) => {
    setTempSelectedLocations((prev) =>
      prev.includes(locName) ? prev.filter((item) => item !== locName) : [...prev, locName],
    )
  }

  const handleAddCustomLocation = (customLoc: string) => {
    const trimmed = customLoc.trim()
    if (!trimmed) return
    if (!tempSelectedLocations.includes(trimmed)) {
      setTempSelectedLocations((prev) => [...prev, trimmed])
    }
    setLocationSearch('')
  }

  const handleResetLocations = () => {
    setTempSelectedLocations([])
    setSelectedLocations([])
  }

  const handleApplyLocations = () => {
    setSelectedLocations(tempSelectedLocations)
    setLocationDropdownOpen(false)
  }

  // Handlers for Company Filter
  const toggleCompany = (compName: string) => {
    setTempSelectedCompanies((prev) =>
      prev.includes(compName) ? prev.filter((item) => item !== compName) : [...prev, compName],
    )
  }

  const handleAddCustomCompany = (customComp: string) => {
    const trimmed = customComp.trim()
    if (!trimmed) return
    if (!tempSelectedCompanies.includes(trimmed)) {
      setTempSelectedCompanies((prev) => [...prev, trimmed])
    }
    setCompanySearch('')
  }

  const handleResetCompanies = () => {
    setTempSelectedCompanies([])
    setSelectedCompanies([])
  }

  const handleApplyCompanies = () => {
    setSelectedCompanies(tempSelectedCompanies)
    setCompanyDropdownOpen(false)
  }

  // Open/Close Dropdown helpers
  const handleOpenLocationDropdown = () => {
    setTempSelectedLocations([...selectedLocations])
    setLocationSearch('')
    setLocationDropdownOpen((prev) => !prev)
    setCompanyDropdownOpen(false)
    setSortDropdownOpen(false)
    setTimeout(() => locationInputRef.current?.focus(), 50)
  }

  const handleOpenCompanyDropdown = () => {
    setTempSelectedCompanies([...selectedCompanies])
    setCompanySearch('')
    setCompanyDropdownOpen((prev) => !prev)
    setLocationDropdownOpen(false)
    setSortDropdownOpen(false)
    setTimeout(() => companyInputRef.current?.focus(), 50)
  }

  // Navigation to messaging
  const handleMessage = (userId: string) => {
    if (!userId) return
    router.push(`/messaging?userId=${userId}`)
  }

  // Remove connection
  const confirmRemoveConnection = async () => {
    if (!pendingRemoveConnection) return
    const { id } = pendingRemoveConnection

    try {
      setIsRemoving(true)
      const res = await fetch(`/api/network/connections?id=${id}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        setConnections((prev) => prev.filter((c) => c.id !== id))
        setTotalCount((prev) => Math.max(0, prev - 1))
      }
    } catch (err) {
      console.error('Failed to remove connection:', err)
    } finally {
      setIsRemoving(false)
      setPendingRemoveConnection(null)
    }
  }

  const hasActiveFilters = Boolean(
    searchQuery || selectedLocations.length > 0 || selectedCompanies.length > 0 || sortBy !== 'recent',
  )

  const clearAllFilters = () => {
    setSearchQuery('')
    setSelectedLocations([])
    setSelectedCompanies([])
    setTempSelectedLocations([])
    setTempSelectedCompanies([])
    setSortBy('recent')
  }

  if (loading) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-2 mb-6">
          <Loader2 className="h-5 w-5 animate-spin text-[#0A66C2]" />
          <span className="text-sm font-medium text-slate-500">Loading your connections...</span>
        </div>
        <div className="space-y-4">
          <div className="h-10 w-full rounded-lg bg-slate-100 animate-pulse" />
          <div className="h-20 w-full rounded-lg bg-slate-100 animate-pulse" />
          <div className="h-20 w-full rounded-lg bg-slate-100 animate-pulse" />
          <div className="h-20 w-full rounded-lg bg-slate-100 animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
      {/* 1. Header Section */}
      <div className="p-4 sm:p-5 pb-3 sm:pb-4">
        {/* Total connections title */}
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {totalCount.toLocaleString()} connection{totalCount !== 1 ? 's' : ''}
        </h1>

        {/* Search bar */}
        <div className="relative mt-3.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your connections"
            className="w-full sm:max-w-md rounded-lg bg-[#EDF3F8] hover:bg-[#E4ECF2] focus:bg-white pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-500 border border-transparent focus:border-slate-300 focus:outline-none transition-colors"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 sm:right-auto sm:left-[26.5rem]"
              title="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Filter Pills Row */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {/* ======================================================== */}
          {/* LOCATIONS FILTER DROPDOWN                                */}
          {/* ======================================================== */}
          <div className="relative" ref={locationRef}>
            <button
              type="button"
              onClick={handleOpenLocationDropdown}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs sm:text-sm font-semibold transition ${
                selectedLocations.length > 0 || locationDropdownOpen
                  ? 'border-[#0A66C2] bg-[#0A66C2]/10 text-[#0A66C2]'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400'
              }`}
            >
              <span>
                {selectedLocations.length > 0
                  ? `Locations (${selectedLocations.length})`
                  : 'Locations'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  locationDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {locationDropdownOpen && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {/* Search input inside dropdown */}
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    ref={locationInputRef}
                    type="text"
                    value={locationSearch}
                    onChange={(e) => setLocationSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && locationSearch.trim()) {
                        e.preventDefault()
                        handleAddCustomLocation(locationSearch)
                      }
                    }}
                    placeholder="Add a location"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0A66C2] focus:outline-none transition-colors"
                  />
                  {locationSearch ? (
                    <button
                      type="button"
                      onClick={() => setLocationSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>

                {/* Selected location tags */}
                {tempSelectedLocations.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5 max-h-20 overflow-y-auto no-scrollbar">
                    {tempSelectedLocations.map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0A66C2]/10 text-[#0A66C2] px-2.5 py-0.5 text-[11px] font-semibold"
                      >
                        <span className="truncate max-w-[140px]">{loc}</span>
                        <button
                          type="button"
                          onClick={() => toggleLocation(loc)}
                          className="hover:text-red-600 rounded-full p-0.5"
                          title={`Remove ${loc}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Available options list */}
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100/60 pr-1">
                  {/* Manual entry row if user typed a new location */}
                  {canAddCustomLocation && (
                    <button
                      type="button"
                      onClick={() => handleAddCustomLocation(locationSearch)}
                      className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/70 transition"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Add &quot;{locationSearch.trim()}&quot;</span>
                    </button>
                  )}

                  {filteredLocationOptions.length > 0 ? (
                    filteredLocationOptions.map((item) => {
                      const isChecked = tempSelectedLocations.includes(item.name)

                      return (
                        <label
                          key={item.name}
                          className="flex items-center justify-between rounded-lg p-2 text-xs hover:bg-slate-50 cursor-pointer transition select-none"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleLocation(item.name)}
                              className="h-4 w-4 rounded border-slate-300 text-[#0A66C2] focus:ring-[#0A66C2] cursor-pointer"
                            />
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span
                              className={`truncate ${
                                isChecked ? 'font-semibold text-slate-900' : 'text-slate-700'
                              }`}
                            >
                              {item.name}
                            </span>
                          </div>
                          {item.count > 0 && (
                            <span className="text-[11px] text-slate-400 font-normal shrink-0">
                              ({item.count})
                            </span>
                          )}
                        </label>
                      )
                    })
                  ) : !canAddCustomLocation ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No locations found
                    </div>
                  ) : null}
                </div>

                {/* Bottom action bar: Reset & Show results */}
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={handleResetLocations}
                    disabled={tempSelectedLocations.length === 0 && selectedLocations.length === 0}
                    className="rounded-full px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyLocations}
                    className="rounded-full bg-[#0A66C2] px-4 py-1 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                  >
                    Show results
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* COMPANIES FILTER DROPDOWN                                */}
          {/* ======================================================== */}
          <div className="relative" ref={companyRef}>
            <button
              type="button"
              onClick={handleOpenCompanyDropdown}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs sm:text-sm font-semibold transition ${
                selectedCompanies.length > 0 || companyDropdownOpen
                  ? 'border-[#0A66C2] bg-[#0A66C2]/10 text-[#0A66C2]'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400'
              }`}
            >
              <span>
                {selectedCompanies.length > 0
                  ? `Companies (${selectedCompanies.length})`
                  : 'Companies'}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  companyDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {companyDropdownOpen && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {/* Search input inside dropdown */}
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    ref={companyInputRef}
                    type="text"
                    value={companySearch}
                    onChange={(e) => setCompanySearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && companySearch.trim()) {
                        e.preventDefault()
                        handleAddCustomCompany(companySearch)
                      }
                    }}
                    placeholder="Add a company"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0A66C2] focus:outline-none transition-colors"
                  />
                  {companySearch ? (
                    <button
                      type="button"
                      onClick={() => setCompanySearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>

                {/* Selected company tags */}
                {tempSelectedCompanies.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5 max-h-20 overflow-y-auto no-scrollbar">
                    {tempSelectedCompanies.map((comp) => (
                      <span
                        key={comp}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0A66C2]/10 text-[#0A66C2] px-2.5 py-0.5 text-[11px] font-semibold"
                      >
                        <span className="truncate max-w-[140px]">{comp}</span>
                        <button
                          type="button"
                          onClick={() => toggleCompany(comp)}
                          className="hover:text-red-600 rounded-full p-0.5"
                          title={`Remove ${comp}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Available options list */}
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100/60 pr-1">
                  {/* Manual entry row if user typed a new company */}
                  {canAddCustomCompany && (
                    <button
                      type="button"
                      onClick={() => handleAddCustomCompany(companySearch)}
                      className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-xs font-semibold text-[#0A66C2] hover:bg-blue-50/70 transition"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Add &quot;{companySearch.trim()}&quot;</span>
                    </button>
                  )}

                  {filteredCompanyOptions.length > 0 ? (
                    filteredCompanyOptions.map((item) => {
                      const isChecked = tempSelectedCompanies.includes(item.name)

                      return (
                        <label
                          key={item.name}
                          className="flex items-center justify-between rounded-lg p-2 text-xs hover:bg-slate-50 cursor-pointer transition select-none"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleCompany(item.name)}
                              className="h-4 w-4 rounded border-slate-300 text-[#0A66C2] focus:ring-[#0A66C2] cursor-pointer"
                            />
                            {/* Company logo or building icon */}
                            <div className="relative h-6 w-6 shrink-0 rounded overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                              {item.logoUrl ? (
                                <Image
                                  unoptimized
                                  src={item.logoUrl}
                                  alt={item.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <Building2 className="h-3.5 w-3.5 text-slate-500" />
                              )}
                            </div>
                            {/* Company Name & Industry */}
                            <div className="min-w-0">
                              <p
                                className={`truncate ${
                                  isChecked ? 'font-semibold text-slate-900' : 'text-slate-800'
                                }`}
                              >
                                {item.name}
                              </p>
                              {item.industry && (
                                <p className="text-[10px] text-slate-400 truncate">
                                  {item.industry}
                                </p>
                              )}
                            </div>
                          </div>
                          {item.count > 0 && (
                            <span className="text-[11px] text-slate-400 font-normal shrink-0">
                              ({item.count})
                            </span>
                          )}
                        </label>
                      )
                    })
                  ) : !canAddCustomCompany ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No companies found
                    </div>
                  ) : null}
                </div>

                {/* Bottom action bar: Reset & Show results */}
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={handleResetCompanies}
                    disabled={tempSelectedCompanies.length === 0 && selectedCompanies.length === 0}
                    className="rounded-full px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCompanies}
                    className="rounded-full bg-[#0A66C2] px-4 py-1 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                  >
                    Show results
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* SLIDERS / SORT ICON BUTTON                               */}
          {/* ======================================================== */}
          <div className="relative" ref={sortRef}>
            <button
              type="button"
              onClick={() => {
                setSortDropdownOpen((prev) => !prev)
                setLocationDropdownOpen(false)
                setCompanyDropdownOpen(false)
              }}
              className={`inline-flex items-center justify-center rounded-full p-2 transition ${
                sortBy !== 'recent' || sortDropdownOpen
                  ? 'bg-slate-100 text-[#0A66C2]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
              title="Sort connections"
              aria-label="Sort connections"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            {sortDropdownOpen && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                <div className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Sort by
                </div>
                <div className="space-y-1">
                  {SORT_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setSortBy(option.id)
                        setSortDropdownOpen(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium hover:bg-slate-50 transition-colors ${
                        sortBy === option.id
                          ? 'text-[#0A66C2] font-semibold bg-blue-50/50'
                          : 'text-slate-700'
                      }`}
                    >
                      <span>{option.label}</span>
                      {sortBy === option.id && <Check className="h-3.5 w-3.5 text-[#0A66C2]" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Clear filters shortcut */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
            >
              <X className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Connection List Section */}
      <div className="border-t border-slate-200/80 divide-y divide-slate-100">
        {filteredConnections.length > 0 ? (
          filteredConnections.map((connection) => {
            const isMenuOpen = activeMenuId === connection.id

            return (
              <div
                key={connection.id}
                className="flex items-start justify-between gap-3 p-4 sm:p-5 hover:bg-slate-50/60 transition-colors"
              >
                {/* Left: Avatar & Details */}
                <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                  {/* Profile Photo */}
                  <Link
                    href={`/profiles/${connection.userId}`}
                    className="relative shrink-0 block"
                    aria-label={`View ${connection.name}'s profile`}
                  >
                    <div
                      className={`relative h-14 w-14 sm:h-16 sm:w-16 overflow-hidden rounded-full border border-slate-200 bg-slate-100 ${
                        connection.openToWork ? 'ring-2 ring-emerald-500 ring-offset-1' : ''
                      }`}
                    >
                      {connection.avatar ? (
                        <Image
                          unoptimized
                          src={connection.avatar}
                          alt={connection.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A66C2]/15 to-slate-200 text-sm sm:text-base font-bold text-slate-700">
                          {getInitials(connection.name)}
                        </div>
                      )}
                    </div>

                    {/* OpenToWork badge banner if present */}
                    {connection.openToWork && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-emerald-600 px-1 py-0.2 text-[8px] font-bold uppercase tracking-wider text-white shadow-2xs">
                        Open
                      </span>
                    )}
                  </Link>

                  {/* Name, Headline, Connected Date */}
                  <div className="min-w-0 flex-1 pr-1">
                    <Link
                      href={`/profiles/${connection.userId}`}
                      className="block text-base font-bold text-slate-900 hover:text-[#0A66C2] hover:underline transition truncate"
                    >
                      {connection.name}
                    </Link>

                    <p className="mt-0.5 text-xs sm:text-sm text-slate-700 leading-snug line-clamp-2">
                      {connection.headline}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Connected on {formatConnectedDate(connection.connectedDate)}
                    </p>
                  </div>
                </div>

                {/* Right: Message button & Three-dot menu */}
                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleMessage(connection.userId)}
                    className="rounded-full border border-[#0A66C2] px-4 sm:px-5 py-1 text-xs sm:text-sm font-semibold text-[#0A66C2] hover:bg-[#0A66C2]/10 hover:border-[#004182] hover:text-[#004182] transition-colors"
                  >
                    Message
                  </button>

                  <div className="relative" data-connection-menu>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setActiveMenuId(isMenuOpen ? null : connection.id)
                      }}
                      className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                      title="More options"
                      aria-label="More options"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>

                    {isMenuOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-full z-20 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
                      >
                        <Link
                          href={`/profiles/${connection.userId}`}
                          onClick={() => setActiveMenuId(null)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                          <span>View profile</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null)
                            setPendingRemoveConnection({
                              id: connection.id,
                              name: connection.name,
                            })
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <UserMinus className="h-3.5 w-3.5 text-red-500" />
                          <span>Remove connection</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="p-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {hasActiveFilters ? 'No connections match your filters' : 'No connections yet'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              {hasActiveFilters
                ? 'Try clearing your search terms or filter criteria to see your connections.'
                : 'Connect with colleagues, alumni, and friends to grow your professional network.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-3.5 rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Remove Connection Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingRemoveConnection)}
        onClose={() => !isRemoving && setPendingRemoveConnection(null)}
        title="Remove connection"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Are you sure you want to remove{' '}
            <strong className="text-slate-900 font-semibold">
              {pendingRemoveConnection?.name}
            </strong>{' '}
            from your connections? They will not be notified, but will no longer be part of your
            1st-degree network.
          </p>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isRemoving}
              onClick={() => setPendingRemoveConnection(null)}
              className="rounded-full border border-slate-300 px-4 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isRemoving}
              onClick={confirmRemoveConnection}
              className="rounded-full bg-red-600 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {isRemoving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isRemoving ? 'Removing...' : 'Remove'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
