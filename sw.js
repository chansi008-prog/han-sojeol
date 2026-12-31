// 앱과 악기 소리를 저장해 인터넷 없이도 쓴다. 같은 주소의 다른 앱 저장본은 건드리지 않는다.
const VERSION = 'sojeol-v1';
const FONT = 'https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_2001@1.1/GmarketSans';
const CORE = ['./', 'style.css?v=1.0', 'app.js?v=1.0', 'theory.js?v=1.0', 'audio.js?v=1.0', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  ...['piano', 'nylon', 'steel', 'bass', 'strings', 'pizz', 'musicbox', 'marimba', 'flute', 'violin', 'drums'].map(n => `sounds/${n}.bin`)];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  await Promise.allSettled(['Medium', 'Bold'].map(f => c.add(`${FONT}${f}.woff`)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sojeol-v') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || (url.origin !== location.origin && !url.href.startsWith(FONT))) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const key = req.mode === 'navigate' ? './' : req.url, still = url.pathname.endsWith('.bin') || url.href.startsWith(FONT);
    if (still) { const hit = await c.match(key); if (hit) return hit; }
    try { const r = await fetch(req); if (r.ok) c.put(key, r.clone()); return r; }
    catch (err) { const hit = await c.match(key); if (hit) return hit; throw err; }
  }));
});
