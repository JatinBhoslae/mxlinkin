import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

// In-memory store keyed by userId — shared via globalThis so sub-routes see the same Map.
// Add DB persistence when a SearchHistory model is added to the schema.
declare const globalThis: typeof global & {
  _recentSearchStore?: Map<string, { id: string; query: string; searchedAt: string }[]>
}
function getStore() {
  if (!globalThis._recentSearchStore) globalThis._recentSearchStore = new Map()
  return globalThis._recentSearchStore
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const searches = getStore().get(session.user.id) ?? []
  return NextResponse.json(searches)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({})) as Record<string, unknown>
  const query = typeof body.query === 'string' ? body.query.trim() : ''
  if (!query) return NextResponse.json({ error: 'query required' }, { status: 400 })

  const userId = session.user.id
  const store = getStore()
  const current = store.get(userId) ?? []
  const filtered = current.filter((s) => s.query !== query).slice(0, 19)
  const entry = { id: crypto.randomUUID(), query, searchedAt: new Date().toISOString() }
  store.set(userId, [entry, ...filtered])
  return NextResponse.json(entry, { status: 201 })
}

export async function DELETE() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  getStore().delete(session.user.id)
  return NextResponse.json({ cleared: true })
}
