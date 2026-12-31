import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { leadIds, teamId } = await req.json()

    if (!Array.isArray(leadIds)) {
      return NextResponse.json(
        { error: 'Invalid lead IDs' },
        { status: 400 })
    }

    const results = []

    for (const leadId of leadIds) {
      try {
        await prisma.sharedLead.create({
          data: {
            leadId,
            teamId
          }
        })
        results.push({ leadId, success: true })
      } catch (error) {
        results.push({ leadId, success: false, error: String(error) })
      }
    }

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Bulk lead sharing error:', error)
    return NextResponse.json(
        { error: 'Failed to share leads' },
        { status: 500 })
  }
}
