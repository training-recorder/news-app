// 画面のファイルを大きく変えたときは番号を上げる（古いキャッシュは自動で消える）
const CACHE_PREFIX = 'newsreader-';
const CACHE_NAME   = `${CACHE_PREFIX}v2`;

// オフライン時に返すアセットをキャッシュ
const PRECACHE_ASSETS = [
  '/news-app/',
  '/news-app/index.html',
  '/news-app/style.css',
  '/news-app/app.js',
  '/news-app/icon.svg',
  '/news-app/manifest.json',
];

// インストール時にアセットをキャッシュ（ブラウザ側の古い控えは使わない）
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(
      PRECACHE_ASSETS.map(url => new Request(url, { cache: 'reload' }))
    ))
  );
  self.skipWaiting();
});

// このアプリの古いキャッシュだけを削除（同じドメインの他のアプリの分は消さない）
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// フェッチ: Network first、失敗時はキャッシュ返却
self.addEventListener('fetch', event => {
  // APIリクエストはキャッシュしない
  if (event.request.url.includes('/api/')) return;
  if (event.request.method !== 'GET') return;

  event.respondWith(
    // no-cache: ブラウザの控えをそのまま使わず、毎回サーバーに最新か確認する
    fetch(event.request, { cache: 'no-cache' })
      .then(response => {
        // 成功したレスポンスをキャッシュ更新
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
