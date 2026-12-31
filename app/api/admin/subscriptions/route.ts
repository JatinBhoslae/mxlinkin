import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/admin/subscriptions - List all subscriptions
export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    // Check admin access
    const authError = authorizeAdmin(session)
    if (authError) {
      return NextResponse.json(
        { error: authError.error  },
        { status: authError.status })
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)
    const status = searchParams.get('status')
    const tier = searchParams.get('tier')

    const where: any = {}
    if (status && status !== 'all') {
      where.status = status
    }
    if (tier && tier !== 'all') {
      where.tier = tier
    }

    const [subscriptions, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true
            }
          }
        },

        orderBy: { createdAt: 'desc' },
        take: limit
      }),
      prisma.subscription.count({ where }),
    ])

    return NextResponse.json({
      subscriptions,
      total,
      limit,
      offset
    })
  } catch (error) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json(
        { error: 'Failed to fetch subscriptions' },
        { status: 500 }
      )
  }
}
