// CarteiraPro: abre na hora, com ou sem internet. A versão do cache é atualizada por "npm run build".
const CACHE = 'carteirapro-v3.0.0-e9e7f9a6';
const SHELL = ['./', './index.html', './app.css', './app.js', './lib/chart.umd.min.js', './lib/icones.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

// cache: 'reload' ignora o cache HTTP do navegador, para nunca misturar arquivos de versões diferentes.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('carteirapro-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // APIs e dados de mercado: sempre pela rede (o app guarda a última cópia boa).
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/dados/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const pronto = await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true });
    if (pronto) return pronto;
    const r = await fetch(e.request);
    if (r.ok) c.put(e.request, r.clone());
    return r;
  })());
});
