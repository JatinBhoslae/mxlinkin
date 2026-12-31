'use client'
// QA remediation: profile connection count, Resources, editing and Activity composer.
import { CreatePostModal } from '@/components/CreatePostModal'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Mail,
  Globe,
  MoreHorizontal,
  Award,
  Briefcase,
  Users,
  UserPlus,
  Building2,
  Phone,
  MapPin,
  Pencil,
  Plus,
  GraduationCap,
  ExternalLink,
  ThumbsUp,
  MessageSquare,
  Repeat2,
  Send,
  Sparkles,
} from 'lucide-react'
import AddEducationModal from '@/components/AddEducationModal'
import AddExperienceModal from '@/components/AddExperienceModal'
import AddSkillsModal from '@/components/AddSkillsModal'
import { PostCard } from '@/components/PostCard'
import { useProfileImages } from '@/contexts/ProfileImagesContext'

interface ProfileData {
  connectionCount?: number | null
  user: {
    id: string
    name: string | null
    email?: string | null
    image: string | null
    createdAt: string
  }
  profile: {
    id: string
    headline: string | null
    pronouns: string | null
    bio: string | null
    about: string | null
    location: string | null
    industry: string | null
    currentPosition: string | null
    company: string | null
    website: string | null
    contactEmail: string | null
    contactPhone: string | null
    instantMessaging: string | null
    address: string | null
    city: string | null
    state: string | null
    country: string | null
    zipCode: string | null
    birthday: string | null
    services: string[]
    photoUrl: string | null
    bannerKey?: string | null
    customUrl: string | null
    openToWork: boolean
    openToWorkJobTypes: string[]
    openToWorkRemote: boolean | null
    openToWorkRoles: string[]
    openToWorkLocations: string[]
  } | null
  educations: Array<Record<string, any>>
  experiences: Array<Record<string, any>>
  skills: Array<Record<string, any>>
  certifications: Array<Record<string, any>>
  volunteers: Array<Record<string, any>>
  projects: Array<Record<string, any>>
  publications: Array<Record<string, any>>
  patents: Array<Record<string, any>>
  honors: Array<Record<string, any>>
  languages: Array<Record<string, any>>
  recommendations: Array<{
    id: string
    title: string
    content: string
    relationship: string | null
    createdAt: string
    giver: {
      id: string
      name: string | null
      image: string | null
    }
  }>
  featured: Array<{
    id: string
    content: string
    createdAt: string
  }>
  courses: Array<{
    id: string
    enrolledAt: string
    completedAt: string | null
    course: {
      id: string
      title: string
      category: string | null
      level: string
    }
  }>
  organizations: string[]
  causes: string[]
  sectionOrder:
    | Array<{
        id: string
        name?: string
        type?: string
        order?: number
        isVisible?: boolean
      }>
    | null
  connectionStatus: string | null
  isOwnProfile: boolean
}

interface ProfileClientProps {
  userId: string
  currentUser?: {
    id?: string
    name?: string | null
    email?: string | null
    image?: string | null
  } | null
}

const demoProfiles: Record<string, ProfileData> = {
  'demo-candidate-1': {
    user: {
      id: 'demo-candidate-1',
      name: 'Ava Martinez',
      email: 'ava.martinez@example.com',
      image: null,
      createdAt: '2021-04-15T00:00:00.000Z',
    },
    profile: {
      id: 'demo-profile-1',
      headline: 'Senior Product Designer at Figma',
      pronouns: 'She/Her',
      bio: 'Design systems, product thinking, and high-craft collaboration.',
      about: 'Product designer focused on design systems, prototyping, and user research for collaborative software. I enjoy turning ambiguous product problems into clear interaction models and scalable visual systems.',
      location: 'San Francisco, California, United States',
      industry: 'Design',
      currentPosition: 'Senior Product Designer',
      company: 'Figma',
      website: 'https://www.figma.com',
      contactEmail: 'ava.martinez@example.com',
      contactPhone: '+1 (415) 555-0101',
      instantMessaging: 'ava-martinez',
      address: null,
      city: 'San Francisco',
      state: 'CA',
      country: 'United States',
      zipCode: null,
      birthday: null,
      services: ['Design systems', 'Product design', 'Interaction design'],
      photoUrl: null,
      customUrl: 'ava-martinez-design',
      openToWork: true,
      openToWorkJobTypes: ['FULL_TIME'],
      openToWorkRemote: true,
      openToWorkRoles: ['Principal Product Designer', 'Design Systems Lead'],
      openToWorkLocations: ['San Francisco', 'Remote'],
    },
    educations: [
      {
        id: 'demo-edu-1',
        school: 'California College of the Arts',
        degree: 'BFA, Interaction Design',
        fieldOfStudy: 'Interaction Design',
        endDate: '2017-05-15T00:00:00.000Z',
      },
    ],
    experiences: [
      {
        id: 'demo-exp-1',
        title: 'Senior Product Designer',
        company: 'Figma',
        startDate: '2022-02-01T00:00:00.000Z',
        endDate: null,
        isCurrent: true,
        location: 'San Francisco, CA',
        description: 'Leading design systems strategy and prototyping workflows across editor surfaces.',
      },
      {
        id: 'demo-exp-2',
        title: 'Product Designer',
        company: 'Notion',
        startDate: '2019-03-01T00:00:00.000Z',
        endDate: '2022-01-15T00:00:00.000Z',
        isCurrent: false,
        location: 'Remote',
        description: 'Shipped collaboration and onboarding experiences for growth teams.',
      },
    ],
    skills: [
      { id: 'demo-skill-1', name: 'Design Systems' },
      { id: 'demo-skill-2', name: 'Figma' },
      { id: 'demo-skill-3', name: 'Prototyping' },
      { id: 'demo-skill-4', name: 'User Research' },
      { id: 'demo-skill-5', name: 'Design Ops' },
    ],
    certifications: [
      {
        id: 'demo-cert-1',
        name: 'Advanced Design Systems',
        issuingOrganization: 'DesignOps Assembly',
        issueDate: '2023-06-01T00:00:00.000Z',
      },
    ],
    volunteers: [],
    projects: [
      {
        id: 'demo-project-1',
        name: 'Figma Enterprise Pattern Library',
        description: 'Unified cross-product pattern library adopted by design and engineering teams.',
        startDate: '2023-01-01T00:00:00.000Z',
        endDate: null,
        currentlyWorking: true,
      },
    ],
    publications: [],
    patents: [],
    honors: [
      {
        id: 'demo-honor-1',
        title: 'Women in Product Design 30 Under 30',
        issuer: 'Design Weekly',
        issueDate: '2022-11-01T00:00:00.000Z',
      },
    ],
    languages: [
      { id: 'demo-lang-1', language: 'English', proficiency: 'NATIVE_OR_BILINGUAL' },
      { id: 'demo-lang-2', language: 'Spanish', proficiency: 'PROFESSIONAL_WORKING' },
    ],
    recommendations: [
      {
        id: 'demo-rec-1',
        title: 'Ava brings clarity to complex product decisions',
        content: 'She combines strong systems thinking with excellent collaboration across engineering and product.',
        relationship: 'Worked with Ava on the design systems team',
        createdAt: '2024-02-01T00:00:00.000Z',
        giver: {
          id: 'demo-giver-1',
          name: 'Jared Liu',
          image: null,
        },
      },
    ],
    featured: [
      {
        id: 'demo-featured-1',
        content: 'Case study: scaling a multi-product design system without slowing down shipping velocity.',
        createdAt: '2024-09-15T00:00:00.000Z',
      },
    ],
    courses: [],
    organizations: ['Design Leadership Forum', 'Women in Product'],
    causes: ['Design education', 'Accessibility'],
    sectionOrder: null,
    connectionStatus: null,
    isOwnProfile: false,
  },
}

function formatMonthYear(value?: string | null) {
  if (!value) return 'Present'

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return 'Present'

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

function formatDate(value?: string | null) {
  if (!value) return null

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

function getDemoProfile(userId: string) {
  return demoProfiles[userId] ?? null
}

// QA remediation (ProfileClient): profile connection count, Resources, editing and Activity composer.
export default function ProfileClient({ userId, currentUser }: ProfileClientProps) {
  const router = useRouter()
  const [showPostComposer, setShowPostComposer] = useState(false)
  const [activityRevision,setActivityRevision]=useState(0)
  const { getPhotoUrl, getBannerUrl } = useProfileImages()
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null)

  // Interactive UI states
  const [activeActivityTab, setActiveActivityTab] = useState<'posts' | 'comments'>('posts')
  const [activityItems, setActivityItems] = useState<Array<{
    id: string
    type: 'post' | 'comment'
    content: string
    createdAt: string
    targetId: string
    targetType: string
    postPreview?: string
    reactions: number
    comments: number
    postData?: any
  }>>([])
  const [activityLoading, setActivityLoading] = useState(false)
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({})

  // Add modals states
  const [showAddEducationModal, setShowAddEducationModal] = useState(false)
  const [showAddExperienceModal, setShowAddExperienceModal] = useState(false)
  const [showAddSkillsModal, setShowAddSkillsModal] = useState(false)

  // Show all expand/collapse states
  const [showAllEducation, setShowAllEducation] = useState(false)
  const [showAllExperiences, setShowAllExperiences] = useState(false)
  const [showAllSkills, setShowAllSkills] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let timedOut = false
    const fetchProfile = async () => {
      const demoProfile = getDemoProfile(userId)
      if (demoProfile) {
        setProfile(demoProfile)
        setConnectionStatus(demoProfile.connectionStatus ?? null)
        setError(null)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        const timeoutId = window.setTimeout(() => { timedOut = true; controller.abort() }, 60000)

        let response: Response
        try {
          response = await fetch(`/api/profile/${userId}`, {
            cache: 'no-store',
            signal: controller.signal,
          })
        } finally {
          window.clearTimeout(timeoutId)
        }

        if (!response.ok) {
          const body = await response.json().catch(() => null)
          throw new Error(body?.error || 'Failed to fetch profile')
        }

        const data: ProfileData = await response.json()
        setProfile(data)
        setConnectionStatus(data.connectionStatus ?? null)
      } catch (err) {
        if (!controller.signal.aborted || timedOut) {
          setError(timedOut ? 'Profile load hone mein zyada samay lag raha hai. Please dobara try karein.' : err instanceof Error ? err.message : 'Failed to load profile')
        }
      } finally {
        if (!controller.signal.aborted || timedOut) setLoading(false)
      }
    }

    void fetchProfile()
    return () => controller.abort()
  }, [userId])

  useEffect(() => {
    const fetchUserActivities = async () => {
      if (getDemoProfile(userId)) return
      setActivityLoading(true)
      try {
        const res = await fetch(`/api/activity/${userId}?type=${activeActivityTab}`)
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data)) {
            setActivityItems(data)
          }
        }
      } catch (err) {
        console.error('Failed to fetch user activity items:', err)
      } finally {
        setActivityLoading(false)
      }
    }

    void fetchUserActivities()
  }, [userId, activeActivityTab, activityRevision])

  const handleRecordAdded = async () => {
    try {
      const response = await fetch(`/api/profile/${userId}`, { cache: 'no-store' })
      if (response.ok) {
        const data: ProfileData = await response.json()
        setProfile(data)
      }
    } catch (err) {
      console.error('Failed to reload profile after adding record:', err)
    }
  }

  const handleConnect = async () => {
    if (!profile || isOwnProfile || connectionStatus === 'ACCEPTED' || connectionStatus === 'PENDING') {
      return
    }

    try {
      const response = await fetch('/api/network/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toUserId: userId }),
      })

      if (response.ok) {
        setConnectionStatus('PENDING')
      } else {
        const fallbackRes = await fetch('/api/network/connections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipientId: userId }),
        })
        if (fallbackRes.ok) {
          setConnectionStatus('PENDING')
        }
      }
    } catch {
      // Keep optimistic no-op behavior for this UI action.
    }
  }

  const handleMessage = () => {
    router.push(`/messaging?userId=${userId}`)
  }

  const toggleLike = (id: string) => {
    setLikedPosts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const isOwnProfile = Boolean(
    currentUser?.id ? currentUser.id === userId : profile?.isOwnProfile
  )

  const displayedActivities = useMemo(() => {
    if (activityItems.length > 0) {
      return activityItems.map((item) => ({
        id: item.id,
        type: item.type,
        content: item.content,
        targetId: item.targetId,
        postPreview: item.postPreview,
        reactions: item.reactions,
        comments: item.comments,
        timestamp: formatDate(item.createdAt) || 'Recently',
        postData: item.postData,
      }))
    }

    return []
  }, [activityItems])

  const sectionVisibility = useMemo(() => {
    const nextSectionOrder = profile?.sectionOrder
    if (!Array.isArray(nextSectionOrder)) return new Map<string, boolean>()

    return new Map(
      nextSectionOrder
        .filter((section) => section?.id)
        .map((section) => [String(section.id), section.isVisible !== false])
    )
  }, [profile?.sectionOrder])

  if (loading) {
    return (
      <div className="w-full">
        <div className="bg-white rounded-xl p-12 text-center border border-gray-200 shadow-xs">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0a66c2] mx-auto"></div>
          <p className="text-gray-600 mt-4 text-sm font-medium">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="w-full">
        <div className="bg-white rounded-xl p-8 text-center border border-gray-200 shadow-xs">
          <p className="text-red-600 text-sm font-medium">{error || 'Profile not found'}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-3 text-sm font-semibold text-blue-700 hover:underline">Try again</button>
        </div>
      </div>
    )
  }

  const {
    user,
    profile: profileData,
    experiences,
    educations,
    skills,
    certifications,
    volunteers,
    projects,
    publications,
    patents,
    honors,
    languages,
    recommendations,
    featured,
    courses,
    organizations,
    causes,
  } = profile

  const displayName = user.name || (isOwnProfile ? currentUser?.name : null) || 'Member'

  const displayEmail =
    profileData?.contactEmail ||
    user.email ||
    (isOwnProfile ? currentUser?.email : null)

  const initials = getInitials(displayName)
  const firstExperience = experiences?.[0]
  const hasConnection = connectionStatus === 'ACCEPTED'

  const isSectionVisible = (id: string) => sectionVisibility.get(id) !== false

  const headline =
    profileData?.headline ||
    (firstExperience
      ? [firstExperience.title, firstExperience.company].filter(Boolean).join(' at ')
      : '')

  const location =
    profileData?.location ||
    [profileData?.city, profileData?.country].filter(Boolean).join(', ')

  const company =
    profileData?.company ||
    firstExperience?.company

  const currentPosition =
    profileData?.currentPosition ||
    firstExperience?.title

  const avatarSrc =
    getPhotoUrl(userId, user.image || profileData?.photoUrl || (isOwnProfile ? currentUser?.image : null))
  const bannerSrc = getBannerUrl(userId, profileData?.bannerKey || null)

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Center/Main Column: Main Profile Content (Wider, Primary Focus) */}
        <div className="lg:col-span-8 space-y-4 sm:space-y-6 min-w-0">
          {/* 1. Profile Header Card */}
          <section className="bg-white rounded-xl border border-gray-200 shadow-xs">
            {/* Banner */}
            <div className="h-44 sm:h-52 w-full rounded-t-xl bg-gradient-to-r from-[#004182] via-[#0a66c2] to-[#3880c9] relative overflow-hidden">
              {bannerSrc ? (
                <Image
                  src={bannerSrc}
                  alt={`${displayName} profile cover`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 1128px"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
              )}
              {isOwnProfile && (
                <Link
                  href="/profile/edit"
                  className="absolute top-4 right-4 p-2 bg-white/90 hover:bg-white text-gray-700 rounded-full shadow-sm transition"
                  title="Edit banner"
                >
                  <Pencil size={16} />
                </Link>
              )}
            </div>

            {/* Profile Header Body */}
            <div className="px-5 pb-6 sm:px-8 sm:pb-8 relative">
              {/* Avatar & Edit Action Row */}
              <div className="flex justify-between items-end -mt-16 sm:-mt-20 mb-4">
                <div className="relative">
                  <div className="h-32 w-32 sm:h-36 sm:w-36 rounded-full border-4 border-white bg-white shadow-md overflow-hidden flex items-center justify-center">
                    {avatarSrc ? (
                      <Image
                        src={avatarSrc}
                        alt={displayName}
                        width={144}
                        height={144}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#0a66c2] to-[#004182] text-3xl sm:text-4xl font-bold text-white">
                        {initials}
                      </div>
                    )}
                  </div>
                  {isOwnProfile && (
                    <Link
                      href="/profile/edit"
                      className="absolute bottom-1 right-1 p-2 bg-white text-gray-700 border border-gray-200 rounded-full shadow-xs hover:bg-gray-50 transition"
                      title="Change profile picture"
                    >
                      <Pencil size={14} />
                    </Link>
                  )}
                </div>

                {isOwnProfile && (
                  <Link
                    href="/profile/edit"
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition"
                    title="Edit profile intro"
                  >
                    <Pencil size={20} />
                  </Link>
                )}
              </div>

              {/* Profile Intro Info */}
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">{displayName}</h1>
                  {profileData?.pronouns && (
                    <span className="text-sm text-gray-500 font-normal">({profileData.pronouns})</span>
                  )}
                </div>

                {headline && <p className="mt-1.5 text-base text-gray-800 leading-snug font-normal">{headline}</p>}

                {(company || currentPosition || profileData?.industry) && (
                  <p className="mt-2 text-sm text-gray-600 flex items-center gap-1.5 flex-wrap">
                    <Building2 size={15} className="text-gray-500 shrink-0" />
                    <span>
                      {[currentPosition, company].filter(Boolean).join(' at ')}
                    </span>
                    {profileData?.industry && (
                      <span className="text-gray-400">• {profileData.industry}</span>
                    )}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500">
                  {location && (
                    <span className="flex items-center gap-1">
                      <MapPin size={14} className="text-gray-400" />
                      {location}
                    </span>
                  )}
                  {!isOwnProfile && hasConnection && (
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                      1st
                    </span>
                  )}
                </div>

                {typeof profile.connectionCount === 'number' && <div className="mt-2 text-sm font-semibold text-[#0a66c2]">{isOwnProfile ? <Link href="/network">{profile.connectionCount >= 500 ? '500+' : profile.connectionCount} connections</Link> : <span>{profile.connectionCount >= 500 ? '500+' : profile.connectionCount} connections</span>}</div>}
                {/* Open to Work Badge */}
                {profileData?.openToWork && (
                  <div className="mt-4 rounded-xl bg-blue-50/70 border border-blue-200/60 p-3 sm:p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-sm font-semibold text-gray-900">Open to work</span>
                      </div>
                    </div>
                    {(profileData.openToWorkRoles?.length || profileData.openToWorkLocations?.length) ? (
                      <p className="mt-1 text-xs text-gray-600">
                        {[profileData.openToWorkRoles?.join(', '), profileData.openToWorkLocations?.join(', ')]
                          .filter(Boolean).join(' • ')}
                      </p>
                    ) : null}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5 pt-1">
                  {isOwnProfile ? (
                    <>
                      <Link
                        href="/profile/edit"
                        className="inline-flex h-9 items-center justify-center rounded-full bg-[#0a66c2] px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#004182]"
                      >
                        Edit profile
                      </Link>
                      <Link
                        href="/profile/sections/add"
                        className="inline-flex h-9 items-center justify-center rounded-full border border-[#0a66c2] px-5 text-sm font-semibold text-[#0a66c2] transition hover:bg-blue-50 hover:border-blue-700"
                      >
                        Add section
                      </Link>
                      <details className="relative"><summary className="cursor-pointer list-none inline-flex h-9 items-center rounded-full border border-gray-400 px-4 text-sm font-semibold">Resources</summary><div className="absolute z-30 mt-1 w-48 rounded-lg bg-white border shadow p-2 space-y-2"><Link className="block p-1" href="/profile/saved">Saved items</Link><Link className="block p-1" href="/profile/activity">Activity</Link><button className="block p-1" onClick={() => window.print()}>Print / Save as PDF</button><button className="block p-1" onClick={() => void navigator.clipboard.writeText(window.location.href)}>Copy profile link</button></div></details>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={handleConnect}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#0a66c2] px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#004182]"
                      >
                        <UserPlus size={16} />
                        {hasConnection ? 'Connected' : connectionStatus === 'PENDING' ? 'Pending' : 'Connect'}
                      </button>
                      <button
                        onClick={handleMessage}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#0a66c2] px-5 text-sm font-semibold text-[#0a66c2] transition hover:bg-blue-50"
                      >
                        <Mail size={16} />
                        Message
                      </button>
                      <button
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-400 text-gray-700 transition hover:bg-gray-100"
                        aria-label="More actions"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    </>
                  )}
                </div>

                {/* Contact Information Bar */}
                {(displayEmail || profileData?.contactPhone || profileData?.website || profileData?.customUrl) && (
                  <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-gray-600">
                    {displayEmail && (
                      <a
                        href={`mailto:${displayEmail}`}
                        className="inline-flex items-center gap-1.5 text-[#0a66c2] font-medium hover:underline"
                      >
                        <Mail size={14} className="text-gray-500" />
                        {displayEmail}
                      </a>
                    )}

                    {profileData?.contactPhone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={14} className="text-gray-500" />
                        {profileData.contactPhone}
                      </span>
                    )}

                    {profileData?.website && (
                      <a
                        href={profileData.website.startsWith('http') ? profileData.website : `https://${profileData.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#0a66c2] hover:underline"
                      >
                        <Globe size={14} className="text-gray-500" />
                        {profileData.website.replace(/^https?:\/\//, '')}
                      </a>
                    )}

                    {profileData?.customUrl && (
                      <a
                        href={`https://mxlinkin.com/in/${profileData.customUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#0a66c2] hover:underline"
                      >
                        <ExternalLink size={14} className="text-gray-500" />
                        mxlinkin.com/in/{profileData.customUrl}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 2. About Section */}
          {isSectionVisible('about') && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">About</h2>
                {isOwnProfile && (
                  <Link
                    href="/profile/edit"
                    className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition"
                    title="Edit About"
                    aria-label="Edit about"
                  >
                    <Pencil size={18} />
                  </Link>
                )}
              </div>

              <p className="text-sm sm:text-[15px] leading-relaxed text-gray-700 whitespace-pre-wrap">
                {profileData?.about ||
                  profileData?.bio ||
                  'No about information provided yet.'}
              </p>

              {(profileData?.instantMessaging ||
                profileData?.address ||
                profileData?.city ||
                profileData?.state ||
                profileData?.country ||
                profileData?.zipCode ||
                profileData?.birthday) && (
                <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-xs sm:text-sm text-gray-600">
                  {profileData?.instantMessaging && (
                    <p className="flex items-center gap-2">
                      <span className="font-semibold text-gray-700">Messaging:</span> {profileData.instantMessaging}
                    </p>
                  )}
                  {(profileData?.address ||
                    profileData?.city ||
                    profileData?.state ||
                    profileData?.country ||
                    profileData?.zipCode) && (
                    <p className="flex items-center gap-2">
                      <span className="font-semibold text-gray-700">Location:</span>
                      {[
                        profileData?.address,
                        profileData?.city,
                        profileData?.state,
                        profileData?.country,
                        profileData?.zipCode,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                  {profileData?.birthday && (
                    <p className="flex items-center gap-2">
                      <span className="font-semibold text-gray-700">Birthday:</span>{' '}
                      {new Date(profileData.birthday).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}

              {Array.isArray(profileData?.services) && profileData.services.length > 0 && (
                <div className="mt-5 border-t border-gray-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">Services offered</p>
                  <div className="flex flex-wrap gap-2">
                    {profileData.services.map((service) => (
                      <span
                        key={service}
                        className="rounded-full border border-blue-200 bg-blue-50/60 px-3.5 py-1 text-xs font-medium text-[#0a66c2]"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 3. Featured Section */}
          {isSectionVisible('featured') && featured && featured.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Featured</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Highlighted posts, articles, and projects</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {featured.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 transition hover:border-gray-300 hover:shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-[#0a66c2] font-semibold mb-2">
                        <Sparkles size={13} />
                        Featured Item
                      </div>
                      <p className="text-sm leading-relaxed text-gray-800 line-clamp-3">{item.content}</p>
                    </div>
                    <p className="mt-3 text-xs font-medium text-gray-400">
                      {formatDate(item.createdAt) || 'Recently highlighted'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. Activity Section */}
          {isSectionVisible('activity') && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Activity</h2>
                </div>
                {isOwnProfile && <button onClick={() => setShowPostComposer(true)} className="rounded-full border border-[#0a66c2] px-3 py-2 text-sm font-semibold text-[#0a66c2]">Create a post</button>}
                {/* Dedicated Show All Page exists */}
                {isOwnProfile ? (
                  <Link
                    href="/profile/activity"
                    className="text-sm font-semibold text-[#0a66c2] hover:underline hover:text-[#004182]"
                  >
                    Show all activity →
                  </Link>
                ) : (
                  <span className="text-xs sm:text-sm font-medium text-gray-500">
                    All activity
                  </span>
                )}
              </div>

              {/* Posts / Comments Tabs */}
              <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-3">
                <button
                  onClick={() => setActiveActivityTab('posts')}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    activeActivityTab === 'posts'
                      ? 'bg-[#01754f] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Posts
                </button>
                <button
                  onClick={() => setActiveActivityTab('comments')}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    activeActivityTab === 'comments'
                      ? 'bg-[#01754f] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Comments
                </button>
              </div>

              {/* Post Cards */}
              <div className="space-y-4">
                {activityLoading ? (
                  <div className="text-center py-6 text-xs text-gray-500">Loading activity...</div>
                ) : displayedActivities.length === 0 ? (
                  <div className="text-center py-6 text-sm text-gray-500">
                    No {activeActivityTab} to display yet.
                  </div>
                ) : (
                  displayedActivities.map((item) => {
                    if (item.type === 'post' && 'postData' in item && item.postData) {
                      return (
                        <PostCard
                          key={item.id}
                          post={{
                            id: item.postData.id,
                            content: item.postData.content,
                            createdAt: new Date(item.postData.createdAt),
                            author: {
                              id: item.postData.author?.id || user.id,
                              name: item.postData.author?.name || user.name || 'User',
                              image: item.postData.author?.image || user.image || null,
                              profile: item.postData.author?.profile || profileData || null,
                            },
                            _count: {
                              reactions: item.postData._count?.reactions ?? item.reactions ?? 0,
                              comments: item.postData._count?.comments ?? item.comments ?? 0,
                              shares: item.postData._count?.shares ?? 0,
                            },
                            reactions: item.postData.reactions || [],
                          }}
                          currentUserId={currentUser?.id || ''}
                          formatTimeAgo={(date: Date) => formatDate(date.toISOString()) || 'Recently'}
                          onDelete={(deletedId) => {
                            setActivityItems((prev) => prev.filter((a) => a.id !== deletedId && a.targetId !== deletedId))
                          }}
                        />
                      )
                    }

                    const isLiked = Boolean(likedPosts[item.id])
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-gray-200 bg-white p-4 transition hover:border-gray-300 hover:shadow-xs"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a66c2] to-[#004182] text-sm font-bold text-white">
                            {initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
                            <p className="truncate text-xs text-gray-500">{headline}</p>
                            <p className="text-[11px] text-gray-400 mt-0.5">{item.timestamp}</p>
                          </div>
                        </div>

                        {item.type === 'comment' && item.postPreview && (
                          <div className="mb-2 text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded p-2">
                            Replying to post: <span className="italic text-gray-700">&ldquo;{item.postPreview}&rdquo;</span>
                          </div>
                        )}

                        <p className="text-sm leading-relaxed text-gray-800 mb-3">{item.content}</p>

                        {/* Reactions stats */}
                        <div className="flex items-center justify-between text-xs text-gray-500 border-b border-gray-100 pb-2 mb-2">
                          <span className="flex items-center gap-1">
                            <span className="flex -space-x-1">
                              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0a66c2] text-[10px] text-white">👍</span>
                              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">❤️</span>
                            </span>
                            <span className="ml-1">{item.reactions + (isLiked ? 1 : 0)} reactions</span>
                          </span>
                          <span>{item.comments} {item.type === 'comment' ? 'replies' : 'comments'}</span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center justify-around pt-1 text-xs sm:text-sm font-semibold text-gray-600">
                          <button
                            onClick={() => toggleLike(item.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition hover:bg-gray-100 ${
                              isLiked ? 'text-[#0a66c2]' : 'text-gray-600'
                            }`}
                          >
                            <ThumbsUp size={15} />
                            Like
                          </button>
                          {item.targetId && item.targetId.startsWith('activity-') ? (
                            <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition hover:bg-gray-100 text-gray-600">
                              <MessageSquare size={15} />
                              Comment
                            </button>
                          ) : (
                            <Link
                              href={`/feed/${item.targetId}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition hover:bg-gray-100 text-gray-600"
                            >
                              <MessageSquare size={15} />
                              View &amp; Comment
                            </Link>
                          )}
                          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition hover:bg-gray-100 text-gray-600">
                            <Repeat2 size={15} />
                            Repost
                          </button>
                          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition hover:bg-gray-100 text-gray-600">
                            <Send size={15} />
                            Send
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </section>
          )}

          {/* 5. Experience Section with Functional (+) Add & Edit */}
          {isSectionVisible('experience') && experiences && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Experience</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <button
                        onClick={() => setShowAddExperienceModal(true)}
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Experience"
                        aria-label="Add experience"
                      >
                        <Plus size={20} />
                      </button>
                      <Link
                        href="/profile/edit/experience"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Experience"
                        aria-label="Edit experience"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {experiences.length === 0 ? (
                <div className="text-center py-6 text-sm text-gray-500">
                  No work experience added yet.
                  {isOwnProfile && (
                    <div className="mt-2">
                      <button
                        onClick={() => setShowAddExperienceModal(true)}
                        className="text-[#0a66c2] font-semibold hover:underline"
                      >
                        + Add experience
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-6">
                    {(showAllExperiences ? experiences : experiences.slice(0, 2)).map((exp: any, idx: number) => (
                      <div
                        key={exp.id || idx}
                        className="flex gap-4 border-b border-gray-100 pb-6 last:border-0 last:pb-0"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 border border-gray-200">
                          <Briefcase size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-semibold text-gray-900">{exp.title || 'Role'}</h3>
                          <p className="text-sm font-medium text-gray-800">{exp.company || 'Company'}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formatMonthYear(exp.startDate)} –{' '}
                            {exp.isCurrent || !exp.endDate ? 'Present' : formatMonthYear(exp.endDate)}
                          </p>
                          {exp.location && <p className="text-xs text-gray-500 mt-0.5">{exp.location}</p>}
                          {exp.description && (
                            <p className="mt-2.5 text-sm leading-relaxed text-gray-700">{exp.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Show All functionality: Only if multiple records exist (> 2) */}
                  {experiences.length > 2 && (
                    <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                      <button
                        onClick={() => setShowAllExperiences(!showAllExperiences)}
                        className="text-sm font-semibold text-[#0a66c2] hover:underline"
                      >
                        {showAllExperiences ? 'Show fewer' : `Show all ${experiences.length} experiences →`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* 6. Education Section with Functional (+) Add & Edit */}
          {isSectionVisible('education') && educations && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Education</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <button
                        onClick={() => setShowAddEducationModal(true)}
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Education"
                        aria-label="Add education"
                      >
                        <Plus size={20} />
                      </button>
                      <Link
                        href="/profile/edit/education"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Education"
                        aria-label="Edit education"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {educations.length === 0 ? (
                <div className="text-center py-6 text-sm text-gray-500">
                  No education details added yet.
                  {isOwnProfile && (
                    <div className="mt-2">
                      <button
                        onClick={() => setShowAddEducationModal(true)}
                        className="text-[#0a66c2] font-semibold hover:underline"
                      >
                        + Add education
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-6">
                    {(showAllEducation ? educations : educations.slice(0, 2)).map((edu: any, idx: number) => (
                      <div
                        key={edu.id || idx}
                        className="flex gap-4 border-b border-gray-100 pb-6 last:border-0 last:pb-0"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                          <GraduationCap size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-semibold text-gray-900">
                            {edu.school || edu.schoolName || 'University / Institution'}
                          </h3>
                          <p className="text-sm font-medium text-gray-800">
                            {[edu.degree || edu.degreeName, edu.fieldOfStudy].filter(Boolean).join(', ') || 'Degree'}
                          </p>
                          {(edu.startDate || edu.endDate) && (
                            <p className="mt-0.5 text-xs text-gray-500">
                              {edu.startDate ? new Date(edu.startDate).getFullYear() : ''}
                              {edu.startDate && edu.endDate ? ' – ' : ''}
                              {edu.endDate ? new Date(edu.endDate).getFullYear() : edu.startDate ? 'Present' : ''}
                            </p>
                          )}
                          {edu.grade && (
                            <p className="mt-1 text-xs text-gray-600">Grade: {edu.grade}</p>
                          )}
                          {edu.activities && (
                            <p className="mt-1 text-xs text-gray-600">Activities: {edu.activities}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Show All functionality: Only if multiple records exist (> 2) */}
                  {educations.length > 2 && (
                    <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                      <button
                        onClick={() => setShowAllEducation(!showAllEducation)}
                        className="text-sm font-semibold text-[#0a66c2] hover:underline"
                      >
                        {showAllEducation ? 'Show fewer' : `Show all ${educations.length} education records →`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* 7. Skills Section with Functional (+) Add & Edit */}
          {isSectionVisible('skills') && skills && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Skills</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <button
                        onClick={() => setShowAddSkillsModal(true)}
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Skill"
                        aria-label="Add skill"
                      >
                        <Plus size={20} />
                      </button>
                      <Link
                        href="/profile/edit/skills"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Skills"
                        aria-label="Edit skills"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {skills.length === 0 ? (
                <div className="text-center py-6 text-sm text-gray-500">
                  No skills added yet.
                  {isOwnProfile && (
                    <div className="mt-2">
                      <button
                        onClick={() => setShowAddSkillsModal(true)}
                        className="text-[#0a66c2] font-semibold hover:underline"
                      >
                        + Add skills
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {(showAllSkills ? skills : skills.slice(0, 5)).map((skill: any) => (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                      >
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{skill.name}</p>
                          <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                            <Users size={12} className="text-gray-400" />
                            {skill._count?.endorsements ?? 0} endorsements
                          </p>
                        </div>
                        {!isOwnProfile && (
                          <button className="rounded-full border border-[#0a66c2] px-3.5 py-1 text-xs font-semibold text-[#0a66c2] transition hover:bg-blue-50">
                            Endorse
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Show All functionality: Only if more than 5 skills exist */}
                  {skills.length > 5 && (
                    <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                      <button
                        onClick={() => setShowAllSkills(!showAllSkills)}
                        className="text-sm font-semibold text-[#0a66c2] hover:underline"
                      >
                        {showAllSkills ? 'Show fewer' : `Show all ${skills.length} skills →`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* 8. Certifications Section */}
          {isSectionVisible('certifications') && certifications && certifications.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Licenses & Certifications</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/certifications"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Certification"
                        aria-label="Add certification"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/certifications"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Certifications"
                        aria-label="Edit certifications"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-5">
                {certifications.slice(0, 2).map((cert: any) => (
                  <div key={cert.id} className="flex gap-4 border-b border-gray-100 pb-5 last:border-0 last:pb-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-200">
                      <Award size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm sm:text-base">{cert.name}</p>
                      <p className="text-sm text-gray-700">{cert.issuingOrganization}</p>
                      <p className="mt-0.5 text-xs text-gray-500">Issued {formatDate(cert.issueDate) || 'N/A'}</p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Show all link: only if > 2 records */}
              {certifications.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link
                    href="/profile/certifications"
                    className="text-sm font-semibold text-[#0a66c2] hover:underline"
                  >
                    Show all {certifications.length} certifications →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 9. Projects Section */}
          {isSectionVisible('projects') && projects && projects.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Projects</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/projects"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Project"
                        aria-label="Add project"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/projects"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Projects"
                        aria-label="Edit projects"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                {projects.slice(0, 2).map((project: any) => (
                  <div key={project.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{project.name}</p>
                    {project.description && (
                      <p className="mt-1 text-sm leading-relaxed text-gray-600 line-clamp-2">{project.description}</p>
                    )}
                    <p className="mt-1.5 text-xs text-gray-500">
                      {formatMonthYear(project.startDate)} –{' '}
                      {project.currentlyWorking ? 'Present' : formatMonthYear(project.endDate)}
                    </p>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 2 records */}
              {projects.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link href="/profile/projects" className="text-sm font-semibold text-[#0a66c2] hover:underline">
                    Show all {projects.length} projects →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 10. Publications Section */}
          {isSectionVisible('publications') && publications && publications.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Publications</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/publications"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Publication"
                        aria-label="Add publication"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/publications"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Publications"
                        aria-label="Edit publications"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                {publications.slice(0, 2).map((pub: any) => (
                  <div key={pub.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{pub.title}</p>
                    <p className="text-sm text-gray-700">{pub.publisher}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{formatDate(pub.publicationDate) || 'Date not set'}</p>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 2 records */}
              {publications.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link href="/profile/publications" className="text-sm font-semibold text-[#0a66c2] hover:underline">
                    Show all {publications.length} publications →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 11. Patents Section */}
          {isSectionVisible('patents') && patents && patents.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Patents</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/patents"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Patent"
                        aria-label="Add patent"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/patents"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Patents"
                        aria-label="Edit patents"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                {patents.slice(0, 2).map((patent: any) => (
                  <div key={patent.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{patent.title}</p>
                    <p className="text-sm text-gray-700">
                      {patent.patentOffice} • {patent.patentNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {patent.status === 'pending' ? 'Patent pending' : 'Patent issued'}
                    </p>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 2 records */}
              {patents.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link href="/profile/patents" className="text-sm font-semibold text-[#0a66c2] hover:underline">
                    Show all {patents.length} patents →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 12. Honors Section */}
          {isSectionVisible('honors') && honors && honors.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Honors & Awards</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/honors"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Honor"
                        aria-label="Add honor"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/honors"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Honors"
                        aria-label="Edit honors"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                {honors.slice(0, 2).map((honor: any) => (
                  <div key={honor.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{honor.title}</p>
                    <p className="text-sm text-gray-700">{honor.issuer}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{formatDate(honor.issueDate) || 'Date not set'}</p>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 2 records */}
              {honors.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link href="/profile/honors" className="text-sm font-semibold text-[#0a66c2] hover:underline">
                    Show all {honors.length} honors →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 13. Volunteer Section */}
          {isSectionVisible('volunteer') && volunteers && volunteers.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Volunteer Experience</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/volunteer"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Volunteer Experience"
                        aria-label="Add volunteer experience"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/volunteer"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Volunteer"
                        aria-label="Edit volunteer"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-4">
                {volunteers.slice(0, 2).map((vol: any) => (
                  <div key={vol.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{vol.role}</p>
                    <p className="text-sm text-gray-700">{vol.organization}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{vol.cause}</p>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 2 records */}
              {volunteers.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link href="/profile/volunteer" className="text-sm font-semibold text-[#0a66c2] hover:underline">
                    Show all {volunteers.length} volunteer experiences →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 14. Languages Section */}
          {isSectionVisible('languages') && languages && languages.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Languages</h2>
                <div className="flex items-center gap-1">
                  {isOwnProfile && (
                    <>
                      <Link
                        href="/profile/languages"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Add Language"
                        aria-label="Add language"
                      >
                        <Plus size={20} />
                      </Link>
                      <Link
                        href="/profile/languages"
                        className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition"
                        title="Edit Languages"
                        aria-label="Edit languages"
                      >
                        <Pencil size={18} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                {languages.slice(0, 3).map((lang: any) => (
                  <div
                    key={lang.id}
                    className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                  >
                    <p className="font-semibold text-gray-900 text-sm">{lang.language}</p>
                    <span className="rounded-full bg-gray-100 px-3 py-0.5 text-xs font-medium text-gray-600">
                      {String(lang.proficiency || '').replaceAll('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 3 records */}
              {languages.length > 3 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link href="/profile/languages" className="text-sm font-semibold text-[#0a66c2] hover:underline">
                    Show all {languages.length} languages →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 15. Recommendations Section */}
          {isSectionVisible('recommendations') && recommendations && recommendations.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Recommendations</h2>
              </div>
              <div className="space-y-4">
                {recommendations.slice(0, 2).map((rec) => (
                  <div key={rec.id} className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{rec.title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-700">{rec.content}</p>
                    <p className="mt-2.5 text-xs text-gray-500 font-medium">
                      {rec.giver?.name || 'A connection'}
                      {rec.relationship ? ` • ${rec.relationship}` : ''}
                    </p>
                  </div>
                ))}
              </div>
              {/* Show all: only if > 2 records */}
              {recommendations.length > 2 && (
                <div className="mt-5 pt-3 border-t border-gray-100 text-center">
                  <Link
                    href={`/profile/${userId}/recommendations`}
                    className="text-sm font-semibold text-[#0a66c2] hover:underline"
                  >
                    Show all {recommendations.length} recommendations →
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 16. Courses Section */}
          {isSectionVisible('courses') && courses && courses.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">Courses</h2>
                <span className="text-xs text-gray-500 font-medium">Learning activity</span>
              </div>
              <div className="space-y-4">
                {courses.slice(0, 2).map((enrollment) => (
                  <div key={enrollment.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">{enrollment.course.title}</p>
                    <p className="text-xs sm:text-sm text-gray-600">
                      {[enrollment.course.category, enrollment.course.level].filter(Boolean).join(' • ')}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      <span className={enrollment.completedAt ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'}>
                        {enrollment.completedAt ? '✓ Completed' : '○ In progress'}
                      </span>{' '}
                      • Enrolled {formatDate(enrollment.enrolledAt) || 'recently'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 17. Organizations Section */}
          {isSectionVisible('organizations') && organizations && organizations.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Organizations</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Professional affiliations and memberships</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {organizations.slice(0, 12).map((org) => (
                  <span
                    key={org}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-4 py-1.5 text-xs sm:text-sm font-medium text-gray-800 transition hover:bg-gray-100"
                  >
                    <Building2 size={14} className="text-gray-500" />
                    {org}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 18. Causes Section */}
          {isSectionVisible('causes') && causes && causes.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Causes</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Causes that I care about and support</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {causes.map((cause) => (
                  <span
                    key={cause}
                    className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-medium text-emerald-700"
                  >
                    {cause}
                  </span>
                ))}
              </div>
            </section>
          )}

        </div>

        {/* Right Column: Profile Recommendations & Information */}
        <aside className="lg:col-span-4 space-y-4 sm:space-y-6">
          {/* Promoted / Public Profile Card */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Promoted</span>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4">
              <p className="font-semibold text-gray-900 text-sm">Explore relevant career opportunities</p>
              <p className="mt-1 text-xs text-gray-600 leading-relaxed">
                Get recommended job matches and stay up to date with modern tech trends.
              </p>
              <Link
                href="/jobs"
                className="mt-3.5 inline-flex w-full items-center justify-center rounded-full border border-[#0a66c2] py-1.5 text-xs font-semibold text-[#0a66c2] transition hover:bg-blue-50"
              >
                Explore Jobs
              </Link>
            </div>
          </section>

        </aside>
      </div>

      {/* QA: use the same composer as Feed, including media and draft controls. */}
      {isOwnProfile && <CreatePostModal isOpen={showPostComposer} onClose={() => setShowPostComposer(false)} userName={displayName} userImage={user.image} onPostCreated={() => { setActiveActivityTab("posts"); setActivityRevision(v=>v+1); void handleRecordAdded(); router.refresh() }} />}
      {/* Add Education Modal */}
      {showAddEducationModal && (
        <AddEducationModal
          isOpen={showAddEducationModal}
          userId={userId}
          onClose={() => setShowAddEducationModal(false)}
          onSuccess={() => {
            setShowAddEducationModal(false)
            handleRecordAdded()
          }}
        />
      )}

      {/* Add Experience Modal */}
      {showAddExperienceModal && (
        <AddExperienceModal
          isOpen={showAddExperienceModal}
          userId={userId}
          onClose={() => setShowAddExperienceModal(false)}
          onSuccess={() => {
            setShowAddExperienceModal(false)
            handleRecordAdded()
          }}
        />
      )}

      {/* Add Skills Modal */}
      {showAddSkillsModal && (
        <AddSkillsModal
          isOpen={showAddSkillsModal}
          userId={userId}
          onClose={() => setShowAddSkillsModal(false)}
          onSuccess={() => {
            setShowAddSkillsModal(false)
            handleRecordAdded()
          }}
        />
      )}
    </>
  )
}
