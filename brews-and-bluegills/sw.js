// Newest version when there's a signal, the saved copy when there isn't.
const BOX = 'bluegills-1', HOSTS = [self.location.host, 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const mine = u => { u = new URL(u); return HOSTS.includes(u.host) && (u.host !== self.location.host || u.href.startsWith(self.registration.scope)); };
const keep = async (q, r) => { if (r.status === 200 || r.type === 'opaque') try { await (await caches.open(BOX)).put(q, r); } catch (e) {} };   // a full phone just means no saved copy
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// the first visit loads most of the game before this file is awake; the page sends over the list
self.addEventListener('message', e => { if (Array.isArray(e.data)) e.waitUntil((async () => { const c = await caches.open(BOX); for (const u of new Set(e.data)) try { if (mine(u) && !await c.match(u)) await keep(u, await fetch(u)); } catch (x) {} })()); });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || q.headers.has('range') || !mine(q.url)) return;
  e.respondWith((async () => {
    const net = fetch(q).then(r => { e.waitUntil(keep(q, r.clone())); return r; }), old = await caches.match(q, {ignoreSearch: q.mode === 'navigate', ignoreVary: true}); if (!old) return net;
    net.catch(() => {}); return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, 5000, old))]);   // one bar of signal: don't wait forever
  })());
});
