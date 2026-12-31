/**
 * GET /api/posts/[id]/reactions/summary
 * Returns a count breakdown of reactions for a post.
 */
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: postId } = await params

  try {
    const reactions = await prisma.reaction.groupBy({
      by: ['type'],
      where: { postId },
      _count: { type: true },
    })

    const summary: Record<string, number> = {}
    let total = 0
    for (const r of reactions) {
      summary[r.type] = r._count.type
      total += r._count.type
    }

    return NextResponse.json({ summary, total })
  } catch (error) {
    console.error('Get reaction summary error:', error)
    return NextResponse.json({ error: 'Failed to get reaction summary' }, { status: 500 })
  }
}
