import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'

type AnalyticsType = 'profile' | 'content' | 'jobs' | 'sales'

type SeriesPoint = {
  date: string
  primary: number
  secondary?: number
}

export type AnalyticsResult = {
  total: number
  comparisonTotal: number
  change: number
  secondaryTotal?: number
  comparisonSecondaryTotal?: number
  secondaryChange?: number
  series: SeriesPoint[]
  topItems: Array<{ label: string; value: number }>
}

function parseDates(from?: string | null, to?: string | null) {
  const end = to ? new Date(to) : new Date()
  const start = from ? new Date(from) : new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Invalid date range')
  }
  return { start, end }
}

function previousRange(start: Date, end: Date) {
  const diffMs = end.getTime() - start.getTime()
  const prevEnd = new Date(start.getTime() - 1)
  const prevStart = new Date(prevEnd.getTime() - diffMs)
  return { prevStart, prevEnd }
}

function bucketByDay<T extends { createdAt?: Date; viewedAt?: Date }>(
  items: T[],
  start: Date,
  end: Date,
  primaryKey: keyof T,
  secondaryKey?: keyof T
): SeriesPoint[] {
  const series: Record<string, SeriesPoint> = {}
  const cursor = new Date(start)
  while (cursor <= end) {
    const key = cursor.toISOString().split('T')[0]
    series[key] = { date: key, primary: 0, secondary: secondaryKey ? 0 : undefined }
    cursor.setDate(cursor.getDate() + 1)
  }

  items.forEach(item => {
    const dateValue = (item[primaryKey] as Date | undefined) || (item.viewedAt as Date | undefined)
    if (!dateValue) return
    const key = dateValue.toISOString().split('T')[0]
    if (!series[key]) return
    series[key].primary += 1
    if (secondaryKey) {
      const secondaryVal = series[key].secondary ?? 0
      series[key].secondary = secondaryVal + 1
    }
  })

  return Object.values(series)
}

export async function requireSessionUserId() {
  const session = await auth()
  if (!session?.user?.id) throw new Error('Unauthorized')
  return session.user.id
}

export async function computeAnalytics(
  type: AnalyticsType,
  userId: string,
  from?: string | null,
  to?: string | null
): Promise<AnalyticsResult> {
  const { start, end } = parseDates(from, to)
  const { prevStart, prevEnd } = previousRange(start, end)

  if (type === 'profile') {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } })
    if (!profile) throw new Error('Profile not found')

    const [currentViews, previousViews] = await Promise.all([
      prisma.profileView.findMany({
        where: { profileId: profile.id, viewedAt: { gte: start, lte: end } },
        select: { viewedAt: true, viewerId: true }
      }),
      prisma.profileView.findMany({
        where: { profileId: profile.id, viewedAt: { gte: prevStart, lte: prevEnd } },
        select: { viewedAt: true, viewerId: true }
      }),
    ])

    const total = currentViews.length
    const comparisonTotal = previousViews.length || 1
    const change = ((total - comparisonTotal) / comparisonTotal) * 100

    const unique = new Set(currentViews.map(v => v.viewerId || 'anon')).size
    const prevUnique = new Set(previousViews.map(v => v.viewerId || 'anon')).size || 1
    const secondaryChange = ((unique - prevUnique) / prevUnique) * 100

    return {
      total,
      comparisonTotal,
      change,
      secondaryTotal: unique,
      comparisonSecondaryTotal: prevUnique,
      secondaryChange,
      series: bucketByDay(currentViews, start, end, 'viewedAt'),
      topItems: []
    }
  }

  if (type === 'content') {
    const posts = await prisma.post.findMany({
      where: { authorId: userId, createdAt: { lte: end } },

      select: {
        id: true,
        createdAt: true,
        viewCount: true,
        reactions: { select: { createdAt: true } },
        comments: { select: { createdAt: true } },
        shares: { select: { createdAt: true } }
      }
    })

    const filterRange = (dates: Date[]) => dates.filter(d => d >= start && d <= end)

    let impressions = 0
    let engagements = 0
    const series: SeriesPoint[] = []
    const dayBuckets: Record<string, { views: number; engagements: number }> = {}

    const allDates: { createdAt: Date; kind: 'view' | 'engagement' }[] = []

    posts.forEach(post => {
      if (post.createdAt >= start && post.createdAt <= end) {
        impressions += post.viewCount || 0
        allDates.push({ createdAt: post.createdAt, kind: 'view' })
      }
      const reactions = filterRange(post.reactions.map(r => r.createdAt))
      const comments = filterRange(post.comments.map(c => c.createdAt))
      const shares = filterRange(post.shares.map(s => s.createdAt))
      engagements += reactions.length + comments.length + shares.length
      reactions.forEach(d => allDates.push({ createdAt: d, kind: 'engagement' }))
      comments.forEach(d => allDates.push({ createdAt: d, kind: 'engagement' }))
      shares.forEach(d => allDates.push({ createdAt: d, kind: 'engagement' }))
    })

    const cursor = new Date(start)
    while (cursor <= end) {
      const key = cursor.toISOString().split('T')[0]
      dayBuckets[key] = { views: 0, engagements: 0 }
      cursor.setDate(cursor.getDate() + 1)
    }

    allDates.forEach(item => {
      const key = item.createdAt.toISOString().split('T')[0]
      if (!dayBuckets[key]) return
      if (item.kind === 'view') dayBuckets[key].views += 1
      else dayBuckets[key].engagements += 1
    })

    Object.entries(dayBuckets).forEach(([date, counts]) => {
      series.push({ date, primary: counts.views, secondary: counts.engagements })
    })

    const engagementRate = impressions > 0 ? (engagements / impressions) * 100 : 0

    return {
      total: impressions,
      comparisonTotal: impressions || 1,
      change: 0,
      secondaryTotal: engagements,
      comparisonSecondaryTotal: engagements || 1,
      secondaryChange: 0,
      series,
      topItems: posts.slice(0, 5).map(p => ({ label: p.id, value: p.viewCount }))
    }
  }

  if (type === 'jobs') {
    const jobs = await prisma.job.findMany({
      where: { posterId: userId },

      select: {
        id: true,
        title: true,
        createdAt: true,
        analytics: true,
        applications: { select: { appliedAt: true } }
      }
    })

    const currentJobs = jobs.filter(j => j.createdAt >= start && j.createdAt <= end)
    const prevJobs = jobs.filter(j => j.createdAt >= prevStart && j.createdAt <= prevEnd)

    const currentApplications = jobs.flatMap(j => j.applications.filter(a => a.appliedAt >= start && a.appliedAt <= end))
    const prevApplications = jobs.flatMap(j => j.applications.filter(a => a.appliedAt >= prevStart && a.appliedAt <= prevEnd))

    const totalViews = currentJobs.reduce((sum, job) => sum + (job.analytics?.views || 0), 0)
    const prevViews = prevJobs.reduce((sum, job) => sum + (job.analytics?.views || 0), 0) || 1

    const change = ((totalViews - prevViews) / prevViews) * 100

    const daySeries: Record<string, { views: number; applications: number }> = {}
    const cursor = new Date(start)
    while (cursor <= end) {
      const key = cursor.toISOString().split('T')[0]
      daySeries[key] = { views: 0, applications: 0 }
      cursor.setDate(cursor.getDate() + 1)
    }

    currentJobs.forEach(job => {
      const key = job.createdAt.toISOString().split('T')[0]
      if (daySeries[key]) daySeries[key].views += job.analytics?.views || 0
    })

    currentApplications.forEach(app => {
      const key = app.appliedAt.toISOString().split('T')[0]
      if (daySeries[key]) daySeries[key].applications += 1
    })

    const series = Object.entries(daySeries).map(([date, counts]) => ({
      date,
      primary: counts.views,
      secondary: counts.applications
    }))

    return {
      total: totalViews,
      comparisonTotal: prevViews,
      change,
      secondaryTotal: currentApplications.length,
      comparisonSecondaryTotal: prevApplications.length || 1,
      secondaryChange: ((currentApplications.length - (prevApplications.length || 1)) / (prevApplications.length || 1)) * 100,
      series,
      topItems: currentJobs.slice(0, 5).map(j => ({ label: j.title, value: j.analytics?.views || 0 }))
    }
  }

  // sales
  const leads = await prisma.lead.findMany({
    where: { savedById: userId },

    select: {
      id: true,
      score: true,
      status: true,
      createdAt: true,
      activities: { select: { createdAt: true, activityType: true } }
    }
  })

  const currentLeads = leads.filter(l => l.createdAt >= start && l.createdAt <= end)
  const prevLeads = leads.filter(l => l.createdAt >= prevStart && l.createdAt <= prevEnd)

  const conversions = currentLeads.filter(l => l.status === 'converted').length
  const prevConversions = prevLeads.filter(l => l.status === 'converted').length || 1
  const change = ((conversions - prevConversions) / prevConversions) * 100

  const daySeries: Record<string, { leads: number; activities: number }> = {}
  const cursor = new Date(start)
  while (cursor <= end) {
    const key = cursor.toISOString().split('T')[0]
    daySeries[key] = { leads: 0, activities: 0 }
    cursor.setDate(cursor.getDate() + 1)
  }

  currentLeads.forEach(lead => {
    const key = lead.createdAt.toISOString().split('T')[0]
    if (daySeries[key]) daySeries[key].leads += 1
    lead.activities
      .filter(a => a.createdAt >= start && a.createdAt <= end)
      .forEach(a => {
        const activityKey = a.createdAt.toISOString().split('T')[0]
        if (daySeries[activityKey]) daySeries[activityKey].activities += 1
      })
  })

  const series = Object.entries(daySeries).map(([date, counts]) => ({
    date,
    primary: counts.leads,
    secondary: counts.activities
  }))

  return {
    total: currentLeads.length,
    comparisonTotal: prevLeads.length || 1,
    change,
    secondaryTotal: conversions,
    comparisonSecondaryTotal: prevConversions,
    secondaryChange: change,
    series,
    topItems: currentLeads
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(l => ({ label: l.id, value: l.score }))
  }
}
