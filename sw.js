// Cache do app para funcionar offline. Mude VERSION a cada atualização dos arquivos.
const VERSION = 'academia-b19';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/catalog.js',
  './js/charts.js',
  './js/diet.js',
  './js/diet-view.js',
  './js/barcode.js',
  './js/products.js',
  './js/scanner.js',
  './js/foods.js',
  './js/photos.js',
  './js/foods-data.js',
  './js/progression.js',
  './js/stats.js',
  './js/store.js',
  './js/supersets.js',
  './js/theme.js',
  './js/sounds.js',
  './js/version.js',
  './js/muscles.js',
  './js/media.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Rede primeiro (pega atualizações), cache se estiver offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Vídeos ficam com o navegador: ele pede por partes (Range/206), que o cache não guarda.
  if (url.pathname.includes('/videos/')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
  );
});
