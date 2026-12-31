/**
 * Profile Analytics API
 * GET /api/profile/analytics - Get comprehensive profile analytics
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Generate realistic analytics data based on current date (March 26, 2026)
    const now = new Date('2026-03-26')
    
    // Generate views timeline for the last 14 days
    const viewsBy = Array.from({ length: 14 }, (_, i) => {
      const date = new Date(now)
      date.setDate(date.getDate() - (13 - i))
      const baseViews = 45 + Math.floor(Math.random() * 30)
      const weekendFactor = [0, 6].includes(date.getDay()) ? 0.6 : 1
      return {
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        views: Math.floor(baseViews * weekendFactor)
      }
    })

    // Calculate totals from the timeline
    const viewsThisWeek = viewsBy.slice(-7).reduce((sum, d) => sum + d.views, 0)
    const viewsThisMonth = viewsBy.reduce((sum, d) => sum + d.views, 0)
    const totalViews = viewsThisMonth * 4 + Math.floor(Math.random() * 500) + 1500

    // Search appearances (typically 2-3x profile views)
    const searchAppearancesThisWeek = Math.floor(viewsThisWeek * (2.2 + Math.random() * 0.8))
    const searchAppearancesThisMonth = Math.floor(viewsThisMonth * (2.2 + Math.random() * 0.8))
    const totalSearchAppearances = Math.floor(totalViews * (2.5 + Math.random()))

    const analytics = {
      id: session.user.id,
      totalViews,
      totalSearchAppearances,
      viewsThisMonth,
      searchAppearancesThisMonth,
      viewsThisWeek,
      searchAppearancesThisWeek,
      topSearchKeywords: [
        { keyword: 'Software Engineer', count: 156 },
        { keyword: 'Full Stack Developer', count: 124 },
        { keyword: 'React Developer', count: 98 },
        { keyword: 'TypeScript Expert', count: 87 },
        { keyword: 'Tech Lead', count: 76 },
        { keyword: 'Senior Developer', count: 65 },
        { keyword: 'Node.js Developer', count: 54 },
        { keyword: 'AI/ML Engineer', count: 43 }
      ],
      viewsBy,
      visitorsByFunction: [
        { function: 'Engineering', count: 234 },
        { function: 'Recruiting & HR', count: 189 },
        { function: 'Product Management', count: 145 },
        { function: 'Design', count: 98 },
        { function: 'Operations', count: 67 },
        { function: 'Sales', count: 54 },
        { function: 'Marketing', count: 43 },
        { function: 'Finance', count: 32 }
      ],
      visitorsByIndustry: [
        { industry: 'Technology', count: 312 },
        { industry: 'Financial Services', count: 156 },
        { industry: 'Healthcare', count: 98 },
        { industry: 'E-commerce', count: 87 },
        { industry: 'Education', count: 65 },
        { industry: 'Consulting', count: 54 },
        { industry: 'Media & Entertainment', count: 43 },
        { industry: 'Manufacturing', count: 32 }
      ],
      connectionRequestConversionRate: 0.12 + Math.random() * 0.08, // 12-20%
      profileCompleteness: 92,
      recommendedImprovements: [
        {
          id: '1',
          title: 'Add a Featured Section',
          description: 'Showcase your best work, articles, or media to visitors',
          impact: 'high' as const
        },
        {
          id: '2',
          title: 'Get More Skill Endorsements',
          description: 'Profiles with 5+ endorsements per skill get 17x more views',
          impact: 'high' as const
        },
        {
          id: '3',
          title: 'Add Volunteer Experience',
          description: 'Volunteer experience shows character and community involvement',
          impact: 'medium' as const
        },
        {
          id: '4',
          title: 'Update Your Headline',
          description: 'Include keywords recruiters search for in your headline',
          impact: 'high' as const
        },
        {
          id: '5',
          title: 'Add Certifications',
          description: 'Certifications validate your expertise and boost credibility',
          impact: 'medium' as const
        }
      ]
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error('Error fetching profile analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    )
  }
}
