/**
 * Seller Dashboard and Stats API
 * Endpoints for seller profiles, earnings, and marketplace statistics
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { MarketplaceService } from '@/lib/marketplace-service'

const marketplaceService = new MarketplaceService()

/**
 * GET /api/marketplace/seller - Get current user's seller profile
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const sellerProfile = await marketplaceService.getSellerProfile(session.user.id)

    return NextResponse.json({
      success: true,
      data: sellerProfile
    })
  } catch (error: any) {
    console.error('Failed to fetch seller profile:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch seller profile' },
      { status: error.message.includes('not found') ? 404 : 500 }
    )
  }
}
