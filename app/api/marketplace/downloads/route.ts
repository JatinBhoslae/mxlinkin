/**
 * Download and Refund Management API
 * Endpoints for downloading purchased materials and requesting refunds
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { MarketplaceService } from '@/lib/marketplace-service'

const marketplaceService = new MarketplaceService()

/**
 * POST /api/marketplace/downloads - Download a purchased material
 * Body:
 *   - orderId: string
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

    if (!body.orderId) {
      return NextResponse.json(
        { error: 'Missing required field: orderId' },
        { status: 400 }
      )
    }

    const downloadInfo = await marketplaceService.downloadMaterial(
      body.orderId,
      session.user.id
    )

    return NextResponse.json({
      success: true,
      data: downloadInfo
    })
  } catch (error: any) {
    console.error('Failed to process download:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to process download' },
      { status: 400 }
    )
  }
}
