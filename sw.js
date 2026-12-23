/* Service worker: gra działa offline po pierwszym wejściu.
   Strategia: cache-first dla plików własnych, z aktualizacją w tle. */

const CACHE = 'mega-godzilla-v1';

const ASSETS = [
  './',
  './index.html',
  './css/reset.css',
  './css/style.css',
  './js/main.js',
  './js/game.js',
  './js/render.js',
  './js/touch.js',
  './js/config.js',
  './js/engine/mathUtils.js',
  './js/engine/input.js',
  './js/engine/world.js',
  './js/engine/audio.js',
  './js/engine/sprites.js',
  './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  e.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            caches.open(CACHE).then((c) => c.put(request, res.clone()));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
