import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

// Shared store reference — same Map as parent route.ts
// Import the store from the parent to share state in process memory.
// For production persistence, migrate to a DB-backed SearchHistory model.
declare const globalThis: typeof global & {
  _recentSearchStore?: Map<string, { id: string; query: string; searchedAt: string }[]>
}
function getStore() {
  if (!globalThis._recentSearchStore) {
    globalThis._recentSearchStore = new Map()
  }
  return globalThis._recentSearchStore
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
  const current = store.get(session.user.id) ?? []
  const updated = current.filter((s) => s.id !== searchId)
  store.set(session.user.id, updated)
  return NextResponse.json({ deleted: true })
}
