/**
 * Marketplace Statistics API
 * Public endpoint for marketplace overview and statistics
 */

import { NextRequest, NextResponse } from 'next/server'
import { MarketplaceService } from '@/lib/marketplace-service'

const marketplaceService = new MarketplaceService()

/**
 * GET /api/marketplace/stats - Get marketplace statistics
 * No authentication required (public endpoint)
 */
export async function GET(request: NextRequest) {
  try {
    const stats = await marketplaceService.getMarketplaceStats()

    return NextResponse.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Failed to fetch marketplace stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch marketplace statistics' },
      { status: 500 }
    )
  }
}
