/**
 * API Route Utilities & Helpers
 * - Response formatting
 * - Request validation
 * - Authentication checks
 * - Error handling patterns
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { ApiError, ValidationError, UnauthorizedError, ForbiddenError, NotFoundError, logger } from './logger'
import { z } from 'zod'

// In-memory rate limit store (per-process; adequate for single-server deployments)
const _rateLimitStore = new Map<string, { count: number; resetAt: number }>()

// Standard API response types
export interface ApiSuccessResponse<T> {
  success: true
  data: T
  meta?: {
    timestamp: string
    requestId?: string
  }
}

export interface ApiErrorResponse {
  success: false
  error: {
    message: string
    code: string
    details?: Record<string, any>
  }
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse

// Create success response
export function createSuccessResponse<T>(
  data: T,
  requestId?: string
): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...(requestId && { requestId })
    }
  }
}

// Create error response
export function createErrorResponse(
  message: string,
  code: string,
  details?: Record<string, any>
): ApiErrorResponse {
  return {
    success: false,
    error: {
      message,
      code,
      ...(details && { details })
    }
  }
}

// Handler wrapper for type-safe API routes
export type ApiRouteHandler<T = any> = (
  req: NextRequest,
  params?: Record<string, string>
) => Promise<NextResponse<ApiResponse<T>>>

export function createApiHandler<T>(
  handler: (req: NextRequest, params?: Record<string, string>) => Promise<T>,
  options?: {
    requireAuth?: boolean
    validateBody?: z.ZodSchema
    allowedMethods?: string[]
  }
): ApiRouteHandler<T> {
  return async (req: NextRequest, params?: Record<string, string>) => {
    const requestId = req.headers.get('x-request-id') || generateRequestId()

    try {
      // Method validation
      if (options?.allowedMethods && !options.allowedMethods.includes(req.method)) {
        return NextResponse.json(
          createErrorResponse('Method not allowed', 'METHOD_NOT_ALLOWED'),
          { status: 405 }
        )
      }

      // Authentication check
      if (options?.requireAuth) {
        const user = await getAuthUser(req)
        if (!user) {
          throw new UnauthorizedError('Authentication required')
        }
      }

      // Body validation
      if (options?.validateBody && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
        try {
          const body = await req.json()
          await options.validateBody.parseAsync(body)
        } catch (error: any) {
          if (error?.code === 'invalid_type' || error?.issues) {
            const errors = (error as any).errors?.reduce((acc: Record<string, string[]>, err: any) => {
              const path = err.path.join('.')
              acc[path] = [err.message]
              return acc
            }, {} as Record<string, string[]>) || {}
            throw new ValidationError('Invalid request body', errors)
          }
          throw error
        }
      }

      // Execute handler
      const data = await handler(req, params)

      logger.info(`${req.method} ${req.nextUrl.pathname}`, {
        requestId,
        statusCode: 200
      })

      return NextResponse.json(createSuccessResponse(data, requestId), {
        status: 200,
        headers: { 'x-request-id': requestId }
      })
    } catch (error) {
      return handleRouteError(error, requestId)
    }
  }
}

// Error handler for routes
function handleRouteError(error: unknown, requestId: string): NextResponse<ApiErrorResponse> {
  if (error instanceof ApiError) {
    logger.error(error.message, error, {
      statusCode: error.statusCode,
      code: error.code,
      requestId
    })

    return NextResponse.json(
      createErrorResponse(error.message, error.code || 'API_ERROR', error.metadata),
      {
        status: error.statusCode,
        headers: { 'x-request-id': requestId }
      }
    )
  }

  const errorAny = error as any
  if (errorAny?.code === 'invalid_type' || errorAny?.issues) {
    const errors = (errorAny.errors || errorAny.issues)?.reduce((acc: Record<string, string[]>, err: any) => {
      const path = Array.isArray(err.path) ? err.path.join('.') : 'root'
      acc[path] = [err.message]
      return acc
    }, {} as Record<string, string[]>) || {}

    const validationError = new ValidationError('Invalid request', errors)
    return handleRouteError(validationError, requestId)
  }

  if (error instanceof Error) {
    logger.error('Unexpected error in API route', error, { requestId })
  }

  return NextResponse.json(
    createErrorResponse('Internal server error', 'INTERNAL_ERROR'),
    {
      status: 500,
      headers: { 'x-request-id': requestId }
    }
  )
}

// Get authenticated user from request (uses NextAuth session)
async function getAuthUser(_req: NextRequest): Promise<any> {
  const session = await auth()
  if (!session?.user?.id) return null
  return { id: session.user.id, email: session.user.email }
}

// Generate unique request ID
function generateRequestId(): string {
  return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// Pagination helper
export interface PaginationParams {
  page?: number
  limit?: number
}

export interface PaginatedResponse<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

export function parsePaginationParams(req: NextRequest): PaginationParams {
  const url = new URL(req.url)
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '20')))

  return { page, limit }
}

export function createPaginatedResponse<T>(
  items: T[],
  total: number,
  params: PaginationParams
): PaginatedResponse<T> {
  const page = params.page || 1
  const limit = params.limit || 20
  const pages = Math.ceil(total / limit)

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      pages,
      hasNextPage: page < pages,
      hasPreviousPage: page > 1
    }
  }
}

// Common validation schemas
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20)
})

export const idParamSchema = z.object({
  id: z.string().uuid()
})

export const sortSchema = z.object({
  sortBy: z.enum(['created', 'updated', 'name', 'rating']).default('created'),
  order: z.enum(['asc', 'desc']).default('desc')
})

// Rate limiting check (in-memory, per-process)
export async function checkRateLimit(
  req: NextRequest,
  limit: number = 100,
  windowMs: number = 60000
): Promise<boolean> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const now = Date.now()
  const entry = _rateLimitStore.get(ip)

  if (!entry || now >= entry.resetAt) {
    _rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (entry.count >= limit) {
    return false
  }

  entry.count += 1
  return true
}

// Graceful async handler wrapper
export function createAsyncHandler(
  fn: (req: NextRequest, params?: Record<string, string>) => Promise<NextResponse>
) {
  return async (req: NextRequest, params?: Record<string, string>) => {
    try {
      return await fn(req, params)
    } catch (error) {
      const requestId = req.headers.get('x-request-id') || generateRequestId()
      return handleRouteError(error, requestId)
    }
  }
}
