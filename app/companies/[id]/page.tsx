'use client'

export const dynamic = 'force-dynamic'
/* eslint-disable @next/next/no-img-element */

import { use, useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { CreatePostTrigger } from '@/components/CreatePostTrigger'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { JobCard } from '@/components/JobCard'
import { ConnectionCard } from '@/components/ConnectionCard'
import { CompanyReviewsUI } from '@/components/CompanyReviewsUI'
import { Building2, Briefcase, ExternalLink, Globe, MapPin, MessageCircle, Pencil, Search, Share2, ThumbsUp, Trash2, Users, X } from 'lucide-react'
import { companyDirectory, toCompanySummary, type CompanyApiRecord, type CompanySummary } from '@/lib/company-directory'

interface CompanyPageProps {
  params: Promise<{
    id: string
  }>
}

interface CompanyApiResponse {
  company: CompanyApiRecord
  permissions?: {
    canEdit: boolean
    canDelete: boolean
  }
}

interface CompanyPost {
  id: string
  content: string
  imageUrl: string | null
  likesCount: number
  commentsCount: number
  isLiked: boolean
  createdAt: string
}

interface CompanyPostComment {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name: string | null
    image: string | null
  }
}

interface CompanyEditForm {
  name: string
  tagline: string
  description: string
  industry: string
  companySize: string
  location: string
  headquarters: string
  founded: string
  website: string
  logoUrl: string
  bannerUrl: string
}

export default function CompanyPage({ params }: CompanyPageProps) {
  const { id: companyId } = use(params)
  const router = useRouter()
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'home' | 'posts' | 'jobs' | 'about' | 'people' | 'reviews' | 'culture'>('home')
  const [isFollowing, setIsFollowing] = useState(false)
  const [peopleQuery, setPeopleQuery] = useState('')
  const [apiCompany, setApiCompany] = useState<CompanySummary | null>(null)
  const [companyPermissions, setCompanyPermissions] = useState({ canEdit: false, canDelete: false })
  const [companyPosts, setCompanyPosts] = useState<CompanyPost[]>([])
  const [companyPostsError, setCompanyPostsError] = useState('')
  const [companyPostReactionError, setCompanyPostReactionError] = useState('')
  const [companyPostComments, setCompanyPostComments] = useState<Record<string, CompanyPostComment[]>>({})
  const [openCompanyPostComments, setOpenCompanyPostComments] = useState<Set<string>>(new Set())
  const [loadingCompanyPostComments, setLoadingCompanyPostComments] = useState<Set<string>>(new Set())
  const [submittingCompanyPostComments, setSubmittingCompanyPostComments] = useState<Set<string>>(new Set())
  const [companyPostCommentDrafts, setCompanyPostCommentDrafts] = useState<Record<string, string>>({})
  const [companyPostCommentErrors, setCompanyPostCommentErrors] = useState<Record<string, string>>({})
  const [companyPostShareMessages, setCompanyPostShareMessages] = useState<Record<string, string>>({})
  const [reactingCompanyPostIds, setReactingCompanyPostIds] = useState<Set<string>>(new Set())
  const [isLoadingCompanyPosts, setIsLoadingCompanyPosts] = useState(true)
  const [companyPostsRefreshKey, setCompanyPostsRefreshKey] = useState(0)
  const [isUpdatingFollow, setIsUpdatingFollow] = useState(false)
  const [followError, setFollowError] = useState('')
  const [isEditingCompany, setIsEditingCompany] = useState(false)
  const [isSavingCompany, setIsSavingCompany] = useState(false)
  const [isDeletingCompany, setIsDeletingCompany] = useState(false)
  const [companyActionError, setCompanyActionError] = useState('')
  const [editForm, setEditForm] = useState<CompanyEditForm>({
    name: '',
    tagline: '',
    description: '',
    industry: '',
    companySize: '',
    location: '',
    headquarters: '',
    founded: '',
    website: '',
    logoUrl: '',
    bannerUrl: '',
  })
  const [companyError, setCompanyError] = useState('')
  const selectedCompany = companyDirectory.find((item) => item.id === companyId)

  useEffect(() => {
    setCompanyPermissions({ canEdit: false, canDelete: false })
    setIsFollowing(false)
    setFollowError('')
    if (selectedCompany) {
      setApiCompany(null)
      setCompanyError('')
      return
    }

    const controller = new AbortController()
    setApiCompany(null)
    setCompanyError('')

    const loadCompany = async () => {
      try {
        const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}`, {
          signal: controller.signal,
        })

        if (response.status === 404) {
          setCompanyError('Company not found.')
          return
        }
        if (!response.ok) {
          throw new Error(`Company request failed with status ${response.status}`)
        }

        const { company: record, permissions } = await response.json() as CompanyApiResponse
        setApiCompany(toCompanySummary(record))
        setCompanyPermissions(permissions ?? { canEdit: false, canDelete: false })
        setIsFollowing(Boolean(record.isFollowing))
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Failed to load company details:', error)
        setCompanyError('Unable to load this company. Please try again later.')
      }
    }

    void loadCompany()
    return () => controller.abort()
  }, [companyId, selectedCompany])

  useEffect(() => {
    if (selectedCompany) {
      setCompanyPosts([])
      setCompanyPostsError('')
      setIsLoadingCompanyPosts(false)
      return
    }

    const controller = new AbortController()
    setCompanyPosts([])
    setCompanyPostsError('')
    setIsLoadingCompanyPosts(true)

    const loadCompanyPosts = async () => {
      try {
        const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}/posts`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!response.ok) {
          throw new Error(`Company posts request failed with status ${response.status}`)
        }

        const posts = await response.json() as CompanyPost[]
        setCompanyPosts(posts)
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Failed to load company posts:', error)
        setCompanyPostsError('Unable to load company posts. Please try again later.')
      } finally {
        if (!controller.signal.aborted) setIsLoadingCompanyPosts(false)
      }
    }

    void loadCompanyPosts()
    return () => controller.abort()
  }, [companyId, companyPostsRefreshKey, selectedCompany])

  useEffect(() => {
    const sharedPostId = new URLSearchParams(window.location.search).get('postId')
    if (!sharedPostId) return

    setActiveTab('posts')
    if (companyPosts.length > 0) {
      document.getElementById(`post-${sharedPostId}`)?.scrollIntoView({ block: 'center' })
    }
  }, [companyPosts])

  const resolvedApiCompany = apiCompany?.id === companyId ? apiCompany : null
  const company = selectedCompany ?? resolvedApiCompany ?? companyDirectory[0]
  const companyServices = (company as CompanySummary & { services?: string[] }).services
    ?.filter((service): service is string => typeof service === 'string' && service.trim().length > 0) ?? []

  const handleCompanyPostReaction = async (postId: string) => {
    if (reactingCompanyPostIds.has(postId)) return

    const post = companyPosts.find((companyPost) => companyPost.id === postId)
    if (!post) return

    const nextIsLiked = !post.isLiked
    const nextLikesCount = Math.max(0, post.likesCount + (nextIsLiked ? 1 : -1))
    setReactingCompanyPostIds((current) => new Set(current).add(postId))
    setCompanyPostReactionError('')
    setCompanyPosts((current) => current.map((companyPost) =>
      companyPost.id === postId
        ? { ...companyPost, isLiked: nextIsLiked, likesCount: nextLikesCount }
        : companyPost
    ))

    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/posts/${encodeURIComponent(postId)}/reactions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'LIKE' }),
        }
      )
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        const message = response.status === 401
          ? 'Sign in to react to company posts.'
          : typeof result.error === 'string'
            ? result.error
            : 'Unable to update your reaction. Please try again.'
        throw new Error(message)
      }

      const reaction = result as { isLiked: boolean; likesCount: number }
      setCompanyPosts((current) => current.map((companyPost) =>
        companyPost.id === postId
          ? { ...companyPost, isLiked: reaction.isLiked, likesCount: reaction.likesCount }
          : companyPost
      ))
    } catch (error) {
      console.error('Failed to react to company post:', error)
      setCompanyPosts((current) => current.map((companyPost) =>
        companyPost.id === postId
          ? { ...companyPost, isLiked: post.isLiked, likesCount: post.likesCount }
          : companyPost
      ))
      setCompanyPostReactionError(error instanceof Error ? error.message : 'Unable to update your reaction.')
    } finally {
      setReactingCompanyPostIds((current) => {
        const next = new Set(current)
        next.delete(postId)
        return next
      })
    }
  }

  const toggleCompanyPostComments = async (postId: string) => {
    if (openCompanyPostComments.has(postId)) {
      setOpenCompanyPostComments((current) => {
        const next = new Set(current)
        next.delete(postId)
        return next
      })
      return
    }

    setOpenCompanyPostComments((current) => new Set(current).add(postId))
    if (companyPostComments[postId] || loadingCompanyPostComments.has(postId)) return

    setLoadingCompanyPostComments((current) => new Set(current).add(postId))
    setCompanyPostCommentErrors((current) => ({ ...current, [postId]: '' }))
    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/posts/${encodeURIComponent(postId)}/comments`
      )
      const result = await response.json()
      if (!response.ok) {
        throw new Error(typeof result.error === 'string' ? result.error : 'Unable to load comments.')
      }
      setCompanyPostComments((current) => ({ ...current, [postId]: result as CompanyPostComment[] }))
    } catch (error) {
      console.error('Failed to load company post comments:', error)
      setCompanyPostCommentErrors((current) => ({
        ...current,
        [postId]: error instanceof Error ? error.message : 'Unable to load comments.',
      }))
    } finally {
      setLoadingCompanyPostComments((current) => {
        const next = new Set(current)
        next.delete(postId)
        return next
      })
    }
  }

  const handleCompanyPostComment = async (event: FormEvent<HTMLFormElement>, postId: string) => {
    event.preventDefault()
    const content = companyPostCommentDrafts[postId]?.trim()
    if (!content || submittingCompanyPostComments.has(postId)) return

    setSubmittingCompanyPostComments((current) => new Set(current).add(postId))
    setCompanyPostCommentErrors((current) => ({ ...current, [postId]: '' }))
    try {
      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/posts/${encodeURIComponent(postId)}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        }
      )
      const result = await response.json()
      if (!response.ok) {
        throw new Error(typeof result.error === 'string' ? result.error : 'Unable to add your comment.')
      }

      setCompanyPostComments((current) => ({
        ...current,
        [postId]: [result as CompanyPostComment, ...(current[postId] ?? [])],
      }))
      setCompanyPosts((current) => current.map((post) =>
        post.id === postId ? { ...post, commentsCount: post.commentsCount + 1 } : post
      ))
      setCompanyPostCommentDrafts((current) => ({ ...current, [postId]: '' }))
    } catch (error) {
      console.error('Failed to comment on company post:', error)
      setCompanyPostCommentErrors((current) => ({
        ...current,
        [postId]: error instanceof Error ? error.message : 'Unable to add your comment.',
      }))
    } finally {
      setSubmittingCompanyPostComments((current) => {
        const next = new Set(current)
        next.delete(postId)
        return next
      })
    }
  }

  const handleShareCompanyPost = async (postId: string) => {
    setCompanyPostShareMessages((current) => ({ ...current, [postId]: '' }))
    try {
      const link = new URL(window.location.href)
      link.searchParams.set('postId', postId)
      link.hash = `post-${postId}`
      await navigator.clipboard.writeText(link.toString())
      setCompanyPostShareMessages((current) => ({ ...current, [postId]: 'Post link copied.' }))
    } catch (error) {
      console.error('Failed to copy company post link:', error)
      setCompanyPostShareMessages((current) => ({ ...current, [postId]: 'Unable to copy the post link.' }))
    }
  }

  const startEditingCompany = async () => {
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}`)
      if (!response.ok) {
        throw new Error(`Company request failed with status ${response.status}`)
      }
      const { company: record } = await response.json() as CompanyApiResponse
      setEditForm({
        name: record.name,
        tagline: record.tagline ?? '',
        description: record.description ?? '',
        industry: record.industry ?? '',
        companySize: record.companySize ?? '',
        location: record.location ?? '',
        headquarters: record.headquarters ?? '',
        founded: record.founded ?? '',
        website: record.website ?? '',
        logoUrl: record.logoUrl ?? '',
        bannerUrl: record.bannerUrl ?? '',
      })
      setCompanyActionError('')
      setIsEditingCompany(true)
    } catch (error) {
      console.error('Failed to load company for editing:', error)
      setCompanyActionError('Unable to load company details for editing.')
    }
  }

  const saveCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSavingCompany(true)
    setCompanyActionError('')
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })
      if (!response.ok) {
        throw new Error(`Company update failed with status ${response.status}`)
      }
      const { company: record } = await response.json() as CompanyApiResponse
      setApiCompany(toCompanySummary(record))
      setIsEditingCompany(false)
    } catch (error) {
      console.error('Failed to update company:', error)
      setCompanyActionError('Unable to save company changes. Please try again.')
    } finally {
      setIsSavingCompany(false)
    }
  }

  const deleteCompany = async () => {
    if (!window.confirm(`Delete ${company.name}? This action cannot be undone.`)) return

    setIsDeletingCompany(true)
    setCompanyActionError('')
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        throw new Error(`Company deletion failed with status ${response.status}`)
      }
      router.push('/companies')
    } catch (error) {
      console.error('Failed to delete company:', error)
      setCompanyActionError('Unable to delete this company. Please try again.')
      setIsDeletingCompany(false)
    }
  }

  // Mock posts
  const mockPosts = [
    {
      id: '1',
      author: {
        id: company.id,
        name: company.name,
        headline: company.tagline,
        image: company.logo
      },
      content: `${company.name} is building what's next in ${company.industry.toLowerCase()}. Follow along for company news, product updates, and opportunities to join our team.`,
      image: undefined,
      createdAt: '2024-01-15T10:30:00Z',
      likeCount: 342,
      commentCount: 28,
      shareCount: 15,
      isLiked: false
    },
    {
      id: '2',
      author: {
        id: company.id,
        name: company.name,
        headline: company.tagline,
        image: company.logo
      },
      content: `We're growing at ${company.name}. Explore current opportunities and learn more about the work our team is doing.`,
      image: undefined,
      createdAt: '2024-01-14T14:20:00Z',
      likeCount: 189,
      commentCount: 12,
      shareCount: 8,
      isLiked: false
    }
  ]

  // Mock jobs
  const mockJobs = [
    {
      id: '1',
      title: 'Senior Full Stack Engineer',
      company: {
        id: company.id,
        name: company.name,
        logo: company.logo
      },
      location: 'San Francisco, CA',
      employmentType: 'FULL_TIME' as const,
      jobType: 'HYBRID' as const,
      salary: '$140,000 - $180,000/year',
      postedAt: '2024-01-10T09:00:00Z',
      applicantCount: 87
    },
    {
      id: '2',
      title: 'Product Manager',
      company: {
        id: company.id,
        name: company.name,
        logo: company.logo
      },
      location: 'New York, NY',
      employmentType: 'FULL_TIME' as const,
      jobType: 'REMOTE' as const,
      salary: '$120,000 - $160,000/year',
      postedAt: '2024-01-12T11:00:00Z',
      applicantCount: 124
    }, {
      id: '3',
      title: 'UX Designer',
      company: {
        id: company.id,
        name: company.name,
        logo: company.logo
      },
      location: 'Austin, TX',
      employmentType: 'FULL_TIME' as const,
      jobType: 'HYBRID' as const,
      salary: '$100,000 - $130,000/year',
      postedAt: '2024-01-08T13:30:00Z',
      applicantCount: 62
    }
  ]

  const handleFollow = async () => {
    if (isUpdatingFollow) return

    if (selectedCompany) {
      setFollowError('')
      setIsFollowing((current) => !current)
      return
    }

    const nextIsFollowing = !isFollowing
    setIsUpdatingFollow(true)
    setFollowError('')
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}/follow`, {
        method: isFollowing ? 'DELETE' : 'POST',
      })
      if (response.status === 401) {
        setFollowError('Sign in to follow companies.')
        return
      }
      if (!response.ok) {
        throw new Error(`Company follow request failed with status ${response.status}`)
      }

      setIsFollowing(nextIsFollowing)
      setApiCompany((current) => current && current.id === companyId
        ? { ...current, followerCount: Math.max(0, current.followerCount + (nextIsFollowing ? 1 : -1)) }
        : current)
    } catch (error) {
      console.error('Failed to update company follow:', error)
      setFollowError('Unable to update your follow status. Please try again.')
    } finally {
      setIsUpdatingFollow(false)
    }
  }

  const employees = useMemo(() => [
    {
      id: '101',
      name: 'Sarah Johnson',
      headline: 'Director of Product',
      location: 'San Francisco, CA',
      mutualConnections: 12,
      isConnected: false
    }, {
      id: '102',
      name: 'Michael Chen',
      headline: 'Senior Staff Engineer',
      location: 'Remote',
      mutualConnections: 8,
      isConnected: true
    }, {
      id: '103',
      name: 'Emily Rodriguez',
      headline: 'Product Marketing Manager',
      location: 'New York, NY',
      mutualConnections: 5,
      isConnected: false
    }, {
      id: '104',
      name: 'David Kim',
      headline: 'Data Science Lead',
      location: 'Austin, TX',
      mutualConnections: 9,
      isConnected: false
    }, {
      id: '105',
      name: 'Jessica Lee',
      headline: 'UX Researcher',
      location: 'San Francisco, CA',
      mutualConnections: 3,
      isConnected: true
    }, {
      id: '106',
      name: 'Alex Park',
      headline: 'Frontend Engineer',
      location: 'Remote',
      mutualConnections: 6,
      isConnected: false
    }
  ], [])

  const filteredEmployees = useMemo(() => {
    if (!peopleQuery) return employees
    return employees.filter((employee) =>
      employee.name.toLowerCase().includes(peopleQuery.toLowerCase()) ||
      (employee.headline && employee.headline.toLowerCase().includes(peopleQuery.toLowerCase()))
    )
  }, [employees, peopleQuery])

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'posts', label: 'Posts' },
    { id: 'about', label: 'About' },
    { id: 'jobs', label: 'Jobs' },
    { id: 'people', label: 'People' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'culture', label: 'Services' },
  ]

  if (!selectedCompany && !resolvedApiCompany) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
        <Header />
        <main className="platform-shell w-full flex-1 py-6 sm:py-8">
          <div className="mx-auto max-w-[1128px]">
            <section aria-live="polite" className="rounded-lg border border-gray-200 bg-white p-8 text-center">
              <p className="text-sm text-gray-700">
                {companyError || 'Loading company details...'}
              </p>
              {companyError && (
                <Link href="/companies" className="mt-4 inline-block text-sm font-semibold text-[#0a66c2] hover:underline">
                  Back to companies
                </Link>
              )}
            </section>
          </div>
        </main>
        <Footer variant="compact" />
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
      <Header />
      <div className="platform-shell w-full flex-1 py-6 sm:py-8">
        <div className="max-w-[1128px] mx-auto">
        {/* Main Content */}
        <div>
            {/* Company Header */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
              {/* Cover Image */}
              <div className="relative h-28
               overflow-hidden bg-gradient-to-r from-[#dce9f2] via-[#d7e5ef] to-[#e8eef3] sm:h-32">
                {company.banner && (
                  <img
                    src={company.banner}
                    alt={`${company.name} cover`}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>
              
              {/* Company Info */}
              <div className="p-4 sm:p-6">
                <div className="flex items-start justify-between gap-4 -mt-12 mb-4 sm:-mt-14">
                  {/* Logo */}
                  <div className="relative z-10 w-28 h-28 bg-white rounded-lg p-2 shadow-sm border-4 border-white">
                    {company.logo ? (
                      <img
                        src={company.logo}
                        alt={company.name}
                        className="w-24 h-24 object-cover rounded"
                      />
                    ) : (
                      <Building2 className="w-24 h-24 text-[#0a66c2]" />
                    )}
                  </div>
                  
                  {/* Follow Button */}
                  <div className="mt-12 flex flex-wrap justify-end gap-2 sm:mt-14">
                    {companyPermissions.canEdit && (
                      <button
                        type="button"
                        onClick={() => void startEditingCompany()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50"
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </button>
                    )}
                    {companyPermissions.canDelete && (
                      <button
                        type="button"
                        onClick={() => void deleteCompany()}
                        disabled={isDeletingCompany}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" /> {isDeletingCompany ? 'Deleting...' : 'Delete'}
                      </button>
                    )}
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50"
                      >
                        Visit website <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      aria-pressed={isFollowing}
                      onClick={handleFollow}
                      disabled={isUpdatingFollow}
                      aria-busy={isUpdatingFollow}
                      className={`px-6 py-2 rounded-full font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                        isFollowing
                          ? 'border border-slate-500 text-slate-600 hover:bg-slate-50'
                          : 'border border-[#0a66c2] bg-[#0a66c2] text-white hover:bg-[#004182]'
                      }`}
                    >
                      {isUpdatingFollow ? 'Following...' : isFollowing ? 'Following' : '+ Follow'}
                    </button>
                  </div>
                </div>

                {followError && (
                  <p role="alert" className="mb-4 text-sm text-red-700">
                    {followError}
                  </p>
                )}

                {/* Company Name & Details */}
                <div className="mb-4">
                  <h1 className="text-2xl font-semibold tracking-tight text-gray-900 mb-1">{company.name}</h1>
                  <p className="text-base text-gray-600 mb-4">{company.tagline}</p>
                  
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-600 mb-4">
                    <div className="flex items-center gap-1">
                      <Building2 className="h-4 w-4" />
                      {company.industry}
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {company.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {company.size}
                    </div>
                  </div>

                  <div className="flex gap-6 text-sm">
                    <div>
                      <span className="font-semibold text-gray-900">{company.followerCount.toLocaleString()}</span>
                      <span className="text-gray-600"> followers</span>
                    </div>
                    {company.employeeCount !== null && <div>
                      <span className="font-semibold text-gray-900">{company.employeeCount.toLocaleString()}</span>
                      <span className="text-gray-600"> employees</span>
                    </div>}
                    <div>
                      <span className="font-semibold text-gray-900">{company.jobCount}</span>
                      <span className="text-gray-600"> jobs</span>
                    </div>
                  </div>
                </div>

                {companyActionError && (
                  <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    {companyActionError}
                  </p>
                )}

                {isEditingCompany && (
                  <form onSubmit={saveCompany} className="mb-5 rounded-lg border border-blue-200 bg-blue-50/50 p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 className="text-lg font-semibold text-gray-900">Edit company details</h2>
                      <button
                        type="button"
                        aria-label="Close edit company form"
                        onClick={() => setIsEditingCompany(false)}
                        className="rounded-full p-2 text-gray-600 hover:bg-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {([
                        ['name', 'Company name'],
                        ['tagline', 'Tagline'],
                        ['industry', 'Industry'],
                        ['companySize', 'Company size'],
                        ['location', 'Location'],
                        ['headquarters', 'Headquarters'],
                        ['founded', 'Founded'],
                        ['website', 'Website'],
                        ['logoUrl', 'Logo URL'],
                        ['bannerUrl', 'Banner URL'],
                      ] as const).map(([field, label]) => (
                        <label key={field} className="text-sm font-medium text-gray-700">
                          {label}
                          <input
                            required={field === 'name'}
                            value={editForm[field]}
                            onChange={(event) => setEditForm((current) => ({ ...current, [field]: event.target.value }))}
                            className="platform-input mt-1 w-full rounded-md px-3 py-2 text-sm"
                          />
                        </label>
                      ))}
                      <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                        Description
                        <textarea
                          value={editForm.description}
                          onChange={(event) => setEditForm((current) => ({ ...current, description: event.target.value }))}
                          rows={4}
                          className="platform-input mt-1 w-full rounded-md px-3 py-2 text-sm"
                        />
                      </label>
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingCompany(false)}
                        className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingCompany}
                        className="rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
                      >
                        {isSavingCompany ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Tabs */}
                <nav aria-label="Company sections" className="-mx-4 overflow-x-auto border-t border-gray-200 px-4 sm:-mx-6 sm:px-6">
                  <div role="tablist" className="flex min-w-max gap-4 sm:gap-6">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`border-b-2 py-3 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                          activeTab === tab.id
                            ? 'border-[#0a66c2] text-[#0a66c2]'
                            : 'border-transparent text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </nav>
              </div>
            </div>

            {/* Tab Content */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-4">
              {/* Home Tab */}
              {activeTab === 'home' && mockPosts.map((post) => (
                <article key={post.id} className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
                  <div className="mb-4 flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[#0a66c2]">
                      <Building2 aria-hidden="true" className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{post.author.name}</p>
                      <p className="text-xs text-gray-600">{post.author.headline}</p>
                      <time dateTime={post.createdAt} className="text-xs text-gray-500">
                        {new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(post.createdAt))}
                      </time>
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-gray-800">{post.content}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gray-200 pt-3 text-sm text-gray-600">
                    <span>{post.likeCount} reactions</span>
                    <span>{post.commentCount} comments</span>
                    <span>{post.shareCount} reposts</span>
                  </div>
                </article>
              ))}

              {/* Posts Tab - composer for company owner, posts list for everyone */}
              {activeTab === 'posts' && (
                <>
                  {companyPermissions.canEdit ? (
                    <CreatePostTrigger
                      userImage={session?.user?.image ?? null}
                      userName={session?.user?.name ?? null}
                      companyId={companyId}
                      onPostCreated={() => setCompanyPostsRefreshKey((key) => key + 1)}
                    />
                  ) : (
                    <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
                      <p className="text-sm font-medium text-gray-700">Posts by {company.name}</p>
                      <p className="mt-1 text-sm text-gray-500">Only the company page admin can create posts here.</p>
                    </div>
                  )}
                  {companyPostsError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      {companyPostsError}
                    </p>
                  )}
                  {companyPostReactionError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      {companyPostReactionError}
                    </p>
                  )}
                  {isLoadingCompanyPosts && (
                    <p role="status" className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-600">
                      Loading posts...
                    </p>
                  )}
                  {!isLoadingCompanyPosts && !companyPostsError && companyPosts.length === 0 && (
                    <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
                      <p className="text-sm text-gray-600">No posts yet.</p>
                    </div>
                  )}
                  {companyPosts.map((post) => (
                    <article id={`post-${post.id}`} key={post.id} className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
                      <div className="mb-4 flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[#0a66c2]">
                          <Building2 aria-hidden="true" className="h-7 w-7" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{company.name}</p>
                          <p className="text-xs text-gray-600">{company.tagline}</p>
                          <time dateTime={post.createdAt} className="text-xs text-gray-500">
                            {new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(post.createdAt))}
                          </time>
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-gray-800">{post.content}</p>
                      {post.imageUrl && (
                        <img src={post.imageUrl} alt="" className="mt-3 max-h-[480px] w-full rounded-md object-cover" />
                      )}
                      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gray-200 pt-3 text-sm text-gray-600">
                        <span>{post.likesCount} likes</span>
                        <span>{post.commentsCount} comments</span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 border-t border-gray-200 pt-2">
                        <button
                          type="button"
                          aria-label={post.isLiked ? 'Unlike post' : 'Like post'}
                          aria-pressed={post.isLiked}
                          disabled={reactingCompanyPostIds.has(post.id)}
                          onClick={() => void handleCompanyPostReaction(post.id)}
                          className={`inline-flex items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                            post.isLiked ? 'text-[#0a66c2]' : 'text-gray-600 hover:bg-gray-100 hover:text-[#0a66c2]'
                          }`}
                        >
                          <ThumbsUp aria-hidden="true" className="h-4 w-4" />
                          Like
                        </button>
                        <button
                          type="button"
                          aria-expanded={openCompanyPostComments.has(post.id)}
                          onClick={() => void toggleCompanyPostComments(post.id)}
                          className={`inline-flex items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-semibold transition-colors ${
                            openCompanyPostComments.has(post.id)
                              ? 'text-[#0a66c2]'
                              : 'text-gray-600 hover:bg-gray-100 hover:text-[#0a66c2]'
                          }`}
                        >
                          <MessageCircle aria-hidden="true" className="h-4 w-4" />
                          Comment
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShareCompanyPost(post.id)}
                          className="inline-flex items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-[#0a66c2]"
                        >
                          <Share2 aria-hidden="true" className="h-4 w-4" />
                          Share
                        </button>
                      </div>
                      {companyPostShareMessages[post.id] && (
                        <p role="status" className="mt-1 text-right text-xs text-gray-500">
                          {companyPostShareMessages[post.id]}
                        </p>
                      )}
                      {openCompanyPostComments.has(post.id) && (
                        <div className="mt-3 border-t border-gray-100 pt-3">
                          <form
                            onSubmit={(event) => void handleCompanyPostComment(event, post.id)}
                            className="flex items-start gap-2"
                          >
                            <textarea
                              value={companyPostCommentDrafts[post.id] ?? ''}
                              onChange={(event) => setCompanyPostCommentDrafts((current) => ({
                                ...current,
                                [post.id]: event.target.value,
                              }))}
                              aria-label="Write a comment"
                              placeholder="Add a comment..."
                              rows={2}
                              className="min-w-0 flex-1 resize-y rounded-2xl border border-gray-300 px-3 py-2 text-sm focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
                            />
                            <button
                              type="submit"
                              disabled={!companyPostCommentDrafts[post.id]?.trim() || submittingCompanyPostComments.has(post.id)}
                              className="rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {submittingCompanyPostComments.has(post.id) ? 'Posting...' : 'Post'}
                            </button>
                          </form>
                          {companyPostCommentErrors[post.id] && (
                            <p role="alert" className="mt-2 text-sm text-red-600">
                              {companyPostCommentErrors[post.id]}
                            </p>
                          )}
                          {loadingCompanyPostComments.has(post.id) ? (
                            <p role="status" className="mt-3 text-sm text-gray-500">Loading comments...</p>
                          ) : (
                            <div className="mt-3 space-y-3">
                              {(companyPostComments[post.id] ?? []).map((comment) => (
                                <div key={comment.id} className="rounded-lg bg-gray-50 px-3 py-2">
                                  <p className="text-sm font-semibold text-gray-900">
                                    {comment.author.name || 'Member'}
                                  </p>
                                  <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">{comment.content}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </>
              )}

              {/* Jobs Tab */}
              {activeTab === 'jobs' && (
                <div className="space-y-4">
                  {mockJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      id={job.id}
                      title={job.title}
                      company={job.company.name}
                      location={job.location}
                      type={job.employmentType}
                      jobType={job.jobType}
                      applicants={job.applicantCount}
                    />
                  ))}
                </div>
              )}

              {/* About Tab */}
              {activeTab === 'about' && (
                <div className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-gray-900">Overview</h2>
                  <p className="mt-3 text-sm leading-6 text-gray-700">{company.description}</p>
                  <h3 className="mt-6 font-semibold text-gray-900">Company details</h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div><p className="text-xs font-medium uppercase tracking-wide text-gray-500">Industry</p><p className="mt-1 text-sm text-gray-800">{company.industry}</p></div>
                    <div><p className="text-xs font-medium uppercase tracking-wide text-gray-500">Company size</p><p className="mt-1 text-sm text-gray-800">{company.size}</p></div>
                    <div><p className="text-xs font-medium uppercase tracking-wide text-gray-500">Headquarters</p><p className="mt-1 text-sm text-gray-800">{company.headquarters}</p></div>
                    <div><p className="text-xs font-medium uppercase tracking-wide text-gray-500">Founded</p><p className="mt-1 text-sm text-gray-800">{company.founded}</p></div>
                  </div>
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-1 text-[#0a66c2] hover:underline"
                    >
                      <Globe className="h-4 w-4" />
                      {company.website}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Reviews Tab */}
              {activeTab === 'reviews' && (
                <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
                  <CompanyReviewsUI companyId={companyId} />
                </section>
              )}

              {/* Services Tab */}
              {activeTab === 'culture' && (
                <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-gray-900">Services at {company.name}</h2>
                  {companyServices.length > 0 ? (
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {companyServices.map((service) => (
                        <li key={service} className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm font-medium text-gray-800">
                          {service}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-gray-700">
                      {company.description || company.tagline || 'Service information is not available yet.'}
                    </p>
                  )}
                </section>
              )}

              {/* People Tab */}
              {activeTab === 'people' && (
                <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
                  <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">People at {company.name}</h2>
                      <p className="text-sm text-gray-600">
                        {company.employeeCount?.toLocaleString() ?? company.size} team members
                      </p>
                    </div>
                    <div className="relative w-full sm:max-w-xs">
                      <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                      <input
                        aria-label="Search employees"
                        value={peopleQuery}
                        onChange={(e) => setPeopleQuery(e.target.value)}
                        placeholder="Search employees"
                        className="platform-input w-full rounded-full py-2 pl-9 pr-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {filteredEmployees.map((employee) => (
                      <ConnectionCard
                        key={employee.id}
                        connection={employee}
                        onConnect={() => console.log('Connect', employee.id)}
                        onMessage={() => console.log('Message', employee.id)}
                        onRemove={() => console.log('Remove', employee.id)}
                      />
                    ))}
                  </div>

                  {filteredEmployees.length === 0 && (
                    <div className="py-10 text-center text-sm text-gray-600">
                      No employees match your search.
                    </div>
                  )}
                </section>
              )}
              </div>

              <aside aria-label="Company details" className="space-y-4">
                <section className="rounded-lg border border-gray-200 bg-white p-5">
                  <h2 className="font-semibold text-gray-900">About</h2>
                  <p className="mt-3 line-clamp-4 text-sm leading-5 text-gray-700">{company.description}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('about')}
                    className="mt-3 text-sm font-semibold text-[#0a66c2] hover:underline"
                  >
                    See all details <span aria-hidden="true">→</span>
                  </button>
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 flex items-center gap-2 border-t border-gray-200 pt-4 text-sm font-semibold text-[#0a66c2] hover:underline"
                    >
                      <Globe aria-hidden="true" className="h-4 w-4 shrink-0" />
                      <span className="truncate">{company.website}</span>
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  )}
                </section>

                <section className="rounded-lg border border-gray-200 bg-white p-5">
                  <h2 className="font-semibold text-gray-900">Careers at {company.name}</h2>
                  <p className="mt-2 text-sm text-gray-600">Explore opportunities and find your next role.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('jobs')}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50"
                  >
                    <Briefcase aria-hidden="true" className="h-4 w-4" />
                    View {company.jobCount} jobs
                  </button>
                </section>

              </aside>
            </div>
          </div>
        </div>
      </div>
      <Footer variant="compact" />
    </div>
  )
}
