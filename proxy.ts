import { auth as apiAuth } from '@/lib/api-auth'
import { authorizeAdmin, isAdminSession } from '@/lib/admin-helpers'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function proxy(req: NextRequest) {
  const response = NextResponse.next()

  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set(
    'Permissions-Policy',
    /^\/streams\/?$/.test(req.nextUrl.pathname)
      ? 'geolocation=(), microphone=(self), camera=(self), payment=(), usb=()'
      : 'geolocation=(), microphone=(), camera=(), payment=(), usb=()'
  )

  if (process.env.NODE_ENV === 'production') {
    const host = req.headers.get('host') || ''
    const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1')

    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    )

    const proto = req.headers.get('x-forwarded-proto')
    if (proto && proto !== 'https' && !isLocalhost) {
      return NextResponse.redirect(`https://${host}${req.nextUrl.pathname}`, 301)
    }
  }

  const { pathname } = req.nextUrl
  const reportingRequest = pathname === '/api/admin/reports' && req.method === 'POST'
  if (!reportingRequest && (pathname === '/api/admin' || pathname.startsWith('/api/admin/'))) {
    const denied = authorizeAdmin(await apiAuth())
    if (denied) {
      const headers = new Headers(response.headers)
      headers.delete('x-middleware-next')
      return NextResponse.json({ error: denied.error }, { status: denied.status, headers })
    }
  }
  const protectedRoutes = ['/dashboard', '/profile', '/settings', '/messages', '/notifications', '/admin']
  const privateProfileSegments = new Set([
    'activity',
    'analytics',
    'badges',
    'certifications',
    'edit',
    'endorsements',
    'honors',
    'languages',
    'patents',
    'posts',
    'projects',
    'publications',
    'saved',
    'sections',
    'volunteer',
  ])

  const profileMatch = pathname.match(/^\/profile\/([^/]+)$/)
  const profileSegment = profileMatch?.[1] || ''
  const isPublicProfileRoute = Boolean(profileMatch) && !privateProfileSegments.has(profileSegment)
  const profilesMatch = pathname.match(/^\/profiles\/([^/]+)$/)
  const isPublicProfilesRoute = Boolean(profilesMatch)

  if (
    protectedRoutes.some(route => pathname === route || pathname.startsWith(route + '/'))
    && !isPublicProfileRoute
    && !isPublicProfilesRoute
  ) {
    const session = await apiAuth()

    if (!session?.user?.id) {
      const loginUrl = new URL('/auth/signin', req.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }
    if ((pathname === '/admin' || pathname.startsWith('/admin/')) && !isAdminSession(session)) {
      return NextResponse.redirect(new URL('/feed', req.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
    '/api/admin/:path*',
  ],
}
