import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { searchUsersForMention } from '@/lib/mention-service'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const query = (searchParams.get('q') || '').trim()
    const limit = Math.min(parseInt(searchParams.get('limit') || '8', 10), 20)

    if (!query) {
      return NextResponse.json({ users: [] })
    }

    const users = await searchUsersForMention(query, limit, session.user.id)

    return NextResponse.json({ users })
  } catch (error) {
    console.error('Mention search failed:', error)
    return NextResponse.json({ error: 'Failed to search users' }, { status: 500 })
  }
}
