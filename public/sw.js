// Service Worker for MXLinkin with Offline Support
const CACHE_NAME = 'mxlinkin-v4'
const OFFLINE_URL = '/offline'

// Static assets to cache
const STATIC_CACHE = ['/offline', '/manifest.json', '/favicon.ico']

// Install event - cache static assets
self.addEventListener('install', function (event) {
  console.log('[ServiceWorker] Install')
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      console.log('[ServiceWorker] Caching static assets')
      return cache.addAll(STATIC_CACHE)
    })
  )
  self.skipWaiting()
})

// Activate event - clean up old caches
self.addEventListener('activate', function (event) {
  console.log('[ServiceWorker] Activate')
  event.waitUntil(
    caches.keys().then(function (cacheNames) {
      return Promise.all(
        cacheNames.map(function (cacheName) {
          if (cacheName !== CACHE_NAME) {
            console.log('[ServiceWorker] Deleting old cache:', cacheName)
            return caches.delete(cacheName)
          }
        })
      )
    })
  )
  return self.clients.claim()
})

// Fetch event - network first for API, cache first for assets
self.addEventListener('fetch', function (event) {
  const request = event.request
  const url = new URL(request.url)

  // Skip non-http(s) requests (e.g., chrome-extension://)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return
  }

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

  // Network First for API calls (except auth)
  if (url.pathname.startsWith('/api/')) {
    // Skip caching for auth requests - always go to network
    if (url.pathname.startsWith('/api/auth/')) {
      event.respondWith(fetch(request))
      return
    }

    event.respondWith(
      fetch(request)
        .then(function (response) {
          const responseToCache = response.clone()
          if (response.status === 200) {
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, responseToCache)
            })
          }
          return response
        })
        .catch(function () {
          return caches.match(request).then(function (cachedResponse) {
            if (cachedResponse) {
              return cachedResponse
            }
            return new Response(JSON.stringify({ error: 'Network error', offline: true }), {
              headers: { 'Content-Type': 'application/json' },
              status: 503,
            })
          })
        })
    )
    return
  }

  // Uploaded profile/cover images must always come from the network (fresh after change)
  if (url.pathname.startsWith('/uploads/')) {
    event.respondWith(fetch(request))
    return
  }

  // Cache First for static assets
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.svg')
  ) {
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then(function (cachedResponse) {
        if (cachedResponse) {
          return cachedResponse
        }
        return fetch(request).then(function (response) {
          const responseToCache = response.clone()
          if (response.status === 200) {
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, responseToCache)
            })
          }
          return response
        })
      })
    )
    return
  }

  // Network First for pages (avoids stale HTML referencing old chunk hashes)
  event.respondWith(
    fetch(request)
      .then(function (networkResponse) {
        const responseToCache = networkResponse.clone()
        if (networkResponse.status === 200) {
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, responseToCache)
          })
        }
        return networkResponse
      })
      .catch(function () {
        return caches.match(request).then(function (cachedResponse) {
          return cachedResponse || caches.match(OFFLINE_URL)
        })
      })
  )
})

// Push notifications
self.addEventListener('push', function (event) {
  if (!event.data) {
    return
  }

  const data = event.data.json()
  const options = {
    body: data.body || 'New notification',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    tag: data.tag || 'notification',
    data: data.data || {},
  }

  event.waitUntil(self.registration.showNotification(data.title || 'MXLinkin', options))
})

// Notification clicks
self.addEventListener('notificationclick', function (event) {
  event.notification.close()

  const urlToOpen = event.notification.data.url || '/'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i]
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen)
      }
    })
  )
})
