/**
 * Product Details and Purchase API
 * Endpoints for viewing product details, purchasing, and downloading
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { MarketplaceService } from '@/lib/marketplace-service'

const marketplaceService = new MarketplaceService()

/**
 * GET /api/marketplace/products/[id] - Get product details with reviews
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = id

    const product = await marketplaceService.getProductDetails(productId)

    return NextResponse.json({
      success: true,
      data: product
    })
  } catch (error) {
    console.error('Failed to fetch product:', error)
    return NextResponse.json(
      { error: 'Product not found' },
      { status: 404 }
    )
  }
}

/**
 * PUT /api/marketplace/products/[id] - Update product details
 * Body:
 *   - title?: string
 *   - description?: string
 *   - price?: number
 *   - sampleUrl?: string
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const productId = id
    const body = await request.json()

    const updated = await marketplaceService.updateProduct(
      productId,
      session.user.id,
      body
    )

    return NextResponse.json({
      success: true,
      data: updated
    })
  } catch (error: any) {
    console.error('Failed to update product:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update product' },
      { status: error.message.includes('Unauthorized') ? 403 : 500 }
    )
  }
}
