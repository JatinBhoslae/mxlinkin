import { Suspense } from 'react'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import NetworkClient, { NetworkInitialData } from '@/app/network/NetworkClient'
import { prisma } from '@/lib/db'
import { getNewsletterSubscriptionCount } from '@/lib/newsletter-subs'

export const dynamic = 'force-dynamic'

export default async function NetworkPage() {
  const session = await auth()

  if (!session?.user?.email) {
    redirect('/auth/signin')
  }

  // Find user in database
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      profile: { select: { id: true } },
    },
  })

  if (!user) {
    redirect('/auth/signin')
  }

  const userId = user.id

  // 1. Fetch actual database summary counts in parallel
  const [
    connectionsCount,
    followingCount,
    followersCount,
    groupsCount,
    eventsOrganizerCount,
    eventsAttendeeCount,
    pagesCount,
    invitationsCount,
    verificationsCount,
  ] = await Promise.all([
    prisma.connection.count({
      where: {
        status: 'ACCEPTED',
        OR: [{ fromUserId: userId }, { toUserId: userId }],
      },
    }),
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.follow.count({ where: { followeeId: userId } }),
    prisma.groupMember.count({ where: { userId, status: 'ACTIVE' } }),
    prisma.event.count({ where: { organizerId: userId } }),
    prisma.eventAttendee.count({ where: { userId } }),
    prisma.companyFollower.count({ where: { userId } }),
    prisma.connection.count({ where: { toUserId: userId, status: 'PENDING' } }),
    prisma.userBadge.count({
      where: {
        badge: { badgeType: 'VERIFICATION' },
        user: {
          OR: [
            { connections: { some: { toUserId: userId, status: 'ACCEPTED' } } },
            { connectionsTo: { some: { fromUserId: userId, status: 'ACCEPTED' } } },
            { id: userId },
          ],
        },
      },
    }),
  ])

  const newslettersCount = getNewsletterSubscriptionCount(userId)

  // 2. Fetch pending incoming invitations
  const incomingInvitations = await prisma.connection.findMany({
    where: { toUserId: userId, status: 'PENDING' },
    include: {
      fromUser: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
          profile: {
            select: {
              headline: true,
              company: true,
              experiences: {
                orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                take: 1,
                select: { title: true, company: true },
              },
            },
          },
          userBadges: {
            where: { badge: { badgeType: 'VERIFICATION' } },
            select: { id: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  })

  // Format invitations
  const formattedInvitations = incomingInvitations.map((inv) => ({
    id: inv.id,
    fromUserId: inv.fromUserId,
    toUserId: inv.toUserId,
    status: inv.status,
    createdAt: inv.createdAt.toISOString(),
    note: inv.note,
    fromUser: inv.fromUser
      ? {
          id: inv.fromUser.id,
          name: inv.fromUser.name,
          image: inv.fromUser.image,
          email: inv.fromUser.email,
          profile: inv.fromUser.profile,
          userBadges: inv.fromUser.userBadges,
        }
      : undefined,
    metadata: {
      mutualConnectionsCount: 0,
      followsYou: false,
    },
  }))

  // 3. Fetch People You May Know (exclude self, existing connections, pending requests)
  const existingConnections = await prisma.connection.findMany({
    where: {
      OR: [{ fromUserId: userId }, { toUserId: userId }],
    },
    select: { fromUserId: true, toUserId: true },
  })
  const excludedUserIds = new Set<string>([userId])
  existingConnections.forEach((c) => {
    excludedUserIds.add(c.fromUserId === userId ? c.toUserId : c.fromUserId)
  })

  const suggestedUsers = await prisma.user.findMany({
    where: {
      id: { notIn: Array.from(excludedUserIds) },
    },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      profile: {
        select: {
          headline: true,
          company: true,
          experiences: {
            orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
            take: 1,
            select: { title: true, company: true },
          },
        },
      },
      userBadges: {
        where: { badge: { badgeType: 'VERIFICATION' } },
        select: { id: true },
      },
    },
    take: 12,
    orderBy: { createdAt: 'desc' },
  })

  const formattedSuggestions = suggestedUsers.map((u) => ({
    id: u.id,
    name: u.name || 'MXLinkin Member',
    email: u.email,
    image: u.image,
    headline:
      u.profile?.experiences?.[0]?.title ||
      u.profile?.headline ||
      'Professional Member',
    company:
      u.profile?.experiences?.[0]?.company || u.profile?.company || null,
    isVerified: (u.userBadges?.length || 0) > 0,
    mutualConnections: 0,
  }))

  // 4. Fetch Profile Viewers
  const profileViews = user.profile?.id
    ? await prisma.profileView.findMany({
        where: {
          profileId: user.profile.id,
          viewerId: { not: null, notIn: [userId] },
        },
        orderBy: { viewedAt: 'desc' },
        take: 8,
        include: {
          viewer: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: {
                  headline: true,
                  company: true,
                  experiences: {
                    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                    take: 1,
                    select: { title: true, company: true },
                  },
                },
              },
              userBadges: {
                where: { badge: { badgeType: 'VERIFICATION' } },
                select: { id: true },
              },
            },
          },
        },
      })
    : []

  const formattedViewers = []
  const seenViewerIds = new Set<string>()

  for (const v of profileViews) {
    if (!v.viewer || seenViewerIds.has(v.viewer.id)) continue
    seenViewerIds.add(v.viewer.id)
    formattedViewers.push({
      id: v.viewer.id,
      name: v.viewer.name || 'MXLinkin Member',
      image: v.viewer.image,
      headline:
        v.viewer.profile?.experiences?.[0]?.title ||
        v.viewer.profile?.headline ||
        'Professional Member',
      company:
        v.viewer.profile?.experiences?.[0]?.company ||
        v.viewer.profile?.company ||
        null,
      isVerified: (v.viewer.userBadges?.length || 0) > 0,
      viewedAt: v.viewedAt.toISOString(),
    })
  }

  // If fewer than 4 profile views, supplement with active members
  if (formattedViewers.length < 4) {
    seenViewerIds.add(userId)
    const supplementalViewers = await prisma.user.findMany({
      where: { id: { notIn: Array.from(seenViewerIds) } },
      select: {
        id: true,
        name: true,
        image: true,
        profile: {
          select: {
            headline: true,
            company: true,
            experiences: {
              orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
              take: 1,
              select: { title: true, company: true },
            },
          },
        },
        userBadges: {
          where: { badge: { badgeType: 'VERIFICATION' } },
          select: { id: true },
        },
      },
      take: 6 - formattedViewers.length,
      orderBy: { createdAt: 'desc' },
    })

    for (const u of supplementalViewers) {
      formattedViewers.push({
        id: u.id,
        name: u.name || 'MXLinkin Member',
        image: u.image,
        headline:
          u.profile?.experiences?.[0]?.title ||
          u.profile?.headline ||
          'Professional Member',
        company:
          u.profile?.experiences?.[0]?.company ||
          u.profile?.company ||
          null,
        isVerified: (u.userBadges?.length || 0) > 0,
        viewedAt: new Date().toISOString(),
      })
    }
  }

  // 5. Companies
  const dbCompanies = await prisma.company.findMany({
    take: 6,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { followers: true, jobs: true } },
    },
  })

  const formattedCompanies = dbCompanies.map((c) => ({
    id: c.id,
    name: c.name,
    logoUrl: c.logoUrl,
    industry: c.industry || 'Technology & Services',
    followersCount: c._count.followers,
  }))

  // 6. Catch up activities
  const recentPosts = await prisma.post.findMany({
    where: { authorId: { not: userId } },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: { select: { headline: true, company: true } },
          userBadges: {
            where: { badge: { badgeType: 'VERIFICATION' } },
            select: { id: true },
          },
        },
      },
      _count: { select: { reactions: true, comments: true } },
    },
    take: 5,
    orderBy: { createdAt: 'desc' },
  })

  const recentExperiences = await prisma.experience.findMany({
    where: { profile: { userId: { not: userId } } },
    include: {
      profile: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              userBadges: {
                where: { badge: { badgeType: 'VERIFICATION' } },
                select: { id: true },
              },
            },
          },
        },
      },
    },
    take: 5,
    orderBy: { startDate: 'desc' },
  })

  const formattedActivities = []

  for (const exp of recentExperiences) {
    if (!exp.profile?.user) continue
    formattedActivities.push({
      id: `exp-${exp.id}`,
      type: 'JOB_CHANGE',
      actor: {
        id: exp.profile.user.id,
        name: exp.profile.user.name || 'Professional Member',
        image: exp.profile.user.image,
        headline: `${exp.title} at ${exp.company}`,
        isVerified: (exp.profile.user.userBadges?.length || 0) > 0,
      },
      title: `${exp.profile.user.name} started a new position`,
      description: `${exp.title} at ${exp.company}`,
      timeAgo: 'Recently',
      date: exp.startDate.toISOString(),
    })
  }

  for (const post of recentPosts) {
    formattedActivities.push({
      id: `post-${post.id}`,
      type: 'POST_SHARED',
      actor: {
        id: post.author.id,
        name: post.author.name || 'Professional Member',
        image: post.author.image,
        headline:
          post.author.profile?.headline ||
          post.author.profile?.company ||
          'Community Contributor',
        isVerified: (post.author.userBadges?.length || 0) > 0,
      },
      title: `${post.author.name} shared an update`,
      description:
        post.content.slice(0, 140) + (post.content.length > 140 ? '...' : ''),
      timeAgo: 'Recently',
      date: post.createdAt.toISOString(),
      stats: {
        reactions: post._count.reactions,
        comments: post._count.comments,
      },
    })
  }

  const initialData: NetworkInitialData = {
    summary: {
      connections: connectionsCount,
      following: followingCount,
      followers: followersCount,
      groups: groupsCount,
      events: eventsOrganizerCount + eventsAttendeeCount,
      pages: pagesCount,
      newsletters: newslettersCount,
      invitations: invitationsCount,
      verifications: verificationsCount,
    },
    invitations: formattedInvitations,
    suggestions: formattedSuggestions,
    profileViewers: formattedViewers,
    companies: formattedCompanies,
    activities: formattedActivities,
    currentUserId: userId,
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F4F2EE]">
      <Header />
      <main className="flex-1 py-4 sm:py-5">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1140px] px-3 sm:px-4 lg:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
                <div className="lg:col-span-4 xl:col-span-3">
                  <div className="h-64 rounded-xl border border-[#E5E7EB] bg-white p-4 animate-pulse" />
                </div>
                <div className="lg:col-span-8 xl:col-span-9 space-y-4">
                  <div className="h-12 rounded-xl border border-[#E5E7EB] bg-white animate-pulse" />
                  <div className="h-48 rounded-xl border border-[#E5E7EB] bg-white animate-pulse" />
                </div>
              </div>
            </div>
          }
        >
          <NetworkClient initialData={initialData} />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
