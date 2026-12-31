/**
 * Product Management API
 * Endpoints for creating, updating, and publishing marketplace products
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { MarketplaceService, MaterialType, MarketplaceFilters } from '@/lib/marketplace-service'

const marketplaceService = new MarketplaceService()

/**
 * GET /api/marketplace/products - Search and list products
 * Query params:
 *   - type: MaterialType (STUDY_GUIDE, PRACTICE_EXAM, etc.)
 *   - courseId: filter by course
 *   - minPrice, maxPrice: price range
 *   - minRating: minimum rating
 *   - sortBy: popularity, newest, price-low, price-high, rating
 *   - limit: results per page (max 100)
 *   - offset: pagination offset
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const filters: MarketplaceFilters = {
      type: searchParams.get('type') as MaterialType | undefined,
      courseId: searchParams.get('courseId') || undefined,
      minPrice: searchParams.get('minPrice') ? parseInt(searchParams.get('minPrice')!) : undefined,
      maxPrice: searchParams.get('maxPrice') ? parseInt(searchParams.get('maxPrice')!) : undefined,
      minRating: searchParams.get('minRating') ? parseInt(searchParams.get('minRating')!) : undefined,
      sortBy: (searchParams.get('sortBy') as any) || 'popularity',
      limit: Math.min(parseInt(searchParams.get('limit') || '20'), 100),
      offset: parseInt(searchParams.get('offset') || '0')
    }

    const products = await marketplaceService.searchProducts(filters)

    return NextResponse.json({
      success: true,
      data: products,
      pagination: {
        limit: filters.limit,
        offset: filters.offset,
        count: products.length
      }
    })
  } catch (error) {
    console.error('Failed to fetch products:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/marketplace/products - Create a new product
 * Body:
 *   - title: string
 *   - description: string
 *   - type: MaterialType
 *   - price: number
 *   - courseId?: string
 *   - sampleUrl?: string
 *   - fileSize: number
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

    // Validate required fields
    if (!body.title || !body.description || !body.type || body.price === undefined || !body.fileSize) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate price
    if (body.price < 0 || body.price > 10000) {
      return NextResponse.json(
        { error: 'Price must be between $0 and $10,000' },
        { status: 400 }
      )
    }

    const product = await marketplaceService.createProduct(
      session.user.id,
      {
        title: body.title,
        description: body.description,
        type: body.type,
        price: body.price,
        courseId: body.courseId,
        sampleUrl: body.sampleUrl,
        fileSize: body.fileSize
      }
    )

    return NextResponse.json({
      success: true,
      data: product
    }, { status: 201 })
  } catch (error) {
    console.error('Failed to create product:', error)
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    )
  }
}
