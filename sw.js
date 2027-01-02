/**
 * うるうのるつぼ - Service Worker
 * ・初回アクセス時に主要アセットをキャッシュし、PWAインストール・オフライン表示に対応
 * ・HTML / CSS / JS は Network First（オンライン時に最新を取得）
 * ・画像などの静的アセットは Cache First
 */
const CACHE_NAME = 'uruu-no-rutsubo-v3';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/games.js',
  './js/app.js',
  './manifest.json',
  './assets/tuginoma.jpg',
  './assets/clozetmaiden.jpg',
  './assets/uruu_logo.png',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(PRECACHE_ASSETS.map((url) => new Request(url, { cache: 'no-cache' })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isDocOrCode =
    req.mode === 'navigate' ||
    /\.(?:html|css|js|json)$/i.test(url.pathname) ||
    url.pathname.endsWith('/');

  if (isDocOrCode) {
    // Network First: オンライン時はサーバーに再検証して最新を取得しキャッシュを更新、オフライン時はキャッシュ返却
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // Cache First: 画像・アイコン等
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
