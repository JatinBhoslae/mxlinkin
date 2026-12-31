import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

declare const globalThis: typeof global & {
  _savedSearchStore?: Map<string, { id: string; query: string; alertsEnabled: boolean; savedAt: string }[]>
}
function getStore() {
  if (!globalThis._savedSearchStore) globalThis._savedSearchStore = new Map()
  return globalThis._savedSearchStore
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ searchId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchId } = await params
  const store = getStore()
  const userId = session.user.id
  store.set(userId, (store.get(userId) ?? []).filter((s) => s.id !== searchId))
  return NextResponse.json({ deleted: true })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchId } = await params
  const body = await req.json().catch(() => ({})) as Record<string, unknown>
  const store = getStore()
  const userId = session.user.id
  const current = store.get(userId) ?? []
  const updated = current.map((s) =>
    s.id === searchId ? { ...s, alertsEnabled: Boolean(body.alertsEnabled) } : s,
  )
  store.set(userId, updated)
  const item = updated.find((s) => s.id === searchId)
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(item)
}
