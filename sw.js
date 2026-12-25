// CarteiraPro: abre na hora, com ou sem internet. A versão do cache é atualizada por "npm run build".
const CACHE = 'carteirapro-v3.1.0-1254d4b0';
const SHELL = ['./', './index.html', './app.css', './app.js', './lib/chart.umd.min.js', './lib/icones.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

// cache: 'reload' ignora o cache HTTP do navegador, para nunca misturar arquivos de versões diferentes.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    // As versões até a 3.0.0 não avisam quando podem ser trocadas: espera a abertura terminar e assume.
    .then(() => caches.keys()).then(ks => { if (ks.some(k => /^carteirapro-v(2\.|3\.0\.0)/.test(k))) return new Promise(ok => setTimeout(ok, 5000)).then(() => self.skipWaiting()); }));
});
// Trocar de versão no meio da abertura derruba arquivos a caminho. Só assume quando o app avisa que já abriu.
self.addEventListener('message', e => { if (e.data === 'assumir') self.skipWaiting(); });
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

// Avisos enviados pela rotina do repositório privado.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (err) { /* sem conteúdo */ }
  e.waitUntil(self.registration.showNotification(d.titulo || 'CarteiraPro', { body: d.texto || '', icon: './icon-192.png', tag: d.tag, data: { aba: d.aba || 'inicio' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const aba = e.notification.data.aba;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs[0]; if (c) { c.postMessage({ aba }); return c.focus(); } return self.clients.openWindow('./?aba=' + aba); }));
});
