import { auth } from '@/lib/api-auth'
import { NextResponse } from 'next/server'
import { getUserBadges, checkAndAwardAutomaticBadges } from '@/lib/badge-service'

// GET /api/user/badges - Get user's badges
export async function GET(req: Request) {
  try {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId') || session?.user?.id
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required' },
        { status: 400 }
      )
    }
    
    const badges = await getUserBadges(userId)
    return NextResponse.json({ badges })
  } catch (error) {
    console.error('Failed to fetch user badges:', error)
    return NextResponse.json(
      { error: 'Failed to fetch badges' },
      { status: 500 }
    )
  }
}

// POST /api/user/badges/check - Check and award automatic badges
export async function POST(req: Request) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    
    await checkAndAwardAutomaticBadges(session.user.id)
    const badges = await getUserBadges(session.user.id)
    
    return NextResponse.json({ badges })
  } catch (error) {
    console.error('Failed to check badges:', error)
    return NextResponse.json(
      { error: 'Failed to check badges' },
      { status: 500 }
    )
  }
}
