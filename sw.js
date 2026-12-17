// The "service worker": a little helper the browser keeps around so the game
// opens even with no internet. It saves a copy of the game files the first time.
const CACHE = 'wolf-pack-v11';
const GAME = './realistic.html';
const FILES = [GAME, './', './manifest.json', './world.jpg', './music/lead-the-pack.mp3', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Online: get the newest file (and save it). Offline: use the saved copy.
// Opening the game always asks the website for the newest version (no-cache), so updates show right away.
// Opening a page with no internet always gets the saved game, whatever address the iPad uses.
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  const nav = req.mode === 'navigate';
  e.respondWith((async () => {
    try{
      const res = await withTimeout(fetch(nav ? new Request(req.url, {cache: 'no-cache', credentials: 'same-origin'}) : req), nav ? 4000 : 8000);
      if(res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }catch(err){
      const saved = nav ? await caches.match(GAME) : await caches.match(req, {ignoreSearch: true});
      return saved || Response.error();
    }
  })());
});
// bad internet can hang forever, so give up after a few seconds and use the saved copy
function withTimeout(promise, ms){
  return new Promise((ok, fail) => { const t = setTimeout(() => fail(new Error('timeout')), ms); promise.then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); fail(e); }); });
}
