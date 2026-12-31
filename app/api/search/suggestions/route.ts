import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getSearchSuggestions } from '@/lib/search'

/**
 * GET /api/search/suggestions - Get autocomplete suggestions
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q') || ''
    const type = (searchParams.get('type') as 'posts' | 'users' | 'jobs' | 'companies') || 'posts'

    if (!query || query.length < 2) {
      return NextResponse.json({
        success: true,
        suggestions: [],
        query
      })
    }

    const suggestions = await getSearchSuggestions(query, type)

    return NextResponse.json({
      success: true,
      suggestions,
      query
    })
  } catch (error) {
    console.error('Search suggestions error:', error)
    return NextResponse.json(
        { error: 'Failed to get suggestions' },
        { status: 500 }
      )
  }
}
