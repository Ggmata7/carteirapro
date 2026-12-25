// Testes do app num iPhone simulado, só com dados inventados.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import * as playwright from 'playwright';

// MOTOR=webkit usa o motor do Safari, o mesmo do iPhone.
const motor = process.env.MOTOR || 'chromium';
const { devices } = playwright;

const raiz = path.resolve(import.meta.dirname, '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let srv, nav, base, antigo = false;
// Página e service worker como os da versão 2.6.4, para testar a troca pela atual.
const ANTIGO = {
  '/index.html': '<!DOCTYPE html><title>antiga</title><p id="antiga">antiga</p>',
  '/sw.js': `const CACHE = 'carteirapro-v2.6.4';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && !e.request.url.includes('/dados/')) e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))); });`
};

before(async () => {
  srv = http.createServer((q, r) => {
    const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    const velho = antigo && ANTIGO[f.slice(raiz.length)];
    if (velho) { r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] }); return r.end(velho); }
    if (!f.startsWith(raiz) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f));
  }).listen(0);
  base = `http://localhost:${srv.address().port}/`;
  nav = await playwright[motor].launch();
});
after(async () => { await nav.close(); srv.close(); });

const HOJE = '2026-12-28T15:00:00Z';
const semanas = Array.from({ length: 52 }, (_, i) => [new Date(Date.UTC(2026, 0, 2 + i * 7)).toISOString().slice(0, 10), 40 + Math.sin(i / 5) * 6]);
const MERCADO = {
  versao: 1, geradoEm: '2026-12-28T14:30:00Z', macro: { selic: 12, cdi: 11.9, ipca: 4.5, cdiData: '2026-12-26' }, tesouro: null, fontes: {},
  ativos: {
    TEST3: { classe: 'Ação', cotacao: 50, cotacaoEm: '2026-12-28T14:20:00Z', variacaoDia: 2, dy12m: 6, historico: semanas, noticias: [{ titulo: 'TEST3 sobe <b>', fonte: 'Jornal', data: '2026-12-28T10:00:00Z', link: 'https://example.com' }],
      proventos: [
        { dataCom: '2026-12-10', dataPgto: '2026-12-21', valor: 1, tipo: 'Dividendo', fonte: 'B3' },
        { dataCom: '2026-12-10', dataPgto: '2026-12-21', valor: 2, tipo: 'JCP', fonte: 'B3' },
        { dataCom: '2026-12-10', dataPgto: '2027-01-15', valor: 2, tipo: 'JCP', fonte: 'B3' }] },
    FUND11: { classe: 'FII/Fiagro', cotacao: 100, cotacaoEm: '2026-12-28T14:20:00Z', variacaoDia: -1, dy12m: 11, ultimoProvento: { dataCom: '2026-11-30', dataPgto: '2026-12-14', valor: 0.9 }, proventos: [{ dataCom: '2026-11-30', dataPgto: '2026-12-14', valor: 0.9, tipo: 'Rendimento', fonte: 'B3/FNET' }] }
  }
};
const CARTEIRA = () => ({
  version: 2, theme: 'dark', autoRefresh: true, desde: '2026-01-01', perfil: 'moderado', brapiToken: '',
  assets: [{ ticker: 'TEST3', nome: 'Empresa Teste', classe: 'Ação', exposicao: 'Energia', cotacao: 50 }, { ticker: 'FUND11', nome: 'Fundo Teste', classe: 'FII/Fiagro', exposicao: 'Shoppings', cotacao: 100, regraCom: { tipo: 'ultimoDU' }, regraPgto: { tipo: 'du', meses: 1, n: 10 } },
    { ticker: 'RF-CDB', nome: 'Caixinha', classe: 'Renda Fixa', exposicao: 'Renda fixa bancária', cotacao: 1, rf: { indexador: 'CDI', taxa: 100 }, valorInformado: { valor: 1000, data: '2026-12-28' } }],
  trades: [{ id: 't1', ticker: 'TEST3', tipo: 'C', data: '2026-02-01', qtd: 100, preco: 45, taxas: 0 }, { id: 't2', ticker: 'FUND11', tipo: 'C', data: '2026-02-01', qtd: 10, preco: 95, taxas: 0 }, { id: 't3', ticker: 'RF-CDB', tipo: 'C', data: '2026-02-01', qtd: 950, preco: 1, taxas: 0 }],
  proventos: []
});
const CARTOES = {
  em: '2026-12-28T13:00:00Z', cartoes: [{ id: 'c1', nome: 'cartao-teste', final: '0000', limite: 5000, disponivel: 3000, vencimento: '2026-12-10' }],
  faturas: [{ id: 'f12', cartao: 'c1', vencimento: '2026-12-10', total: 800 }],
  lancamentos: [{ id: 'l1', c: 'c1', d: '2026-11-15', v: 800, t: 'DEBIT', desc: 'Loja', cat: 'Shopping', fat: 'f12' }, { id: 'l2', c: 'c1', d: '2026-11-30', v: 800, t: 'CREDIT', desc: 'TRA-123', cat: 'Transfers', pend: true }, { id: 'l3', c: 'c1', d: '2026-12-20', v: 50, t: 'DEBIT', desc: 'Mercado', cat: 'Groceries' }]
};
const HISTORICO = { dias: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'].map((d, i) => ({ d, total: 6500 + i * 50, aplicado: 6400 })) };

// remoto: { carteira } liga a sincronização com um GitHub de mentira
async function abrir({ estado = CARTEIRA(), remoto = null, sw = 'block', extra = {} } = {}) {
  const ctx = await nav.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: sw });
  const pg = await ctx.newPage(); const erros = [];
  pg.on('pageerror', e => erros.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|404/.test(m.text())) erros.push(m.text()); });
  await pg.clock.install({ time: new Date(HOJE) });
  await ctx.route(u => u.hostname !== 'localhost', r => {
    const u = r.request().url();
    if (u.includes('mercado.json')) return r.fulfill({ json: MERCADO });
    if (remoto && u.includes('api.github.com')) {
      if (r.request().method() === 'PUT') { const b = JSON.parse(r.request().postData()); remoto.gravado = JSON.parse(Buffer.from(b.content, 'base64')); (remoto.arquivos ||= {})[u.split('/').pop()] = remoto.gravado; return r.fulfill({ json: { content: { sha: 'n' } } }); }
      if (u.includes('/carteira.json')) return r.fulfill({ json: { sha: 's', content: Buffer.from(JSON.stringify(remoto.carteira)).toString('base64') } });
      if (u.includes('/cartoes.json')) return r.fulfill({ json: CARTOES });
      if (u.includes('/historico.json')) return r.fulfill({ json: HISTORICO });
      return r.fulfill({ status: 404, json: {} });
    }
    return r.abort();
  });
  await pg.addInitScript(([e, x]) => { if (!sessionStorage.semeado) { sessionStorage.semeado = 1; localStorage.carteirapro_v2 = JSON.stringify(e); Object.entries(x).forEach(([k, v]) => localStorage.setItem(k, v)); } }, [estado, { ...(remoto ? { carteirapro_gh: 'ficticio' } : {}), ...extra }]);
  await pg.goto(base); await pg.waitForFunction(() => /Mercado (há|agora)/.test(document.querySelector('#header-status').textContent));
  const ler = () => pg.evaluate(() => JSON.parse(localStorage.carteirapro_v2));
  return { ctx, pg, erros, ler, ir: t => pg.locator(`[data-tab="${t}"]:visible`).first().click(), fim: async () => { assert.deepEqual(erros, []); await ctx.close(); } };
}
const recebidos = e => e.proventos.filter(p => p.status === 'recebido').map(p => [p.ticker, p.valor]).sort((a, b) => a[1] - b[1]);

test('todas as telas abrem sem erro, sem sair da largura e nos dois temas', async () => {
  for (const theme of ['dark', 'light']) {
    const a = await abrir({ estado: { ...CARTEIRA(), theme, syncOk: true }, remoto: { carteira: CARTEIRA() } });
    for (const t of ['inicio', 'carteira', 'agenda', 'ia', 'cartoes', 'metas']) {
      await a.ir(t); await a.pg.locator('#view-' + t).waitFor();
      assert.ok(await a.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + ' passou da largura');
      assert.equal(await a.pg.locator('i[data-lucide]').count(), 0, 'ícone faltando em ' + t);
    }
    await a.ir('inicio'); await a.pg.locator('#chart-evolucao').waitFor();
    await a.fim();
  }
});

test('aparelho novo, sem dados e sem internet, abre com as boas-vindas', async () => {
  const a = await abrir({ estado: { version: 2, assets: [], trades: [] } });
  await a.pg.getByText('Vamos começar').waitFor();
  for (const t of ['carteira', 'agenda', 'ia', 'cartoes', 'metas']) await a.ir(t);
  await a.fim();
});

test('dividendo e JCP pagos no mesmo dia entram os dois, com 17,5% de IR no JCP', async () => {
  const a = await abrir();
  assert.deepEqual(recebidos(await a.ler()), [['FUND11', 9], ['TEST3', 100], ['TEST3', 165]]);
  await a.pg.reload(); await a.pg.waitForTimeout(300);
  assert.equal(recebidos(await a.ler()).length, 3);
  await a.fim();
});

test('lançamento automático da versão antiga não é duplicado', async () => {
  const e = CARTEIRA(); e.proventos = [{ id: 'auto_TEST3_2026-12-21_2026-12-10', ticker: 'TEST3', status: 'recebido', valor: 100, dataPgto: '2026-12-21', mes: '2026-12', auto: true }];
  const a = await abrir({ estado: e });
  assert.deepEqual(recebidos(await a.ler()), [['FUND11', 9], ['TEST3', 100], ['TEST3', 165]]);
  await a.fim();
});

test('provento apagado não volta sozinho, e dá para desfazer', async () => {
  const a = await abrir(); await a.ir('carteira'); await a.ir('agenda');
  await a.pg.getByText('Histórico de proventos').click();
  await a.pg.locator('[data-del-prov]').first().click();
  assert.equal(recebidos(await a.ler()).length, 2);
  await a.pg.getByRole('button', { name: 'Desfazer' }).click();
  assert.equal(recebidos(await a.ler()).length, 3);
  await a.fim();
});

test('fatura paga por transferência aparece como paga', async () => {
  const a = await abrir({ estado: { ...CARTEIRA(), syncOk: true }, remoto: { carteira: CARTEIRA() } });
  await a.ir('cartoes'); await a.pg.locator('[data-cartao]').click();
  assert.match(await a.pg.locator('[data-ct-mes="2026-12"]').innerText(), /paga/);
  await a.fim();
});

test('comprar pelo detalhe do ativo atualiza posição e preço médio, e sincroniza', async () => {
  const remoto = { carteira: CARTEIRA() };
  const a = await abrir({ estado: { ...CARTEIRA(), syncOk: true }, remoto });
  await a.ir('carteira'); await a.pg.locator('[data-noticias="TEST3"]').first().click();
  await a.pg.locator('#chart-ativo').waitFor();
  await a.pg.locator('[data-trade="TEST3"]').click();
  await a.pg.fill('#tr-qtd', '100'); await a.pg.fill('#tr-preco', '55'); await a.pg.getByRole('button', { name: 'Confirmar' }).click();
  await a.pg.getByText('200 un').first().waitFor();
  assert.match(await a.pg.locator('#lista-ativos [data-noticias="TEST3"]').innerText(), /PM R\$\s50,00/);
  await a.pg.clock.runFor(3000); await a.pg.waitForTimeout(200);
  assert.equal(remoto.gravado.trades.length, 4);
  await a.fim();
});

test('venda maior que a posição é recusada', async () => {
  const a = await abrir(); await a.ir('carteira'); await a.pg.locator('[data-noticias="FUND11"]').first().click(); await a.pg.locator('[data-venda="FUND11"]').click();
  await a.pg.fill('#tr-qtd', '11'); await a.pg.getByRole('button', { name: 'Confirmar' }).click();
  assert.equal((await a.ler()).trades.length, 3);
  await a.fim();
});

test('ativo apagado e comprado de novo sobrevive à sincronização', async () => {
  const e = { ...CARTEIRA(), syncOk: true, removidos: ['asset:TEST3'] };
  const a = await abrir({ estado: e, remoto: { carteira: { ...CARTEIRA(), removidos: ['asset:TEST3'] } } });
  await a.pg.waitForTimeout(300);
  assert.ok((await a.ler()).assets.some(x => x.ticker === 'TEST3'));
  await a.fim();
});

test('projeção: reinvestir a renda não rende além da taxa', async () => {
  const a = await abrir();
  const r = await a.pg.evaluate(() => simular({ inicial: 1000, aporte: 0, anos: 1, taxa: 9, dy: 14, cresc: 0, ipca: 0, real: false, meta: 1e9 }));
  assert.equal(r.pat[1], 1090);
  const m = await a.pg.evaluate(() => [0, 35, 80].map(v => Object.values(dividirMetas({ acoes: 35, fiis: 45, rf: 20 }, 'fiis', v)).reduce((x, y) => x + y)));
  assert.deepEqual(m, [100, 100, 100]);
  await a.fim();
});

test('modo privado esconde valores e quantidades', async () => {
  const a = await abrir(); await a.pg.getByRole('button', { name: 'Ocultar valores' }).click(); await a.ir('carteira');
  assert.doesNotMatch(await a.pg.locator('#lista-ativos').innerText(), /100 un|5\.000/);
  await a.fim();
});

test('apagar tudo remove também as chaves guardadas no aparelho', async () => {
  const a = await abrir({ extra: { carteirapro_gemini: 'ficticia', carteirapro_chat: '[]' } });
  await a.pg.click('#btn-open-config'); await a.pg.click('#btn-apagar');
  await Promise.all([a.pg.waitForEvent('load'), a.pg.click('#btn-apagar')]);
  assert.equal(await a.pg.evaluate(() => localStorage.getItem('carteirapro_gemini')), null);
  await a.ctx.close();
});

test('depois da primeira visita, abre sem internet', async () => {
  const a = await abrir({ sw: 'allow' });
  await a.pg.evaluate(async () => { await navigator.serviceWorker.ready; });
  await a.pg.waitForFunction(() => navigator.serviceWorker.controller);
  const { port } = srv.address(); srv.close(); srv.closeAllConnections(); // sem servidor = sem internet
  await a.pg.reload();
  await a.pg.locator('#kpi-total').filter({ hasText: '7.000' }).waitFor();
  await a.ir('metas'); await a.pg.locator('#chart-proj-pat').waitFor();
  await a.ctx.close();
  await new Promise(ok => srv.listen(port, ok));
});

test('se um arquivo do app falhar, ele se recupera sozinho; se insistir, avisa e não perde dados', async () => {
  const a = await abrir({ extra: { carteirapro_gemini: 'chave-ficticia' } });
  let falhas = 1;
  await a.ctx.route('**/app.js', r => falhas-- > 0 ? r.fulfill({ status: 404, body: '' }) : r.continue());
  await a.pg.goto(base); await a.pg.clock.runFor(1000);
  await a.pg.waitForFunction(() => window.carteiraproPronto);
  assert.equal(await a.pg.locator('#falha-inicio').count(), 0);
  falhas = 99;
  await a.pg.goto(base); await a.pg.clock.runFor(1000);
  for (let i = 0; i < 20 && !await a.pg.locator('#falha-inicio').count().catch(() => 0); i++) { await a.pg.clock.runFor(500).catch(() => {}); await new Promise(ok => setTimeout(ok, 100)); }
  await a.pg.getByText('Motivo: não carregou app.js').waitFor();
  falhas = 0;
  await a.pg.getByText('Tentar de novo').click(); await a.pg.waitForFunction(() => window.carteiraproPronto);
  assert.equal(await a.pg.evaluate(() => localStorage.carteirapro_gemini), 'chave-ficticia');
  await a.ctx.close();
});

test('quem tem a versão antiga instalada passa para a nova sem tela vazia', async () => {
  const ctx = await nav.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined });
  const pg = await ctx.newPage(); const erros = [];
  // O Safari acusa assim as buscas de dados interrompidas ao trocar de página; não é erro do app.
  pg.on('pageerror', e => { if (!/due to access control checks/.test(e.message)) erros.push(e.message); });
  antigo = true;
  try {
    await pg.goto(base); await pg.evaluate(() => navigator.serviceWorker.register('sw.js').then(() => 0));
    await pg.waitForFunction(() => navigator.serviceWorker.controller); await pg.goto(base); await pg.locator('#antiga').waitFor();
  } finally { antigo = false; }
  await pg.goto(base); await pg.waitForFunction(() => window.carteiraproPronto);
  await pg.waitForFunction(async () => { const k = await caches.keys(); return k.length === 1 && k[0] !== 'carteirapro-v2.6.4'; }, null, { timeout: 15000 });
  await pg.goto(base); await pg.waitForFunction(() => window.carteiraproPronto);
  assert.equal(await pg.locator('i[data-lucide]').count(), 0); assert.deepEqual(erros, []);
  await ctx.close();
});

test('carteira ideal: metas somam 100%, ajustar um ativo mexe só na classe dele e o aporte vai onde falta', async () => {
  const a = await abrir(); await a.ir('carteira');
  const ver = () => a.pg.evaluate(() => { const s = resumo(); const i = carteiraIdeal(s); return { soma: i.reduce((t, x) => t + x.meta, 0), metas: Object.fromEntries(i.map(x => [x.nome, x.meta])), ap: aporteIdeal(i, s.totalAtual, 2000) }; });
  const x = await ver(); assert.ok(Math.abs(x.soma - 100) < 1e-6);
  // Ação está acima da meta (5000 de 7000); a maior falta é em FII.
  assert.deepEqual(x.ap.compras.map(c => [c.nome, c.qtd]), [['FUND11', 20]]);
  assert.ok(x.ap.compras.reduce((t, c) => t + c.compra, 0) <= 2000 && x.ap.sobra === 0);
  await a.pg.getByRole('button', { name: 'Ajustar' }).click(); await a.pg.getByText('Dividir por igual').waitFor();
  assert.equal(await a.pg.locator('#ideal-lista input[type=range]').count(), 3);
  await a.fim();
});

test('ajuste da carteira ideal sincroniza e se mantém na soma da classe', async () => {
  const e = CARTEIRA(); e.assets.push({ ticker: 'NOVO3', nome: 'Outra', classe: 'Ação', exposicao: 'Bancos', cotacao: 10 }); e.trades.push({ id: 't9', ticker: 'NOVO3', tipo: 'C', data: '2026-02-01', qtd: 10, preco: 10, taxas: 0 });
  const remoto = { carteira: e }; const a = await abrir({ estado: { ...e, syncOk: true }, remoto }); await a.ir('carteira');
  await a.pg.locator('#btn-ideal').click(); await a.pg.locator('[data-ideal="TEST3"]').fill('30');
  assert.deepEqual((await a.ler()).metasAtivos, { TEST3: 30, NOVO3: 5 });
  await a.pg.clock.runFor(3000); await a.pg.waitForTimeout(300);
  assert.deepEqual(remoto.gravado.metasAtivos, { TEST3: 30, NOVO3: 5 });
  await a.fim();
});

test('rentabilidade desconta aporte, soma provento e compara com CDI e Ibovespa', async () => {
  const a = await abrir();
  const r = await a.pg.evaluate(() => rentabilidade([{ d: '2026-12-01', total: 1000, aplicado: 1000 }, { d: '2026-12-02', total: 1600, aplicado: 1500 }, { d: '2026-12-03', total: 1600, aplicado: 1500 }],
    { ibov: [['2026-11-30', 100], ['2026-12-02', 110]], cdi: [['2026-11-30', 9], ['2026-12-01', 1], ['2026-12-02', 1], ['2026-12-03', 9]] }));
  assert.deepEqual([r.carteira, r.ibov, r.cdi].map(s => s.map(v => +v.toFixed(4))), [[0, 10, 10], [0, 10, 10], [0, 1, 2.01]]);
  await a.fim();
});

test('imposto de renda separa JCP, usa custo médio e marca venda tributada', async () => {
  const e = CARTEIRA(); e.trades.push({ id: 'v1', ticker: 'TEST3', tipo: 'V', data: '2026-03-10', qtd: 20, preco: 50, taxas: 0 }, { id: 'v2', ticker: 'FUND11', tipo: 'V', data: '2026-04-10', qtd: 2, preco: 105, taxas: 0 });
  const a = await abrir({ estado: e }); await a.ir('agenda'); await a.pg.locator('#btn-ir').click();
  const d = await a.pg.evaluate(() => dadosIR('2026'));
  assert.deepEqual(d.vendas.map(v => [v.mes, v.lucro, v.imposto]), [['2026-03', 100, false], ['2026-04', 20, true]]);
  assert.deepEqual(d.bens.map(b => [b.t, b.custo]), [['TEST3', 3600], ['RF-CDB', 950], ['FUND11', 760]]);
  assert.equal(d.jcp, 132); assert.equal(d.isento, 87.2);
  await a.pg.locator('#modal-ir').getByText('conferir DARF').waitFor();
  await a.fim();
});

test('cópia protegida: senha errada não abre, a certa devolve chaves e conversa num aparelho novo', async () => {
  const chat = [{ de: 'eu', papel: 'user', texto: 'oi', em: 1 }];
  const remoto = { carteira: CARTEIRA() }; const a = await abrir({ remoto, extra: { carteirapro_gemini: 'gem-ficticia', carteirapro_chat: JSON.stringify(chat) } });
  await a.pg.locator('#btn-open-config').click(); await a.pg.locator('#btn-cofre').click();
  await a.pg.locator('#cofre-senha').fill('senha-boa-1'); await a.pg.locator('#cofre-senha2').fill('senha-boa-1'); await a.pg.locator('#btn-cofre-ok').click();
  await a.pg.waitForFunction(() => localStorage.carteirapro_cofre);
  for (let i = 0; i < 50 && !(remoto.arquivos || {})['cofre.json']; i++) await new Promise(ok => setTimeout(ok, 100));
  const arq = JSON.stringify(remoto.arquivos['cofre.json']); assert.ok(!/ficticia|ficticio|"oi"/.test(arq)); await a.fim();
  const b = await abrir({ estado: { version: 2, assets: [], trades: [] } });
  await b.pg.locator('#onboarding [data-cofre-arquivo]').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(arq) });
  await b.pg.locator('#cofre-senha').fill('errada-123'); await b.pg.locator('#btn-cofre-ok').click(); await b.pg.getByText('Senha errada.').waitFor();
  assert.equal(await b.pg.evaluate(() => localStorage.carteirapro_gemini), undefined);
  await b.pg.locator('#cofre-senha').fill('senha-boa-1'); await b.pg.locator('#btn-cofre-ok').click(); await b.pg.waitForFunction(() => localStorage.carteirapro_gemini === 'gem-ficticia');
  assert.deepEqual(await b.pg.evaluate(() => [localStorage.carteirapro_gh, JSON.parse(localStorage.carteirapro_chat)[0].texto]), ['ficticio', 'oi']);
  await b.ctx.close();
});

test('avisos: ligar grava a chave e o aparelho no repositório privado; desligar remove', async () => {
  const remoto = { carteira: CARTEIRA() }; const a = await abrir({ remoto }); // com service worker ativo, o Safari ignora o GitHub de mentira
  await a.pg.evaluate(() => {
    let sub = null; const f = { subscribe: async o => sub = { endpoint: 'https://push.exemplo/1', options: { applicationServerKey: o.applicationServerKey.buffer }, toJSON: () => ({ endpoint: 'https://push.exemplo/1', keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => { sub = null; } }, getSubscription: async () => sub };
    window.PushManager = window.PushManager || function () {}; window.Notification = { permission: 'default', requestPermission: async () => 'granted' };
    Object.defineProperty(navigator.serviceWorker, 'ready', { value: Promise.resolve({ pushManager: f }) });
  });
  await a.pg.locator('#btn-open-config').click(); await a.pg.locator('[data-aviso="limite"]').click();
  await a.pg.locator('[data-aviso="limite"][aria-pressed="true"]').waitFor();
  const g = remoto.arquivos['avisos.json']; assert.equal(Buffer.from(g.vapid.publica, 'base64url').length, 65); assert.equal(Buffer.from(g.vapid.privada, 'base64url').length, 32);
  assert.deepEqual(g.aparelhos.map(x => [x.endpoint, x.tipos]), [['https://push.exemplo/1', { fatura: false, provento: false, limite: true }]]);
  await a.pg.locator('[data-aviso="limite"]').click(); await a.pg.locator('[data-aviso="limite"][aria-pressed="false"]').waitFor();
  assert.deepEqual(remoto.arquivos['avisos.json'].aparelhos, []);
  await a.ctx.close();
});
