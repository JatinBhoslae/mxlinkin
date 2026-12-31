import { auth } from '@/lib/api-auth'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { PROFILE_VERIFICATION_CONTENT_TYPE } from '@/lib/verification-service'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const authError = authorizeAdmin(session)

    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const limit = Number.parseInt(searchParams.get('limit') || '20', 10)

    const where: Record<string, unknown> = {
      contentType: PROFILE_VERIFICATION_CONTENT_TYPE,
      reason: 'OTHER'
    }

    if (status) {
      where.status = status
    }

    const requests = await prisma.report.findMany({
      where,
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        resolvedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 100) : 20
    })

    return NextResponse.json({ requests })
  } catch (error) {
    console.error('Error fetching verification requests:', error)
    return NextResponse.json(
      { error: 'Failed to fetch verification requests' },
      { status: 500 }
    )
  }
}
