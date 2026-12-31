import { NextResponse } from 'next/server'
import { getLiveNews } from '@/lib/news'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const news = await getLiveNews(10)
    return NextResponse.json({ news }, { status: 200 })
  } catch (error) {
    console.error('API /api/news error:', error)
    return NextResponse.json({ error: 'Failed to fetch news', news: [] }, { status: 500 })
  }
}

