import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

type Frequency = 'Daily' | 'Weekly' | 'Bi-weekly' | 'Monthly'

type NewsletterIssue = {
  id: string
  title: string
  publishedAt: string
  viewCount: number
  reactionCount: number
  commentCount: number
  openRate: number
}

type NewsletterSummary = {
  id: string
  key: string
  title: string
  subject: string
  description: string
  frequency: Frequency
  subscribers: number
  status: 'draft' | 'active' | 'paused'
  createdDate: string
  nextSend: string | null
  openRate: number
  issueCount: number
  issues: NewsletterIssue[]
}

function inferFrequency(dates: Date[]): Frequency {
  if (dates.length < 2) {
    return 'Weekly'
  }

  const sorted = [...dates].sort((a, b) => b.getTime() - a.getTime())
  const intervals: number[] = []

  for (let index = 0; index < sorted.length - 1; index += 1) {
    const diffMs = sorted[index].getTime() - sorted[index + 1].getTime()
    intervals.push(Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24))))
  }

  const average = intervals.reduce((sum, value) => sum + value, 0) / intervals.length

  if (average <= 3) return 'Daily'
  if (average <= 10) return 'Weekly'
  if (average <= 20) return 'Bi-weekly'
  return 'Monthly'
}

function getNextSendDate(lastPublishedAt: Date, frequency: Frequency): string {
  const next = new Date(lastPublishedAt)

  if (frequency === 'Daily') next.setDate(next.getDate() + 1)
  if (frequency === 'Weekly') next.setDate(next.getDate() + 7)
  if (frequency === 'Bi-weekly') next.setDate(next.getDate() + 14)
  if (frequency === 'Monthly') next.setMonth(next.getMonth() + 1)

  return next.toISOString().split('T')[0]
}

function extractNewsletterKey(tags: unknown): string {
  if (!Array.isArray(tags)) {
    return 'general'
  }

  for (const tag of tags) {
    if (typeof tag === 'string' && tag.toLowerCase().startsWith('newsletter:')) {
      const key = tag.slice('newsletter:'.length).trim().toLowerCase()
      return key || 'general'
    }
  }

  return 'general'
}

function titleFromKey(key: string): string {
  if (key === 'general') {
    return 'General Newsletter'
  }

  return key
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') + ' Newsletter'
}

export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    const [subscriberCount, articles] = await Promise.all([
      prisma.follow.count({ where: { followeeId: userId } }),
      prisma.article.findMany({
        where: {
          authorId: userId,
          isDraft: false,
          publishedAt: { not: null }
        },
        orderBy: { publishedAt: 'desc' },
        include: {
          _count: {
            select: {
              reactions: true,
              comments: true
            }
          }
        }
      })
    ])

    const grouped = new Map<string, typeof articles>()
    for (const article of articles) {
      const key = extractNewsletterKey(article.tags)
      const existing = grouped.get(key) ?? []
      existing.push(article)
      grouped.set(key, existing)
    }

    const newsletters: NewsletterSummary[] = []

    for (const [key, groupArticles] of grouped.entries()) {
      const sorted = [...groupArticles].sort(
        (a, b) => new Date(b.publishedAt as Date).getTime() - new Date(a.publishedAt as Date).getTime()
      )

      const publishedDates = sorted
        .map((item) => item.publishedAt)
        .filter((item): item is Date => item instanceof Date)

      const firstPublishedAt = publishedDates[publishedDates.length - 1]
      const latestPublishedAt = publishedDates[0]
      const frequency = inferFrequency(publishedDates)
      const daysSinceLatest = Math.floor((Date.now() - latestPublishedAt.getTime()) / (1000 * 60 * 60 * 24))
      const status: NewsletterSummary['status'] = daysSinceLatest > 45 ? 'paused' : 'active'

      const issues: NewsletterIssue[] = sorted.map((issue) => {
        const denominator = Math.max(issue.viewCount, 1)
        const openRate = Number((((issue._count.reactions + issue._count.comments) / denominator) * 100).toFixed(1))

        return {
          id: issue.id,
          title: issue.title,
          publishedAt: (issue.publishedAt as Date).toISOString(),
          viewCount: issue.viewCount,
          reactionCount: issue._count.reactions,
          commentCount: issue._count.comments,
          openRate
        }
      })

      const avgOpenRate = issues.length
        ? Number((issues.reduce((sum, item) => sum + item.openRate, 0) / issues.length).toFixed(1))
        : 0

      newsletters.push({
        id: `${userId}:${key}`,
        key,
        title: titleFromKey(key),
        subject: sorted[0]?.title || 'Newsletter Issue',
        description: `Automated newsletter analytics for ${titleFromKey(key).toLowerCase()}.`,
        frequency,
        subscribers: subscriberCount,
        status,
        createdDate: firstPublishedAt.toISOString().split('T')[0],
        nextSend: getNextSendDate(latestPublishedAt, frequency),
        openRate: avgOpenRate,
        issueCount: issues.length,
        issues
      })
    }

    return NextResponse.json({ newsletters })
  } catch (error) {
    console.error('Failed to load newsletters:', error)
    return NextResponse.json({ error: 'Failed to load newsletters' }, { status: 500 })
  }
}
