// VERSION과 FILES는 scripts/finish-web.mjs가 빌드할 때 채운다.
const PREFIX = 'oldareyou-';
const CACHE = PREFIX + '8a4cc65d4d60';
const FILES = ["/oldareyou/_expo/static/js/web/index-9a5e526f3bd9f2e4ae8ade6bfce822c6.js","/oldareyou/apple-touch-icon.png","/oldareyou/assets/assets/cake.7a1d02c48309ab69571cb1653015b042.png","/oldareyou/assets/node_modules/@expo-google-fonts/jua/400Regular/Jua_400Regular.3de69294d3dcf0e1df6a1056a00a766e.ttf","/oldareyou/favicon.ico","/oldareyou/icon-192.png","/oldareyou/icon-512.png","/oldareyou/","/oldareyou/manifest.json"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // 화면은 최신 버전을 먼저 받고, 오프라인이면 저장본을 쓴다.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/oldareyou/')));
  } else {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
  }
});
