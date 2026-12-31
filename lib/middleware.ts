import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { auth } from '@/auth'

export async function verifyAuth(req: NextRequest) {
  try {
    // First try NextAuth
    const session = await auth()
    if (session?.user?.id) {
      return { userId: session.user.id, authenticated: true }
    }

    // Then try JWT
    const token = req.headers.get('authorization')?.split(' ')[1]
    if (token) {
      const payload = verifyToken(token)
      if (payload?.userId) {
        return { userId: payload.userId, authenticated: true }
      }
    }

    return { authenticated: false }
  } catch (error) {
    console.error('Auth verification error:', error)
    return { authenticated: false }
  }
}

export function authMiddleware(req: NextRequest) {
  const token = req.headers.get('authorization')?.split(' ')[1]

  if (!token) {
    return new NextResponse(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401 }
    )
  }

  const payload = verifyToken(token)
  if (!payload) {
    return new NextResponse(
      JSON.stringify({ error: 'Invalid token' }),
      { status: 401 }
    )
  }

  return null
}

export function corsHeaders(request: NextRequest) {
  const headers = new Headers()

  const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3069,http://localhost:3000')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
  const requestOrigin = request.headers.get('origin')
  const fallbackOrigin = allowedOrigins[0] || 'http://localhost:3069'
  const allowOrigin = requestOrigin && allowedOrigins.includes(requestOrigin)
    ? requestOrigin
    : fallbackOrigin

  headers.set('Access-Control-Allow-Origin', allowOrigin)
  headers.set('Vary', 'Origin')
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  headers.set('Access-Control-Allow-Credentials', 'true')

  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200, headers })
  }

  return headers
}

export function rateLimit(userId: string) {
  // Simple rate limiting - in production use Redis or similar
  const key = `rate_limit:${userId}:${Date.now() / 1000 / 60 | 0}`
  // Implement using Redis for production
  return true
}
