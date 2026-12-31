/**
 * API Route Security Wrapper
 * Handles: Authorization, Rate Limiting, Input Validation, Security Headers, Logging
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import {
  applySecurityHeaders,
  enforceRateLimit,
  authorizeResourceOwner,
  checkUserPermission,
  logSecurityEvent,
  validateRequestOrigin
} from './security-middleware'

export interface SecureRouteOptions {
  requireAuth?: boolean
  requirePermission?: 'admin' | 'moderator' | 'verified_badge' | 'premium' | 'export_data'
  requireResourceOwnership?: {
    resourceIdParam: string
    resourceType: 'post' | 'comment' | 'message' | 'connection' | 'profile'
  }
  methods?: ('GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH')[]
  validateOrigin?: boolean
}

/**
 * Wraps an API handler with comprehensive security checks
 */
export function withSecureRoute(
  handler: (req: NextRequest, context: any) => Promise<Response>,
  options: SecureRouteOptions = {}
) {
  return async (req: NextRequest, context: any) => {
    try {
      // Validate request origin
      if (options.validateOrigin !== false) {
        if (!validateRequestOrigin(req)) {
          return NextResponse.json(
            { error: 'Forbidden', message: 'Invalid origin' },
            { status: 403 }
          )
        }
      }
      
      // Validate HTTP method
      if (options.methods && !options.methods.includes(req.method as any)) {
        return NextResponse.json(
          { error: 'Method Not Allowed', message: `${req.method} not allowed` },
          { status: 405 }
        )
      }
      
      // Check rate limit
      const rateLimitResult = await enforceRateLimit(req)
      if ('status' in rateLimitResult) {
        // Rate limited - rateLimitResult is already a NextResponse
        return applySecurityHeaders(rateLimitResult)
      }
      
      // Authentication check
      let session = null
      if (options.requireAuth) {
        session = await auth()
        if (!session?.user?.id) {
          await logSecurityEvent(
            null,
            'UNAUTHORIZED_ACCESS',
            {
              path: req.nextUrl.pathname,
              method: req.method,
              ipAddress: req.headers.get('x-forwarded-for')
            },
            'medium'
          )
          return NextResponse.json(
            { error: 'Unauthorized', message: 'Authentication required' },
            { status: 401 }
          )
        }
      } else {
        // Try to get session even if not required
        session = await auth()
      }
      
      // Permission check
      if (options.requirePermission && session?.user?.id) {
        const hasPermission = await checkUserPermission(
          session.user.id,
          options.requirePermission
        )
        if (!hasPermission) {
          await logSecurityEvent(
            session.user.id,
            'INSUFFICIENT_PERMISSIONS',
            {
              path: req.nextUrl.pathname,
              required: options.requirePermission
            },
            'high'
          )
          return NextResponse.json(
            { error: 'Forbidden', message: 'Insufficient permissions' },
            { status: 403 }
          )
        }
      }
      
      // Resource ownership check
      if (
        options.requireResourceOwnership &&
        session?.user?.id &&
        context.params &&
        context.params[options.requireResourceOwnership.resourceIdParam]
      ) {
        const resourceId = context.params[options.requireResourceOwnership.resourceIdParam]
        const isOwner = await authorizeResourceOwner(
          session.user.id,
          resourceId,
          options.requireResourceOwnership.resourceType
        )
        
        if (!isOwner) {
          await logSecurityEvent(
            session.user.id,
            'UNAUTHORIZED_RESOURCE_ACCESS',
            {
              path: req.nextUrl.pathname,
              resourceId,
              resourceType: options.requireResourceOwnership.resourceType
            },
            'high'
          )
          return NextResponse.json(
            { error: 'Forbidden', message: 'Access denied' },
            { status: 403 }
          )
        }
      }
      
      // Call the actual handler
      const response = await handler(req, context)
      
      // Ensure response is a NextResponse so we can add headers
      let finalResponse = response
      if (!(response instanceof NextResponse)) {
        finalResponse = NextResponse.json(response)
      }
      
      // Apply security headers
      finalResponse = applySecurityHeaders(finalResponse as NextResponse)
      
      // Add rate limit headers
      if ('header' in rateLimitResult) {
        Object.entries(rateLimitResult.headers || {}).forEach(([key, value]) => {
          finalResponse.headers.set(key, value as string)
        })
      }
      
      return finalResponse
    } catch (error) {
      console.error('Security middleware error:', error)
      
      // Log unexpected errors
      const session = await auth()
      await logSecurityEvent(
        session?.user?.id || null,
        'API_ERROR',
        {
          path: req.nextUrl.pathname,
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        'high'
      )
      
      return NextResponse.json(
        { error: 'Internal Server Error', message: 'An unexpected error occurred' },
        { status: 500 }
      )
    }
  }
}

/**
 * Simpler wrapper for public endpoints that only need basic security
 */
export function withBasicSecurity(
  handler: (req: NextRequest, context: any) => Promise<Response>
) {
  return async (req: NextRequest, context: any) => {
    try {
      // Validate origin
      if (!validateRequestOrigin(req)) {
        return NextResponse.json(
          { error: 'Forbidden', message: 'Invalid origin' },
          { status: 403 }
        )
      }
      
      // Check rate limit
      const rateLimitResult = await enforceRateLimit(req)
      if ('status' in rateLimitResult) {
        return applySecurityHeaders(rateLimitResult)
      }
      
      // Call handler
      const response = await handler(req, context)
      
      let finalResponse = response
      if (!(response instanceof NextResponse)) {
        finalResponse = NextResponse.json(response)
      }
      
      finalResponse = applySecurityHeaders(finalResponse as NextResponse)
      
      return finalResponse
    } catch (error) {
      console.error('API error:', error)
      return NextResponse.json(
        { error: 'Internal Server Error' },
        { status: 500 }
      )
    }
  }
}
