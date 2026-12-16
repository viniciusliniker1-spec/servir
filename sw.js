// Servir service worker: app shell offline; data always comes from Supabase.
const VERSION = 'servir-v6';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'lib/supabase.js', 'manifest.webmanifest', 'icons/icon.svg','art/wave-dark.png','art/wave-light.png','art/crowd-dark.png','art/crowd-light.png','art/guitar-dark.png','art/guitar-light.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Never cache API/auth/realtime traffic.
  if (url.hostname.endsWith('supabase.co')) return;
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  // Network first for the app itself (so updates arrive), cache fallback offline.
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok && (sameOrigin || isFont)) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
