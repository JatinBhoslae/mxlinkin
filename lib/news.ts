import { prisma } from '@/lib/db'

export interface NewsItem {
  id: string
  title: string
  url: string
  timeAgo: string
  source?: string
  readersCount?: string
  isExternal?: boolean
}

function formatRelativeTime(date: Date): string {
  const diffInSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))

  if (diffInSeconds < 60) return 'Just now'
  const minutes = Math.floor(diffInSeconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  return `${months}mo ago`
}

function cleanHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1')
    .trim()
}

export async function getLiveNews(limit: number = 8): Promise<NewsItem[]> {
  const items: NewsItem[] = []

  // 1. Fetch published internal articles from database
  try {
    const dbArticles = await prisma.article.findMany({
      where: {
        isDraft: false,
      },
      include: {
        author: {
          select: {
            name: true,
          },
        },
      },
      orderBy: [
        { publishedAt: 'desc' },
        { createdAt: 'desc' },
      ],
      take: 4,
    })

    for (const article of dbArticles) {
      const pubDate = article.publishedAt || article.createdAt
      items.push({
        id: `article-${article.id}`,
        title: article.title,
        url: `/articles/${article.id}`,
        timeAgo: formatRelativeTime(new Date(pubDate)),
        source: article.author?.name || 'MXLinkin',
        readersCount: article.viewCount > 0 ? `${article.viewCount.toLocaleString()} readers` : undefined,
        isExternal: false,
      })
    }
  } catch (err) {
    console.error('Error fetching internal articles for news:', err)
  }

  // 2. Fetch live headlines from Google News RSS (Technology)
  try {
    const response = await fetch(
      'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en',
      {
        next: { revalidate: 300 }, // Cache for 5 minutes
        signal: AbortSignal.timeout(4000),
      }
    )

    if (response.ok) {
      const xml = await response.text()
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi
      let match: RegExpExecArray | null

      while ((match = itemRegex.exec(xml)) !== null && items.length < limit + 4) {
        const itemContent = match[1]

        const rawTitleMatch = /<title>([\s\S]*?)<\/title>/i.exec(itemContent)
        const rawLinkMatch = /<link>([\s\S]*?)<\/link>/i.exec(itemContent)
        const rawPubDateMatch = /<pubDate>([\s\S]*?)<\/pubDate>/i.exec(itemContent)
        const rawSourceMatch = /<source[^>]*>([\s\S]*?)<\/source>/i.exec(itemContent)

        if (!rawTitleMatch) continue

        let title = cleanHtmlEntities(rawTitleMatch[1])
        const link = rawLinkMatch ? rawLinkMatch[1].trim() : ''
        const pubDateStr = rawPubDateMatch ? rawPubDateMatch[1].trim() : ''
        let source = rawSourceMatch ? cleanHtmlEntities(rawSourceMatch[1]) : ''

        // Google News RSS titles usually end with " - Source Name"
        const lastDashIndex = title.lastIndexOf(' - ')
        if (lastDashIndex > 10) {
          if (!source) {
            source = title.slice(lastDashIndex + 3).trim()
          }
          title = title.slice(0, lastDashIndex).trim()
        }

        const pubDate = pubDateStr ? new Date(pubDateStr) : new Date()
        const timeAgo = formatRelativeTime(pubDate)

        // Only add if not duplicate title
        if (!items.some((i) => i.title.toLowerCase() === title.toLowerCase())) {
          items.push({
            id: `news-${items.length}-${pubDate.getTime()}`,
            title,
            url: link || '/trending',
            timeAgo,
            source: source || 'News',
            readersCount: undefined, // Real data only: do not fabricate reader counts
            isExternal: true,
          })
        }
      }
    }
  } catch (err) {
    console.error('Error fetching live news RSS:', err)
  }

  return items.slice(0, limit)
}

