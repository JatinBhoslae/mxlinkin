import { auth } from '@/auth'

import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { prisma } from '@/lib/db'
import FeedClient from './FeedClient'
import { FeedLeftSidebar, CompanyInfo } from '@/components/FeedLeftSidebar'
import { FeedRightSidebar } from '@/components/FeedRightSidebar'
import { getLiveNews, NewsItem } from '@/lib/news'
import { getFeedRecommendations } from '@/lib/recommendations-engine'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function FeedPage() {
  const session = await auth()

  let user: any = null
  let companyDetails: CompanyInfo | null = null
  let profileViewersCount = 0
  let postImpressionsCount = 0
  let initialNews: NewsItem[] = []
  let formattedPosts: any[] = []
  let formattedCandidates: any[] = []

  if (session?.user?.email) {
    user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      profile: {
        include: {
          experiences: {
            orderBy: [
              { isCurrent: 'desc' },
              { startDate: 'desc' },
            ],
            take: 1,
          },
        },
      },
      companyAdminRoles: {
        include: {
          company: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
            },
          },
        },
      },
    },
  })

    if (user) {
      // 1. Resolve actual company details from logged-in user's profile/experience
      const currentExperience = user.profile?.experiences?.[0]
      const userCompanyName = currentExperience?.company || user.profile?.company || null

      if (userCompanyName && userCompanyName.trim()) {
        const cleanCompanyName = userCompanyName.trim()
        const matchedCompany = await prisma.company.findFirst({
          where: {
            name: {
              equals: cleanCompanyName,
              mode: 'insensitive',
            },
          },
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        })

        companyDetails = {
          id: matchedCompany?.id,
          name: matchedCompany?.name || cleanCompanyName,
          logoUrl: matchedCompany?.logoUrl || null,
        }
      } else if (user.companyAdminRoles?.[0]?.company) {
        companyDetails = {
          id: user.companyAdminRoles[0].company.id,
          name: user.companyAdminRoles[0].company.name,
          logoUrl: user.companyAdminRoles[0].company.logoUrl || null,
        }
      }

      // 2. Fetch real analytics data for the logged-in user
      const [profileViewers, postsAggregate, postAnalyticsAggregate] = await Promise.all([
        user.profile?.id
          ? prisma.profileView.count({
              where: { profileId: user.profile.id },
            })
          : 0,
        prisma.post.aggregate({
          _sum: { viewCount: true },
          where: { authorId: user.id },
        }),
        prisma.postAnalytics.aggregate({
          _sum: { impressions: true },
          where: { post: { authorId: user.id } },
        }),
      ])

      postImpressionsCount = Math.max(
        postsAggregate._sum.viewCount ?? 0,
        postAnalyticsAggregate._sum.impressions ?? 0,
      )
      profileViewersCount = profileViewers

      // 3. Fetch real live news
      try {
        initialNews = await getLiveNews(8)
      } catch (err) {
        console.error('Failed to prefetch news for feed:', err)
      }

      // Prefetch the same personalized candidates used by the For You API feed.
      const posts = (await getFeedRecommendations(user.id, 100))
        .sort((a: any, b: any) =>
          b._count.reactions - a._count.reactions ||
          b._count.comments - a._count.comments ||
          b._count.shares - a._count.shares ||
          b.createdAt.getTime() - a.createdAt.getTime(),
        )
        .slice(0, 20)

      // Fetch recommended candidates for "Recommended for you" cards in Center Feed
      const candidates = await prisma.user.findMany({
        where: {
          id: { not: user.id },
        },
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              headline: true,
              location: true,
              experiences: {
                where: { isCurrent: true },
                select: {
                  title: true,
                  company: true,
                },
                take: 1,
              },
            },
          },
          _count: {
            select: {
              followers: true,
            },
          },
        },
        take: 6,
        orderBy: {
          createdAt: 'desc',
        },
      })

      // Transform posts to match FeedClient interface
      formattedPosts = posts.map((post: any) => ({
        ...post,
        createdAt: post.createdAt.toISOString(),
        userReaction: post.reactions.find(
          (reaction: { userId: string; type: string }) => reaction.userId === user.id
        )?.type || null,
        poll: post.poll
          ? {
              ...post.poll,
              userVoteOptionId: post.poll.options.find((option: {
                id: string
                votes: Array<{ userId: string }>
              }) =>
                option.votes.some((vote: { userId: string }) => vote.userId === user.id),
              )?.id ?? null,
            }
          : null,
      }))

      // Transform recommended candidates
      formattedCandidates = candidates.map((c: any) => ({
        id: c.id,
        name: c.name,
        image: c.image,
        headline: c.profile?.experiences?.[0]
          ? `${c.profile.experiences[0].title} at ${c.profile.experiences[0].company}`
          : c.profile?.headline || 'Software Engineer @ TechCorp | Community Builder',
        location: c.profile?.location || null,
        followersCount: c._count.followers || 7,
          }))
    }
  } else {
    // Public feed: fetch general live news for logged-out users
    try {
      initialNews = await getLiveNews(8)
    } catch (err) {
      console.error('Failed to prefetch news for feed:', err)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F4F2EE]">
      <Header />
      <main className="flex-1 py-4 sm:py-5">
        <div className="mx-auto max-w-[1140px] px-3 sm:px-4 lg:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6">
            {/* 1. Left Sidebar (shown only when logged in) */}
            {user ? (
              <div className="hidden md:block md:col-span-4 lg:col-span-3">
                <FeedLeftSidebar
                  user={user}
                  profile={user.profile}
                  companyDetails={companyDetails}
                  analytics={{
                    profileViewers: profileViewersCount,
                    postImpressions: postImpressionsCount,
                  }}
                  companyAdminRoles={user.companyAdminRoles}
                />
              </div>
            ) : null}

            {/* 2. Center Feed */}
            <div className="col-span-1 md:col-span-8 lg:col-span-6">
              {user ? (
                <FeedClient
                  initialPosts={formattedPosts}
                  currentUserId={user.id}
                  currentUserImage={user.image || user.profile?.photoUrl || null}
                  currentUserName={user.name || null}
                  recommendedCandidates={formattedCandidates}
                />
              ) : (
                <div className="rounded-lg border bg-white p-6 text-center">
                  <Link href="/auth/signin?callbackUrl=%2Ffeed" className="font-semibold text-blue-700 hover:underline">
                    Sign in to see your feed
                  </Link>
                </div>
              )}
            </div>

            {/* 3. Right Sidebar – Combined News & Puzzles Single Card */}
            <div className="hidden lg:block lg:col-span-3">
              <FeedRightSidebar initialNews={initialNews} />
            </div>
          </div>
        </div>
      </main>
      <div className="px-4 pb-6 lg:hidden">
        <Footer variant="compact" />
      </div>
    </div>
  )
}
