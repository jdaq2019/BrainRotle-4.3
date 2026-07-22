/**
 * sw.js — minimal offline cache for BrainRotle.
 * Caches the app shell on install, then serves from cache first and falls
 * back to network. Bump CACHE_NAME whenever you ship changed files so old
 * clients pick up the update instead of being stuck on a stale cache.
 */
const CACHE_NAME = 'brainrotle-v2';
const SHELL_FILES = [
  './',
  './index.html',
  './css/style.css',
  './css/animations.css',
  './css/mobile.css',
  './js/app.js',
  './js/words.js',
  './js/messages.js',
  './js/audio.js',
  './js/brain.js',
  './js/keyboard.js',
  './js/stats.js',
  './js/achievements.js',
  './js/daily.js',
  './images/logo.svg',
  './images/brain.png',
  './images/slime.svg',
  './manifest.json',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(
      cached =>
        cached ||
        fetch(event.request)
          .then(response => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
            return response;
          })
          .catch(() => cached)
    )
  );
});
