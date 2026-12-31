import fs from 'node:fs'
import path from 'node:path'

const RUNTIME_DIR = path.join(process.cwd(), '.runtime')
const NEWSLETTER_SUBS_FILE = path.join(RUNTIME_DIR, 'newsletter-subs.json')

export type NewsletterSubs = Record<string, string[]>

export function getAllNewsletterSubscriptions(): NewsletterSubs {
  try {
    if (!fs.existsSync(NEWSLETTER_SUBS_FILE)) return {}
    const parsed = JSON.parse(fs.readFileSync(NEWSLETTER_SUBS_FILE, 'utf-8')) as NewsletterSubs
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function getNewsletterSubscriptions(userId: string): string[] {
  if (!userId) return []
  const all = getAllNewsletterSubscriptions()
  return Array.isArray(all[userId]) ? all[userId] : []
}

export function getNewsletterSubscriptionCount(userId: string): number {
  return getNewsletterSubscriptions(userId).length
}

export async function addNewsletterSubscription(userId: string, newsletterId: string): Promise<string[]> {
  if (!userId || !newsletterId) return []
  const all = getAllNewsletterSubscriptions()
  const current = new Set(all[userId] ?? [])
  current.add(newsletterId)
  all[userId] = Array.from(current)

  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true })
  await fs.promises.writeFile(NEWSLETTER_SUBS_FILE, JSON.stringify(all, null, 2), 'utf-8')
  return all[userId]
}

export async function removeNewsletterSubscription(userId: string, newsletterId: string): Promise<string[]> {
  if (!userId || !newsletterId) return []
  const all = getAllNewsletterSubscriptions()
  const current = new Set(all[userId] ?? [])
  current.delete(newsletterId)
  all[userId] = Array.from(current)

  await fs.promises.mkdir(RUNTIME_DIR, { recursive: true })
  await fs.promises.writeFile(NEWSLETTER_SUBS_FILE, JSON.stringify(all, null, 2), 'utf-8')
  return all[userId]
}

export function getNewsletterSubscriberCount(newsletterId: string): number {
  if (!newsletterId) return 0
  const all = getAllNewsletterSubscriptions()
  let count = 0
  for (const subs of Object.values(all)) {
    if (Array.isArray(subs) && subs.includes(newsletterId)) {
      count++
    }
  }
  return count
}

export function getAllNewsletterSubscriberCounts(): Record<string, number> {
  const all = getAllNewsletterSubscriptions()
  const counts: Record<string, number> = {}
  for (const subs of Object.values(all)) {
    if (Array.isArray(subs)) {
      for (const id of subs) {
        counts[id] = (counts[id] || 0) + 1
      }
    }
  }
  return counts
}
