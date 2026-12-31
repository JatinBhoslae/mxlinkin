type OfflineActionMethod = 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export type OfflineActionType = 'create_post' | 'schedule_post' | 'send_message' | 'create_comment'
export type OfflineActionState = 'queued' | 'retrying' | 'failed'

export interface OfflineActionItem {
  id: string
  type: OfflineActionType
  state: OfflineActionState
  endpoint: string
  method: OfflineActionMethod
  payload: Record<string, unknown>
  createdAt: string
  attempts: number
  maxAttempts: number
  nextRetryAt: number
  lastError?: string
}

interface EnqueueOfflineActionInput {
  type: OfflineActionType
  endpoint: string
  method: OfflineActionMethod
  payload: Record<string, unknown>
  maxAttempts?: number
}

interface FlushResult {
  processed: number
  failed: number
  remaining: number
}

const STORAGE_KEY = 'offline-action-queue:v1'
const CHANGE_EVENT = 'offline-action-queue:changed'

const isBrowser = () => typeof window !== 'undefined'

const emitQueueChange = () => {
  if (!isBrowser()) return
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

const readQueue = (): OfflineActionItem[] => {
  if (!isBrowser()) return []

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw) as OfflineActionItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const writeQueue = (items: OfflineActionItem[]) => {
  if (!isBrowser()) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  emitQueueChange()
}

const getBackoffDelayMs = (attempts: number) => {
  const baseDelayMs = 2_000
  const maxDelayMs = 60_000
  return Math.min(baseDelayMs * 2 ** Math.max(0, attempts - 1), maxDelayMs)
}

export function enqueueOfflineAction(input: EnqueueOfflineActionInput): OfflineActionItem {
  const action: OfflineActionItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    type: input.type,
    state: 'queued',
    endpoint: input.endpoint,
    method: input.method,
    payload: input.payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
    maxAttempts: input.maxAttempts ?? 5,
    nextRetryAt: Date.now(),
  }

  const queue = readQueue()
  writeQueue([...queue, action])
  return action
}

export function getOfflineQueueItems(): OfflineActionItem[] {
  return readQueue()
}

export function getOfflineQueueStats() {
  const queue = readQueue()
  const activeItems = queue.filter((item) => item.state !== 'failed')
  return {
    queued: activeItems.length,
    failed: queue.length - activeItems.length,
    oldestCreatedAt: activeItems[0]?.createdAt ?? null,
  }
}

export function getOfflineActionByClientId(clientActionId: string): OfflineActionItem | null {
  const queue = readQueue()
  const item = queue.find((entry) => {
    const value = entry.payload.clientActionId
    return typeof value === 'string' && value === clientActionId
  })

  return item ?? null
}

export function subscribeOfflineQueue(onChange: () => void): () => void {
  if (!isBrowser()) {
    return () => {}
  }

  const handler = () => onChange()
  window.addEventListener(CHANGE_EVENT, handler)
  return () => window.removeEventListener(CHANGE_EVENT, handler)
}

export async function flushOfflineQueue(): Promise<FlushResult> {
  if (!isBrowser()) {
    return { processed: 0, failed: 0, remaining: 0 }
  }

  if (!navigator.onLine) {
    const queue = readQueue()
    return { processed: 0, failed: 0, remaining: queue.length }
  }

  const now = Date.now()
  const queue = readQueue()
  const nextQueue: OfflineActionItem[] = []
  let processed = 0
  let failed = 0

  for (const item of queue) {
    if (item.state === 'failed') {
      nextQueue.push(item)
      continue
    }

    if (item.nextRetryAt > now) {
      nextQueue.push(item)
      continue
    }

    try {
      const response = await fetch(item.endpoint, {
        method: item.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      })

      if (response.ok) {
        processed += 1
        continue
      }

      const nextAttempts = item.attempts + 1
      if (nextAttempts >= item.maxAttempts) {
        nextQueue.push({
          ...item,
          state: 'failed',
          attempts: nextAttempts,
          lastError: `HTTP ${response.status}`,
          nextRetryAt: Date.now(),
        })
        failed += 1
        continue
      }

      nextQueue.push({
        ...item,
        state: 'retrying',
        attempts: nextAttempts,
        lastError: `HTTP ${response.status}`,
        nextRetryAt: Date.now() + getBackoffDelayMs(nextAttempts),
      })
    } catch (error) {
      const nextAttempts = item.attempts + 1
      if (nextAttempts >= item.maxAttempts) {
        nextQueue.push({
          ...item,
          state: 'failed',
          attempts: nextAttempts,
          lastError: error instanceof Error ? error.message : 'Network error',
          nextRetryAt: Date.now(),
        })
        failed += 1
        continue
      }

      nextQueue.push({
        ...item,
        state: 'retrying',
        attempts: nextAttempts,
        lastError: error instanceof Error ? error.message : 'Network error',
        nextRetryAt: Date.now() + getBackoffDelayMs(nextAttempts),
      })
    }
  }

  writeQueue(nextQueue)

  return {
    processed,
    failed,
    remaining: nextQueue.filter((item) => item.state !== 'failed').length,
  }
}
