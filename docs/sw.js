// Пази страницата на устройството, за да работи и без интернет. Заявките към Google не минават оттук.
const CACHE = 'mt-9694f6769d03',
  FILES = ['manifest.webmanifest', 'icon.png', 'privacy.html'];
/** Винаги от сървъра: копието, което браузърът или GitHub пазят до 10 минути, може да е от старата версия. */
async function fill() {
  const c = await caches.open(CACHE),
    page = await fetch('./?v=9694f6769d03', { cache: 'reload' });
  if (!page.ok) throw new Error('page ' + page.status);
  await c.put('./', page);
  await c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  await skipWaiting();
}
addEventListener('install', (e) => e.waitUntil(fill()));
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
