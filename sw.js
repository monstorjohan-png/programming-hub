/* Service Worker — عمل دون اتصال وتخزين مؤقت للمنصة */
const CACHE_NAME = 'programming-hub-v1'
const PRECACHE = ['/', '/manifest.json', '/icon.png', '/favicon-32x32.png', '/favicon-16x16.png', '/apple-touch-icon.png']

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE).catch(() => undefined))
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // صفحات التنقل: الشبكة أولاً ثم الكاش
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined)
          return res
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('/')))
    )
    return
  }

  // الأصول الثابتة: الكاش أولاً
  if (url.pathname.startsWith('/_next/static') || /\.(png|jpg|jpeg|svg|ico|webp|woff2?|css|js)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached
        return fetch(req).then((res) => {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined)
          return res
        }).catch(() => cached)
      })
    )
    return
  }

  // الباقي: الشبكة مع تخزين مؤقت
  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone()
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined)
        return res
      })
      .catch(() => caches.match(req))
  )
})