// Service Worker for MXLinkin PWA
const CACHE_NAME = 'mxlinkin-v4'
const RUNTIME_CACHE = 'mxlinkin-runtime-v4'
const ASSET_URLS = [
  '/offline.html',
  '/favicon.ico',
  '/manifest.json',
]

// Install Service Worker
self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Installing...')
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[ServiceWorker] Caching app shell')
      return cache.addAll(ASSET_URLS)
    })
  )
  self.skipWaiting()
})

// Activate Service Worker
self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activating...')
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
            console.log('[ServiceWorker] Deleting old cache:', cacheName)
            return caches.delete(cacheName)
          }
        })
      )
    })
  )
  self.clients.claim()
})

// Fetch Event Listener
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-http(s) requests (e.g., chrome-extension://)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return
  }

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return
  }

  // Never cache Next.js build assets (prevents stale HMR chunks)
  if (url.pathname.startsWith('/_next/')) {
    event.respondWith(fetch(request))
    return
  }

  if (
    url.pathname === '/api/profile' ||
    url.pathname.startsWith('/api/profile/') ||
    url.pathname === '/api/profiles' ||
    url.pathname.startsWith('/api/profiles/') ||
    url.pathname === '/api/user/profile' ||
    url.pathname.startsWith('/api/user/profile/') ||
    url.pathname.startsWith('/api/users/')
  ) {
    event.respondWith(fetch(request))
    return
  }

  // Skip API calls (let them go through network)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request))
    return
  }

  // Cache static assets aggressively
  if (
    url.pathname.match(/\.(js|css|png|jpg|jpeg|svg|gif|webp|woff|woff2|ttf|eot)$/i)
  ) {
    event.respondWith(cacheFirst(request))
    return
  }

  // For HTML pages, use network-first
  if (request.destination === '' || request.destination === 'document') {
    event.respondWith(networkFirst(request))
    return
  }

  // Default: network first
  event.respondWith(networkFirst(request))
})

// Cache first strategy
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request)

  if (cached) {
    console.log('[ServiceWorker] Serving from cache:', request.url)
    return cached
  }

  try {
    const response = await fetch(request)
    cache.put(request, response.clone())
    return response
  } catch (error) {
    console.error('[ServiceWorker] Fetch failed:', error)
    return new Response('Offline - Resource not available', { status: 503 })
  }
}

// Network first strategy
async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE)

  try {
    const response = await fetch(request)
    cache.put(request, response.clone())
    console.log('[ServiceWorker] Served from network:', request.url)
    return response
  } catch (error) {
    console.log('[ServiceWorker] Network failed, trying cache:', request.url)
    const cached = await cache.match(request)
    if (cached) {
      return cached
    }

    // Return offline page for documents
    if (request.destination === '' || request.destination === 'document') {
      return caches.match('/offline.html')
    }

    return new Response('Offline - Resource not available', { status: 503 })
  }
}

// Handle background sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-posts') {
    event.waitUntil(syncScheduledPosts())
  }
  if (event.tag === 'sync-messages') {
    event.waitUntil(syncMessages())
  }
})

// Sync scheduled posts
async function syncScheduledPosts() {
  try {
    const response = await fetch('/api/posts/scheduled?status=SCHEDULED')
    const data = await response.json()
    console.log('[ServiceWorker] Synced posts:', data)
  } catch (error) {
    console.error('[ServiceWorker] Failed to sync posts:', error)
    throw error
  }
}

// Sync messages
async function syncMessages() {
  try {
    const response = await fetch('/api/messaging/conversations')
    const data = await response.json()
    console.log('[ServiceWorker] Synced messages:', data)
  } catch (error) {
    console.error('[ServiceWorker] Failed to sync messages:', error)
    throw error
  }
}

// Handle push notifications
self.addEventListener('push', (event) => {
  if (!event.data) {
    console.log('[ServiceWorker] Push event but no data')
    return
  }

  const data = event.data.json()
  const options = {
    body: data.body || 'MXLinkin Notification',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: data.tag || 'mxlinkin-notification',
    data: data.data || {},
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'MXLinkin', options)
  )
})

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[ServiceWorker] Notification clicked:', event.notification.tag)
  event.notification.close()

  // Redirect to appropriate page based on notification type
  const { tag, data } = event.notification
  let urlToOpen = '/'

  if (data?.url) {
    urlToOpen = data.url
  } else if (tag.includes('message')) {
    urlToOpen = '/messaging'
  } else if (tag.includes('job')) {
    urlToOpen = '/jobs'
  } else if (tag.includes('network')) {
    urlToOpen = '/network'
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Check if window already open
      for (let i = 0; i < clients.length; i++) {
        if (clients[i].url === urlToOpen && 'focus' in clients[i]) {
          return clients[i].focus()
        }
      }
      // Open new window
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen)
      }
    })
  )
})
