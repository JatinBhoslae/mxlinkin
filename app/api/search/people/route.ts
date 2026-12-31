import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const session = await auth()
    const viewerId = session?.user?.id
    const accounts = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        name: { not: null },
        NOT: { email: { endsWith: '@demo.com', mode: 'insensitive' } },
      },
      select: { id: true, name: true, email: true, image: true, premiumTier: true, profile: { select: {
        headline: true, currentPosition: true, company: true, location: true, industry: true,
        photoUrl: true, avatarKey: true, bannerKey: true, openToWork: true,
        skills: { select: { name: true }, take: 4 }, educations: { select: { school: true }, take: 1 },
      } } },
      orderBy: { createdAt: 'desc' },
    })
    const users = accounts.flatMap(user => {
      const name = user.name?.trim()
      return name ? [{ ...user, name }] : []
    })
    const viewerConnections = viewerId ? await prisma.connection.findMany({
      where: { OR: [{ fromUserId: viewerId }, { toUserId: viewerId }] },
      select: { fromUserId: true, toUserId: true, status: true },
    }) : []
    const accepted = new Set(viewerConnections.filter(c => c.status === 'ACCEPTED').map(c => c.fromUserId === viewerId ? c.toUserId : c.fromUserId))
    const mutualEdges = accepted.size ? await prisma.connection.findMany({
      where: { status: 'ACCEPTED', OR: [{ fromUserId: { in: [...accepted] }, toUserId: { in: users.map(u => u.id) } }, { toUserId: { in: [...accepted] }, fromUserId: { in: users.map(u => u.id) } }] },
      select: { fromUserId: true, toUserId: true },
    }) : []
    const people = users.map(user => {
      const relation = viewerConnections.find(c => c.fromUserId === user.id || c.toUserId === user.id)
      const mutual = new Set<string>()
      for (const edge of mutualEdges) {
        if (edge.fromUserId === user.id && accepted.has(edge.toUserId)) mutual.add(edge.toUserId)
        if (edge.toUserId === user.id && accepted.has(edge.fromUserId)) mutual.add(edge.fromUserId)
      }
      return { id: user.id, isSelf: user.id === viewerId, isDemo: user.email?.toLowerCase().endsWith('@demo.com') || false, name: user.name || 'Member', title: user.profile?.headline || user.profile?.currentPosition || '', company: user.profile?.company || '', location: user.profile?.location || '', industry: user.profile?.industry || '', education: user.profile?.educations[0]?.school || '', keywords: user.profile?.skills.map(s => s.name) || [], image: user.profile?.photoUrl || user.image || user.profile?.avatarKey || null, banner: user.profile?.bannerKey || null, isOpenToWork: user.profile?.openToWork || false, isPremium: user.premiumTier !== 'FREE', connectionDegree: !viewerId ? null : relation?.status === 'ACCEPTED' ? '1st' : mutual.size ? '2nd' : '3rd', mutualConnections: viewerId ? mutual.size : null, connectionStatus: relation?.status === 'PENDING' ? 'pending' : relation?.status === 'ACCEPTED' ? 'connected' : 'none' }
    })
    return NextResponse.json({ people })
  } catch (error) {
    console.error('People search failed:', error)
    return NextResponse.json({ error: 'Unable to load people' }, { status: 500 })
  }
}
