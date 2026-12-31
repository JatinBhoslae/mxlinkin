/**
 * api-auth.ts
 *
 * Drop-in replacement for `auth` from '@/auth' that supports BOTH:
 *  1. NextAuth cookie-based sessions (web browser)
 *  2. Bearer JWT tokens in the Authorization header (mobile app / API clients)
 *
 * Usage in route handlers:
 *   import { auth } from '@/lib/api-auth'   // instead of '@/auth'
 *   const session = await auth()
 */
import { auth as nextAuth } from '@/auth'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/db'
import { headers } from 'next/headers'

export async function auth() {
  // 1. Try NextAuth session (cookie-based — works for web frontend)
  try {
    const session = await nextAuth()
    if (session?.user) {
      if (session.user.id) {
        // Verify user exists in database with this id, or resolve by email
        const userExists = await prisma.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, email: true, status: true, isAdmin: true },
        })
        if (userExists) {
          if (userExists.status !== 'ACTIVE') return null
          session.user.isAdmin = userExists.isAdmin
          return session
        }
      }

      if (session.user.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: session.user.email },
          select: { id: true, name: true, image: true, email: true, status: true, isAdmin: true },
        })
        if (dbUser) {
          if (dbUser.status !== 'ACTIVE') return null
          session.user.id = dbUser.id
          session.user.isAdmin = dbUser.isAdmin
          session.user.name = dbUser.name ?? session.user.name
          session.user.image = dbUser.image ?? session.user.image
          return session
        }
      }
    }
  } catch {
    // NextAuth can throw during build / edge cases — fall through to JWT
  }

  // 2. Fall back to Bearer JWT (mobile app / headless API clients)
  try {
    const headersList = await headers()
    const authorization = headersList.get('authorization') ?? headersList.get('Authorization')
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null

    if (token) {
      const payload = verifyToken(token)
      if (payload?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, email: true, name: true, image: true, status: true, isAdmin: true },
        })
        if (!user || user.status !== 'ACTIVE') return null
        return {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            isAdmin: user.isAdmin,
          },
          expires: new Date(payload.exp * 1000).toISOString(),
        }
      }
    }
  } catch {
    // Header reading failed — return null below
  }

  return null
}
