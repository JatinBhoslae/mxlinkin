/**
 * Data Export API
 * GET /api/data/export?format=json|csv - Export user data
 */

import { NextRequest, NextResponse } from 'next/server'
import { exportUserDataAsJSON, exportUserDataAsCSV } from '@/lib/data-import-export'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams} = new URL(req.url)
  const format = searchParams.get('format') || 'json'

  if (format === 'csv') {
    const csv = await exportUserDataAsCSV(userId)
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="user-data-${userId}.csv"`
      }
    })
  } else {
    const json = await exportUserDataAsJSON(userId)
    return new Response(json, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="user-data-${userId}.json"`
      }
    })
  }
}

export const GET = withSecureRoute(handleGet, {
  requireAuth: true,
  methods: ['GET']
})
