/**
 * Data Import API
 * POST /api/data/import/connections - Import connections from CSV
 * POST /api/data/import/profile - Import profile data from JSON
 */

import { NextRequest, NextResponse } from 'next/server'
import { importConnectionsFromCSV, importProfileData } from '@/lib/data-import-export'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handlePost(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type')

  if (type === 'connections') {
    // Import connections from CSV
    const formData = await req.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    const csvContent = await file.text()
    const result = await importConnectionsFromCSV(userId, csvContent)

    return NextResponse.json({
      success: true,
      imported: result.imported,
      failed: result.failed
    })
  } else if (type === 'profile') {
    // Import profile data from JSON
    const data = await req.json()
    const result = await importProfileData(userId, data)

    return NextResponse.json({
      success: result,
      message: result ? 'Profile data imported successfully' : 'Failed to import profile data'
    })
  } else {
    return NextResponse.json(
      { error: 'Invalid import type. Use ?type=connections or ?type=profile' },
      { status: 400 }
    )
  }
}

export const POST = withSecureRoute(handlePost, {
  requireAuth: true,
  methods: ['POST']
})
