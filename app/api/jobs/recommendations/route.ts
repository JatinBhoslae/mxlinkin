import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

type ScoredJob = {
  id: string
  title: string
  company: string
  location: string | null
  employmentType: string
  jobType: string
  requiredSkills: string[],
  description: string | null
  createdAt: Date
  score: number
  matchedSkills: string[],
  reasons: string[]
}

const MAX_CANDIDATES = 200
const MAX_RESULTS = 20

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const userId = session.user.id

    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: {
        skills: true,
        experiences: { select: { title: true, company: true }, take: 5 }
      }
    })

    const userSkills = profile?.skills?.map((s) => s.name.toLowerCase()) || []
    const location = profile?.location?.toLowerCase() || ''
    const experienceKeywords = (profile?.experiences || [])
      .flatMap((exp) => [exp.title, exp.company])
      .filter(Boolean)
      .map((v) => v!.toLowerCase())

    const candidates = await prisma.job.findMany({
      where: { status: 'OPEN' },
      orderBy: { createdAt: 'desc' },
      take: MAX_CANDIDATES,
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        employmentType: true,
        jobType: true,
        requiredSkills: true,
        description: true,
        createdAt: true
      }
    });

    const scored: ScoredJob[] = candidates.map((job) => {
      const titleLower = job.title.toLowerCase()
      const descLower = (job.description || '').toLowerCase()
      const jobSkillsLower = (job.requiredSkills || []).map((s) => s.toLowerCase())
      const matchedSkills = userSkills.filter((s) => jobSkillsLower.includes(s))
      const skillScore = matchedSkills.length * 3

      const titleMatches = userSkills.filter((s) => titleLower.includes(s)).length
      const experienceMatches = experienceKeywords.filter((k) => titleLower.includes(k)).length

      const locationScore = location && job.location ? (job.location.toLowerCase().includes(location) ? 3 : 0) : 0
      const remoteBonus = job.jobType === 'REMOTE' ? 1 : 0

      const descriptionMatches = userSkills.filter((s) => descLower.includes(s)).length

      const score = skillScore + titleMatches * 2 + descriptionMatches + experienceMatches + locationScore + remoteBonus

      const reasons: string[] = []
      if (matchedSkills.length > 0) reasons.push(`Skills match: ${matchedSkills.slice(0, 5).join(', ')}`)
      if (locationScore > 0) reasons.push('Location matches your profile')
      if (remoteBonus > 0) reasons.push('Remote-friendly role')
      if (experienceMatches > 0) reasons.push('Title aligns with your experience')

      return {
        ...job,
        score,
        matchedSkills,
        reasons
      }
    })

    const filtered = scored
      .filter((job) => job.score > 0)
      .sort((a, b) => b.score - a.score || b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, MAX_RESULTS)

    // If we have too few matches, backfill with recency
    const backfillNeeded = MAX_RESULTS - filtered.length
    let backfill: ScoredJob[] = []
    if (backfillNeeded > 0) {
      const remaining = scored
        .filter((job) => !filtered.find((f) => f.id === job.id))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, backfillNeeded)
        .map((job) => ({ ...job, reasons: ['Recent opening'], score: job.score }))
      backfill = remaining
    }

    return NextResponse.json({ recommendations: [...filtered, ...backfill] })
  } catch (error) {
    console.error('Job recommendations error:', error)
    return NextResponse.json(
        { error: 'Failed to load recommendations' },
        { status: 500 })
  }
}
