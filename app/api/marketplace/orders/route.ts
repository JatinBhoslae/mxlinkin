/**
 * Orders and Purchases API
 * Endpoints for purchasing products, managing orders, downloads, and refunds
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { MarketplaceService } from '@/lib/marketplace-service'
import { prisma } from '@/lib/db'

const marketplaceService = new MarketplaceService()

/**
 * POST /api/marketplace/orders - Purchase a product
 * Body:
 *   - productId: string
 *   - paymentMethodId: string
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

    if (!body.productId || !body.paymentMethodId) {
      return NextResponse.json(
        { error: 'Missing required fields: productId, paymentMethodId' },
        { status: 400 }
      )
    }

    const order = await marketplaceService.purchaseProduct(
      body.productId,
      session.user.id,
      body.paymentMethodId
    )

    return NextResponse.json({
      success: true,
      data: order
    }, { status: 201 })
  } catch (error: any) {
    console.error('Failed to create order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create order' },
      { status: 400 }
    )
  }
}

/**
 * GET /api/marketplace/orders - Get user's orders
 * Query params:
 *   - status: PENDING, PAID, DELIVERED, REFUNDED, CANCELLED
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

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    const where: Record<string, unknown> = { buyerId: session.user.id };
    if (status) where.status = status;

    const orders = await prisma.marketplaceOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { id: true, title: true, type: true } } },
    });

    return NextResponse.json({
      success: true,
      data: orders,
    })
  } catch (error) {
    console.error('Failed to fetch orders:', error)
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    )
  }
}
