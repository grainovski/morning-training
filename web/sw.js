// Пази страницата на устройството, за да работи и без интернет. Заявките към Google не минават оттук.
const CACHE = 'mt-VERSION',
  FILES = ['./', 'manifest.webmanifest', 'icon.png', 'privacy.html'];
addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => skipWaiting()),
  ),
);
addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('mt-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => clients.claim()),
  ),
);
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r ?? fetch(e.request)));
});
