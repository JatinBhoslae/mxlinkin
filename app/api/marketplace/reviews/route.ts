/**
 * Marketplace Reviews API
 * Endpoints for adding and managing product reviews
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { MarketplaceService } from '@/lib/marketplace-service'

const marketplaceService = new MarketplaceService()

/**
 * POST /api/marketplace/reviews - Add a review for a purchased product
 * Body:
 *   - productId: string
 *   - rating: number (1-5)
 *   - comment: string
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()

    if (!body.productId || !body.rating || !body.comment) {
      return NextResponse.json(
        { error: 'Missing required fields: productId, rating, comment' },
        { status: 400 }
      )
    }

    const review = await marketplaceService.addReview(
      body.productId,
      session.user.id,
      {
        rating: body.rating,
        comment: body.comment
      }
    )

    return NextResponse.json({
      success: true,
      data: review
    }, { status: 201 })
  } catch (error: any) {
    console.error('Failed to add review:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to add review' },
      { status: 400 }
    )
  }
}
