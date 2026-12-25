// Vigia a abertura do app. Fica embutido no index.html (npm run build) para rodar mesmo se os outros arquivos falharem.
// Se o app não iniciar, troca só a cópia do programa e tenta uma vez; depois disso, mostra o motivo.
// Os dados do aparelho (localStorage) nunca são tocados.
(() => {
  const CHAVE = 'carteirapro_reparo';
  let erro = '', aviso = null;
  addEventListener('error', e => {
    if (erro || window.carteiraproPronto) return;
    const t = e.target;
    if (t && (t.src || t.href)) erro = 'não carregou ' + (t.src || t.href).split('/').pop();
    else if (e.message) erro = `${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno || 0})`;
  }, true);
  async function reparar() {
    // Sem rede, a cópia guardada é a única que existe: não mexe nela.
    try { if (!(await fetch('./index.html?rede=' + Date.now(), { cache: 'no-store' })).ok) throw 0; } catch (e) { return mostrar(); }
    try {
      const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister()));
      const nomes = await caches.keys(); await Promise.all(nomes.filter(n => n.startsWith('carteirapro-')).map(n => caches.delete(n)));
    } catch (e) { /* navegador sem service worker */ }
    location.reload();
  }
  function mostrar() {
    if (window.carteiraproPronto) return;
    if (aviso) aviso.remove();
    aviso = document.createElement('div'); aviso.id = 'falha-inicio'; aviso.className = 'card'; aviso.style.margin = '16px';
    const el = (tag, cls, txt) => { const x = document.createElement(tag); x.className = cls; x.textContent = txt; aviso.append(x); return x; };
    el('p', 'text-base font-bold', 'O app não conseguiu abrir');
    el('p', 'sub mt-1', 'Seus dados estão guardados. ' + (erro ? 'Motivo: ' + erro : 'Confira a internet.'));
    el('button', 'btn-pri w-full mt-3', 'Tentar de novo').onclick = reparar;
    document.querySelector('main').before(aviso);
  }
  window.carteiraproIniciou = () => {
    window.carteiraproPronto = true; if (aviso) aviso.remove();
    try { sessionStorage.removeItem(CHAVE); } catch (e) { /* sem storage */ }
  };
  addEventListener('load', () => setTimeout(() => {
    if (window.carteiraproPronto) return;
    let tentou = true; try { tentou = !!sessionStorage.getItem(CHAVE); sessionStorage.setItem(CHAVE, '1'); } catch (e) { /* sem storage */ }
    if (tentou) mostrar(); else reparar();
  }, 300));
  setTimeout(mostrar, 15000);
})();
