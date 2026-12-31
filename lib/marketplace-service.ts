// @ts-nocheck
/**
 * Course Materials Marketplace Service
 * Manages buying, selling, and distribution of course materials, study guides, and practice exams
 */

import { prisma } from '@/lib/db'
import { EventEmitter } from 'events'

export enum MaterialType {
  STUDY_GUIDE = 'STUDY_GUIDE',
  PRACTICE_EXAM = 'PRACTICE_EXAM',
  LECTURE_NOTES = 'LECTURE_NOTES',
  SAMPLE_PROBLEMS = 'SAMPLE_PROBLEMS',
  CHEAT_SHEET = 'CHEAT_SHEET',
  REFERENCE_MATERIAL = 'REFERENCE_MATERIAL',
  VIDEO_TUTORIAL = 'VIDEO_TUTORIAL',
  FLASHCARDS = 'FLASHCARDS'
}

export enum MaterialStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
  FLAGGED = 'FLAGGED'
}

export enum OrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  DELIVERED = 'DELIVERED',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED'
}

export interface MarketplaceProduct {
  id: string
  title: string
  description: string
  type: MaterialType
  sellerId: string
  courseId?: string
  price: number
  sampleUrl?: string
  fileSize: number
  downloads: number
  rating: number
  reviewCount: number
  status: MaterialStatus
  createdAt: Date
  updatedAt: Date
}

export interface ProductReview {
  id: string
  productId: string
  buyerId: string
  rating: number
  comment: string
  helpful: number
  createdAt: Date
}

export interface Order {
  id: string
  productId: string
  buyerId: string
  sellerId: string
  price: number
  status: OrderStatus
  downloadCount: number
  createdAt: Date
  completedAt?: Date
  refundedAt?: Date
}

export interface SellerProfile {
  userId: string
  totalEarnings: number
  totalSales: number
  averageRating: number
  productCount: number
  verified: boolean
  bankAccountId?: string
}

export interface MarketplaceStats {
  totalProducts: number
  totalSales: number
  totalRevenue: number
  averagePrice: number
  topProducts: MarketplaceProduct[]
  topSellers: SellerProfile[]
}

export interface MarketplaceFilters {
  type?: MaterialType
  courseId?: string
  minPrice?: number
  maxPrice?: number
  minRating?: number
  sortBy?: 'popularity' | 'newest' | 'price-low' | 'price-high' | 'rating'
  limit?: number
  offset?: number
}

export class MarketplaceService extends EventEmitter {
  /**
   * Create a new marketplace product (material for sale)
   */
  async createProduct(
    sellerId: string,
    product: {
      title: string
      description: string
      type: MaterialType
      price: number
      courseId?: string
      sampleUrl?: string
      fileSize: number
    }
  ): Promise<MarketplaceProduct> {
    try {
      const newProduct = await prisma.marketplaceProduct.create({
        data: {
          title: product.title,
          description: product.description,
          type: product.type,
          price: product.price,
          courseId: product.courseId,
          sampleUrl: product.sampleUrl,
          fileSize: product.fileSize,
          sellerId,
          status: MaterialStatus.DRAFT,
          downloads: 0,
          rating: 0,
          reviewCount: 0
        }
      })

      this.emit('product:created', {
        productId: newProduct.id,
        sellerId,
        type: product.type,
        price: product.price
      })

      return newProduct
    } catch (error) {
      console.error('Failed to create product:', error)
      throw error
    }
  }

  /**
   * Update product details
   */
  async updateProduct(
    productId: string,
    sellerId: string,
    updates: Partial<MarketplaceProduct>
  ): Promise<MarketplaceProduct> {
    try {
      // Verify ownership
      const product = await prisma.marketplaceProduct.findUnique({
        where: { id: productId }
      })

      if (product?.sellerId !== sellerId) {
        throw new Error('Unauthorized: You do not own this product')
      }

      const updated = await prisma.marketplaceProduct.update({
        where: { id: productId },
        data: {
          title: updates.title,
          description: updates.description,
          type: updates.type,
          price: updates.price,
          sampleUrl: updates.sampleUrl
        }
      })

      this.emit('product:updated', { productId, sellerId })
      return updated
    } catch (error) {
      console.error('Failed to update product:', error)
      throw error
    }
  }

  /**
   * Publish a product to the marketplace
   */
  async publishProduct(productId: string, sellerId: string): Promise<MarketplaceProduct> {
    try {
      const product = await prisma.marketplaceProduct.findUnique({
        where: { id: productId }
      })

      if (product?.sellerId !== sellerId) {
        throw new Error('Unauthorized: You do not own this product')
      }

      const published = await prisma.marketplaceProduct.update({
        where: { id: productId },
        data: { status: MaterialStatus.PUBLISHED }
      })

      this.emit('product:published', { productId, sellerId, title: product?.title })
      return published
    } catch (error) {
      console.error('Failed to publish product:', error)
      throw error
    }
  }

  /**
   * Archive a product
   */
  async archiveProduct(productId: string, sellerId: string): Promise<MarketplaceProduct> {
    try {
      const product = await prisma.marketplaceProduct.findUnique({
        where: { id: productId }
      })

      if (product?.sellerId !== sellerId) {
        throw new Error('Unauthorized: You do not own this product')
      }

      const archived = await prisma.marketplaceProduct.update({
        where: { id: productId },
        data: { status: MaterialStatus.ARCHIVED }
      })

      this.emit('product:archived', { productId, sellerId })
      return archived
    } catch (error) {
      console.error('Failed to archive product:', error)
      throw error
    }
  }

  /**
   * Search and filter marketplace products
   */
  async searchProducts(filters: MarketplaceFilters): Promise<MarketplaceProduct[]> {
    try {
      const limit = Math.min(filters.limit || 20, 100)
      const offset = filters.offset || 0

      const whereClause: any = {
        status: MaterialStatus.PUBLISHED
      }

      if (filters.type) {
        whereClause.type = filters.type
      }

      if (filters.courseId) {
        whereClause.courseId = filters.courseId
      }

      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        whereClause.price = {}
        if (filters.minPrice !== undefined) {
          whereClause.price.gte = filters.minPrice
        }
        if (filters.maxPrice !== undefined) {
          whereClause.price.lte = filters.maxPrice
        }
      }

      if (filters.minRating !== undefined) {
        whereClause.rating = { gte: filters.minRating }
      }

      let orderBy: any = { createdAt: 'desc' }

      if (filters.sortBy === 'popularity') {
        orderBy = { downloads: 'desc' }
      } else if (filters.sortBy === 'newest') {
        orderBy = { createdAt: 'desc' }
      } else if (filters.sortBy === 'price-low') {
        orderBy = { price: 'asc' }
      } else if (filters.sortBy === 'price-high') {
        orderBy = { price: 'desc' }
      } else if (filters.sortBy === 'rating') {
        orderBy = { rating: 'desc' }
      }

      const products = await prisma.marketplaceProduct.findMany({
        where: whereClause,
        orderBy,
        take: limit,
        skip: offset
      })

      return products
    } catch (error) {
      console.error('Failed to search products:', error)
      throw error
    }
  }

  /**
   * Get product details including reviews
   */
  async getProductDetails(productId: string): Promise<any> {
    try {
      const product = await prisma.marketplaceProduct.findUnique({
        where: { id: productId },
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              image: true,
              headline: true
            }
          },
          reviews: {
            select: {
              id: true,
              rating: true,
              comment: true,
              helpful: true,
              reviewer: {
                select: {
                  id: true,
                  name: true,
                  image: true
                }
              },
              createdAt: true
            },
            take: 10,
            orderBy: { helpful: 'desc' }
          }
        }
      })

      if (!product) {
        throw new Error('Product not found')
      }

      return {
        ...product,
        reviewSummary: {
          average: product.rating,
          count: product.reviewCount,
          distribution: await this.getRatingDistribution(productId)
        }
      }
    } catch (error) {
      console.error('Failed to get product details:', error)
      throw error
    }
  }

  /**
   * Purchase a marketplace product
   */
  async purchaseProduct(
    productId: string,
    buyerId: string,
    paymentMethodId: string
  ): Promise<Order> {
    try {
      const product = await prisma.marketplaceProduct.findUnique({
        where: { id: productId }
      })

      if (!product) {
        throw new Error('Product not found')
      }

      if (product.sellerId === buyerId) {
        throw new Error('Cannot purchase your own product')
      }

      // Check if already purchased
      const existingOrder = await prisma.marketplaceOrder.findFirst({
        where: {
          productId,
          buyerId,
          status: { not: OrderStatus.REFUNDED }
        }
      })

      if (existingOrder) {
        throw new Error('You have already purchased this product')
      }

      // Create order
      const order = await prisma.marketplaceOrder.create({
        data: {
          productId,
          buyerId,
          sellerId: product.sellerId,
          price: product.price,
          status: OrderStatus.PENDING,
          downloadCount: 0
        }
      })

      // Process payment (integrate with Stripe or payment provider)
      this.emit('payment:required', {
        orderId: order.id,
        amount: product.price,
        paymentMethodId
      })

      this.emit('order:created', {
        orderId: order.id,
        productId,
        buyerId,
        amount: product.price
      })

      return order
    } catch (error) {
      console.error('Failed to purchase product:', error)
      throw error
    }
  }

  /**
   * Mark order as paid (called after successful payment)
   */
  async markOrderAsPaid(orderId: string, transactionId: string): Promise<Order> {
    try {
      const order = await prisma.marketplaceOrder.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.PAID,
          transactionId
        }
      })

      // Send email to buyer with download link
      this.emit('order:paid', {
        orderId,
        buyerId: order.buyerId,
        productId: order.productId
      })

      // Increment seller earnings
      await this.updateSellerEarnings(order.sellerId, order.price)

      return order
    } catch (error) {
      console.error('Failed to mark order as paid:', error)
      throw error
    }
  }

  /**
   * Download purchased material
   */
  async downloadMaterial(orderId: string, buyerId: string): Promise<any> {
    try {
      const order = await prisma.marketplaceOrder.findUnique({
        where: { id: orderId },
        include: { product: true }
      })

      if (!order) {
        throw new Error('Order not found')
      }

      if (order.buyerId !== buyerId) {
        throw new Error('Unauthorized: This order does not belong to you')
      }

      if (order.status !== OrderStatus.PAID) {
        throw new Error('Order not paid. Cannot download material')
      }

      // Increment download count
      await prisma.marketplaceProduct.update({
        where: { id: order.productId },
        data: { downloads: { increment: 1 } }
      })

      // Update order download count
      await prisma.marketplaceOrder.update({
        where: { id: orderId },
        data: { downloadCount: { increment: 1 } }
      })

      this.emit('material:downloaded', {
        orderId,
        productId: order.productId,
        buyerId,
        sellerId: order.sellerId
      })

      return {
        orderId,
        productId: order.productId,
        downloadUrl: `${process.env.STORAGE_URL || 'https://storage.example.com'}/materials/${order.productId}/${buyerId}`,
        filename: order.product?.title,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }
    } catch (error) {
      console.error('Failed to download material:', error)
      throw error
    }
  }

  /**
   * Request refund for purchased material
   */
  async requestRefund(orderId: string, buyerId: string, reason: string): Promise<Order> {
    try {
      const order = await prisma.marketplaceOrder.findUnique({
        where: { id: orderId }
      })

      if (!order) {
        throw new Error('Order not found')
      }

      if (order.buyerId !== buyerId) {
        throw new Error('Unauthorized: This order does not belong to you')
      }

      const daysSincePurchase = Math.floor(
        (Date.now() - order.createdAt.getTime()) / (1000 * 60 * 60 * 24)
      )

      if (daysSincePurchase > 30) {
        throw new Error('Refund window has expired (30 days)')
      }

      const refund = await prisma.marketplaceOrder.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.REFUNDED,
          refundedAt: new Date()
        }
      })

      // Refund buyer (payment processor integration)
      this.emit('refund:requested', {
        orderId,
        buyerId,
        amount: order.price,
        reason
      })

      // Deduct from seller earnings
      await this.updateSellerEarnings(order.sellerId, -order.price)

      return refund
    } catch (error) {
      console.error('Failed to request refund:', error)
      throw error
    }
  }

  /**
   * Add review to a purchased product
   */
  async addReview(
    productId: string,
    buyerId: string,
    review: {
      rating: number
      comment: string
    }
  ): Promise<ProductReview> {
    try {
      // Verify purchase
      const purchase = await prisma.marketplaceOrder.findFirst({
        where: {
          productId,
          buyerId,
          status: OrderStatus.PAID
        }
      })

      if (!purchase) {
        throw new Error('You must purchase the product before reviewing')
      }

      // Check rating range
      if (review.rating < 1 || review.rating > 5) {
        throw new Error('Rating must be between 1 and 5')
      }

      const newReview = await prisma.marketplaceReview.create({
        data: {
          productId,
          reviewerId: buyerId,
          rating: review.rating,
          comment: review.comment,
          helpful: 0
        }
      })

      // Update product rating
      const reviews = await prisma.marketplaceReview.findMany({
        where: { productId }
      })

      const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      await prisma.marketplaceProduct.update({
        where: { id: productId },
        data: {
          rating: Math.round(avgRating * 10) / 10,
          reviewCount: reviews.length
        }
      })

      this.emit('review:added', {
        productId,
        reviewerId: buyerId,
        rating: review.rating
      })

      return newReview
    } catch (error) {
      console.error('Failed to add review:', error)
      throw error
    }
  }

  /**
   * Get seller profile and statistics
   */
  async getSellerProfile(sellerId: string): Promise<SellerProfile> {
    try {
      const seller = await prisma.user.findUnique({
        where: { id: sellerId },
        select: {
          id: true,
          name: true,
          image: true,
          premiumTier: true,
          _count: {
            select: {
              marketplaceProducts: {
                where: { status: MaterialStatus.PUBLISHED }
              }
            }
          }
        }
      })

      if (!seller) {
        throw new Error('Seller not found')
      }

      // Get sales and earnings
      const orders = await prisma.marketplaceOrder.findMany({
        where: {
          sellerId,
          status: OrderStatus.PAID
        }
      })

      const totalSales = orders.length
      const totalEarnings = orders.reduce((sum, o) => sum + o.price, 0)

      // Get average rating from products
      const products = await prisma.marketplaceProduct.findMany({
        where: {
          sellerId,
          status: MaterialStatus.PUBLISHED
        },
        select: { rating: true }
      })

      const avgRating = products.length > 0
        ? products.reduce((sum, p) => sum + p.rating, 0) / products.length
        : 0

      return {
        userId: seller.id,
        totalEarnings,
        totalSales,
        averageRating: Math.round(avgRating * 10) / 10,
        productCount: seller._count.marketplaceProducts,
        verified: seller.premiumTier !== 'FREE'
      }
    } catch (error) {
      console.error('Failed to get seller profile:', error)
      throw error
    }
  }

  /**
   * Get marketplace statistics
   */
  async getMarketplaceStats(): Promise<MarketplaceStats> {
    try {
      const totalProducts = await prisma.marketplaceProduct.count({
        where: { status: MaterialStatus.PUBLISHED }
      })

      const orders = await prisma.marketplaceOrder.findMany({
        where: { status: OrderStatus.PAID }
      })

      const totalSales = orders.length
      const totalRevenue = orders.reduce((sum, o) => sum + o.price, 0)
      const averagePrice = totalRevenue > 0 ? totalRevenue / totalSales : 0

      // Top products
      const topProducts = await prisma.marketplaceProduct.findMany({
        where: { status: MaterialStatus.PUBLISHED },
        orderBy: { downloads: 'desc' },
        take: 10
      })

      // Top sellers
      const topSellers = await this.getTopSellers(10)

      return {
        totalProducts,
        totalSales,
        totalRevenue,
        averagePrice: Math.round(averagePrice * 100) / 100,
        topProducts,
        topSellers
      }
    } catch (error) {
      console.error('Failed to get marketplace stats:', error)
      throw error
    }
  }

  /**
   * Get top sellers by earnings
   */
  private async getTopSellers(limit: number = 10): Promise<SellerProfile[]> {
    try {
      const sellers = await prisma.user.findMany({
        where: {
          marketplaceProducts: {
            some: { status: MaterialStatus.PUBLISHED }
          }
        },
        select: { id: true },
        take: limit
      })

      const sellerProfiles = await Promise.all(
        sellers.map(seller => this.getSellerProfile(seller.id))
      )

      return sellerProfiles.sort((a, b) => b.totalEarnings - a.totalEarnings)
    } catch (error) {
      console.error('Failed to get top sellers:', error)
      return []
    }
  }

  /**
   * Get rating distribution for a product
   */
  private async getRatingDistribution(productId: string): Promise<Record<number, number>> {
    try {
      const reviews = await prisma.marketplaceReview.findMany({
        where: { productId },
        select: { rating: true }
      })

      const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }

      reviews.forEach(review => {
        if (review.rating >= 1 && review.rating <= 5) {
          distribution[Math.round(review.rating)]++
        }
      })

      return distribution
    } catch (error) {
      console.error('Failed to get rating distribution:', error)
      return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    }
  }

  /**
   * Update seller earnings
   */
  private async updateSellerEarnings(sellerId: string, amount: number): Promise<void> {
    try {
      await prisma.user.update({
        where: { id: sellerId },
        data: {
          marketplaceEarnings: { increment: amount }
        }
      })
    } catch (error) {
      console.error('Failed to update seller earnings:', error)
    }
  }
}
