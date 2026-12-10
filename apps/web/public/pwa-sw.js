/* ApnaSpace minimal PWA service worker */
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'ApnaSpace', body: 'You have a new update' };
  event.waitUntil(
    self.registration.showNotification(data.title || 'ApnaSpace', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/favicon.png',
    }),
  );
});