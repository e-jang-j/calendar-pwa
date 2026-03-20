const CACHE_NAME = 'calendar-pwa-v1'

function getBasePath() {
  const scopeUrl = new URL(self.registration.scope)
  return scopeUrl.pathname.endsWith('/') ? scopeUrl.pathname : `${scopeUrl.pathname}/`
}

function withBase(path) {
  return `${getBasePath()}${path}`
}

function isSameOrigin(url) {
  return new URL(url).origin === self.location.origin
}

const APP_SHELL_URLS = [
  withBase(''),
  withBase('index.html'),
  withBase('manifest.webmanifest'),
  withBase('icons/icon-192.png'),
  withBase('icons/icon-512.png'),
  withBase('icons/apple-touch-icon.png'),
  withBase('favicon.svg'),
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS)),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') return

  if (request.mode === 'navigate') {
    const indexUrl = withBase('index.html')

    event.respondWith(
      fetch(request)
        .then((response) => {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(indexUrl, responseClone))
          return response
        })
        .catch(async () => {
          const cachedPage = await caches.match(indexUrl)
          return cachedPage || Response.error()
        }),
    )
    return
  }

  if (!isSameOrigin(request.url)) return

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse

      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response
        }

        const responseClone = response.clone()
        caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone))
        return response
      })
    }),
  )
})
