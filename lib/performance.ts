/**
 * Performance optimization utilities
 * - Pagination helpers
 * - Lazy loading utilities
 * - Caching strategies
 * - Image optimization
 */

// Pagination Helper
export function paginate<T>(items: T[], page: number, pageSize: number): {
  items: T[]
  page: number
  pageSize: number
  total: number
  pages: number
  hasNextPage: boolean
  hasPrevPage: boolean
} {
  const total = items.length
  const pages = Math.ceil(total / pageSize)
  const start = (page - 1) * pageSize
  const end = start + pageSize

  return {
    items: items.slice(start, end),
    page,
    pageSize,
    total,
    pages,
    hasNextPage: page < pages,
    hasPrevPage: page > 1
  }
}

// Cache Strategy using Map
export class CacheManager<T> {
  private cache: Map<string, { data: T; timestamp: number }> = new Map()
  private readonly ttl: number // Time to live in milliseconds

  constructor(ttlMinutes: number = 5) {
    this.ttl = ttlMinutes * 60 * 1000
  }

  set(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    })
  }

  get(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    // Check if cache has expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  clear(): void {
    this.cache.clear()
  }

  delete(key: string): void {
    this.cache.delete(key)
  }

  has(key: string): boolean {
    return this.cache.has(key) && this.get(key) !== null
  }
}

// Lazy loading Image Component Props
export interface LazyImageProps {
  src: string
  alt: string
  placeholder?: string
  width?: number
  height?: number
  className?: string
}

// Batch API requests
export async function batchRequests<T>(
  requests: (() => Promise<T>)[],
  batchSize: number = 5
): Promise<T[]> {
  const results: T[] = []

  for (let i = 0; i < requests.length; i += batchSize) {
    const batch = requests.slice(i, i + batchSize)
    const batchResults = await Promise.all(batch.map(req => req()))
    results.push(...batchResults)
  }

  return results
}

// Debounce function for search/input
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null

  return function (...args: Parameters<T>) {
    if (timeoutId) clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delayMs)
  }
}

// Throttle function for scroll/resize events
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => void {
  let lastRun = 0

  return function (...args: Parameters<T>) {
    const now = Date.now()
    if (now - lastRun >= delayMs) {
      fn(...args)
      lastRun = now
    }
  }
}

// Virtual scrolling helper for long lists
export interface VirtualScrollOptions {
  itemHeight: number
  containerHeight: number
  items: any[]
  overscan?: number
}

export function getVisibleRange({
  itemHeight,
  containerHeight,
  items,
  overscan = 3
}: VirtualScrollOptions): { start: number; end: number } {
  const visibleCount = Math.ceil(containerHeight / itemHeight)
  
  return {
    start: Math.max(0, 0),
    end: Math.min(items.length, visibleCount + overscan)
  }
}

// Image optimization helper
export function getOptimizedImageUrl(
  url: string,
  {
    width,
    height,
    quality = 80
  }: { width?: number; height?: number; quality?: number }
): string {
  // Add query parameters for image optimization
  // This assumes you're using a service like Cloudinary or similar
  const params = new URLSearchParams()

  if (width) params.append('w', width.toString())
  if (height) params.append('h', height.toString())
  params.append('q', quality.toString())
  params.append('auto', 'format') // Auto format based on browser support

  return `${url}?${params.toString()}`
}

// Compression utility for large data
export function compressJson(obj: any): string {
  return JSON.stringify(obj)
}

export function decompressJson<T>(str: string): T {
  return JSON.parse(str)
}

// Memory-efficient list filtering
export function* filterGenerator<T>(
  items: T[],
  predicate: (item: T) => boolean
): Generator<T> {
  for (const item of items) {
    if (predicate(item)) {
      yield item
    }
  }
}

// Chunking utility for large arrays
export function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size))
  }
  return chunks
}
