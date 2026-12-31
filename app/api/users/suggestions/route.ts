import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'

// GET /api/users/suggestions
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ suggestions: [] }, { status: 200 });
    }

    const meId = session.user.id

    const me = await prisma.user.findUnique({
      where: { id: meId },
      select: {
        profile: { select: { id: true, location: true } },
        connections: { where: { status: 'ACCEPTED' }, select: { toUserId: true } },
        connectionsTo: { where: { status: 'ACCEPTED' }, select: { fromUserId: true } }
      }
    })

    // Get user's skills
    const mySkillsData = await prisma.skill.findMany({
      where: { profileId: me?.profile?.id || '' },
      select: { name: true }
    })
    const mySkills = mySkillsData.map(s => s.name)
    const myLocation = me?.profile?.location ?? null

    const acceptedIds = new Set<string>()
    for (const c of me?.connections ?? []) acceptedIds.add(c.toUserId)
    for (const c of me?.connectionsTo ?? []) acceptedIds.add(c.fromUserId)

    // Pending requests to exclude (either direction)
    const pending = await prisma.connection.findMany({
      where: {
        status: 'PENDING',
        OR: [
          { fromUserId: meId },
          { toUserId: meId }
        ]
      },
      select: { fromUserId: true, toUserId: true }
    })

    const pendingIds = new Set<string>()
    for (const p of pending) {
      if (p.fromUserId === meId) pendingIds.add(p.toUserId)
      if (p.toUserId === meId) pendingIds.add(p.fromUserId)
    }

    const excludeIds = new Set<string>([meId])
    for (const id of acceptedIds) excludeIds.add(id)
    for (const id of pendingIds) excludeIds.add(id)

    // Mutual connections suggestions: find users connected to my connections
    const myAcceptedList = Array.from(acceptedIds);
    const mutualMap = new Map<string, number>();
    if (myAcceptedList.length > 0) {
      const neighborConnections = await prisma.connection.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [
            { fromUserId: { in: myAcceptedList } },
            { toUserId: { in: myAcceptedList } }
          ]
        },
        select: { fromUserId: true, toUserId: true },
        take: 500
      });

      for (const nc of neighborConnections) {
        const otherA = nc.fromUserId
        const otherB = nc.toUserId
        // If a connection involves someone in myAcceptedList, count the counterpart
        if (myAcceptedList.includes(otherA) && !excludeIds.has(otherB)) {
          mutualMap.set(otherB, (mutualMap.get(otherB) ?? 0) + 1)
        }
        if (myAcceptedList.includes(otherB) && !excludeIds.has(otherA)) {
          mutualMap.set(otherA, (mutualMap.get(otherA) ?? 0) + 1)
        }
      }
    }

    const mutualCandidates = Array.from(mutualMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([id, count]) => ({ id, mutualCount: count }))

    // const mutualIds = mutualCandidates.map((c) => c.id)

    // Shared skills suggestions
    let skillCandidates: { id: string }[] = []
    if (mySkills.length > 0) {
      // Find users who have skills matching our skills
      const skillUsers = await prisma.user.findMany({
        where: {
          id: { notIn: Array.from(excludeIds) },
          profile: {
            skills: {
              some: {
                name: { in: mySkills }
              }
            }
          }
        },

        select: { id: true },
        take: 20
      })
      skillCandidates = skillUsers
    }

    // Same location suggestions (weak signal)
    let locationCandidates: { id: string }[] = []
    if (myLocation) {
      const locUsers = await prisma.user.findMany({
        where: {
          id: { notIn: Array.from(excludeIds) },
          profile: { is: { location: { equals: myLocation } } }
        },

        select: { id: true },
        take: 20
      })
      locationCandidates = locUsers
    }

    // Merge candidates with simple scoring
    const scoreMap = new Map<string, { score: number; mutualCount: number }>()
    for (const m of mutualCandidates) {
      scoreMap.set(m.id, { score: 2 + Math.min(m.mutualCount, 5) * 0.5, mutualCount: m.mutualCount })
    }
    for (const s of skillCandidates) {
      const prev = scoreMap.get(s.id)
      scoreMap.set(s.id, { score: (prev?.score ?? 0) + 1, mutualCount: prev?.mutualCount ?? 0 })
    }
    for (const l of locationCandidates) {
      const prev = scoreMap.get(l.id)
      scoreMap.set(l.id, { score: (prev?.score ?? 0) + 0.5, mutualCount: prev?.mutualCount ?? 0 })
    }

    const topIds = Array.from(scoreMap.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 10)
      .map(([id]) => id)

    if (topIds.length === 0) {
      return NextResponse.json({ suggestions: [] })
    }

    const users = await prisma.user.findMany({
      where: { id: { in: topIds } },

      select: {
        id: true,
        name: true,
        image: true,
        email: true,
        profile: { select: { headline: true, location: true, skills: { select: { name: true } } } }
      }
    })

    // Attach mutualCount and reasons
    const suggestions = users.map((u) => {
      const mutualCount = scoreMap.get(u.id)?.mutualCount ?? 0
      const userSkillNames = u.profile?.skills?.map(s => s.name) ?? []
      const sharedSkills = mySkills.filter((s) => userSkillNames.includes(s))
      const reasons: string[] = []
      if (mutualCount > 0) reasons.push(`${mutualCount} mutual connection${mutualCount > 1 ? 's' : ''}`)
      if (sharedSkills.length > 0) reasons.push(`Shared skills: ${sharedSkills.slice(0, 3).join(', ')}`)
      if (u.profile?.location && u.profile.location === myLocation) reasons.push(`Same location`)
      return { ...u, reasons, mutualCount }
    })

    // Preserve score ordering
    const suggestionMap = new Map(suggestions.map((s) => [s.id, s]))
    const ordered = topIds.map((id) => suggestionMap.get(id)).filter(Boolean)

    return NextResponse.json({ suggestions: ordered })
  } catch (error) {
    console.error('Suggestions error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch suggestions' },
        { status: 500 })
  }
}
