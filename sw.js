const PREFIX = 'burros-ana-';
const C = PREFIX + 'v3';
const SCOPE = self.registration.scope;
const U = f => new URL(f, SCOPE).href;
const INDEX = U('index.html');
const SHELL = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(U);
const SIN_GUARDAR = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Burros Ana</title><body style="font:18px system-ui,sans-serif;padding:2rem;line-height:1.5"><h2>Burros Ana</h2><p>Todavía no se guardó para usarse sin internet. Abre la app una vez con internet y espera unos segundos.</p>';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(SHELL.map(async u => {
    const r = await fetch(u, {cache: 'reload'});
    if (!r.ok) throw new Error(u + ' ' + r.status);
    await c.put(u, r);
  }))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k !== C && (k.startsWith(PREFIX) || k === 'consumo-v1' || k === 'consumo-v2')) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

async function guardar(req, res) {
  if (res && res.ok) { const c = await caches.open(C); await c.put(req, res.clone()); }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(SCOPE)) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    if (req.mode === 'navigate') {
      const hit = await c.match(INDEX);
      const red = fetch(INDEX, {cache: 'reload'}).then(r => guardar(INDEX, r)).catch(() => null);
      if (hit) { e.waitUntil(red); return hit; }
      const r = await red;
      return r || new Response(SIN_GUARDAR, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
    }
    const hit = await c.match(req, {ignoreSearch: true});
    if (hit) return hit;
    try { return await guardar(req, await fetch(req)); }
    catch (err) { return Response.error(); }
  })());
});
