// Робота без інтернету. Сам сайт зберігається під час першого відкриття; малюнки — коли їх бачиш або кнопкою в кабінеті.
// Після зміни файлів збільш число тут і ?v= в index.html.
const V = '3', SHELL = 'pdr-' + V, IMG = 'pdr-img-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].concat(['style.css', 'data/questions.js', 'data/signs.js', 'data/rules.js', 'lessons.js', 'core.js', 'sync.js', 'art.js', 'account.js', 'app.js'].map(f => f + '?v=' + V));
self.addEventListener('install', ev => ev.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', ev => ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pdr-') && k !== SHELL && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = async (req, name) => {
  const hit = await caches.match(req); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') { const c = await caches.open(name); c.put(req, res.clone()).catch(() => {}); }
  return res;
};
const page = async req => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 5000);
  try { const res = await fetch(req.url, { signal: stop.signal, cache: 'no-cache' }); if (res.ok) (await caches.open(SHELL)).put('./', res.clone()); return res; }
  catch (x) { return (await caches.match('./')) || Response.error(); }
  finally { clearTimeout(t); }
};
self.addEventListener('fetch', ev => {
  const r = ev.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const root = new URL('./', self.location).pathname;
  if (u.origin === location.origin && u.pathname.startsWith(root)) {
    if (r.mode === 'navigate') { if (u.pathname === root || u.pathname === root + 'index.html') ev.respondWith(page(r)); }
    else ev.respondWith(keep(r, u.pathname.startsWith(root + 'img/') ? IMG : SHELL));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) ev.respondWith(keep(r, IMG));
});
