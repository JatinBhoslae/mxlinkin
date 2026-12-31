export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isContactsImportEnabled } from '@/lib/feature-flags'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id

  if (!isContactsImportEnabled()) {
    return NextResponse.json({ error: 'Contacts import is currently disabled', enabled: false }, { status: 503 })
  }

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!file.name.endsWith('.csv')) return NextResponse.json({ error: 'File must be a CSV' }, { status: 400 })
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'File too large (max 5MB)' }, { status: 400 })

    const text = await file.text()
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length < 2) return NextResponse.json({ error: 'CSV must have a header row and at least one contact' }, { status: 400 })

    // Parse header to find email/name columns (flexible CSV format)
    const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''))
    const emailIdx = headers.findIndex(h => h.includes('email'))
    const firstNameIdx = headers.findIndex(h => h.includes('first') || h === 'name')
    const lastNameIdx = headers.findIndex(h => h.includes('last'))

    if (emailIdx === -1) return NextResponse.json({ error: 'CSV must have an email column' }, { status: 400 })

    const contacts: { email: string; name?: string }[] = []
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim().replace(/"/g, ''))
      const email = cols[emailIdx]?.toLowerCase()
      if (!email || !email.includes('@')) continue
      const firstName = firstNameIdx >= 0 ? cols[firstNameIdx] : ''
      const lastName = lastNameIdx >= 0 ? cols[lastNameIdx] : ''
      const name = [firstName, lastName].filter(Boolean).join(' ') || undefined
      contacts.push({ email, name })
    }

    if (contacts.length === 0) return NextResponse.json({ error: 'No valid contacts found in CSV' }, { status: 400 })
    if (contacts.length > 1000) return NextResponse.json({ error: 'Maximum 1000 contacts per import' }, { status: 400 })

    // Find users matching imported emails
    const emails = contacts.map(c => c.email)
    const existingUsers = await prisma.user.findMany({
      where: { email: { in: emails } },
      select: { id: true, email: true, name: true },
    })

    // Filter out already-connected users
    const existingConnections = await prisma.connection.findMany({
      where: {
        OR: [
          { fromUserId: userId },
          { toUserId: userId },
        ],
      },
      select: { fromUserId: true, toUserId: true },
    })
    const connectedIds = new Set(existingConnections.flatMap(c => [c.fromUserId, c.toUserId]))
    connectedIds.delete(userId)

    const importableUsers = existingUsers.filter(u => u.id !== userId && !connectedIds.has(u.id))

    return NextResponse.json({
      imported: contacts.length,
      matched: existingUsers.length,
      suggestions: importableUsers.map(u => ({ id: u.id, name: u.name, email: u.email })),
      nonMembers: contacts.length - existingUsers.length,
      message: `Found ${importableUsers.length} people from your contacts already on this network`,
    })
  } catch (error) {
    console.error('CSV import error:', error)
    return NextResponse.json({ error: 'Failed to process CSV' }, { status: 500 })
  }
}
