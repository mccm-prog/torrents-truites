const VERSION="ed9ac7a89a",COQUE=["./","manifest.webmanifest","icone.svg","icone-180.png","icone-192.png","icone-512.png","assets/index-B7IFOZYZ.js","assets/index-D6VdHKbj.css","assets/maplibre-gl-worker-CLgqgpg1.mjs","donnees/alpes.json?v=fe6f8cefc2"],CARTE="donnees/alpes.pmtiles?v=fe6f8cefc2";
// Répond sans réseau. VERSION, COQUE et CARTE sont écrits par la construction (voir vite.config.ts).
const BOITE = 'coque-' + VERSION;
self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(BOITE)).addAll(COQUE.map(u => new Request(u, u === './' ? { cache: 'reload' } : {})));
  // Des endroits sont gardés : la nouvelle carte des tracés doit être là avant de changer de version.
  if (await caches.has('socle')) { const s = await caches.open('socle'), u = new URL(CARTE, self.registration.scope).href; if ((await s.keys()).length && !await s.match(u)) await s.add(u) }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('coque-') && n !== BOITE) await caches.delete(n);
  if (await caches.has('socle')) { const s = await caches.open('socle'), u = new URL(CARTE, self.registration.scope).href; for (const k of await s.keys()) if (k.url.includes('.pmtiles') && k.url !== u) await s.delete(k) }
  await self.clients.claim();
})()));
let ouverte = null;
async function tranche(req) {
  const r = await caches.match(req.url, { cacheName: 'socle' }); if (!r) return fetch(req);
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') ?? ''); if (!m) return r;
  if (ouverte?.url !== req.url) ouverte = { url: req.url, blob: r.blob() };
  const b = await ouverte.blob, a = +m[1], z = Math.min(m[2] ? +m[2] : Infinity, b.size - 1), h = new Headers({ 'Content-Type': 'application/octet-stream', 'Content-Length': String(z - a + 1), 'Content-Range': `bytes ${a}-${z}/${b.size}` }), t = r.headers.get('ETag'); if (t) h.set('ETag', t);
  return new Response(b.slice(a, z + 1), { status: 206, headers: h });
}
const trouve = async (cle, noms) => { for (const n of noms) { const r = await caches.match(cle, { cacheName: n, ignoreVary: true }); if (r) return r } };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (!q.url.startsWith(self.registration.scope)) return;
    if (u.pathname.endsWith('.pmtiles')) return e.respondWith(tranche(q));
    e.respondWith(trouve(q.mode === 'navigate' ? new URL('./', self.registration.scope).href : q.url, [BOITE]).then(r => r ?? fetch(q)));
  } else if (u.hostname === 'data.geopf.fr') e.respondWith(trouve(q.url, ['coins', 'socle']).then(r => r ?? fetch(q)));
});
