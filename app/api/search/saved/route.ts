import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

declare const globalThis: typeof global & {
  _savedSearchStore?: Map<string, { id: string; query: string; alertsEnabled: boolean; savedAt: string }[]>
}
function getStore() {
  if (!globalThis._savedSearchStore) globalThis._savedSearchStore = new Map()
  return globalThis._savedSearchStore
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json(getStore().get(session.user.id) ?? [])
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({})) as Record<string, unknown>
  const query = typeof body.query === 'string' ? body.query.trim() : ''
  if (!query) return NextResponse.json({ error: 'query required' }, { status: 400 })

  const store = getStore()
  const userId = session.user.id
  const current = store.get(userId) ?? []
  if (current.some((s) => s.query === query)) {
    return NextResponse.json({ error: 'Already saved' }, { status: 409 })
  }
  const entry = { id: crypto.randomUUID(), query, alertsEnabled: Boolean(body.alertsEnabled), savedAt: new Date().toISOString() }
  store.set(userId, [entry, ...current])
  return NextResponse.json(entry, { status: 201 })
}
