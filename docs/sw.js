const CACHE = 'linkshp-v1';
const ASSETS = [
  './',
  './index.html',
  './boutique.html',
  './boutiques.html',
  './connexion.html',
  './inscription.html',
  './tableau.html',
  './admin.html',
  './exemple.html',
  './regles.html',
  './samedi.html',
  './css/style.css',
  './css/pages/admin.css',
  './css/pages/boutique.css',
  './css/pages/connexion.css',
  './css/pages/exemple.css',
  './css/pages/inscription.css',
  './css/pages/tableau.css',
  './js/config.js',
  './js/supabase.js',
  './js/app.js',
  './js/contacts.js',
  './js/controles.js',
  './js/plus.js',
  './js/pubs.js',
  './js/push.js',
  './js/reclames.js',
  './js/installer.js',
  './js/pages/admin.js',
  './js/pages/admin-controles.js',
  './js/pages/boutique.js',
  './js/pages/boutiques.js',
  './js/pages/connexion.js',
  './js/pages/exemple.js',
  './js/pages/index.js',
  './js/pages/inscription.js',
  './js/pages/samedi.js',
  './js/pages/tableau.js',
  './img/logo.svg',
  './img/logo-192.png',
  './img/logo-512.png',
  './img/logo-maskable-512.png',
  './manifest.webmanifest',
  './manifest-vendeur.webmanifest',
  './manifest-admin.webmanifest'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Ne pas cacher les requêtes Supabase ni les CDN externes
  if (url.hostname.includes('supabase') || url.hostname.includes('jsdelivr') || url.hostname.includes('unpkg') || url.hostname.includes('openstreetmap')) return;

  e.respondWith(
    caches.match(e.request).then(cached => {
      const fetchPromise = fetch(e.request).then(resp => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return resp;
      }).catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

// Notifications push (conservé de l'ancien sw.js)
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.titre || 'Linksh@p', {
    body: d.message || '',
    vibrate: [200, 100, 200],
    data: d.url || 'tableau.html'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data));
});
