import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { getNewsletterSubscriptions, getNewsletterSubscriberCount } from '@/lib/newsletter-subs'
import { NextResponse } from 'next/server'
import fs from 'node:fs'
import path from 'node:path'

type SubscribedNewsletter = {
  id: string
  title: string
  description: string
  publisher: string
  topic: string
  frequency: string
  subscribers: number
  coverImage: string | null
}

function titleFromKey(key: string): string {
  if (!key) return 'Newsletter'
  if (key.toLowerCase() === 'general') return 'General Newsletter'
  return key
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export async function GET() {
  try {
    const session = await auth()
    const userId = session?.user?.id

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // QA: combine database-backed newsletter subscriptions with legacy subscriptions.
    const newRows=await prisma.qaNewsletter.findMany({where:{subscribers:{some:{userId}}},include:{owner:{select:{name:true}},_count:{select:{subscribers:true}}}});
    const persisted=newRows.map(n=>({id:n.id,title:n.title,description:n.description,publisher:n.owner.name||'Member',topic:'General',frequency:n.frequency,subscribers:n._count.subscribers,coverImage:n.coverImage}));
    const subscribedIds = getNewsletterSubscriptions(userId)

    if (subscribedIds.length === 0) {
      return NextResponse.json({ newsletters: persisted })
    }

    // 1. Fetch matching articles from Prisma
    const articles = await prisma.article.findMany({
      where: {
        id: { in: subscribedIds },
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        _count: {
          select: {
            reactions: true,
            comments: true,
          },
        },
      },
    })

    const articlesById = new Map(articles.map((art) => [art.id, art]))

    // 2. Fetch tagged published articles for key matching (e.g. newsletter:tech-insights)
    const taggedArticles = await prisma.article.findMany({
      where: {
        isDraft: false,
        publishedAt: { not: null },
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        _count: {
          select: {
            reactions: true,
            comments: true,
          },
        },
      },
      orderBy: { publishedAt: 'desc' },
    })

    // 3. Read runtime newsletter store if present
    const storePath = path.join(process.cwd(), '.runtime', 'newsletter-store.json')
    let store: Record<string, {
      id: string
      title?: string
      description?: string
      publisher?: string
      topic?: string
      frequency?: string
      subscribersCount?: number
      coverImage?: string | null
    }> = {}
    try {
      if (fs.existsSync(storePath)) {
        store = JSON.parse(fs.readFileSync(storePath, 'utf-8'))
      }
    } catch {
      store = {}
    }

    // 4. Resolve each subscribed ID to a full newsletter object
    const myNewsletters: SubscribedNewsletter[] = subscribedIds.map((subId) => {
      // Case A: Exact Article match
      const art = articlesById.get(subId)
      if (art) {
        return {
          id: art.id,
          title: art.title || 'Untitled Newsletter',
          description: art.content
            ? art.content.slice(0, 140).trim() + (art.content.length > 140 ? '...' : '')
            : '',
          publisher: art.author?.name || 'MxLinkin Publisher',
          topic: 'General',
          frequency: 'Weekly',
          subscribers: getNewsletterSubscriberCount(art.id),
          coverImage: art.coverImage || null,
        }
      }

      // Case B: Runtime Newsletter Store match
      const storeItem = store[subId]
      if (storeItem) {
        return {
          id: storeItem.id,
          title: storeItem.title || titleFromKey(subId),
          description: storeItem.description || '',
          publisher: storeItem.publisher || 'MxLinkin Publisher',
          topic: storeItem.topic || 'General',
          frequency: storeItem.frequency || 'Weekly',
          subscribers: getNewsletterSubscriberCount(storeItem.id),
          coverImage: storeItem.coverImage || null,
        }
      }

      // Case C: Tagged newsletter key match (e.g., "tech-insights", "founder-brief")
      const matchingTagged = taggedArticles.filter((item) => {
        if (!Array.isArray(item.tags)) return false
        return item.tags.some(
          (t) => typeof t === 'string' && t.toLowerCase() === `newsletter:${subId.toLowerCase()}`
        )
      })

      if (matchingTagged.length > 0) {
        const lead = matchingTagged[0]
        return {
          id: subId,
          title: titleFromKey(subId),
          description: lead.content
            ? lead.content.slice(0, 140).trim() + (lead.content.length > 140 ? '...' : '')
            : `Insights and updates from ${titleFromKey(subId)}.`,
          publisher: lead.author?.name || 'MxLinkin Publisher',
          topic: 'Industry Insights',
          frequency: 'Weekly',
          subscribers: getNewsletterSubscriberCount(subId),
          coverImage: lead.coverImage || null,
        }
      }

      // Case D: Fallback for any other valid subscription
      return {
        id: subId,
        title: titleFromKey(subId),
        description: 'Subscribed newsletter updates',
        publisher: 'MxLinkin Publisher',
        topic: 'General',
        frequency: 'Weekly',
        subscribers: getNewsletterSubscriberCount(subId),
        coverImage: null,
      }
    })

    return NextResponse.json({ newsletters: [...persisted,...myNewsletters.filter(n=>!persisted.some(p=>p.id===n.id))] })
  } catch (error) {
    console.error('Network newsletters error:', error)
    return NextResponse.json({ error: 'Failed to load newsletters' }, { status: 500 })
  }
}
