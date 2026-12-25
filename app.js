{
// =====================================================================
// UTILITÁRIOS
// =====================================================================
const VERSAO = '3.1.0';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const round2 = n => Math.round(n * 100) / 100;
const STORAGE_KEY = 'carteirapro_v2';
const TEST_TICKERS = ['PETR4', 'VALE3', 'ITUB4', 'MGLU3'];
const CLASSES = ['Ação', 'FII/Fiagro', 'FI-Infra', 'Renda Fixa'];
const isFundo = c => c === 'FII/Fiagro' || c === 'FI-Infra';

function iso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function parseISO(s) { if (!s || typeof s !== 'string') return null; const [y, m, d] = s.slice(0, 10).split('-').map(Number); if (!y || !m || !d) return null; return new Date(y, m - 1, d, 12); }
function hoje() { const d = new Date(); d.setHours(12, 0, 0, 0); return d; }
const hojeISO = () => iso(hoje());
function brToISO(s) { if (!s) return null; const m = String(s).match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; }
function fmtD(s) { const d = parseISO(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '-'; }
function fmtDc(s) { const d = parseISO(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : '-'; }
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function fmtDs(s) { const d = parseISO(s); return d ? `${DIAS[d.getDay()]}, ${fmtDc(s)}` : '-'; }
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const fmtN2 = v => num(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtCurto = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function fmtMes(ym) { const [y, m] = String(ym).split('-').map(Number); return m ? `${MESES[m - 1]}/${String(y).slice(2)}` : ym; }
function diasEntre(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 864e5); }

function fmtBRL(v) { if (state.privacyMode) return 'R$ •••••'; return num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function fmtBRL0(v) { if (state.privacyMode) return 'R$ •••'; if (num(v) && Math.abs(num(v)) < 10) return fmtBRL(v); return num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }); }
function fmtPreco(v) { return num(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function fmtPct(v, sign = false) { const n = num(v); return (sign && n > 0 ? '+' : '') + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'; }
function fmtPct1(v) { return num(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; }
function fmtQtd(v) { if (state.privacyMode) return '•••'; return num(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }

function toast(msg, acao) {
  const el = $('toast'); el.textContent = msg;
  if (acao) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ml-3 font-bold text-violet-400 dark:text-violet-600'; b.textContent = acao.txt; b.onclick = () => { el.classList.add('hidden'); acao.fn(); }; el.append(b); }
  el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), acao ? 6000 : 2800);
}

// =====================================================================
// CALENDÁRIO B3 (feriados calculados)
// =====================================================================
function pascoa(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da, 12);
}
const _fer = {};
function feriados(y) {
  if (_fer[y]) return _fer[y];
  const s = new Set(['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-24', '12-25', '12-31'].map(md => `${y}-${md}`));
  const p = pascoa(y);
  [-48, -47, -2, 60].forEach(k => { const d = new Date(p); d.setDate(d.getDate() + k); s.add(iso(d)); });
  return (_fer[y] = s);
}
function addDias(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function isDU(d) { const w = d.getDay(); return w !== 0 && w !== 6 && !feriados(d.getFullYear()).has(iso(d)); }
function duAntOuIgual(d) { let x = new Date(d); while (!isDU(x)) x = addDias(x, -1); return x; }
function duPostOuIgual(d) { let x = new Date(d); while (!isDU(x)) x = addDias(x, 1); return x; }
function addDU(d, n) { let x = new Date(d); for (let i = 0; i < n; i++) x = duPostOuIgual(addDias(x, 1)); return x; }
function ultimoDU(y, m) { return duAntOuIgual(new Date(y, m + 1, 0, 12)); }
function nDU(y, m, n) { let x = duPostOuIgual(new Date(y, m, 1, 12)); for (let i = 1; i < n; i++) x = duPostOuIgual(addDias(x, 1)); return x; }

function dataComRegra(a, y, m) {
  const r = a.regraCom || {};
  if (r.tipo === 'ultimoDU') return ultimoDU(y, m);
  if (r.tipo === 'dia') { const last = new Date(y, m + 1, 0).getDate(); return duAntOuIgual(new Date(y, m, Math.min(num(r.dia) || 15, last), 12)); }
  if (r.tipo === 'nDU') return nDU(y, m, Math.max(1, num(r.n) || 1));
  return null;
}
function pgtoRegra(a, dc) {
  const r = a.regraPgto || {};
  if (r.tipo === 'du') { const b = new Date(dc.getFullYear(), dc.getMonth() + num(r.meses), 1, 12); return nDU(b.getFullYear(), b.getMonth(), Math.max(1, num(r.n) || 1)); }
  if (r.tipo === 'duApos') return addDU(dc, Math.max(1, num(r.n) || 1));
  return null;
}
function proximoAporteISO(aPartirDe) {
  const dia = Math.min(28, Math.max(1, num(state.aporte.dia) || 10));
  const base = parseISO(aPartirDe || hojeISO());
  for (let k = 0; k < 3; k++) {
    const d = duPostOuIgual(new Date(base.getFullYear(), base.getMonth() + k, dia, 12));
    if (iso(d) >= iso(base)) return iso(d);
  }
  return iso(base);
}
function aportesFuturos(n) {
  const out = []; let ref = hojeISO();
  for (let i = 0; i < n; i++) { const d = proximoAporteISO(ref); out.push(d); ref = iso(addDias(parseISO(d), 1)); }
  return out;
}

// =====================================================================
// ESTADO
// =====================================================================
const PROFILES = {
  conservador: { label: 'Conservador', desc: 'Preservação e renda previsível: 15% ações, 35% FIIs/Infra, 50% renda fixa.', metas: { acoes: 15, fiis: 35, rf: 50 } },
  moderado: { label: 'Moderado', desc: 'Equilíbrio: 35% ações, 45% FIIs/Infra, 20% renda fixa.', metas: { acoes: 35, fiis: 45, rf: 20 } },
  arrojado: { label: 'Arrojado', desc: 'Crescimento: 50% ações, 40% FIIs/Infra, 10% renda fixa.', metas: { acoes: 50, fiis: 40, rf: 10 } }
};

const RADAR_PADRAO = [
  { ticker: 'HGLG11', nome: 'Pátria Logística', classe: 'FII/Fiagro', exposicao: 'Imóveis logísticos', cotacao: 146.30, dy12m: 8.46, ultimoDiv: 1.17, pvp: 0.89, regraCom: { tipo: 'ultimoDU' }, regraPgto: { tipo: 'du', meses: 1, n: 10 }, nota: 'Galpões logísticos: renda de aluguel, não de crédito.' },
  { ticker: 'BTLG11', nome: 'BTG Pactual Logística', classe: 'FII/Fiagro', exposicao: 'Imóveis logísticos', cotacao: 97.80, dy12m: 9.88, ultimoDiv: 0.81, pvp: 0.92, regraCom: { tipo: 'dia', dia: 15 }, regraPgto: { tipo: 'duApos', n: 7 }, nota: 'Galpões de alto padrão com vacância baixa.' },
  { ticker: 'BBSE3', nome: 'BB Seguridade', classe: 'Ação', exposicao: 'Seguros', cotacao: 37.34, dy12m: 12.29, ultimoDiv: 1.9833, pvp: null, nota: 'Seguros: renda fora de bancos e commodities.' },
  { ticker: 'TAEE11', nome: 'Taesa', classe: 'Ação', exposicao: 'Energia', cotacao: 41.29, dy12m: 7.57, ultimoDiv: 0.60, pvp: null, nota: 'Transmissão de energia com receita corrigida pela inflação.' },
  { ticker: 'PETR4', nome: 'Petrobras PN', classe: 'Ação', exposicao: 'Petróleo', cotacao: 42.14, dy12m: 8.04, ultimoDiv: 0.67, pvp: null, nota: 'Dividendos altos, mas ligados ao petróleo e a decisões do governo.' },
  { ticker: 'TESOURO-SELIC', nome: 'Tesouro Selic 2031', classe: 'Renda Fixa', exposicao: 'Títulos públicos', cotacao: 1, rf: { indexador: 'SELIC', taxa: 0.11 }, nota: 'Reserva e caixa de oportunidade, liquidez diária.' },
  { ticker: 'TESOURO-IPCA', nome: 'Tesouro IPCA+ 2037 c/ juros', classe: 'Renda Fixa', exposicao: 'Títulos públicos', cotacao: 1, rf: { indexador: 'IPCA', taxa: 7.27 }, nota: 'Trava juro real de longo prazo, cupom semestral.' }
];

function novoEstado() {
  return {
    version: 2,
    assets: [], trades: [], proventos: [], radar: JSON.parse(JSON.stringify(RADAR_PADRAO)),
    perfil: 'moderado', metas: { acoes: 35, fiis: 45, rf: 20 },
    aporte: { dia: 10, valor: 2000, limiteAtivo: 20, limiteExposicao: 40 },
    caixa: { renda: 0, gastos: 0, reserva: 0, meses: 6 }, metaRenda: 3000, planosIA: [], iaMemoria: [], cartoesCfg: {}, metasAtivos: {},
    macro: { selic: 13.75, cdi: 13.65, ipca: 4.63, selicData: null, cdiData: null, ipcaData: null, em: null },
    brapiToken: '', autoRefresh: true, lastRefresh: null, refreshInfo: '', divDia: null, planoDividendos: null,
    lastBackup: null, privacyMode: false, theme: 'dark', desde: hojeISO()
  };
}

function normalizarAtivo(a) {
  const t = String(a.ticker || '').trim().toUpperCase();
  return {
    ticker: t, nome: a.nome || t, classe: CLASSES.includes(a.classe) ? a.classe : 'Ação', setor: a.setor || '', exposicao: a.exposicao || a.setor || 'Outros',
    cotacao: num(a.cotacao), cotacaoEm: a.cotacaoEm || null, dy12m: num(a.dy12m), ultimoDiv: num(a.ultimoDiv), pvp: a.pvp == null || a.pvp === '' ? null : num(a.pvp),
    freq: a.freq || '', regraCom: a.regraCom || { tipo: 'manual' }, regraPgto: a.regraPgto || { tipo: 'manual' },
    ultimo: a.ultimo || null, rf: a.rf || null, nota: a.nota || '', valorInformado: a.valorInformado || null, origem: a.origem || undefined, nomeFixado: a.nomeFixado || undefined
  };
}

function migrar(p) {
  if (!p || typeof p !== 'object') throw new Error('Arquivo inválido');
  const base = novoEstado();
  if (p.version === 2) {
    return {
      ...base, ...p,
      assets: (p.assets || []).map(normalizarAtivo).filter(a => a.ticker),
      trades: (p.trades || []).filter(t => t && t.ticker).map(t => ({ ...t, ticker: String(t.ticker).toUpperCase(), qtd: num(t.qtd), preco: num(t.preco), taxas: num(t.taxas) })),
      proventos: Array.isArray(p.proventos) ? p.proventos : [],
      radar: Array.isArray(p.radar) ? p.radar.map(normalizarAtivo) : base.radar,
      metas: { ...base.metas, ...(p.metas || {}) }, aporte: { ...base.aporte, ...(p.aporte || {}) },
      caixa: { ...base.caixa, ...(p.caixa || {}) }, macro: { ...base.macro, ...(p.macro || {}) }, metaRenda: num(p.metaRenda) || 3000, planosIA: Array.isArray(p.planosIA) ? p.planosIA : [], iaMemoria: Array.isArray(p.iaMemoria) ? p.iaMemoria : [], cartoesCfg: p.cartoesCfg && typeof p.cartoesCfg === 'object' ? p.cartoesCfg : {}, metasAtivos: p.metasAtivos && typeof p.metasAtivos === 'object' ? p.metasAtivos : {}
    };
  }
  if (Array.isArray(p.assets)) { // formato v1 (backup do app antigo)
    const st = base;
    p.assets.forEach(a => {
      const at = normalizarAtivo({ ...a, ultimo: { dataCom: brToISO(a.dataCom), dataPgto: brToISO(a.dataPgto), porCota: num(a.ultimoDiv) } });
      if (!at.ticker || st.assets.some(x => x.ticker === at.ticker)) return;
      st.assets.push(at);
      if (num(a.qtd) > 0) {
        const rf = at.classe === 'Renda Fixa';
        st.trades.push({ id: 'ini_' + at.ticker, ticker: at.ticker, tipo: 'C', data: '2000-01-01', qtd: rf ? num(a.qtd) * num(a.pm) : num(a.qtd), preco: rf ? 1 : num(a.pm), taxas: 0, inicial: true });
      }
    });
    (p.dividendLog || []).forEach(d => st.proventos.push({ id: d.id || uid(), ticker: d.ticker, status: 'recebido', valor: num(d.valor), mes: d.mes, dataPgto: null }));
    if (PROFILES[p.perfil]) st.perfil = p.perfil;
    st.metas = { ...st.metas, ...(p.metas || {}) };
    if (num(p.aporteMes) > 0) st.aporte.valor = num(p.aporteMes);
    if (p.theme) st.theme = p.theme;
    return st;
  }
  throw new Error('Formato não reconhecido');
}

function loadState() {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return migrar(JSON.parse(raw)); } catch (e) { /* ignora */ }
  return novoEstado();
}
function persistir() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { toast('O aparelho está sem espaço: não consegui salvar.'); } }
function saveState() {
  if (typeof sync !== 'undefined' && sync.hash !== null) {
    const h = hashPessoal();
    if (h !== sync.hash) { state.atualizadoEm = Date.now(); if (ghToken && state.syncOk) agendarPush(); else sync.hash = h; }
  }
  persistir();
}

let state = loadState();
let evoModo = 'reais', agendaDias = 30, activeTab = 'inicio', filtroClasse = 'Todos', busca = '', tradeTipo = 'C', refreshing = false;
const charts = {};

// =====================================================================
// POSIÇÕES E MÉTRICAS
// =====================================================================
function tradesOrdenados() { return [...state.trades].sort((a, b) => (a.data || '').localeCompare(b.data || '') || String(a.id).localeCompare(String(b.id))); }

function posicoes(ate) {
  const map = {};
  tradesOrdenados().forEach(t => {
    if (ate && t.data > ate) return;
    const p = map[t.ticker] || (map[t.ticker] = { qtd: 0, custo: 0, realizado: 0 });
    if (t.tipo === 'V') {
      const pm = p.qtd > 0 ? p.custo / p.qtd : 0; const q = Math.min(num(t.qtd), p.qtd);
      p.realizado += q * num(t.preco) - num(t.taxas) - q * pm; p.custo -= q * pm; p.qtd = Math.round((p.qtd - q) * 1e6) / 1e6;
    } else {
      p.qtd = Math.round((p.qtd + num(t.qtd)) * 1e6) / 1e6; p.custo += num(t.qtd) * num(t.preco) + num(t.taxas);
    }
  });
  Object.values(map).forEach(p => { p.pm = p.qtd > 0 ? p.custo / p.qtd : 0; if (p.qtd <= 0) p.custo = 0; });
  return map;
}
function qtdEm(ticker, dataISO) { const p = posicoes(dataISO)[ticker]; return p ? p.qtd : 0; }

function taxaRFAnual(rf) {
  const r = rf || {}; const cdi = num(state.macro.cdi) / 100, ipca = num(state.macro.ipca) / 100, tx = num(r.taxa) / 100;
  if (r.indexador === 'CDI') { const d = Math.pow(1 + cdi, 1 / 252) - 1; return Math.pow(1 + d * (num(r.taxa) || 100) / 100, 252) - 1; }
  if (r.indexador === 'IPCA') return (1 + ipca) * (1 + tx) - 1;
  if (r.indexador === 'PRE') return tx;
  return (1 + cdi) * (1 + tx) - 1; // SELIC
}
function fatorRF(rf, dataISO) { const d0 = parseISO(dataISO); if (!d0) return 1; const dias = Math.max(0, (hoje() - d0) / 864e5); return Math.pow(1 + taxaRFAnual(rf), dias / 365); }

function metricas(a, pos) {
  const p = pos[a.ticker] || { qtd: 0, custo: 0, pm: 0, realizado: 0 };
  if (a.classe === 'Renda Fixa') {
    let atual = 0;
    state.trades.filter(t => t.ticker === a.ticker).forEach(t => {
      const v = num(t.qtd) * num(t.preco);
      atual += t.tipo === 'V' ? -v : v * fatorRF(a.rf, t.inicial ? hojeISO() : t.data);
    });
    atual = Math.max(0, atual);
    if (a.valorInformado && a.valorInformado.data) atual = num(a.valorInformado.valor) * fatorRF(a.rf, a.valorInformado.data);
    const custo = p.custo; const taxa = taxaRFAnual(a.rf);
    return { qtd: p.qtd, pm: 1, valorAtual: atual, custoTotal: custo, lucro: atual - custo, varPct: custo > 0 ? (atual - custo) / custo * 100 : 0, rendaMensal: atual * taxa / 12, taxaAnual: taxa * 100, realizado: p.realizado };
  }
  const valorAtual = p.qtd * num(a.cotacao); const custo = p.custo;
  let renda = 0;
  if (isFundo(a.classe)) renda = num(a.ultimoDiv) > 0 ? p.qtd * num(a.ultimoDiv) : valorAtual * num(a.dy12m) / 100 / 12;
  else renda = valorAtual * num(a.dy12m) / 100 / 12;
  return { qtd: p.qtd, pm: p.pm, valorAtual, custoTotal: custo, lucro: valorAtual - custo, varPct: p.pm > 0 ? (num(a.cotacao) - p.pm) / p.pm * 100 : 0, rendaMensal: renda, realizado: p.realizado };
}

function resumo() {
  const pos = posicoes(); const met = {};
  let total = 0, custo = 0, renda = 0, rendaF = 0;
  const porClasse = { 'Ação': 0, 'FII/Fiagro': 0, 'FI-Infra': 0, 'Renda Fixa': 0 }; const porExp = {};
  state.assets.forEach(a => {
    const m = metricas(a, pos); met[a.ticker] = m;
    total += m.valorAtual; custo += m.custoTotal; renda += m.rendaMensal; if (isFundo(a.classe)) rendaF += m.rendaMensal;
    porClasse[a.classe] = (porClasse[a.classe] || 0) + m.valorAtual;
    if (m.valorAtual > 0) porExp[a.exposicao || 'Outros'] = (porExp[a.exposicao || 'Outros'] || 0) + m.valorAtual;
  });
  const pct = v => total > 0 ? v / total * 100 : 0;
  const pesoExp = {}; Object.keys(porExp).forEach(k => pesoExp[k] = pct(porExp[k]));
  return {
    pos, met, totalAtual: total, totalCusto: custo, lucro: total - custo, varPct: custo > 0 ? (total - custo) / custo * 100 : 0,
    renda, rendaF, yoc: custo > 0 ? renda * 12 / custo * 100 : 0, dy: total > 0 ? renda * 12 / total * 100 : 0,
    porClasse, porExp, pesoExp, pctAcoes: pct(porClasse['Ação']), pctFiis: pct(porClasse['FII/Fiagro'] + porClasse['FI-Infra']), pctRF: pct(porClasse['Renda Fixa']),
    peso: t => pct((met[t] || {}).valorAtual || 0)
  };
}

// =====================================================================
// EVENTOS (DATA-COM / PAGAMENTO)
// =====================================================================
function ym(s) { return String(s || '').slice(0, 7); }
function recebidoExiste(ticker, pgtoISO) { return state.proventos.some(p => p.status === 'recebido' && p.ticker === ticker && (ym(p.dataPgto) === ym(pgtoISO) || p.mes === ym(pgtoISO))); }
// JCP tem IR retido na fonte: 15% até 2025 e 17,5% a partir de 2026 (LC 224/2025).
const ehJCP = label => /jcp|juros|jrs/i.test(label || '');
function liquidoDe(valor, label, dataCom) { return ehJCP(label) ? valor * (String(dataCom || '') < '2026' ? 0.85 : 0.825) : valor; }
const idAuto = e => `auto_${e.ticker}_${e.dataPgto}_${e.dataCom}_${num(e.porCota).toFixed(6)}`;
// Um ativo pode pagar dividendo e JCP no mesmo mês, ou até no mesmo dia: cada pagamento conta uma vez.
function jaRecebido(e, todos) {
  const antigo = `auto_${e.ticker}_${e.dataPgto}_${e.dataCom}`; const fora = new Set((state.removidos || []).map(String));
  if (fora.has(idAuto(e)) || fora.has(antigo)) return true;
  const ps = state.proventos.filter(p => p.status === 'recebido' && p.ticker === e.ticker);
  if (ps.some(p => p.id === idAuto(e) || (!p.auto && (ym(p.dataPgto) === ym(e.dataPgto) || p.mes === ym(e.dataPgto))))) return true;
  const v = ps.find(p => p.id === antigo); if (!v) return false;
  const irmaos = todos.filter(x => x.ticker === e.ticker && x.dataPgto === e.dataPgto && x.dataCom === e.dataCom);
  return irmaos.sort((a, b) => Math.abs(a.valor - v.valor) - Math.abs(b.valor - v.valor))[0] === e;
}

function eventos(deISO, ateISO) {
  const out = []; const hj = hojeISO(); const posAtual = posicoes();
  const vistos = new Map(); // mesma Data-Com e valor: só conta de novo se for outra data de pagamento (parcelas)
  const anunciados = state.proventos.filter(p => p.status === 'anunciado' && p.dataCom).sort((a, b) => (b.dataPgto ? 1 : 0) - (a.dataPgto ? 1 : 0)).filter(p => {
    const k = p.ticker + '|' + p.dataCom + '|' + num(p.porCota).toFixed(4); const datas = vistos.get(k);
    if (datas && (!p.dataPgto || datas.has(p.dataPgto))) return false;
    vistos.set(k, (datas || new Set()).add(p.dataPgto)); return true;
  });
  anunciados.forEach(p => {
    const ref = p.dataPgto || p.dataCom;
    if (!ref) return;
    const asset = state.assets.find(a => a.ticker === p.ticker); if (!asset) return;
    const pgR = p.dataPgto || (p.dataCom && pgtoRegra(asset, parseISO(p.dataCom)) ? iso(pgtoRegra(asset, parseISO(p.dataCom))) : null);
    if (!((p.dataCom && p.dataCom >= deISO && p.dataCom <= ateISO) || (pgR && pgR >= deISO && pgR <= ateISO))) return;
    const q = p.dataCom && p.dataCom <= hj ? qtdEm(p.ticker, p.dataCom) : (posAtual[p.ticker] || {}).qtd || 0;
    if (q <= 0) return;
    const pgEst = !p.dataPgto && p.dataCom ? pgtoRegra(asset, parseISO(p.dataCom)) : null;
    out.push({ ticker: p.ticker, dataCom: p.dataCom, dataEx: p.dataCom ? iso(addDU(parseISO(p.dataCom), 1)) : null, dataPgto: p.dataPgto || (pgEst ? iso(pgEst) : null), pgtoEstimado: !p.dataPgto && !!pgEst, porCota: num(p.porCota), qtd: q, valor: liquidoDe(q * num(p.porCota), p.label, p.dataCom), fonte: p.fonte === 'api' ? 'api' : 'anunciado', origem: p.origem || '', label: p.label || '', id: p.id });
  });
  const de = parseISO(deISO), ate = parseISO(ateISO);
  state.assets.forEach(a => {
    if (a.classe === 'Renda Fixa' || !a.regraCom || a.regraCom.tipo === 'manual') return;
    for (let y = de.getFullYear(), m = de.getMonth() - 2; new Date(y, m, 1) <= ate; m++) {
      const dc = dataComRegra(a, y, m); if (!dc) continue;
      const dcISO = iso(dc);
      if (anunciados.some(p => p.ticker === a.ticker && ym(p.dataCom) === ym(dcISO))) continue;
      const pg = pgtoRegra(a, dc); const pgISO = pg ? iso(pg) : null;
      const dentro = (dcISO >= deISO && dcISO <= ateISO) || (pgISO && pgISO >= deISO && pgISO <= ateISO);
      if (!dentro) continue;
      const q = dcISO <= hj ? qtdEm(a.ticker, dcISO) : (posAtual[a.ticker] || {}).qtd || 0;
      if (q <= 0) continue;
      out.push({ ticker: a.ticker, dataCom: dcISO, dataEx: iso(addDU(dc, 1)), dataPgto: pgISO, porCota: num(a.ultimoDiv), qtd: q, valor: q * num(a.ultimoDiv), fonte: 'regra' });
    }
  });
  return out;
}

function pendentesConfirmar() {
  const hj = hojeISO(); let de = iso(addDias(hoje(), -45)); if (state.desde && state.desde > de) de = state.desde;
  const todos = eventos(de, hj).filter(e => e.dataPgto && e.dataPgto >= de && e.dataPgto <= hj);
  return todos.filter(e => e.fonte === 'regra' ? !recebidoExiste(e.ticker, e.dataPgto) : !jaRecebido(e, todos)).sort((a, b) => a.dataPgto.localeCompare(b.dataPgto));
}

// Proventos: quando a data de pagamento passa e o provento consta numa fonte (B3, brapi ou Yahoo),
// o app lança como recebido sozinho, com a quantidade que você tinha na Data-Com. JCP entra já sem o IR retido.
function autoConfirmar() {
  let n = 0;
  pendentesConfirmar().filter(e => e.fonte !== 'regra').forEach(e => {
    state.proventos.push({ id: idAuto(e), ticker: e.ticker, status: 'recebido', valor: round2(e.valor), dataPgto: e.dataPgto, mes: ym(e.dataPgto), auto: true, label: e.label || '' });
    n++;
  });
  return n;
}

function linhaDoTempo(dias) {
  const hj = hojeISO(); const ate = iso(addDias(hoje(), dias)); const itens = [];
  aportesFuturos(4).filter(d => d <= ate).forEach(d => itens.push({ data: d, tipo: 'aporte' }));
  eventos(hj, ate).forEach(e => {
    if (e.dataCom && e.dataCom >= hj && e.dataCom <= ate) itens.push({ data: e.dataCom, tipo: 'com', e });
    if (e.dataPgto && e.dataPgto >= hj && e.dataPgto <= ate) itens.push({ data: e.dataPgto, tipo: 'pgto', e });
  });
  const ordem = { aporte: 0, com: 1, pgto: 2 };
  itens.sort((a, b) => a.data.localeCompare(b.data) || ordem[a.tipo] - ordem[b.tipo] || (a.e?.ticker || '').localeCompare(b.e?.ticker || ''));
  return itens;
}

// =====================================================================
// DADOS DE MERCADO (coleta automática no GitHub) + BANCO CENTRAL AO VIVO
// =====================================================================
const GH = { dono: 'Ggmata7', pub: 'carteirapro', priv: 'carteirapro-dados', arq: 'carteira.json' };
const MERCADO_URLS = [`https://raw.githubusercontent.com/${GH.dono}/${GH.pub}/main/dados/mercado.json`, 'dados/mercado.json'];
let mercado = null; try { mercado = JSON.parse(localStorage.getItem('carteirapro_mercado') || 'null'); } catch (e) { /* sem cache */ }
let ghToken = ''; try { ghToken = localStorage.getItem('carteirapro_gh') || ''; } catch (e) { /* sem storage */ }

async function fetchJSON(url, ms = 12000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); return r; } finally { clearTimeout(t); }
}
async function pool(itens, n, fn) { const fila = [...itens]; const workers = Array.from({ length: Math.min(n, fila.length) }, async () => { while (fila.length) { await fn(fila.shift()); } }); await Promise.all(workers); }

async function serieBCB(cod) {
  const r = await fetchJSON(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${cod}/dados/ultimos/1?formato=json`);
  if (!r.ok) throw new Error('BCB ' + r.status);
  const j = await r.json(); const it = j[j.length - 1];
  return { valor: Number(String(it.valor).replace(',', '.')), data: brToISO(it.data) };
}

async function carregarMercado() {
  for (const u of MERCADO_URLS) {
    try {
      const r = await fetchJSON(u + '?t=' + Date.now(), 15000);
      if (!r.ok) continue;
      const m = await r.json();
      if (m && m.ativos) return m;
    } catch (e) { /* tenta a próxima */ }
  }
  return null;
}

function acharTesouro(nome, lista) {
  const n = String(nome || '').toLowerCase(); const ano = (n.match(/20\d\d/) || [])[0];
  const tipo = n.includes('selic') ? 'Tesouro Selic' : n.includes('renda+') ? 'Tesouro Renda+ Aposentadoria Extra' : n.includes('educa') ? 'Tesouro Educa+'
    : n.includes('ipca') ? (n.includes('juros') ? 'Tesouro IPCA+ com Juros Semestrais' : 'Tesouro IPCA+')
    : (n.includes('prefixado') || n.includes('pré')) ? (n.includes('juros') ? 'Tesouro Prefixado com Juros Semestrais' : 'Tesouro Prefixado') : null;
  if (!tipo) return null;
  return lista.filter(t => t.titulo === tipo && (!ano || String(t.vencimento || '').startsWith(ano))).sort((a, b) => String(b.vencimento).localeCompare(String(a.vencimento)))[0] || null;
}

function aplicarMercado(m) {
  mercado = m; try { localStorage.setItem('carteirapro_mercado', JSON.stringify(m)); } catch (e) { /* cheio */ }
  if (m.macro && m.macro.selic && (!state.macro.cdiData || String(m.macro.cdiData || '') >= String(state.macro.cdiData || ''))) state.macro = { ...state.macro, ...m.macro, em: Date.parse(m.geradoEm) };
  [...state.assets, ...state.radar].forEach(a => {
    const x = m.ativos[a.ticker]; if (!x || a.classe === 'Renda Fixa') return;
    if (x.cotacao) { a.cotacao = x.cotacao; a.cotacaoEm = x.cotacaoEm; }
    if (x.variacaoDia != null) a.variacaoDia = x.variacaoDia;
    if (x.dy12m) a.dy12m = x.dy12m;
    if (x.pvp) a.pvp = x.pvp;
    if ((!a.nome || a.nome === a.ticker) && x.nome) a.nome = x.nome;
    if (x.ultimoProvento) { a.ultimo = { dataCom: x.ultimoProvento.dataCom, dataPgto: x.ultimoProvento.dataPgto, porCota: x.ultimoProvento.valor }; if (isFundo(a.classe)) a.ultimoDiv = x.ultimoProvento.valor; }
  });
  const lim0 = iso(addDias(hoje(), -150)), lim1 = iso(addDias(hoje(), 150)); const novos = [];
  state.assets.forEach(a => {
    const x = m.ativos[a.ticker]; if (!x) return;
    (x.proventos || []).forEach(p => { if (p.dataCom < lim0 || p.dataCom > lim1 || p.tipo === 'Amortização') return; novos.push({ id: `mk_${a.ticker}_${p.dataCom}_${p.valor}_${p.dataPgto || ''}`, ticker: a.ticker, status: 'anunciado', fonte: 'api', origem: p.fonte, dataCom: p.dataCom, dataPgto: p.dataPgto || null, porCota: p.valor, label: p.tipo || '' }); });
  });
  state.proventos = state.proventos.filter(p => p.fonte !== 'api').concat(novos);
  if (m.tesouro && Array.isArray(m.tesouro.titulos)) state.radar.filter(r => r.classe === 'Renda Fixa').forEach(r => {
    const t = acharTesouro(r.nome, m.tesouro.titulos);
    if (t && t.taxaCompra != null) { r.rf = { ...(r.rf || {}), taxa: t.taxaCompra }; r.tesouroInfo = { titulo: t.titulo, vencimento: t.vencimento, pu: t.puCompra, data: m.tesouro.data }; }
  });
}

async function cotarBrapi(ticker, token) {
  const r = await fetchJSON(`https://brapi.dev/api/quote/${encodeURIComponent(ticker)}?token=${encodeURIComponent(token)}`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const q = ((await r.json()).results || [])[0]; if (!q || !num(q.regularMarketPrice)) throw new Error('sem cotação');
  return q;
}

async function pedirColeta() {
  if (!ghToken) return false;
  let ult = 0; try { ult = num(localStorage.getItem('carteirapro_pedido')); } catch (e) { /* */ }
  if (Date.now() - ult < 8 * 60000) return 'recente';
  try {
    const r = await gh('POST', `/repos/${GH.dono}/${GH.pub}/actions/workflows/coletar.yml/dispatches`, { ref: 'main' });
    if (r.status === 204) { try { localStorage.setItem('carteirapro_pedido', String(Date.now())); } catch (e) { /* */ } return true; }
  } catch (e) { /* sem rede */ }
  return false;
}
let _espera = null;
function aguardarColeta(antes) {
  clearInterval(_espera); let n = 0;
  _espera = setInterval(async () => {
    n++; const m = await carregarMercado();
    if (m && m.geradoEm !== antes) { clearInterval(_espera); aplicarMercado(m); saveState(); renderAll(); toast('Coleta nova chegou: cotações, proventos e notícias atualizados.'); }
    else if (n >= 16) clearInterval(_espera);
  }, 30000);
}

async function atualizarDados(manual = false) {
  if (refreshing) return; refreshing = true; setRefreshUI(true); carregarCartoes(manual);
  try {
    try {
      const [s, c, i] = await Promise.all([serieBCB(432), serieBCB(4389), serieBCB(13522)]);
      state.macro = { ...state.macro, selic: s.valor, cdi: c.valor, ipca: i.valor, selicData: s.data, cdiData: c.data, ipcaData: i.data, em: Date.now() };
    } catch (e) { /* mantém último */ }
    const m = await carregarMercado(); if (m) aplicarMercado(m);
    const token = (state.brapiToken || '').trim(); let okB = 0;
    if (token) await pool(state.assets.concat(state.radar).filter(a => a.classe !== 'Renda Fixa').map(a => a.ticker), 3, async t => {
      try { const q = await cotarBrapi(t, token); [state.assets.find(a => a.ticker === t), state.radar.find(r => r.ticker === t)].forEach(o => { if (o) { o.cotacao = round2(num(q.regularMarketPrice)); o.cotacaoEm = q.regularMarketTime || new Date().toISOString(); } }); okB++; } catch (e) { /* segue */ }
    });
    const pedido = manual ? await pedirColeta() : false;
    state.lastRefresh = Date.now();
    state.refreshInfo = (m ? 'mercado ok' : 'mercado indisponível') + (token ? ` • brapi ${okB}` : '');
    saveState(); renderAll();
    if (manual) toast(pedido === true ? 'Atualizado. Pedi uma coleta nova ao GitHub; chega em ~3 min.' : pedido === 'recente' ? 'Atualizado. Já tem uma coleta nova a caminho.' : m ? `Atualizado com a coleta de ${tempoRel(Date.parse(m.geradoEm))}.` : 'Sem conexão com os dados de mercado.');
    if (pedido === true) aguardarColeta(m ? m.geradoEm : null);
    sincronizarTickers();
  } finally { refreshing = false; setRefreshUI(false); }
}
function setRefreshUI(on) { const i = $('refresh-icon'); if (i) i.classList.toggle('spin', on); const p = $('ptr-icon'); if (p) p.classList.toggle('spin', on); if (!on) { const el = $('ptr'); el.style.opacity = 0; el.style.transform = 'translate(-50%,0)'; } }
function precisaAtualizar() { return !state.lastRefresh || Date.now() - state.lastRefresh > 30 * 60 * 1000; }

// =====================================================================
// GITHUB: CARTEIRA NO REPOSITÓRIO PRIVADO
// =====================================================================
function b64enc(str) { const b = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(bin); }
function b64dec(b64) { const bin = atob(String(b64).replace(/\s/g, '')); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }
async function gh(metodo, caminho, corpo) {
  return fetch('https://api.github.com' + caminho, { method: metodo, cache: 'no-store', headers: { Authorization: 'Bearer ' + ghToken, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
}
async function ghLer(repo, arq) {
  const r = await gh('GET', `/repos/${GH.dono}/${repo}/contents/${arq}?ref=main`);
  if (r.status === 404) return { json: null, sha: null };
  if (r.status === 401) throw new Error('chave inválida ou expirada');
  if (r.status === 403) throw new Error('chave sem permissão para ' + repo);
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const j = await r.json(); return { json: JSON.parse(b64dec(j.content)), sha: j.sha };
}
async function ghGravar(repo, arq, obj, sha, msg) {
  const r = await gh('PUT', `/repos/${GH.dono}/${repo}/contents/${arq}`, { message: msg, content: b64enc(JSON.stringify(obj, null, 1) + '\n'), branch: 'main', ...(sha ? { sha } : {}) });
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  return (await r.json()).content.sha;
}

const sync = { sha: null, hash: null, timer: null, estado: ghToken ? 'pendente' : 'off', erro: '', quando: null };
const VOLATEIS = ['cotacao', 'cotacaoEm', 'variacaoDia', 'dy12m', 'pvp', 'ultimo', 'ultimoDiv', 'tesouroInfo', 'nome'];
function dadosPessoais() {
  return { version: 2, atualizadoEm: state.atualizadoEm || null, desde: state.desde, perfil: state.perfil, metas: state.metas, aporte: state.aporte, caixa: state.caixa,
    assets: state.assets, trades: state.trades, proventos: state.proventos.filter(p => p.fonte !== 'api'), radar: state.radar, lastBackup: state.lastBackup,
    removidos: (state.removidos || []).slice(-500), sincronizacao: state.sincronizacao || null, fluxoAuto: state.fluxoAuto || null,
    metaRenda: state.metaRenda || 3000, iaMemoria: state.iaMemoria || [], planosIA: state.planosIA || [], cartoesCfg: state.cartoesCfg || {}, metasAtivos: state.metasAtivos || {} };
}
function hashPessoal() {
  const limpa = a => { const c = { ...a }; VOLATEIS.forEach(k => delete c[k]); if (c.rf && a.classe === 'Renda Fixa' && state.radar.includes(a)) c.rf = { indexador: c.rf.indexador }; return c; };
  const d = dadosPessoais(); delete d.atualizadoEm; delete d.lastBackup; delete d.sincronizacao; delete d.fluxoAuto;
  d.assets = d.assets.map(limpa); d.radar = d.radar.map(limpa);
  return JSON.stringify(d);
}
// Junta a carteira do aparelho com a do GitHub (a rotina da Nubank também grava lá) sem perder nada.
function mesclar(loc, rem) {
  const remN = migrar({ ...rem, version: 2 });
  const rm = new Set([...(loc.removidos || []), ...(rem.removidos || [])].map(String));
  const doBanco = x => /Open Finance/.test(x && x.origem || '');
  const porChave = (a, b, k) => { const m = new Map(); (b || []).forEach(x => m.set(k(x), x)); (a || []).forEach(x => { const r = m.get(k(x)); if (!(r && doBanco(r))) m.set(k(x), x); }); return [...m.values()].filter(x => !rm.has(String(k(x)))); };
  const reviveu = t => base.trades.some(x => x.ticker === t); // ativo apagado e depois comprado de novo
  const vivo = t => { if (rm.has('asset:' + t) && reviveu(t)) rm.delete('asset:' + t); };
  const remMaisNovo = num(rem.atualizadoEm) > num(loc.atualizadoEm);
  const base = { ...loc };
  if (remMaisNovo) ['perfil', 'metas', 'aporte', 'caixa', 'metaRenda', 'iaMemoria', 'planosIA', 'cartoesCfg', 'metasAtivos'].forEach(k => { if (remN[k] !== undefined) base[k] = remN[k]; });
  base.trades = porChave(loc.trades, remN.trades, x => x.id);
  base.proventos = porChave(loc.proventos.filter(p => p.fonte !== 'api'), remN.proventos.filter(p => p.fonte !== 'api'), x => x.id).concat(loc.proventos.filter(p => p.fonte === 'api'));
  [...loc.assets, ...remN.assets].forEach(a => vivo(a.ticker));
  base.assets = porChave(loc.assets, remN.assets, x => 'asset:' + x.ticker).map(a => { const r = remN.assets.find(x => x.ticker === a.ticker); if (!r) return a; let o = r.valorInformado ? { ...a, valorInformado: r.valorInformado } : a; if (r.nomeFixado && r.nomeFixado !== a.nomeFixado) o = { ...o, nome: r.nome, nomeFixado: r.nomeFixado }; return o; });
  base.radar = loc.radar && loc.radar.length ? loc.radar : remN.radar;
  base.removidos = [...rm].slice(-500);
  base.sincronizacao = rem.sincronizacao || loc.sincronizacao || null;
  base.fluxoAuto = rem.fluxoAuto || loc.fluxoAuto || null;
  if (rem.caixa && rem.caixa.auto && loc.caixa && loc.caixa.auto !== false) base.caixa = remN.caixa;
  base.desde = [loc.desde, remN.desde].filter(Boolean).sort()[0];
  base.atualizadoEm = Math.max(num(loc.atualizadoEm), num(rem.atualizadoEm));
  return base;
}
function difere(a, b) { const ids = o => [(o.trades || []).map(t => t.id).sort().join(), (o.proventos || []).filter(p => p.fonte !== 'api').map(p => p.id).sort().join(), (o.assets || []).map(x => x.ticker).sort().join()].join('|'); return ids(a) !== ids(b); }

function agendarPush() { if (!ghToken) return; clearTimeout(sync.timer); sync.estado = 'pendente'; sync.timer = setTimeout(pushPessoal, 2500); }
function falhouSync(e) { sync.estado = navigator.onLine === false ? 'offline' : 'erro'; sync.erro = navigator.onLine === false ? 'sem internet' : e.message; }
async function pushPessoal() {
  if (!ghToken) return; clearTimeout(sync.timer); sync.timer = null; sync.estado = 'enviando'; renderSyncInfo();
  try {
    const d = dadosPessoais();
    try { sync.sha = await ghGravar(GH.priv, GH.arq, d, sync.sha, 'app: carteira atualizada'); }
    catch (e) {
      if (e.status !== 409 && e.status !== 422) throw e;
      const r = await ghLer(GH.priv, GH.arq);
      if (r.json) { state = mesclar(state, r.json); persistir(); renderAll(); }
      sync.sha = await ghGravar(GH.priv, GH.arq, dadosPessoais(), r.sha, 'app: carteira atualizada');
    }
    sync.hash = hashPessoal(); sync.estado = 'ok'; sync.quando = Date.now(); sync.erro = '';
  } catch (e) { falhouSync(e); }
  renderSyncInfo();
}
async function pullPessoal() {
  if (!ghToken) return; sync.estado = 'baixando'; renderSyncInfo();
  try {
    const r = await ghLer(GH.priv, GH.arq); sync.sha = r.sha; const rem = r.json;
    if (!rem) { state.syncOk = true; persistir(); await pushPessoal(); return; }
    const remT = num(rem.atualizadoEm), locT = num(state.atualizadoEm);
    if (state.syncOk && state.assets.length) {
      const juntou = mesclar(state, rem); const precisaEnviar = locT > remT || difere(juntou, rem);
      state = juntou; state.syncOk = true; if (mercado) aplicarMercado(mercado); persistir(); renderAll();
      if (precisaEnviar) { await pushPessoal(); return; }
      sync.hash = hashPessoal();
    } else if (state.assets.length === 0 || !state.syncOk || remT > locT) {
      const novo = migrar({ ...rem, version: 2 });
      ['brapiToken', 'autoRefresh', 'lastRefresh', 'refreshInfo', 'privacyMode', 'theme', 'macro'].forEach(k => { novo[k] = state[k]; });
      novo.proventos = novo.proventos.concat(state.proventos.filter(p => p.fonte === 'api'));
      novo.atualizadoEm = remT || Date.now(); novo.syncOk = true;
      state = novo; if (mercado) aplicarMercado(mercado);
      sync.hash = hashPessoal(); persistir(); renderAll();
    } else if (locT > remT) { state.syncOk = true; persistir(); await pushPessoal(); return; }
    else { state.syncOk = true; sync.hash = hashPessoal(); persistir(); }
    sync.estado = 'ok'; sync.quando = Date.now(); sync.erro = '';
  } catch (e) { falhouSync(e); }
  renderSyncInfo();
}
async function sincronizarTickers() {
  if (!ghToken || sincronizarTickers.rodando) return;
  const precisa = new Map(); state.assets.concat(state.radar).filter(a => a.classe !== 'Renda Fixa').forEach(a => precisa.set(a.ticker, a.classe));
  const conhecidos = new Set(mercado ? Object.keys(mercado.ativos) : []);
  const faltam = [...precisa.keys()].filter(t => !conhecidos.has(t)); if (!faltam.length) return;
  sincronizarTickers.rodando = true;
  try {
    const r = await ghLer(GH.pub, 'coletor/ativos.json'); const cfg = r.json || { ativos: [] };
    const tem = new Set(cfg.ativos.map(a => a.ticker)); const add = faltam.filter(t => !tem.has(t));
    if (!add.length) return;
    add.forEach(t => cfg.ativos.push({ ticker: t, classe: precisa.get(t) }));
    await ghGravar(GH.pub, 'coletor/ativos.json', cfg, r.sha, `app: acompanhar ${add.join(', ')}`);
    toast(`${add.join(', ')} entrou na coleta automática. Dados em ~3 min.`); aguardarColeta(mercado ? mercado.geradoEm : null);
  } catch (e) { /* tenta na próxima */ } finally { sincronizarTickers.rodando = false; }
}
async function conectarGitHub() {
  const v = $('cfg-gh').value.trim();
  if (!v) { ghToken = ''; clearTimeout(sync.timer); try { localStorage.removeItem('carteirapro_gh'); } catch (e) { /* */ } sync.estado = 'off'; renderSyncInfo(); return toast('Chave removida deste aparelho.'); }
  ghToken = v; try { localStorage.setItem('carteirapro_gh', v); } catch (e) { /* */ }
  $('cfg-gh-status').textContent = 'Conectando...';
  await pullPessoal();
  if (sync.estado === 'ok') { toast('Conectado. Carteira sincronizada com o GitHub.'); atualizarDados(false); }
  else toast('Não conectou: ' + sync.erro);
}
function renderSyncInfo() {
  renderHeader();
  const el = $('cfg-gh-status'); if (!el) return;
  const sn = state.sincronizacao;
  el.textContent = (!ghToken ? 'Não conectado. A carteira fica só neste aparelho.' : sync.estado === 'ok' ? `Sincronizado com ${GH.dono}/${GH.priv} ${tempoRel(sync.quando)}.` : sync.estado === 'erro' || sync.estado === 'offline' ? `Não sincronizou: ${sync.erro}` : 'Sincronizando...')
    + (sn ? ` Nubank (Open Finance): conferida ${tempoRel(Date.parse(sn.em))}${sn.autorizacaoExpiraEm ? `, autorização até ${fmtD(String(sn.autorizacaoExpiraEm).slice(0, 10))}` : ''}.` : ' Nubank: ainda não conectada.');
}

// =====================================================================
// CARTÕES DE CRÉDITO (Open Finance → cartoes.json no repositório privado)
// =====================================================================
let cartoes = null; try { cartoes = JSON.parse(localStorage.getItem('carteirapro_cartoes') || 'null'); } catch (e) { cartoes = null; }
let historico = null; try { historico = JSON.parse(localStorage.getItem('carteirapro_historico') || 'null'); } catch (e) { historico = null; }
let ccMes = null, ccDono = 'Todos', ccCat = null, ccGastoAberto = null, ccCarregando = false;
const CC_CAT = {
  'Groceries': ['Mercado', 'shopping-basket'], 'Supermarket': ['Mercado', 'shopping-basket'], 'Eating out': ['Restaurantes', 'utensils'], 'Food and drinks': ['Restaurantes', 'utensils'], 'Food delivery': ['Delivery', 'bike'],
  'Transportation': ['Transporte', 'car'], 'Taxi and ride-hailing': ['Transporte', 'car'], 'Public transportation': ['Transporte', 'bus'], 'Gas stations': ['Combustível', 'fuel'], 'Parking': ['Transporte', 'car'], 'Vehicle maintenance': ['Carro e moto', 'wrench'], 'Automotive': ['Carro e moto', 'wrench'],
  'Shopping': ['Compras', 'shopping-bag'], 'Online shopping': ['Compras', 'shopping-bag'], 'Clothing': ['Roupas', 'shirt'], 'Electronics': ['Eletrônicos', 'smartphone'], 'Houseware': ['Casa', 'sofa'], 'Bookstore': ['Educação', 'book-open'], 'Pets': ['Pets', 'paw-print'],
  'Health': ['Saúde', 'heart-pulse'], 'Pharmacy': ['Farmácia', 'pill'], 'Healthcare': ['Saúde', 'heart-pulse'], 'Wellness and fitness': ['Academia', 'dumbbell'], 'Gyms and fitness centers': ['Academia', 'dumbbell'], 'Wellness': ['Saúde', 'heart-pulse'],
  'Leisure': ['Lazer', 'gamepad-2'], 'Entertainment': ['Lazer', 'gamepad-2'], 'Gaming': ['Lazer', 'gamepad-2'], 'Tickets': ['Lazer', 'ticket'], 'Streaming': ['Assinaturas', 'tv'], 'Digital services': ['Assinaturas', 'tv'], 'Music streaming': ['Assinaturas', 'tv'], 'Video streaming': ['Assinaturas', 'tv'],
  'Travel': ['Viagens', 'plane'], 'Airport and airlines': ['Viagens', 'plane'], 'Accomodation': ['Viagens', 'bed'], 'Lodging': ['Viagens', 'bed'],
  'Education': ['Educação', 'book-open'], 'Telecommunications': ['Contas da casa', 'wifi'], 'Utilities': ['Contas da casa', 'plug'], 'Bills': ['Contas da casa', 'receipt'], 'Services': ['Serviços', 'briefcase'],
  'Insurance': ['Seguros', 'shield'], 'Taxes': ['Impostos e taxas', 'landmark'], 'Bank fees': ['Impostos e taxas', 'landmark'], 'Interests charged': ['Juros e encargos', 'percent'], 'Late payment and overdraft costs': ['Juros e encargos', 'percent'],
  'Transfers': ['Transferências', 'arrow-left-right'], 'Transfer - PIX': ['Transferências', 'arrow-left-right'], 'Same person transfer': ['Transferências', 'arrow-left-right'], 'Third party transfers': ['Transferências', 'arrow-left-right'], 'Donations': ['Doações', 'hand-heart']
};
const CC_ICONE = Object.fromEntries(Object.values(CC_CAT).map(([n, i]) => [n, i]));
CC_ICONE['Sem detalhe'] = 'file-question'; CC_ICONE['Outros'] = 'circle-dot';
const CC_LISTA_CATS = [...new Set([...Object.values(CC_CAT).map(x => x[0]), 'Outros'])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
const CC_CORES = ['#8b5cf6', '#10b981', '#f59e0b', '#0ea5e9', '#f43f5e', '#a3e635', '#e879f9', '#71717a'];
const CC_CORES_DONO = ['#8b5cf6', '#f59e0b', '#0ea5e9', '#10b981', '#f43f5e', '#71717a'];

function ccCfg() { const c = state.cartoesCfg = state.cartoesCfg || {}; c.donos = (c.donos && c.donos.length) ? c.donos : ['Eu', 'Pais', 'Outro']; c.tags = c.tags || {}; c.cats = c.cats || {}; c.regras = c.regras || []; c.nomes = c.nomes || {}; c.fech = c.fech || {}; return c; }
async function carregarCartoes(forcar) {
  if (!ghToken || ccCarregando) return;
  if (!forcar && cartoes && cartoes._lido && Date.now() - cartoes._lido < 20 * 60000) return;
  ccCarregando = true;
  const ler = async arq => { const r = await fetch(`https://api.github.com/repos/${GH.dono}/${GH.priv}/contents/${arq}?ref=main`, { cache: 'no-store', headers: { Authorization: 'Bearer ' + ghToken, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' } }); return r.ok ? r.json() : null; };
  try {
    const [c, h] = await Promise.all([ler('cartoes.json'), ler('historico.json').catch(() => null)]);
    if (c) { cartoes = c; cartoes._lido = Date.now(); gravarLS('carteirapro_cartoes', JSON.stringify(c)); }
    if (h) { historico = h; gravarLS('carteirapro_historico', JSON.stringify(h)); }
    if ((c || h) && (activeTab === 'cartoes' || activeTab === 'inicio')) renderAll();
  } catch (e) { /* offline: fica o cache */ } finally { ccCarregando = false; }
}

function ccCartao(id) { return ((cartoes && cartoes.cartoes) || []).find(c => c.id === id); }
function ccNome(c) { if (!c) return 'Cartão'; const n = ccCfg().nomes[c.id]; return n || String(c.nome || 'Cartão').replace(/[-_]+/g, ' ').replace(/\b\w/g, x => x.toUpperCase()); }
function ccDiaVenc(c) { return c && c.vencimento ? Number(c.vencimento.slice(8, 10)) : 10; }
function ccDiaFech(c) { const f = num(ccCfg().fech[c && c.id]); if (f >= 1 && f <= 31) return f; const v = ccDiaVenc(c) - 7; return v >= 1 ? v : v + 30; }
// O banco às vezes manda o pagamento da fatura como transferência recebida ("TRA-..."), enquanto ainda está pendente.
function ccEhPagamento(l) { if (l.t === 'CREDIT' && (/transfer/i.test(l.cat || '') || /^(tra|ted|pix)\b/i.test(l.desc || ''))) return true; return /credit card payment|pagamento recebido|pagamento de fatura|pagto fatura/i.test(`${l.cat || ''} ${l.desc || ''}`); }
function ccChave(l) { return String(l.loja || l.desc || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\d+\s*\/\s*\d+/g, '').replace(/[^A-Z* ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 22); }
function ccRegra(l) { const k = ccChave(l); return k ? ccCfg().regras.find(r => r.chave && k.startsWith(r.chave)) : null; }
function ccCategoria(l) { const c = ccCfg(); if (l.semDetalhe) return 'Sem detalhe'; if (c.cats[l.id]) return c.cats[l.id]; const r = ccRegra(l); if (r && r.cat) return r.cat; return (CC_CAT[l.cat] || [])[0] || 'Outros'; }
function ccDonoDe(l) { const c = ccCfg(); if (l.semDetalhe) return c.donos[0]; const d = c.tags[l.id] || (ccRegra(l) || {}).dono; return c.donos.includes(d) ? d : c.donos[0]; }
function ccValor(l) { if (ccEhPagamento(l)) return 0; return l.t === 'CREDIT' ? -num(l.v) : num(l.v); }
function ccMesDe(l) {
  const f = l.fat && ((cartoes.faturas || []).find(x => x.id === l.fat)); if (f && f.vencimento) return f.vencimento.slice(0, 7);
  const c = ccCartao(l.c); const fe = ccDiaFech(c), ve = ccDiaVenc(c);
  let [y, m, d] = String(l.d).split('-').map(Number);
  if (d >= fe) m++; if (ve <= fe) m++;
  while (m > 12) { m -= 12; y++; }
  return `${y}-${String(m).padStart(2, '0')}`;
}
function ccAddMes(k, n) { let [y, m] = k.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; }

// Tudo o que a aba mostra: lançamentos com mês de fatura, e o que a fatura tem além do detalhado.
function ccDados() {
  if (!cartoes || !(cartoes.cartoes || []).length) return null;
  const lanc = (cartoes.lancamentos || []).filter(l => !ccEhPagamento(l)).map(l => ({ ...l, mes: ccMesDe(l), valor: ccValor(l) }));
  const porCartaoMes = {};
  lanc.forEach(l => { const k = l.c + '|' + l.mes; porCartaoMes[k] = (porCartaoMes[k] || 0) + l.valor; });
  const faturas = (cartoes.faturas || []).filter(f => f.vencimento).map(f => {
    const pago = (cartoes.lancamentos || []).filter(l => ccEhPagamento(l) && l.fat === f.id).reduce((a, l) => a + num(l.v), 0);
    return { ...f, mes: f.vencimento.slice(0, 7), total: Math.max(0, round2(num(f.total))), pago: round2(pago) };
  });
  faturas.forEach(f => { const det = porCartaoMes[f.cartao + '|' + f.mes] || 0; const resto = round2(f.total - det); if (resto > 1) lanc.push({ id: 'sd_' + f.id, c: f.cartao, d: f.vencimento, mes: f.mes, valor: resto, v: resto, t: 'DEBIT', desc: 'Fatura sem detalhamento', semDetalhe: true }); });
  const totalMes = (mes, cartao) => {
    let t = 0; (cartoes.cartoes || []).forEach(c => { if (cartao && c.id !== cartao) return; const f = faturas.find(x => x.cartao === c.id && x.mes === mes); t += f && f.total > 1 ? f.total : Math.max(0, porCartaoMes[c.id + '|' + mes] || 0); }); return round2(t);
  };
  const meses = [...new Set([...faturas.map(f => f.mes), ...lanc.map(l => l.mes)])].sort().reverse();
  return { lanc, faturas, meses, totalMes };
}
function ccMesPadrao(D) {
  const prox = (cartoes.cartoes || []).map(c => ccFaturaAtual(c, D).mes).sort()[0];
  return D.meses.includes(prox) ? prox : (D.meses.find(m => m <= prox) || D.meses[0]);
}
// Uma fatura (mês = mês do vencimento): valor, datas e se já foi paga.
function ccFatura(c, D, k) {
  const h = hojeISO(); const ve = ccDiaVenc(c); const fe = ccDiaFech(c);
  const f = D.faturas.find(x => x.cartao === c.id && x.mes === k);
  const det = D.lanc.filter(l => l.c === c.id && l.mes === k && !l.semDetalhe).reduce((a, l) => a + l.valor, 0);
  const conhecido = !!(f && f.total > 1);
  const valor = round2(conhecido ? f.total : det);
  const dia = (m, d) => { const [a, b] = m.split('-').map(Number); return `${m}-${String(Math.min(d, new Date(a, b, 0).getDate())).padStart(2, '0')}`; };
  const venc = dia(k, ve); const fech = fe >= ve ? dia(ccAddMes(k, -1), fe) : dia(k, fe);
  const vencAnt = dia(ccAddMes(k, -1), ve); const lim = iso(addDias(parseISO(venc), 5));
  const pago = (cartoes.lancamentos || []).filter(l => l.c === c.id && ccEhPagamento(l) && (f && l.fat ? l.fat === f.id : !l.fat && l.d > vencAnt && l.d <= lim)).reduce((a, l) => a + num(l.v), 0);
  const paga = valor > 0.5 && pago >= valor - 1;
  return { mes: k, valor, venc, fech, paga, pago: round2(pago), conhecido, fechada: fech <= h, vencida: venc < h, futura: fech > h && k > ccAddMes(h.slice(0, 7), 1) };
}
// A primeira fatura que ainda não foi paga (ou a que está aberta agora).
function ccFaturaAtual(c, D) {
  const h = hojeISO(); let k = ccAddMes(h.slice(0, 7), -1);
  for (let n = 0; n < 5; n++, k = ccAddMes(k, 1)) {
    const x = ccFatura(c, D, k);
    if (x.paga) continue;
    if (x.vencida && x.valor <= 0.5) continue;
    return x;
  }
  return ccFatura(c, D, k);
}
function ccListaFaturas(c, D) {
  const meses = new Set([...D.faturas.filter(f => f.cartao === c.id).map(f => f.mes), ...D.lanc.filter(l => l.c === c.id).map(l => l.mes), ccFaturaAtual(c, D).mes]);
  return [...meses].sort().reverse().slice(0, 15).map(k => ccFatura(c, D, k));
}
function ccStatusChip(p, escuro) {
  if (p.paga) return `<span class="chip ${escuro ? 'bg-emerald-400/25 text-emerald-200' : 'bg-emerald-500/15 text-emerald-500'}">paga</span>`;
  if (p.vencida && p.valor > 0.5) return `<span class="chip ${escuro ? 'bg-rose-400/30 text-rose-100' : 'bg-rose-500/15 text-rose-500'}">vencida</span>`;
  if (p.fechada) return `<span class="chip ${escuro ? 'bg-amber-400/25 text-amber-200' : 'bg-amber-500/15 text-amber-600'}">fechada</span>`;
  if (p.futura) return `<span class="chip ${escuro ? 'bg-white/15 text-white' : 'bg-zinc-500/15 text-zinc-500'}">futura</span>`;
  return `<span class="chip ${escuro ? 'bg-white/15 text-white' : 'bg-sky-500/15 text-sky-500'}">aberta</span>`;
}

function renderCartoes() {
  const D = ccDados(); const cfg = ccCfg();
  $('cc-vazio').innerHTML = D ? '' : `<div class="card text-center py-8 space-y-2"><span class="inline-flex w-14 h-14 rounded-3xl bg-violet-500/15 text-violet-500 items-center justify-center"><i data-lucide="credit-card" class="w-7 h-7"></i></span><p class="font-semibold">${ghToken ? 'Aguardando a primeira leitura dos cartões' : 'Conecte o GitHub nas configurações'}</p><p class="sub">Os cartões chegam pelo Open Finance na rotina das 10h e 17h.</p></div>`;
  ['cc-cartoes', 'cc-meses', 'cc-total', 'cc-categorias', 'cc-lista', 'cc-filtro-dono'].forEach(id => { if (!D) $(id).innerHTML = ''; });
  document.querySelectorAll('#view-cartoes .card').forEach(el => { if (!el.closest('#cc-vazio')) el.classList.toggle('hidden', !D); });
  if (!D) return;
  $('cc-atualizado').textContent = cartoes.em ? 'Banco lido ' + tempoRel(Date.parse(cartoes.em)) : '';
  if (!ccMes || !D.meses.includes(ccMes)) ccMes = ccMesPadrao(D);
  const h = hojeISO();

  // Cartões (um "cartão físico" por cartão)
  $('cc-cartoes').innerHTML = cartoes.cartoes.map((c, i) => {
    const p = ccFaturaAtual(c, D); const usado = num(c.limite) - num(c.disponivel); const pct = num(c.limite) ? Math.min(100, usado / num(c.limite) * 100) : 0;
    const fe = ccDiaFech(c); const temFech = !!num(cfg.fech[c.id]);
    const melhor = fe + 1 > 28 ? 1 : fe + 1;
    const grad = i % 2 ? 'from-zinc-800 via-zinc-900 to-black' : 'from-violet-700 via-fuchsia-700 to-indigo-900';
    return `<button type="button" data-cartao="${esc(c.id)}" class="snap-start shrink-0 w-[85%] max-w-sm text-left rounded-[26px] p-4 text-white bg-gradient-to-br ${grad} shadow-xl relative overflow-hidden">
      <div class="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      <div class="relative flex items-start justify-between gap-2"><div class="min-w-0"><p class="font-bold truncate">${esc(ccNome(c))}</p><p class="text-[11px] text-white/70">${esc(c.nivel || '')} •••• ${esc(c.final || '')}</p></div><i data-lucide="pencil" class="w-4 h-4 text-white/60"></i></div>
      <p class="relative text-[11px] text-white/70 mt-4">Fatura de ${MESES[Number(p.mes.slice(5)) - 1]}</p>
      <div class="relative flex items-baseline gap-2">${p.conhecido || p.valor > 0.5 ? `<p class="text-2xl font-bold">${fmtBRL(p.valor)}</p>` : '<p class="text-lg font-bold">Em aberto</p>'}${ccStatusChip(p, true)}</div>
      ${!p.conhecido && !p.fechada && p.valor <= 0.5 ? `<p class="relative text-[10px] text-white/60">O banco informa o valor quando a fatura fechar</p>` : !p.conhecido && !p.fechada ? `<p class="relative text-[10px] text-white/60">Parcial, até agora</p>` : ''}
      <div class="relative grid grid-cols-2 gap-2 mt-3 text-[11px]">
        <div class="rounded-xl bg-black/20 p-2"><p class="text-white/60">Fecha ${temFech ? '' : '≈'}</p><p class="font-semibold">${fmtDc(p.fech)}</p></div>
        <div class="rounded-xl bg-black/20 p-2"><p class="text-white/60">Vence</p><p class="font-semibold">${fmtDc(p.venc)}${p.venc >= h ? ` <span class="text-white/60">· ${diasEntre(h, p.venc)}d</span>` : ''}</p></div>
      </div>
      <div class="relative mt-3"><div class="flex justify-between text-[10px] text-white/70"><span>Limite usado</span><span class="whitespace-nowrap">${fmtBRL0(usado)} de ${fmtBRL0(c.limite)}</span></div><div class="h-1.5 rounded-full bg-white/15 mt-1 overflow-hidden"><div class="h-full rounded-full ${pct > 85 ? 'bg-rose-400' : 'bg-white'}" style="width:${pct}%"></div></div></div>
      <p class="relative text-[10px] text-white/60 mt-2">${temFech ? `Melhor dia de compra: ${melhor}` : 'Toque para ver as faturas e informar o fechamento'}</p>
    </button>`;
  }).join('');

  // Meses
  $('cc-meses').innerHTML = D.meses.slice(0, 14).map(m => { const fut = m > ccMesPadrao(D); return `<button type="button" data-cc-mes="${m}" class="shrink-0 px-3.5 py-2 rounded-2xl text-xs font-semibold ${m === ccMes ? 'bg-violet-600 text-white' : 'bg-white dark:bg-ioscard border border-zinc-200 dark:border-iosborder'}">${fmtMes(m)}${fut ? ' <span class="opacity-60">parc.</span>' : ''}<span class="block text-[10px] font-normal opacity-70">${fmtBRL0(D.totalMes(m))}</span></button>`; }).join('');

  // Itens do mês escolhido
  const doMes = D.lanc.filter(l => l.mes === ccMes);
  const filtrados = doMes.filter(l => ccDono === 'Todos' || ccDonoDe(l) === ccDono);
  const total = D.totalMes(ccMes);
  const porDono = {}; doMes.forEach(l => { const d = ccDonoDe(l) || '_sd'; porDono[d] = (porDono[d] || 0) + l.valor; });
  const segs = [...cfg.donos.map((d, i) => [d, CC_CORES_DONO[i % 6]]), ...(porDono._sd ? [['_sd', '#52525b']] : [])];
  const ant = [1, 2, 3].map(n => D.totalMes(ccAddMes(ccMes, -n))).filter(v => v > 0);
  const media = ant.length ? ant.reduce((a, b) => a + b, 0) / ant.length : 0;
  const delta = media ? (total / media - 1) * 100 : null;
  $('cc-total').innerHTML = `
    <div class="flex items-end justify-between gap-2"><div><p class="sub">Total da fatura de ${fmtMes(ccMes)}</p><p class="text-3xl font-bold tracking-tight">${fmtBRL(total)}</p></div>
    ${delta !== null ? `<span class="chip ${delta > 5 ? 'bg-rose-500/15 text-rose-500' : delta < -5 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-zinc-500/15 text-zinc-500'}">${delta > 0 ? '+' : ''}${delta.toFixed(0)}% vs média de 3 meses</span>` : ''}</div>
    <div class="flex h-3 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">${segs.map(([d, cor]) => { const v = Math.max(0, porDono[d] || 0); const s = Object.values(porDono).reduce((a, x) => a + Math.max(0, x), 0) || 1; return v ? `<div style="width:${v / s * 100}%;background:${cor}"></div>` : ''; }).join('')}</div>
    <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs">${segs.map(([d, cor]) => `<span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style="background:${cor}"></span>${d === '_sd' ? 'Sem detalhe' : esc(d)} <strong>${fmtBRL0(porDono[d] || 0)}</strong></span>`).join('')}</div>`;

  $('cc-filtro-dono').innerHTML = ['Todos', ...cfg.donos].map(d => `<button type="button" data-cc-dono="${esc(d)}" class="shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-semibold ${d === ccDono ? 'bg-violet-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800'}">${esc(d)}</button>`).join('');

  // Categorias
  const porCat = {}; filtrados.forEach(l => { const k = ccCategoria(l); const x = porCat[k] || (porCat[k] = { v: 0, n: 0 }); x.v += l.valor; x.n++; });
  const comDados = [1, 2, 3].map(n => ccAddMes(ccMes, -n)).filter(m => D.meses.includes(m));
  const mediaCat = k => { const vs = comDados.map(m => D.lanc.filter(l => l.mes === m && ccCategoria(l) === k && (ccDono === 'Todos' || ccDonoDe(l) === ccDono)).reduce((a, l) => a + l.valor, 0)); return comDados.length ? vs.reduce((a, b) => a + b, 0) / comDados.length : 0; };
  const cats = Object.entries(porCat).filter(([, x]) => x.v > 0.01).sort((a, b) => b[1].v - a[1].v);
  const maxC = cats.length ? cats[0][1].v : 1;
  $('cc-categorias').innerHTML = cats.length ? cats.map(([k, x], i) => { const mc = mediaCat(k); const dlt = mc > 1 ? (x.v / mc - 1) * 100 : null; const cor = k === 'Sem detalhe' ? '#71717a' : CC_CORES[i % 8]; return `
    <button type="button" data-cc-cat="${esc(k)}" class="w-full text-left ${ccCat && ccCat !== k ? 'opacity-40' : ''}">
      <div class="flex items-center gap-2.5"><span class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background:${cor}22;color:${cor}"><i data-lucide="${CC_ICONE[k] || 'circle-dot'}" class="w-4 h-4"></i></span>
      <div class="flex-1 min-w-0"><div class="flex justify-between gap-2 text-xs"><span class="font-semibold truncate">${esc(k)} <span class="text-zinc-500 font-normal">· ${x.n}</span></span><span class="font-bold">${fmtBRL0(x.v)}</span></div>
      <div class="flex items-center gap-2 mt-1"><div class="flex-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden"><div class="h-full rounded-full" style="width:${x.v / maxC * 100}%;background:${cor}"></div></div>${dlt !== null && Math.abs(dlt) >= 10 ? `<span class="text-[10px] font-semibold ${dlt > 0 ? 'text-rose-500' : 'text-emerald-500'}">${dlt > 0 ? '▲' : '▼'}${Math.abs(dlt).toFixed(0)}%</span>` : ''}</div></div></div>
    </button>`; }).join('') : '<p class="sub text-center py-3">Nada nesta fatura.</p>';

  // Gráfico das faturas (12 meses, empilhado por cartão)
  const ult = [...D.meses].filter(m => m <= ccMesPadrao(D)).sort().slice(-12);
  const medias = ult.slice(0, -1).map(m => D.totalMes(m)).filter(v => v > 0);
  $('cc-media').textContent = medias.length ? `média ${fmtBRL0(medias.reduce((a, b) => a + b, 0) / medias.length)}/mês` : '';
  grafico('chart-faturas', { type: 'bar', data: { labels: ult.map(fmtMes), datasets: cartoes.cartoes.map((c, i) => ({ label: ccNome(c), data: ult.map(m => D.totalMes(m, c.id)), backgroundColor: i % 2 ? '#52525b' : '#8b5cf6', borderRadius: 4, stack: 's' })) },
    options: { responsive: true, maintainAspectRatio: false, onClick: (e, el) => { if (el.length) { ccMes = ult[el[0].index]; ccCat = null; renderCartoes(); lucide.createIcons(); } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtBRL0(c.raw)}` } } }, scales: { y: { stacked: true, beginAtZero: true, grid: { color: 'rgba(161,161,170,0.12)' }, ticks: { callback: v => state.privacyMode ? '' : fmtCurto(v / 1000) + ' mil' } }, x: { stacked: true, grid: { display: false } } } } });

  // Lista
  const lista = filtrados.filter(l => !ccCat || ccCategoria(l) === ccCat).sort((a, b) => b.d.localeCompare(a.d));
  $('cc-lista-info').textContent = (ccCat ? ccCat + ' · ' : '') + `${lista.length} ${lista.length === 1 ? 'item' : 'itens'}`;
  let dia = '';
  $('cc-lista').innerHTML = lista.length ? lista.map(l => {
    const cat = ccCategoria(l); const d = ccDonoDe(l); const iD = cfg.donos.indexOf(d); const c = ccCartao(l.c);
    const cab = l.d !== dia ? `<p class="text-[11px] font-semibold text-zinc-500 pt-3 pb-1">${fmtDs(l.d)}</p>` : ''; dia = l.d;
    return cab + `<button type="button" ${l.semDetalhe ? '' : `data-gasto="${esc(l.id)}"`} class="w-full flex items-center gap-3 py-2 text-left">
      <span class="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0"><i data-lucide="${CC_ICONE[cat] || 'circle-dot'}" class="w-4 h-4 text-zinc-500"></i></span>
      <span class="flex-1 min-w-0"><span class="block text-sm font-semibold truncate">${esc(l.loja || l.desc)}</span><span class="block text-[11px] text-zinc-500 truncate">${esc(cat)} · ${esc(ccNome(c))}${l.pt ? ` · ${l.p}/${l.pt}` : ''}${l.pend ? ' · pendente' : ''}</span></span>
      <span class="text-right shrink-0"><span class="block text-sm font-bold ${l.valor < 0 ? 'text-emerald-500' : ''}">${l.valor < 0 ? '−' : ''}${fmtBRL(Math.abs(l.valor))}</span>${l.semDetalhe ? `<span class="text-[10px] text-zinc-500">${esc(cfg.donos[0])} · só o total</span>` : `<span class="inline-block text-[10px] font-semibold px-1.5 rounded-md" style="background:${CC_CORES_DONO[iD % 6]}22;color:${CC_CORES_DONO[iD % 6]}">${esc(d)}</span>`}</span>
    </button>`;
  }).join('') : '<p class="sub text-center py-4">Nenhum lançamento.</p>';

  const semDet = cartoes.cartoes.filter(c => !(cartoes.lancamentos || []).some(l => l.c === c.id && !ccEhPagamento(l)));
  if (semDet.length) $('cc-lista').insertAdjacentHTML('beforeend', `<p class="text-[11px] text-zinc-500 mt-3 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900">${semDet.map(c => esc(ccNome(c))).join(' e ')}: o banco envia só o total das faturas pelo Open Finance, sem as compras. O total entra como gasto seu (${esc(cfg.donos[0])}), sem categoria.</p>`);
}

function abrirGasto(id) {
  const l = (cartoes.lancamentos || []).find(x => x.id === id); if (!l) return; ccGastoAberto = l;
  const cfg = ccCfg(); const dono = ccDonoDe(l); const cat = ccCategoria(l); const r = ccRegra(l);
  $('gs-titulo').textContent = l.loja || l.desc;
  $('gs-info').textContent = `${fmtD(l.d)} · ${fmtBRL(l.v)} · ${ccNome(ccCartao(l.c))}${l.pt ? ` · parcela ${l.p}/${l.pt}` : ''}`;
  $('gs-donos').innerHTML = cfg.donos.map((d, i) => `<button type="button" data-gs-dono="${esc(d)}" class="py-3 rounded-2xl text-sm font-bold border-2 ${d === dono ? 'text-white' : 'border-zinc-200 dark:border-iosborder'}" style="${d === dono ? `background:${CC_CORES_DONO[i % 6]};border-color:${CC_CORES_DONO[i % 6]}` : ''}">${esc(d)}</button>`).join('');
  $('gs-donos').dataset.sel = dono;
  $('gs-cat').innerHTML = CC_LISTA_CATS.map(c => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('');
  const k = ccChave(l); $('gs-regra').checked = !!r; $('gs-regra').disabled = !k;
  $('gs-regra-txt').textContent = k ? `Aplicar sempre a "${k}" (inclusive compras futuras)` : 'Sem nome de estabelecimento para criar regra';
  abrir('modal-gasto');
}
function salvarGasto() {
  const l = ccGastoAberto; if (!l) return; const cfg = ccCfg();
  const dono = $('gs-donos').dataset.sel; const cat = $('gs-cat').value; const k = ccChave(l);
  if ($('gs-regra').checked && k) {
    cfg.regras = cfg.regras.filter(r => r.chave !== k).concat({ chave: k, dono, cat });
    (cartoes.lancamentos || []).forEach(x => { if (ccChave(x).startsWith(k)) { delete cfg.tags[x.id]; delete cfg.cats[x.id]; } });
  } else { cfg.tags[l.id] = dono; cfg.cats[l.id] = cat; }
  saveState(); fechar('modal-gasto'); renderAll(); toast($('gs-regra').checked ? 'Regra criada para ' + k : 'Lançamento atualizado.');
}
function abrirCartao(id) { const c = ccCartao(id); if (!c) return; const cfg = ccCfg(); $('ct-id').value = id; $('ct-nome').value = ccNome(c); const D = ccDados(); const p = D ? ccFaturaAtual(c, D) : null;
  $('ct-faturas').innerHTML = D ? ccListaFaturas(c, D).map(x => `<button type="button" data-ct-mes="${x.mes}" class="w-full flex items-center justify-between gap-2 py-2.5 border-b border-zinc-100 dark:border-iosborder text-left ${x.mes === p.mes ? 'font-bold' : ''}"><span><span class="block text-sm">${fmtMes(x.mes)}${x.mes === p.mes ? ' · atual' : ''}</span><span class="block text-[11px] text-zinc-500 font-normal">fecha ${fmtDc(x.fech)} · vence ${fmtDc(x.venc)}</span></span><span class="text-right"><span class="block text-sm">${x.conhecido || x.valor > 0.5 ? fmtBRL(x.valor) : '—'}</span>${ccStatusChip(x, false)}</span></button>`).join('') : '';
  $('ct-fech').value = cfg.fechData && cfg.fechData[id] ? cfg.fechData[id] : (p ? ccFatura(c, D, ccAddMes(p.mes, -1)).fech : ''); abrir('modal-cartao'); }
function salvarCartao() { const cfg = ccCfg(); const id = $('ct-id').value; const n = $('ct-nome').value.trim(); const dt = $('ct-fech').value; const f = dt ? Number(dt.slice(8, 10)) : 0; cfg.fechData = cfg.fechData || {}; if (n) cfg.nomes[id] = n; if (f >= 1 && f <= 31) { cfg.fech[id] = f; cfg.fechData[id] = dt; } else { delete cfg.fech[id]; delete cfg.fechData[id]; } saveState(); fechar('modal-cartao'); renderAll(); }

// Resumo enxuto para a IA (capacidade de aporte), sem lançamentos individuais.
function resumoCartoesIA() {
  const D = cartoes && ccDados(); if (!D) return null;
  const mes = ccMesPadrao(D); const ult = [1, 2, 3].map(n => ccAddMes(mes, -n));
  const cats = {}; D.lanc.filter(l => ult.includes(l.mes)).forEach(l => { const k = ccCategoria(l); cats[k] = round2((cats[k] || 0) + l.valor / 3); });
  const donos = {}; D.lanc.filter(l => ult.includes(l.mes)).forEach(l => { const k = ccDonoDe(l) || 'sem detalhe'; donos[k] = round2((donos[k] || 0) + l.valor / 3); });
  return { faturaProxima: D.totalMes(mes), mesFaturaProxima: mes, mediaFaturas3m: round2(ult.reduce((a, m) => a + D.totalMes(m), 0) / 3), mediaMensalPorCategoria: cats, mediaMensalPorPessoa: donos,
    cartoes: cartoes.cartoes.map(c => { const p = ccFaturaAtual(c, D); return { nome: ccNome(c), vence: p.venc, valor: p.valor, paga: !!p.paga, limite: c.limite, disponivel: c.disponivel }; }) };
}
function renderCfgCartoes() {
  const cfg = ccCfg(); $('cfg-donos').value = cfg.donos.join(', ');
  $('cfg-regras').innerHTML = cfg.regras.length ? cfg.regras.map((r, i) => `<div class="flex items-center justify-between gap-2 text-xs p-2 rounded-xl bg-white dark:bg-ioscard"><span class="min-w-0 truncate"><strong>${esc(r.chave)}</strong> → ${esc(r.dono)} · ${esc(r.cat)}</span><button type="button" data-del-regra="${i}" class="text-rose-500 p-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button></div>`).join('') : '<p class="sub">Nenhuma ainda. Crie tocando num lançamento.</p>';
}
function renderInicioCartoes() {
  const el = $('inicio-cartoes'); const D = cartoes && ccDados(); if (!D) { el.innerHTML = ''; return; }
  const ps = cartoes.cartoes.map(c => ({ c, p: ccFaturaAtual(c, D) })).filter(x => x.p.valor > 0.5 && !x.p.paga).sort((a, b) => a.p.venc.localeCompare(b.p.venc));
  const total = ps.reduce((a, x) => a + x.p.valor, 0);
  el.innerHTML = `<button type="button" data-tab="cartoes" class="w-full card flex items-center gap-3 text-left">
    <span class="w-11 h-11 rounded-2xl bg-zinc-900 dark:bg-zinc-700 text-white flex items-center justify-center shrink-0"><i data-lucide="credit-card" class="w-5 h-5"></i></span>
    <span class="flex-1 min-w-0"><span class="block text-xs text-zinc-500">${ps.length ? 'Faturas a pagar' : 'Cartões'}${ps.some(x => x.p.vencida) ? ' <span class="chip bg-rose-500/15 text-rose-500">vencida</span>' : ''}</span><span class="block font-bold">${ps.length ? fmtBRL(total) : 'Nenhuma fatura em aberto'}</span>
    ${ps.length ? `<span class="block text-[11px] text-zinc-500 truncate">${ps.map(x => `${esc(ccNome(x.c))} ${x.p.vencida ? 'venceu' : 'vence'} ${fmtDc(x.p.venc)}`).join(' · ')}</span>` : ''}</span>
    <i data-lucide="chevron-right" class="w-5 h-5 text-zinc-400"></i></button>`;
}

// =====================================================================
// RENDER GERAL
// =====================================================================
const ABAS = ['inicio', 'ia', 'carteira', 'agenda', 'cartoes', 'metas'];
const TELAS = { inicio: s => { renderInicio(s); renderInicioCartoes(); renderEvolucao(s); }, ia: s => renderIA(s), carteira: s => renderCarteira(s), agenda: s => renderAgenda(s), cartoes: () => renderCartoes(), metas: s => renderMetas(s) };
function renderAll() {
  aplicarTema();
  if (autoConfirmar()) saveState();
  renderTabs(); renderHeader();
  try { TELAS[activeTab](resumo()); } catch (e) { console.error(activeTab, e); toast('Algo falhou ao montar esta tela. Puxe para atualizar.'); }
  lucide.createIcons();
}
function aplicarTema() {
  const escuro = state.theme === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : state.theme !== 'light';
  document.documentElement.classList.toggle('dark', escuro);
  document.querySelector('meta[name="theme-color"]').content = escuro ? '#09090b' : '#fafafa';
  document.querySelectorAll('[data-tema]').forEach(b => { b.className = 'py-2 rounded-xl font-semibold ' + (b.dataset.tema === state.theme ? 'bg-violet-600 text-white' : 'text-zinc-500'); });
}
// Cria o gráfico uma vez e depois só troca os dados (sem piscar nem vazar memória).
function grafico(id, cfg) {
  const el = $(id); const g = charts[id];
  if (g && g.canvas === el && g.config.type === cfg.type) { g.stop(); g.data = cfg.data; g.options = cfg.options; g.update('none'); return g; }
  if (g) g.destroy();
  return (charts[id] = new Chart(el, cfg));
}
function renderTabs() {
  ABAS.forEach(t => $('view-' + t).classList.toggle('hidden', t !== activeTab));
  const nav = activeTab === 'agenda' ? 'carteira' : activeTab;
  document.querySelectorAll('.tab-btn').forEach(b => { const on = b.dataset.tab === nav; b.classList.toggle('ativa', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
const CORES_CLASSE = { 'Ação': '#8b5cf6', 'FII/Fiagro': '#10b981', 'FI-Infra': '#0ea5e9', 'Renda Fixa': '#f59e0b' };
function avatar(a) { const c = CORES_CLASSE[a.classe] || '#71717a'; return `<span class="w-10 h-10 rounded-2xl flex items-center justify-center text-[11px] font-bold text-white shrink-0" style="background:${c}">${esc(String(a.ticker).replace(/^RF-/, '').slice(0, 4))}</span>`; }

// ---------------- INÍCIO ----------------
function alertas(s) {
  const out = []; const lim = num(state.aporte.limiteAtivo), limE = num(state.aporte.limiteExposicao);
  state.assets.forEach(a => { const p = s.peso(a.ticker); if (p > lim) out.push({ t: 'warn', i: 'alert-triangle', txt: `${a.ticker} ${p.toFixed(0)}%` }); });
  Object.entries(s.pesoExp).filter(([, p]) => p > limE).forEach(([k, p]) => out.push({ t: 'warn', i: 'layers', txt: `${k} ${p.toFixed(0)}%` }));
  if (s.pctRF < state.metas.rf - 5) out.push({ t: 'info', i: 'shield', txt: `RF ${s.pctRF.toFixed(0)}% de ${state.metas.rf}%` });
  const sn = state.sincronizacao;
  if (sn && sn.erro) out.push({ t: 'bad', i: 'unplug', txt: 'Open Finance com erro' });
  if (sn && sn.autorizacaoExpiraEm && diasEntre(hojeISO(), String(sn.autorizacaoExpiraEm).slice(0, 10)) < 30) out.push({ t: 'warn', i: 'key-round', txt: 'Renovar Open Finance' });
  return out;
}
function renderInicio(s) {
  const vazio = state.assets.length === 0;
  $('onboarding').innerHTML = vazio ? `
    <div class="card space-y-3 border-violet-500/40">
      <p class="text-base font-bold">Vamos começar</p>
      <button type="button" data-open="modal-config" class="btn-pri w-full"><i data-lucide="link" class="w-4 h-4"></i>Conectar GitHub</button>
      <label class="btn w-full cursor-pointer"><i data-lucide="upload" class="w-4 h-4"></i>Importar arquivo<input type="file" accept=".json,application/json" class="hidden" id="onb-import" /></label>
      <label class="btn w-full cursor-pointer"><i data-lucide="shield-check" class="w-4 h-4"></i>Restaurar cópia protegida<input type="file" accept=".json,application/json" class="hidden" data-cofre-arquivo /></label>
    </div>` : '';
  const av = [];
  if (!ghToken && !vazio) av.push(`<button type="button" data-open="modal-config" class="w-full flex items-center gap-2 p-3 rounded-2xl border ${badgeCor('info')} text-xs font-semibold"><i data-lucide="link" class="w-4 h-4"></i>Conecte o GitHub para sincronizar</button>`);
  if (sync.estado === 'erro' && av.length === 0) av.push(`<button type="button" data-open="modal-config" class="w-full flex items-center gap-2 p-3 rounded-2xl border ${badgeCor('bad')} text-xs font-semibold"><i data-lucide="cloud-off" class="w-4 h-4"></i>Falha na sincronização</button>`);
  if (ghToken && !vazio && !av.length && podeAvisar() && Notification.permission === 'default' && !lerLS('carteirapro_avisos_nao', ''))
    av.push(`<div class="card p-3 flex items-center gap-3"><span class="w-10 h-10 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0"><i data-lucide="bell" class="w-5 h-5"></i></span><span class="flex-1 text-sm font-semibold">Receber avisos?</span><button type="button" data-avisos-nao class="btn">Não</button><button type="button" data-avisos-sim class="btn-pri">Ligar</button></div>`);
  $('avisos-topo').innerHTML = av.join('');

  $('kpi-total').textContent = fmtBRL0(s.totalAtual);
  const pos = s.lucro >= 0; const b = $('kpi-resultado');
  b.className = `inline-flex mt-2 px-2.5 py-1 rounded-full text-[11px] font-semibold ${pos ? 'bg-emerald-500/25 text-emerald-200' : 'bg-rose-500/25 text-rose-200'}`;
  b.textContent = `${pos ? '▲' : '▼'} ${fmtBRL0(Math.abs(s.lucro))} (${fmtPct(s.varPct, true)})`;
  const vd = variacaoDia(s); const kd = $('kpi-dia'); kd.classList.toggle('hidden', !vd);
  if (vd) { kd.className = `inline-flex mt-2 px-2.5 py-1 rounded-full text-[11px] font-semibold ${vd.valor >= 0 ? 'bg-emerald-500/25 text-emerald-200' : 'bg-rose-500/25 text-rose-200'}`; kd.textContent = `${vd.quando} ${vd.valor >= 0 ? '+' : '−'}${fmtBRL0(Math.abs(vd.valor))} (${fmtPct(vd.pct, true)})`; }
  const meta = num(state.metaRenda) || 3000; const pct = Math.min(100, s.renda / meta * 100);
  $('anel-meta').setAttribute('stroke-dasharray', `${(pct * 0.974).toFixed(1)} 100`);
  $('anel-pct').textContent = pct.toFixed(0) + '%';
  $('kpi-renda').textContent = fmtBRL0(s.renda); $('kpi-meta').textContent = fmtBRL0(meta); $('kpi-yoc').textContent = fmtPct1(s.yoc);

  const prox = proximoAporteISO(); const falta = diasEntre(hojeISO(), prox);
  $('cta-ia-sub').textContent = `Aporte ${falta === 0 ? 'hoje' : falta === 1 ? 'amanhã' : 'em ' + falta + ' dias'} • ${fmtBRL0(state.aporte.valor)}`;

  const up = ultimoPlano();
  $('ultimo-plano').innerHTML = up && up.plano && (up.plano.compras || []).length ? `
    <button type="button" data-tab="ia" class="w-full text-left card p-4 space-y-2.5">
      <div class="flex items-center justify-between"><span class="text-xs font-semibold text-zinc-500">Último plano da IA • ${tempoRel(up.em)}</span><i data-lucide="chevron-right" class="w-4 h-4 text-zinc-400"></i></div>
      <div class="flex flex-wrap gap-1.5">${up.plano.compras.map(c => `<span class="chip bg-violet-500/15 text-violet-500 text-xs px-2.5 py-1">${esc(c.ticker)} ${fmtBRL0(c.valor)}</span>`).join('')}</div>
    </button>` : '';

  $('perfil-chip').textContent = (PROFILES[state.perfil] || PROFILES.moderado).label;
  const classes = [['Ações', s.pctAcoes, state.metas.acoes, '#8b5cf6'], ['FIIs/Infra', s.pctFiis, state.metas.fiis, '#10b981'], ['Renda fixa', s.pctRF, state.metas.rf, '#f59e0b']];
  $('barras-alocacao').innerHTML = classes.map(([n, at, mt, c]) => `
    <div class="text-xs">
      <div class="flex justify-between mb-1"><span class="font-semibold">${n}</span><span><strong>${at.toFixed(0)}%</strong> <span class="text-zinc-500">/ ${mt}%</span></span></div>
      <div class="relative h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800"><div class="absolute inset-y-0 left-0 rounded-full" style="width:${Math.min(100, at).toFixed(1)}%;background:${c}"></div><div class="absolute -top-1 -bottom-1 w-0.5 bg-zinc-900 dark:bg-white rounded" style="left:${mt}%"></div></div>
    </div>`).join('');
  const al = alertas(s);
  $('chips-alerta').innerHTML = al.map(x => `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeCor(x.t)}"><i data-lucide="${x.i}" class="w-3 h-3"></i>${esc(x.txt)}</span>`).join('');

  const ate = iso(addDias(hoje(), 45));
  const pg = eventos(hojeISO(), ate).filter(e => e.dataPgto && e.dataPgto >= hojeISO() && e.dataPgto <= ate).sort((a, b) => a.dataPgto.localeCompare(b.dataPgto));
  $('faixa-proventos').innerHTML = pg.length ? pg.map(e => { const d = parseISO(e.dataPgto); return `
    <div class="snap-start shrink-0 w-28 card p-3 text-center">
      <p class="text-[10px] uppercase text-zinc-500">${DIAS[d.getDay()]} ${MESES[d.getMonth()]}</p><p class="text-2xl font-bold leading-tight">${d.getDate()}</p>
      <p class="text-xs font-semibold mt-1">${esc(e.ticker)}</p><p class="text-sm font-bold text-emerald-500">${fmtBRL0(e.valor)}</p>
    </div>`; }).join('') : '<p class="sub px-1">Nada nos próximos 45 dias.</p>';

  const tks = state.assets.filter(a => a.classe !== 'Renda Fixa' && (s.met[a.ticker] || {}).qtd > 0).map(a => a.ticker);
  const ns = itensNoticias(tks, 5);
  $('resumo-noticias').innerHTML = ns.length ? ns.map(noticiaHTML).join('') : `<p class="sub px-1">${mercado ? 'Sem notícias recentes.' : 'Chegam com a próxima coleta.'}</p>`;
}

const diaPregao = em => { const t = Date.parse(em); const d = Number.isNaN(t) ? '' : iso(new Date(t)); return d === hojeISO() ? 'Hoje' : d ? fmtDc(d) : 'no dia'; };
// Quanto a carteira andou no último pregão (renda fixa fica de fora).
function variacaoDia(s) {
  let agora = 0, antes = 0, ult = '';
  state.assets.forEach(a => {
    const v = (s.met[a.ticker] || {}).valorAtual; if (a.classe === 'Renda Fixa' || !v || a.variacaoDia == null) return;
    agora += v; antes += v / (1 + a.variacaoDia / 100);
    if (String(a.cotacaoEm || '') > ult) ult = String(a.cotacaoEm);
  });
  return antes ? { valor: agora - antes, pct: (agora / antes - 1) * 100, quando: diaPregao(ult) } : null;
}
function renderEvolucao(s) {
  const dias = ((historico && historico.dias) || []).filter(x => x && x.d && num(x.total) > 0); const h = hojeISO();
  const pts = dias.filter(x => x.d < h).concat(s.totalAtual > 0 ? { d: h, total: s.totalAtual, aplicado: s.totalCusto } : []).slice(-400);
  const ok = pts.length > 2; $('card-evolucao').classList.toggle('hidden', !ok); if (!ok) return;
  document.querySelectorAll('[data-evo]').forEach(b => b.classList.toggle('seg-on', b.dataset.evo === evoModo));
  $('evolucao-info').textContent = `desde ${fmtDc(pts[0].d)}`; $('evolucao-placar').innerHTML = '';
  if (evoModo === 'pct') return renderComparacao(pts);
  const linha = { borderWidth: 2, pointRadius: 0, pointHitRadius: 12, tension: .3 };
  grafico('chart-evolucao', { type: 'line', data: { labels: pts.map(x => fmtDc(x.d)), datasets: [
    { ...linha, label: 'Patrimônio', data: pts.map(x => x.total), borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.15)', fill: true, pointRadius: pts.map((_, i) => i === pts.length - 1 ? 4 : 0), pointBackgroundColor: '#8b5cf6' },
    { ...linha, label: 'Aplicado', data: pts.map(x => num(x.aplicado) || null), borderColor: '#a1a1aa', borderDash: [4, 4], borderWidth: 1.5, stepped: true }
  ] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtBRL0(c.raw)}` } } }, scales: { y: { grace: '8%', grid: { color: 'rgba(161,161,170,0.12)' }, ticks: { maxTicksLimit: 5, callback: v => state.privacyMode ? '' : (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 6, maxRotation: 0 } } } } });
}

function renderComparacao(pts) {
  const r = rentabilidade(pts, mercado && mercado.indices);
  const series = [['Carteira', r.carteira, '#8b5cf6'], ['CDI', r.cdi, '#10b981'], ['Ibovespa', r.ibov, '#f59e0b']].filter(x => x[1]);
  const fim = x => x[1][x[1].length - 1]; const melhor = Math.max(...series.map(fim));
  $('evolucao-placar').innerHTML = series.map(x => `<div class="tile p-2.5 text-center"><p class="text-[10px] text-zinc-500 inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:${x[2]}"></span>${x[0]}${fim(x) === melhor ? '<i data-lucide="trophy" class="w-3 h-3 text-amber-500"></i>' : ''}</p><p class="text-base font-bold ${fim(x) >= 0 ? 'text-emerald-500' : 'text-rose-500'}">${fmtPct(fim(x), true)}</p></div>`).join('');
  grafico('chart-evolucao', { type: 'line', data: { labels: pts.map(x => fmtDc(x.d)), datasets: series.map(([n, d, c], i) => ({ label: n, data: d, borderColor: c, backgroundColor: c, borderWidth: i ? 1.75 : 2.75, pointRadius: 0, pointHitRadius: 12, tension: .3, fill: false })) },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtPct(c.raw, true)}` } } }, scales: { y: { grace: '8%', grid: { color: c => c.tick.value === 0 ? 'rgba(161,161,170,0.5)' : 'rgba(161,161,170,0.12)' }, ticks: { maxTicksLimit: 5, callback: v => fmtCurto(v) + '%' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 6, maxRotation: 0 } } } } });
}

// Um cartão por tipo em cada dia, com todos os ativos juntos.
function itensTimelineHTML(itens) {
  const tipos = { com: ['Data-Com', 'bg-amber-500/15 text-amber-600 dark:text-amber-400', ''], pgto: ['Pagamento', 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400', 'text-emerald-500'] };
  return (itens.some(i => i.tipo === 'aporte') ? `<div class="flex items-center justify-between gap-2 p-3 rounded-2xl bg-violet-500/10 border border-violet-500/25 text-xs"><span class="chip bg-violet-600 text-white">Aporte</span><strong class="text-violet-500">${fmtBRL0(state.aporte.valor)}</strong></div>` : '')
    + ['com', 'pgto'].map(tp => {
      const es = itens.filter(i => i.tipo === tp).map(i => i.e); if (!es.length) return '';
      const [nome, cor, corValor] = tipos[tp]; const est = es.every(e => e.fonte === 'regra');
      return `<div class="p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-xs space-y-1.5">
        <div class="flex items-center justify-between gap-2"><span class="chip ${cor}">${nome}${est ? ' · estimado' : ''}</span>${es.length > 1 ? `<strong class="${corValor}">${fmtBRL(es.reduce((a, e) => a + e.valor, 0))}</strong>` : ''}</div>
        ${es.map(e => `<button type="button" data-noticias="${esc(e.ticker)}" class="w-full flex justify-between gap-2 text-left"><span><strong>${esc(e.ticker)}</strong>${e.fonte === 'regra' && !est ? ' <span class="text-zinc-500">estimado</span>' : ehJCP(e.label) ? ' <span class="text-zinc-500">JCP líquido</span>' : ''}</span><span class="${es.length > 1 ? 'text-zinc-500' : 'font-bold ' + corValor}">${fmtBRL(e.valor)}</span></button>`).join('')}
      </div>`;
    }).join('');
}

// ---------------- CARTEIRA ----------------
function renderCarteira(s) {
  const com = state.assets.filter(a => s.met[a.ticker].valorAtual > 0);
  $('carteira-count').textContent = `${com.length} ativos • ${fmtBRL0(s.totalAtual)}`;
  $('filtros').innerHTML = ['Todos', ...CLASSES].map(f => `<button type="button" data-filtro="${f}" class="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 ${f === filtroClasse ? 'bg-violet-600 text-white' : 'bg-zinc-200/80 dark:bg-ioscard text-zinc-600 dark:text-zinc-300'}">${f === 'Ação' ? 'Ações' : f === 'FII/Fiagro' ? 'FIIs' : f}</button>`).join('');
  const lista = state.assets.filter(a => (filtroClasse === 'Todos' || a.classe === filtroClasse) && (s.met[a.ticker].valorAtual > 0 || s.met[a.ticker].qtd > 0)).sort((a, b) => s.met[b.ticker].valorAtual - s.met[a.ticker].valorAtual);
  const maxPeso = Math.max(1, ...lista.map(a => s.peso(a.ticker)));
  $('lista-ativos').innerHTML = lista.length ? lista.map(a => {
    const m = s.met[a.ticker]; const p = s.peso(a.ticker); const rf = a.classe === 'Renda Fixa';
    const varDia = a.variacaoDia != null && !rf ? `<span class="${a.variacaoDia >= 0 ? 'text-emerald-500' : 'text-rose-500'}">${fmtPct(a.variacaoDia, true)} ${diaPregao(a.cotacaoEm).toLowerCase()}</span>` : '';
    return `<button type="button" data-noticias="${esc(a.ticker)}" class="w-full text-left card p-3.5 flex items-center gap-3">
      ${avatar(a)}
      <span class="flex-1 min-w-0">
        <span class="flex items-center justify-between gap-2"><span class="font-bold">${esc(a.ticker.replace(/^RF-/, ''))}</span><span class="font-bold">${fmtBRL0(m.valorAtual)}</span></span>
        <span class="flex items-center justify-between gap-2 text-[11px] text-zinc-500 mt-0.5"><span class="truncate">${rf ? esc(a.nome) : `${fmtQtd(m.qtd)} un • PM ${fmtBRL(m.pm)}`}</span><span class="shrink-0 font-semibold ${m.varPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}">${fmtPct(m.varPct, true)}</span></span>
        <span class="flex items-center gap-2 mt-1.5"><span class="flex-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800"><span class="block h-full rounded-full" style="width:${(p / maxPeso * 100).toFixed(0)}%;background:${p > state.aporte.limiteAtivo ? '#f43f5e' : CORES_CLASSE[a.classe]}"></span></span><span class="text-[10px] text-zinc-500 w-9 text-right">${fmtPct1(p)}</span></span>
        <span class="flex justify-between text-[10px] text-zinc-500 mt-1"><span>${varDia}</span><span class="text-emerald-500 font-semibold">${fmtBRL(m.rendaMensal)}/mês</span></span>
      </span>
    </button>`;
  }).join('') : '<p class="sub text-center py-8">Nenhum ativo neste filtro.</p>';
  renderIdeal(s);
  const tr = [...tradesOrdenados()].reverse();
  $('lista-trades').innerHTML = tr.length ? tr.map(t => `
    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl tile text-xs">
      <div class="min-w-0"><span class="chip ${t.tipo === 'V' ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'}">${t.tipo === 'V' ? 'V' : 'C'}</span> <strong>${esc(t.ticker)}</strong> <span class="text-zinc-500">${t.inicial ? 'inicial' : fmtD(t.data)}</span></div>
      <div class="flex items-center gap-2 shrink-0"><span>${fmtQtd(t.qtd)} × ${fmtPreco(t.preco)}</span><button type="button" data-del-trade="${esc(t.id)}" class="text-rose-500 p-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button></div>
    </div>`).join('') : '<p class="sub text-center py-4">Nenhuma.</p>';
  renderRadar(s);
}
function renderRadar(s) {
  $('radar-lista').innerHTML = state.radar.map(r => { const rf = r.classe === 'Renda Fixa'; return `
    <div class="flex items-center gap-3 p-3 rounded-2xl tile">
      ${avatar(r)}
      <div class="flex-1 min-w-0"><div class="flex justify-between gap-2"><strong>${esc(r.ticker.replace(/^TESOURO-/, 'Tesouro '))}</strong><span class="font-bold">${rf ? esc(rotuloRF(r.rf)) : fmtPreco(r.cotacao)}</span></div>
      <p class="text-[11px] text-zinc-500 truncate">${rf ? '' : `DY ${fmtPct1(r.dy12m)}${r.pvp ? ' • P/VP ' + fmtN2(r.pvp) : ''} • `}${esc(r.nota || r.exposicao)}</p></div>
      <div class="flex flex-col gap-1">${rf ? '' : `<button type="button" data-noticias="${esc(r.ticker)}" class="text-violet-500 p-1"><i data-lucide="info" class="w-4 h-4"></i></button>`}<button type="button" data-radar-edit="${esc(r.ticker)}" class="text-zinc-500 p-1"><i data-lucide="pencil" class="w-4 h-4"></i></button></div>
    </div>`; }).join('');
}
function rotuloRF(rf) { const r = rf || {}; const t = num(r.taxa).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); return r.indexador === 'CDI' ? `${t}% do CDI` : r.indexador === 'IPCA' ? `IPCA + ${t}%` : r.indexador === 'PRE' ? `Pré ${t}%` : `Selic + ${t}%`; }

// ---------------- AGENDA ----------------
function renderAgenda(s) {
  const ate30 = iso(addDias(hoje(), 30));
  $('ag-kpi-30').textContent = fmtBRL0(eventos(hojeISO(), ate30).filter(e => e.dataPgto && e.dataPgto >= hojeISO() && e.dataPgto <= ate30).reduce((a, e) => a + e.valor, 0));
  const ano = String(hoje().getFullYear());
  $('ag-kpi-rec').textContent = fmtBRL0(state.proventos.filter(p => p.status === 'recebido' && (p.dataPgto || p.mes || '').startsWith(ano)).reduce((a, p) => a + num(p.valor), 0));
  const pend = pendentesConfirmar().filter(e => e.fonte === 'regra');
  $('ag-pendentes').innerHTML = pend.length ? `<div class="card p-4 space-y-2"><p class="text-xs font-semibold">Sem confirmação oficial</p>${pend.map(e => `<div class="flex items-center justify-between text-xs"><span><strong>${esc(e.ticker)}</strong> ${fmtDc(e.dataPgto)}</span><button type="button" class="btn-ok px-3 py-1.5" data-confirmar="${esc(e.ticker)}|${e.dataPgto}|${e.valor.toFixed(2)}">Recebi ${fmtBRL(e.valor)}</button></div>`).join('')}</div>` : '';
  const itens = linhaDoTempo(agendaDias);
  $('btn-agenda-mais').classList.toggle('hidden', agendaDias > 30);
  const porDia = {}; itens.forEach(i => (porDia[i.data] = porDia[i.data] || []).push(i));
  $('ag-timeline').innerHTML = Object.keys(porDia).length ? Object.entries(porDia).map(([d, li]) => `<div class="flex gap-3"><div class="w-11 shrink-0 text-center pt-1.5"><p class="text-[10px] uppercase text-zinc-500">${DIAS[parseISO(d).getDay()]}</p><p class="text-lg font-bold leading-none">${parseISO(d).getDate()}</p><p class="text-[10px] text-zinc-500">${MESES[parseISO(d).getMonth()]}</p></div><div class="flex-1 space-y-1.5 min-w-0">${itensTimelineHTML(li)}</div></div>`).join('') : '<p class="sub">Sem eventos.</p>';
  const porMes = {}; state.proventos.filter(p => p.status === 'recebido').forEach(p => { const k = p.mes || ym(p.dataPgto); if (k) porMes[k] = (porMes[k] || 0) + num(p.valor); });
  const meses = Object.keys(porMes).sort().slice(-12);
  grafico('chart-dividendos', { type: 'bar', data: { labels: meses.length ? meses.map(fmtMes) : ['—'], datasets: [{ data: meses.length ? meses.map(m => porMes[m]) : [0], backgroundColor: '#10b981', borderRadius: 8 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + fmtBRL(c.raw) } } }, scales: { y: { beginAtZero: true, grid: { color: 'rgba(161,161,170,0.12)' }, ticks: { callback: v => state.privacyMode ? '' : 'R$ ' + v } }, x: { grid: { display: false } } } } });
  const hist = state.proventos.filter(p => p.status === 'recebido').sort((a, b) => (b.dataPgto || b.mes || '').localeCompare(a.dataPgto || a.mes || ''));
  $('historico-prov').innerHTML = hist.length ? hist.map(p => `<div class="flex items-center justify-between p-2.5 rounded-xl tile text-xs"><span><strong>${esc(p.ticker)}</strong> <span class="text-zinc-500">${p.dataPgto ? fmtD(p.dataPgto) : fmtMes(p.mes)}${p.auto ? ' • auto' : ''}</span></span><span class="flex items-center gap-2"><strong class="text-emerald-500">${fmtBRL(p.valor)}</strong><button type="button" data-del-prov="${esc(p.id)}" class="text-rose-500 p-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button></span></div>`).join('') : '<p class="sub">Nada ainda.</p>';
}

// ---------------- METAS ----------------
// Mexer numa classe reparte o resto entre as outras duas, em passos de 5%, somando sempre 100%.
function dividirMetas(metas, k, v) {
  const [a, b] = ['acoes', 'fiis', 'rf'].filter(x => x !== k); const resto = 100 - v; const soma = metas[a] + metas[b];
  const na = Math.min(resto, Math.round((soma ? resto * metas[a] / soma : resto / 2) / 5) * 5);
  return { ...metas, [k]: v, [a]: na, [b]: resto - na };
}
function renderMetas(s) {
  const mr = $('meta-renda'); if (document.activeElement !== mr) mr.value = num(state.metaRenda) || 3000;
  $('lbl-meta-renda').textContent = fmtBRL0(num(state.metaRenda) || 3000) + '/mês';
  const sa = $('sim-aporte'); if (!sa.dataset.mexido) sa.value = Math.min(15000, Math.max(200, num(state.aporte.valor)));
  ['acoes', 'fiis', 'rf'].forEach(k => { $('range-meta-' + k).value = state.metas[k]; $('lbl-meta-' + k).textContent = state.metas[k] + '%'; });
  const soma = state.metas.acoes + state.metas.fiis + state.metas.rf;
  $('meta-soma').textContent = `${soma}%`; $('meta-soma').className = 'text-xs font-bold ' + (soma === 100 ? 'text-emerald-500' : 'text-amber-500');
  document.querySelectorAll('.perfil-btn').forEach(b => { b.className = 'perfil-btn py-2 rounded-2xl text-xs font-semibold ' + (b.dataset.perfil === state.perfil ? 'bg-violet-600 text-white' : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'); });
  document.querySelectorAll('#view-metas input[type=range]').forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
  const p = { inicial: s.totalAtual, aporte: num(sa.value), anos: 25, taxa: num($('sim-taxa').value), meta: num(state.metaRenda) || 3000, cresc: num($('sim-cresc').value), ipca: Math.min(10, Math.max(2, num(state.macro.ipca) || 4.5)), real: $('sim-real').checked, dy: Math.max(3, Math.min(15, s.dy || 10)) };
  $('lbl-sim-aporte').textContent = fmtBRL0(p.aporte) + '/mês'; $('lbl-sim-taxa').textContent = fmtPct1(p.taxa) + ' a.a.'; $('lbl-sim-cresc').textContent = fmtPct1(p.cresc);
  const cen = [['Pessimista', simular({ ...p, taxa: p.taxa - 2.5 }), 'text-rose-500'], ['Base', simular(p), 'text-violet-500'], ['Otimista', simular({ ...p, taxa: p.taxa + 2.5 }), 'text-emerald-500']];
  const quando = r => r.mesMeta === null ? '25a+' : r.mesMeta === 0 ? 'já!' : `${Math.floor(r.mesMeta / 12)}a ${r.mesMeta % 12}m`;
  $('meta-resultado').innerHTML = cen.map(([n, r, c]) => `<div class="card p-3 text-center"><p class="text-[10px] text-zinc-500">${n}</p><p class="text-xl font-bold ${c}">${quando(r)}</p><p class="text-[10px] text-zinc-500">até a meta</p></div>`).join('');
  const base = cen[1][1];
  grafico('chart-proj-renda', { type: 'bar', data: { labels: base.lab, datasets: [{ data: base.ren, backgroundColor: base.ren.map(v => v >= p.meta ? '#10b981' : '#8b5cf6'), borderRadius: 4 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + fmtBRL0(c.raw) + '/mês' } } }, scales: { y: { beginAtZero: true, grid: { color: 'rgba(161,161,170,0.12)' }, ticks: { callback: v => state.privacyMode ? '' : fmtCurto(v / 1000) + ' mil' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 9 } } } } });
  grafico('chart-proj-pat', { type: 'line', data: { labels: base.lab, datasets: [
    { label: 'Otimista', data: cen[2][1].pat, borderColor: '#10b981', borderDash: [4, 4], pointRadius: 0, tension: .3 },
    { label: 'Base', data: base.pat, borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.18)', fill: true, pointRadius: 0, tension: .3 },
    { label: 'Pessimista', data: cen[0][1].pat, borderColor: '#f43f5e', borderDash: [4, 4], pointRadius: 0, tension: .3 },
    { label: 'Do bolso', data: base.apo, borderColor: '#71717a', borderDash: [2, 4], pointRadius: 0 }
  ] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtBRL0(c.raw)}` } } }, scales: { y: { beginAtZero: true, grid: { color: 'rgba(161,161,170,0.12)' }, ticks: { callback: v => state.privacyMode ? '' : (v >= 1e6 ? fmtCurto(v / 1e6) + ' mi' : fmtCurto(v / 1e3) + ' mil') } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 9 } } } } });
  const fundos = state.assets.filter(a => isFundo(a.classe) && num(a.ultimoDiv) > 0 && s.met[a.ticker].qtd > 0 && num(a.cotacao) > 0);
  $('magic').innerHTML = fundos.length ? fundos.map(f => { const mg = Math.ceil(f.cotacao / f.ultimoDiv); const q = s.met[f.ticker].qtd; const falta = Math.max(0, mg - q); return `
    <div class="text-xs"><div class="flex justify-between mb-1"><strong>${esc(f.ticker)}</strong><span class="${falta ? 'text-zinc-500' : 'text-emerald-500 font-semibold'}">${falta ? `faltam ${fmtQtd(falta)} cotas` : 'ativa'}</span></div>
    <div class="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800"><div class="h-full rounded-full ${falta ? 'bg-violet-500' : 'bg-emerald-500'}" style="width:${Math.min(100, q / mg * 100).toFixed(1)}%"></div></div></div>`; }).join('') : '<p class="sub">Sem fundos com provento.</p>';
}

function tempoRel(ms) { if (!ms) return 'nunca'; const m = Math.round((Date.now() - ms) / 60000); if (m < 1) return 'agora'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); if (h < 24) return `há ${h} h`; return `há ${Math.round(h / 24)} d`; }
function renderHeader() {
  const p = [mercado && mercado.geradoEm ? 'Mercado ' + tempoRel(Date.parse(mercado.geradoEm)) : 'Sem dados de mercado'];
  p.push(!ghToken ? 'só neste aparelho' : sync.estado === 'ok' ? 'sincronizado' : sync.estado === 'offline' ? 'sem internet' : sync.estado === 'erro' ? 'erro de sincronização' : 'sincronizando');
  $('header-status').textContent = p.join(' • ');
  const pv = $('btn-toggle-privacy'); const rot = state.privacyMode ? 'Mostrar valores' : 'Ocultar valores';
  if (pv.title !== rot || !pv.firstElementChild) { pv.title = rot; pv.setAttribute('aria-label', rot); pv.innerHTML = `<i data-lucide="${state.privacyMode ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`; lucide.createIcons(); }
}
function badgeCor(tipo) { return tipo === 'warn' ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300' : tipo === 'bad' ? 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300' : tipo === 'good' ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300' : 'bg-sky-500/10 border-sky-500/25 text-sky-700 dark:text-sky-300'; }
function infoAtivo(t) { return state.assets.find(a => a.ticker === t) || state.radar.find(r => r.ticker === t); }
function candidatos(chave, s) {
  const classes = chave === 'acoes' ? ['Ação'] : chave === 'fiis' ? ['FII/Fiagro', 'FI-Infra'] : ['Renda Fixa'];
  const lim = num(state.aporte.limiteAtivo), limE = num(state.aporte.limiteExposicao);
  const ok = [], bloq = [];
  const ideal = Object.keys(state.metasAtivos || {}).length ? Object.fromEntries(carteiraIdeal(s).filter(x => x.ticker).map(x => [x.ticker, x.meta])) : {};
  state.assets.filter(a => classes.includes(a.classe)).forEach(a => {
    const m = s.met[a.ticker]; const peso = s.peso(a.ticker); const pe = s.pesoExp[a.exposicao] || 0;
    if (peso >= lim) return bloq.push(`${a.ticker} (${fmtPct1(peso)} da carteira)`);
    if (ideal[a.ticker] != null && peso >= ideal[a.ticker]) return bloq.push(`${a.ticker} (já na meta de ${fmtPct1(ideal[a.ticker])})`);
    if (pe >= limE) return bloq.push(`${a.ticker} (${a.exposicao} já em ${fmtPct1(pe)})`);
    if (a.classe !== 'Renda Fixa' && !(num(a.cotacao) > 0)) return;
    const desc = a.classe !== 'Renda Fixa' && m.pm > 0 ? (m.pm - a.cotacao) / m.pm * 100 : 0;
    const score = a.classe === 'Renda Fixa' ? taxaRFAnual(a.rf) * 100 + 2 : desc * 1.5 + num(a.dy12m) + (a.pvp ? (1 - a.pvp) * 30 : 0) - peso * 0.3;
    ok.push({ a, origem: 'carteira', score, desc, peso, pe });
  });
  state.radar.filter(r => classes.includes(r.classe) && !state.assets.some(a => a.ticker === r.ticker)).forEach(r => {
    const pe = s.pesoExp[r.exposicao] || 0;
    if (pe >= limE) return bloq.push(`${r.ticker} (${r.exposicao} já em ${fmtPct1(pe)})`);
    if (r.classe !== 'Renda Fixa' && !(num(r.cotacao) > 0)) return;
    const score = r.classe === 'Renda Fixa' ? taxaRFAnual(r.rf) * 100 + (r.rf && r.rf.indexador === 'SELIC' ? 1 : 0) : num(r.dy12m) + (r.pvp ? (1 - r.pvp) * 30 : 0) + (pe < 10 ? 6 : 0);
    ok.push({ a: r, origem: 'radar', score, desc: 0, peso: 0, pe });
  });
  ok.sort((x, y) => y.score - x.score);
  return { ok, bloq };
}
function montarRec(c, valor, s, chave) {
  const a = c.a; const rf = a.classe === 'Renda Fixa';
  const preco = rf ? 1 : num(a.cotacao);
  const cotas = rf ? round2(valor) : Math.floor(valor / preco);
  if (cotas < (rf ? 50 : 1)) return null;
  const total = rf ? cotas : cotas * preco;
  const m = s.met[a.ticker];
  let novoPM = null, motivo = '', renda = 0;
  if (rf) {
    const tx = taxaRFAnual(a.rf) * 100; renda = total * tx / 100 / 12;
    motivo = `Renda fixa em ${fmtPct1(s.pctRF)} contra meta de ${state.metas.rf}%. ${rotuloRF(a.rf)} rende cerca de ${fmtPct1(tx)} a.a. bruto. ${a.nota || ''}`;
  } else {
    renda = isFundo(a.classe) && num(a.ultimoDiv) > 0 ? cotas * num(a.ultimoDiv) : total * num(a.dy12m) / 100 / 12;
    if (c.origem === 'carteira' && m && m.qtd > 0) {
      novoPM = (m.custoTotal + total) / (m.qtd + cotas);
      motivo = c.desc > 1
        ? `Cotação ${fmtPreco(preco)} está ${fmtPct1(c.desc)} abaixo do seu PM (${fmtBRL(m.pm)}). Comprando ${cotas}, o PM cai para ${fmtBRL(novoPM)}.`
        : `Peso atual ${fmtPct1(c.peso)}, dentro do limite de ${state.aporte.limiteAtivo}%. DY ${fmtPct(a.dy12m)}${a.pvp ? `, P/VP ${fmtN2(a.pvp)}` : ''}.`;
    } else {
      motivo = `${a.nota || ''} Hoje você tem ${fmtPct1(c.pe)} em ${a.exposicao}. DY ref. ${fmtPct(a.dy12m)}${a.pvp ? `, P/VP ${fmtN2(a.pvp)}` : ''}.`;
    }
  }
  return { ticker: a.ticker, nome: a.nome, classe: a.classe, origem: c.origem, cotas, preco, total, novoPM, renda, motivo, chave };
}
function planoAporte(s, valor) {
  const tot = s.totalAtual + valor;
  const atual = { acoes: s.porClasse['Ação'], fiis: s.porClasse['FII/Fiagro'] + s.porClasse['FI-Infra'], rf: s.porClasse['Renda Fixa'] };
  const def = {}; let soma = 0;
  ['acoes', 'fiis', 'rf'].forEach(k => { def[k] = Math.max(0, state.metas[k] / 100 * tot - atual[k]); soma += def[k]; });
  const alloc = {};
  ['acoes', 'fiis', 'rf'].forEach(k => alloc[k] = soma > 0 ? valor * def[k] / soma : valor * state.metas[k] / 100);
  const recs = []; const bloqueados = [];
  ['rf', 'fiis', 'acoes'].forEach(k => {
    if (alloc[k] < 50) return;
    const { ok, bloq } = candidatos(k, s); bloqueados.push(...bloq);
    if (!ok.length) return;
    const escolhidos = [];
    if (k !== 'rf' && alloc[k] >= 600 && ok.length > 1) {
      const first = ok[0]; escolhidos.push([first, alloc[k] * 0.55]);
      const seg = ok.find(c => c !== first && c.a.exposicao !== first.a.exposicao) || ok[1];
      escolhidos.push([seg, alloc[k] * 0.45]);
    } else escolhidos.push([ok[0], alloc[k]]);
    escolhidos.forEach(([c, v]) => {
      let r = montarRec(c, v, s, k);
      if (!r) { const alt = ok.find(x => x !== c && num(x.a.cotacao) > 0 && num(x.a.cotacao) <= v); if (alt) r = montarRec(alt, v, s, k); }
      if (r && !recs.some(x => x.ticker === r.ticker)) recs.push(r);
    });
  });
  const usado = recs.reduce((a, r) => a + r.total, 0);
  return { alloc, recs, sobra: Math.max(0, valor - usado), bloqueados: [...new Set(bloqueados)] };
}
function simular({ inicial, aporte, anos, taxa, dy, cresc, ipca, real, meta }) {
  // A renda reinvestida faz parte da rentabilidade total: ela nunca rende além de "taxa".
  const tm = Math.pow(1 + taxa / 100, 1 / 12) - 1, td = Math.min(dy / 100 / 12, tm), infl = Math.pow(1 + ipca / 100, 1 / 12);
  let saldo = inicial, aportado = inicial, ap = aporte, mesMeta = null, defl = 1;
  const pat = [inicial], apo = [inicial], ren = [inicial * td], lab = ['Hoje'];
  if (inicial * td >= meta) mesMeta = 0;
  for (let m = 1; m <= anos * 12; m++) {
    saldo = saldo * (1 + tm) + ap; aportado += ap;
    defl = real ? Math.pow(infl, m) : 1;
    if (mesMeta === null && saldo * td / defl >= meta) mesMeta = m;
    if (m % 12 === 0) { lab.push(`${m / 12}a`); pat.push(Math.round(saldo / defl)); apo.push(Math.round(aportado / defl)); ren.push(Math.round(saldo * td / defl)); ap = ap * (1 + cresc / 100); }
  }
  return { lab, pat, apo, ren, mesMeta, saldo: saldo / defl, aportado: aportado / defl, renda: saldo * td / defl };
}

// =====================================================================
// ASSISTENTE DE IA (Gemini) — contexto completo do app, plano, ações e memória
// =====================================================================
const IA = { modeloPadrao: 'gemini-4-neon' };
const lerLS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const gravarLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* cheio */ } };
let iaKey = lerLS('carteirapro_gemini', '');
let iaModelo = lerLS('carteirapro_gemini_modelo', IA.modeloPadrao);
let iaWeb = lerLS('carteirapro_gemini_web', '1') === '1';
let chat = []; try { chat = JSON.parse(lerLS('carteirapro_chat', '[]')) || []; } catch (e) { chat = []; }
let iaOcupada = false;
function salvarChat() { gravarLS('carteirapro_chat', JSON.stringify(chat.slice(-40))); agendarCofre(); }
function ultimoPlano() { return (state.planosIA || []).slice(-1)[0] || null; }

function historicoAportes() {
  const porMes = {};
  state.trades.filter(t => !t.inicial && t.data >= iso(addDias(hoje(), -400))).forEach(t => {
    const k = ym(t.data); const m = porMes[k] || (porMes[k] = { mes: k, compras: {}, vendas: {}, total: 0 });
    const v = num(t.qtd) * num(t.preco); const alvo = t.tipo === 'V' ? m.vendas : m.compras;
    alvo[t.ticker] = round2((alvo[t.ticker] || 0) + v); if (t.tipo !== 'V') m.total = round2(m.total + v);
  });
  return Object.values(porMes).sort((a, b) => a.mes.localeCompare(b.mes));
}
function planosAnteriores() {
  return (state.planosIA || []).slice(-4).map(p => {
    const depois = state.trades.filter(t => !t.inicial && t.tipo !== 'V' && t.data >= iso(new Date(p.em)).slice(0, 10));
    return { em: iso(new Date(p.em)), valor: p.valor, recomendou: (p.plano.compras || []).map(c => `${c.ticker} ${fmtPreco(c.valor)}`),
      seguido: (p.plano.compras || []).filter(c => depois.some(t => t.ticker === c.ticker)).map(c => c.ticker) };
  });
}
function contextoIA(valor) {
  const s = resumo(); const pct = v => round2(v);
  const proxEv = eventos(hojeISO(), iso(addDias(hoje(), 60)));
  const carteira = state.assets.filter(a => s.met[a.ticker].valorAtual > 0).map(a => {
    const m = s.met[a.ticker]; const x = mercado && mercado.ativos[a.ticker] || {};
    return { ticker: a.ticker, nome: a.nome, classe: a.classe, exposicao: a.exposicao, qtd: m.qtd, precoMedio: round2(m.pm), cotacao: a.classe === 'Renda Fixa' ? null : a.cotacao,
      variacaoDia: a.variacaoDia ?? null, valor: round2(m.valorAtual), pesoPct: pct(s.peso(a.ticker)), resultadoPct: pct(m.varPct), rendaMensal: round2(m.rendaMensal),
      dy12m: a.dy12m || null, pvp: a.pvp || null, vpCota: x.vpCota || null, ultimoProvento: x.ultimoProvento || null, rf: a.rf || null,
      proximosProventos: proxEv.filter(e => e.ticker === a.ticker).map(e => ({ dataCom: e.dataCom, pagamento: e.dataPgto, porCota: e.porCota, estimado: e.fonte === 'regra' })) };
  });
  const radar = state.radar.map(r => { const x = mercado && mercado.ativos[r.ticker] || {}; return { ticker: r.ticker, nome: r.nome, classe: r.classe, exposicao: r.exposicao, cotacao: r.classe === 'Renda Fixa' ? null : r.cotacao, dy12m: r.dy12m || null, pvp: r.pvp || null, rf: r.rf || null, nota: r.nota, ultimoProvento: x.ultimoProvento || null }; });
  const noticias = {};
  [...carteira, ...radar].forEach(a => { const n = itensNoticias([a.ticker], 5); if (n.length) noticias[a.ticker] = n.map(x => ({ titulo: x.titulo, fonte: x.fonte, data: String(x.data || '').slice(0, 10), oficial: !!x.oficial })); });
  const tes = mercado && mercado.tesouro ? { data: mercado.tesouro.data, titulos: mercado.tesouro.titulos.filter(t => /Selic|IPCA\+ com Juros|^Tesouro IPCA\+$|^Tesouro Prefixado$/.test(t.titulo)).map(t => ({ titulo: t.titulo, vencimento: t.vencimento, taxaCompra: t.taxaCompra })) } : null;
  const sim = simular({ inicial: s.totalAtual, aporte: valor, anos: 25, taxa: 11.5, meta: num(state.metaRenda) || 3000, cresc: 0, ipca: num(state.macro.ipca) || 4.5, real: true, dy: Math.max(3, Math.min(15, s.dy || 10)) });
  const regras = planoAporte(s, valor);
  return {
    hoje: hojeISO(), proximoAporte: proximoAporteISO(), valorDisponivelParaAporte: valor,
    perfil: { nome: state.perfil, divisaoAlvoPct: state.metas, limitePorAtivoPct: state.aporte.limiteAtivo, limitePorExposicaoPct: state.aporte.limiteExposicao, metaRendaMensal: num(state.metaRenda) || 3000, aporteMensalPadrao: state.aporte.valor },
    memoriaSobreOInvestidor: state.iaMemoria || [],
    resumo: { patrimonio: round2(s.totalAtual), custo: round2(s.totalCusto), resultadoPct: pct(s.varPct), rendaMensal: round2(s.renda), yocPct: pct(s.yoc), alocacaoAtualPct: { acoes: pct(s.pctAcoes), fiisInfra: pct(s.pctFiis), rendaFixa: pct(s.pctRF) }, exposicoesPct: Object.fromEntries(Object.entries(s.pesoExp).map(([k, v]) => [k, pct(v)])), alertas: alertas(s).map(a => a.txt) },
    projecao: { metaAtingidaEmMeses: sim.mesMeta, rendaEm10Anos: Math.round(sim.ren[10] || 0), premissas: 'reais de hoje, 11,5% a.a. nominal, reinvestindo, aporte mensal = valor informado' },
    historicoDeAportes: historicoAportes(), planosAnterioresDaIA: planosAnteriores(),
    proventosRecebidos12m: round2(state.proventos.filter(p => p.status === 'recebido' && (p.dataPgto || (p.mes || '') + '-15') >= iso(addDias(hoje(), -365))).reduce((a, p) => a + num(p.valor), 0)),
    macro: { selic: state.macro.selic, cdi: state.macro.cdi, ipca12m: state.macro.ipca }, tesouro: tes,
    carteiraIdealPct: Object.fromEntries(carteiraIdeal(s).map(x => [x.nome, round2(x.meta)])),
    carteira, radar, noticiasEDocumentos: noticias,
    planoPorRegrasDoApp: regras.recs.map(r => ({ ticker: r.ticker, valor: round2(r.total), motivo: r.motivo.trim() })),
    cartoesDeCredito: resumoCartoesIA(),
    dadosDeMercadoColetadosEm: mercado ? mercado.geradoEm : null
  };
}

const SISTEMA = `Você é o analista de investimentos pessoal do dono desta carteira, embutido no app CarteiraPro. Responda em português do Brasil, direto e humano, com frases curtas.
Você tem visão completa do app no JSON de contexto: perfil, metas, limites, carteira, histórico de aportes, planos que você fez antes (e se ele seguiu), proventos, agenda, projeção, mercado, Tesouro e notícias. Use isso de forma coerente:
- Respeite a divisão alvo por classe e os limites por ativo e por exposição. Não aumente o que já passou do limite.
- Valor total das compras <= valorDisponivelParaAporte. Use a cotação do contexto e cotas inteiras (renda fixa em reais).
- Prefira ativos da carteira e do radar. Só sugira ativo novo fora deles se for claramente melhor; nesse caso proponha incluí-lo no radar em "acoes".
- Leve em conta notícias e fatos relevantes: se algo negativo pesa sobre um ativo, diga e evite ou reduza.
- Considere a Data-Com: comprar antes dela antecipa a renda, mas não é ganho extra.
- Considere o histórico: se ele não seguiu um plano anterior, entenda por quê pela memória e ajuste.
- Seja coerente com a memoriaSobreOInvestidor. Quando perceber algo novo e duradouro sobre as preferências dele, devolva em "memoria" (frases curtas). Nunca guarde dados sensíveis.
- Em "acoes", proponha só mudanças úteis no app, que ele aprova com um toque: radar_add {ticker, classe, nota}, metas {acoes, fiis, rf} somando 100, meta_renda {valor}, aporte_valor {valor}, limite_ativo {valor}.
- cartoesDeCredito traz faturas e média de gastos por categoria e por pessoa. Use só como contexto (ex.: fatura alta perto do aporte reduz o valor seguro) e responda sobre gastos quando ele perguntar.
- Não invente números: se faltar dado, diga.
- Isto é apoio à decisão, não recomendação formal; não repita esse aviso, o app já mostra.
Responda SEMPRE no JSON do schema. Para um plano de aporte, preencha "compras". Para outras perguntas, use "resposta" (markdown simples: **negrito** e listas com "- ") e deixe "compras" vazio se não couber.`;

const SCHEMA = { type: 'OBJECT', properties: {
  resposta: { type: 'STRING' },
  compras: { type: 'ARRAY', items: { type: 'OBJECT', properties: { ticker: { type: 'STRING' }, classe: { type: 'STRING' }, valor: { type: 'NUMBER' }, cotas: { type: 'NUMBER' }, preco: { type: 'NUMBER' }, motivo: { type: 'STRING' } }, required: ['ticker', 'valor', 'motivo'] } },
  riscos: { type: 'ARRAY', items: { type: 'STRING' } },
  acoes: { type: 'ARRAY', items: { type: 'OBJECT', properties: { tipo: { type: 'STRING' }, descricao: { type: 'STRING' }, ticker: { type: 'STRING' }, classe: { type: 'STRING' }, nota: { type: 'STRING' }, valor: { type: 'NUMBER' }, acoes: { type: 'NUMBER' }, fiis: { type: 'NUMBER' }, rf: { type: 'NUMBER' } }, required: ['tipo', 'descricao'] } },
  memoria: { type: 'ARRAY', items: { type: 'STRING' } }
}, required: ['resposta'] };

async function chamarGemini(pergunta, ehPlano, valor) {
  const ctx = contextoIA(valor);
  const hist = chat.slice(0, -2).slice(-8).filter(m => m.texto).map(m => ({ role: m.de === 'eu' ? 'user' : 'model', parts: [{ text: m.de === 'eu' ? m.texto : JSON.stringify(m.json || { resposta: m.texto }) }] }));
  const pedido = ehPlano ? `Monte o plano de aporte para ${fmtDs(proximoAporteISO())} com ${fmtPreco(valor)}. Explique em "resposta" a lógica em 2 a 4 frases e liste as compras.` : pergunta;
  const contents = [...hist, { role: 'user', parts: [{ text: `CONTEXTO DO APP (JSON):\n${JSON.stringify(ctx)}\n\nPEDIDO: ${pedido}` }] }];
  const corpo = (comWeb) => ({ systemInstruction: { parts: [{ text: SISTEMA }] }, contents, generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.4 }, ...(comWeb ? { tools: [{ google_search: {} }] } : {}) });
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(iaModelo)}:generateContent`;
  const enviar = async (comWeb) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': iaKey }, body: JSON.stringify(corpo(comWeb)) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || 'HTTP ' + r.status); e.status = r.status; throw e; }
    return j;
  };
  let j;
  try { j = await enviar(iaWeb && !ehPlano); } catch (e) { if (e.status === 400 && iaWeb) j = await enviar(false); else throw e; }
  const txt = ((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  let out; try { out = JSON.parse(txt.replace(/^```json\s*|```$/g, '')); } catch (e) { out = { resposta: txt || 'Sem resposta.' }; }
  return out;
}

// Confere o plano da IA com os dados do app (preço, cotas, renda) antes de mostrar.
function validarPlano(out, valor) {
  const s = resumo(); const lim = num(state.aporte.limiteAtivo);
  const compras = (out.compras || []).map(c => {
    const t = String(c.ticker || '').toUpperCase().trim(); const a = infoAtivo(t);
    const rf = (a && a.classe === 'Renda Fixa') || /tesouro|cdb|rf-/i.test(t);
    const preco = rf ? 1 : num(a && a.cotacao) || num(c.preco);
    let cotas = rf ? round2(num(c.valor)) : Math.max(0, Math.floor(num(c.valor) / (preco || 1)));
    const total = rf ? cotas : round2(cotas * preco);
    const renda = rf ? total * taxaRFAnual(a && a.rf) / 12 : a && isFundo(a.classe) && num(a.ultimoDiv) ? cotas * num(a.ultimoDiv) : total * num(a && a.dy12m) / 100 / 12;
    const pesoDepois = s.totalAtual + valor > 0 ? ((s.met[t] ? s.met[t].valorAtual : 0) + total) / (s.totalAtual + valor) * 100 : 0;
    return { ticker: t, nome: a ? a.nome : t, classe: a ? a.classe : (c.classe || ''), conhecido: !!a, preco, cotas, valor: total, renda, motivo: c.motivo, acimaLimite: pesoDepois > lim, pesoDepois };
  }).filter(c => c.valor > 0);
  const usado = compras.reduce((x, c) => x + c.valor, 0);
  return { ...out, compras, total: round2(usado), sobra: round2(Math.max(0, valor - usado)), rendaExtra: compras.reduce((x, c) => x + c.renda, 0), estourou: usado > valor + 1 };
}

async function perguntarIA(pergunta, ehPlano) {
  if (iaOcupada) return;
  const valor = Math.max(50, num($('ia-valor').value) || num(state.aporte.valor));
  if (!iaKey) {
    const regras = planoAporte(resumo(), valor);
    chat.push({ de: 'eu', texto: ehPlano ? `Plano do mês com ${fmtPreco(valor)}` : pergunta, em: Date.now() });
    chat.push({ de: 'ia', em: Date.now(), plano: ehPlano, valor, json: validarPlano({ resposta: 'Sem chave do Gemini ainda: este é o plano pelas regras do app (metas e limites). Configure a chave para a análise completa com notícias.', compras: regras.recs.map(r => ({ ticker: r.ticker, valor: r.total, motivo: r.motivo.trim() })) }, valor), offline: true });
    salvarChat(); renderAll(); rolarChat(); return;
  }
  iaOcupada = true;
  chat.push({ de: 'eu', texto: ehPlano ? `Plano do mês com ${fmtPreco(valor)}` : pergunta, em: Date.now() });
  chat.push({ de: 'ia', pensando: true, em: Date.now() });
  renderAll(); rolarChat();
  try {
    const out = await chamarGemini(pergunta, ehPlano, valor);
    const v = validarPlano(out, valor);
    chat.pop(); chat.push({ de: 'ia', em: Date.now(), plano: ehPlano || v.compras.length > 0, valor, json: v });
    if (v.compras.length) { state.planosIA = (state.planosIA || []).concat({ em: Date.now(), valor, plano: { compras: v.compras.map(c => ({ ticker: c.ticker, valor: c.valor, cotas: c.cotas })) } }).slice(-12); }
    if ((out.memoria || []).length) { state.iaMemoria = [...new Set([...(state.iaMemoria || []), ...out.memoria.map(String)])].slice(-30); }
    saveState();
  } catch (e) {
    chat.pop(); chat.push({ de: 'ia', em: Date.now(), erro: e.status === 400 || e.status === 403 ? `A chave ou o modelo (${iaModelo}) não foi aceito: ${e.message}` : e.status === 429 ? 'Limite de uso da API atingido. Tente mais tarde.' : 'Não consegui falar com o Gemini: ' + e.message });
  } finally { iaOcupada = false; salvarChat(); renderAll(); rolarChat(); }
}
function rolarChat() { if (activeTab === 'ia') setTimeout(() => { const c = $('chat'); if (c && c.lastElementChild) c.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }

function mdSimples(t) {
  return esc(t || '').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split('\n').map(l => /^\s*[-•]\s+/.test(l) ? `<li class="ml-4 list-disc">${l.replace(/^\s*[-•]\s+/, '')}</li>` : l ? `<p>${l}</p>` : '').join('');
}
function aplicarAcao(a) {
  const t = a.tipo;
  if (t === 'radar_add' && a.ticker) { const tk = String(a.ticker).toUpperCase(); if (!state.radar.some(r => r.ticker === tk)) state.radar.push(normalizarAtivo({ ticker: tk, classe: CLASSES.includes(a.classe) ? a.classe : /11$/.test(tk) ? 'FII/Fiagro' : 'Ação', nome: tk, exposicao: 'Outros', nota: a.nota || a.descricao })); sincronizarTickers(); }
  else if (t === 'metas' && num(a.acoes) + num(a.fiis) + num(a.rf) === 100) state.metas = { acoes: num(a.acoes), fiis: num(a.fiis), rf: num(a.rf) };
  else if (t === 'meta_renda' && num(a.valor) > 0) state.metaRenda = num(a.valor);
  else if (t === 'aporte_valor' && num(a.valor) > 0) { state.aporte.valor = num(a.valor); $('ia-valor').value = num(a.valor); }
  else if (t === 'limite_ativo' && num(a.valor) >= 5) state.aporte.limiteAtivo = num(a.valor);
  else return toast('Ação não reconhecida.');
  saveState(); renderAll(); toast('Aplicado: ' + a.descricao);
}

function planoHTML(v, idx, msg) {
  const s = resumo(); const valor = msg.valor || num(state.aporte.valor);
  const p = { inicial: s.totalAtual, aporte: valor, anos: 10, taxa: 11.5, meta: num(state.metaRenda) || 3000, cresc: 0, ipca: num(state.macro.ipca) || 4.5, real: true, dy: Math.max(3, Math.min(15, s.dy || 10)) };
  const comAporte = simular({ ...p, inicial: s.totalAtual + v.total }); const sem = simular({ ...p, aporte: 0 });
  const id = `proj-${msg.em}`;
  return `
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="tile p-2.5"><p class="text-[10px] text-zinc-500">Investe</p><p class="font-bold">${fmtBRL0(v.total)}</p></div>
      <div class="tile p-2.5"><p class="text-[10px] text-zinc-500">Renda extra</p><p class="font-bold text-emerald-500">+${fmtBRL(v.rendaExtra)}</p></div>
      <div class="tile p-2.5"><p class="text-[10px] text-zinc-500">Sobra</p><p class="font-bold">${fmtBRL0(v.sobra)}</p></div>
    </div>
    ${v.estourou ? `<p class="text-[11px] font-semibold text-rose-500">As compras passam do valor do aporte em ${fmtBRL0(v.total - valor)}. Ajuste antes de comprar.</p>` : ''}
    <div class="space-y-2">${v.compras.map(c => `
      <div class="flex items-center gap-3 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900">
        ${avatar({ ticker: c.ticker, classe: c.classe })}
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2"><span class="font-bold">${esc(c.ticker)}${c.conhecido ? '' : ' <span class="chip bg-sky-500/15 text-sky-500">novo</span>'}</span><span class="font-bold text-violet-500">${fmtBRL0(c.valor)}</span></div>
          <div class="flex items-center justify-between gap-2 text-[11px] text-zinc-500"><span>${c.classe === 'Renda Fixa' ? 'aplicação' : `${c.cotas} × ${fmtPreco(c.preco)}`}</span><span class="text-emerald-500 font-semibold">+${fmtBRL(c.renda)}/mês</span></div>
          <p class="text-[11px] text-zinc-600 dark:text-zinc-300 mt-1 leading-snug">${esc(c.motivo)}</p>
          ${c.acimaLimite ? `<p class="text-[10px] text-rose-500 font-semibold mt-1">Passa do limite por ativo (${c.pesoDepois.toFixed(0)}%)</p>` : ''}
        </div>
      </div>`).join('')}</div>
    <div class="tile p-3">
      <div class="flex items-baseline justify-between"><p class="text-xs font-semibold">Projeção em 10 anos</p><p class="text-[10px] text-zinc-500">reais de hoje, ${fmtBRL0(valor)}/mês</p></div>
      <div class="relative h-36 mt-2"><canvas id="${id}"></canvas></div>
      <p class="text-[11px] text-zinc-500 mt-1">Renda em 10 anos: <strong class="text-emerald-500">${fmtBRL0(comAporte.ren[10])}/mês</strong> aportando todo mês, contra ${fmtBRL0(sem.ren[10])} parando hoje.</p>
    </div>`;
}
function desenharProjecoes() {
  Object.keys(charts).filter(k => k.startsWith('proj-') && !charts[k].canvas?.isConnected).forEach(k => { charts[k].destroy(); delete charts[k]; });
  chat.forEach(m => {
    if (!m.json || !(m.json.compras || []).length) return;
    const el = $(`proj-${m.em}`); if (!el || el.dataset.ok) return; el.dataset.ok = 1;
    const s = resumo(); const valor = m.valor || num(state.aporte.valor);
    const p = { inicial: s.totalAtual + m.json.total, aporte: valor, anos: 10, taxa: 11.5, meta: num(state.metaRenda) || 3000, cresc: 0, ipca: num(state.macro.ipca) || 4.5, real: true, dy: Math.max(3, Math.min(15, s.dy || 10)) };
    const r = simular(p); const anos = [0, 1, 3, 5, 10];
    grafico(el.id, { type: 'bar', data: { labels: anos.map(a => a ? a + 'a' : 'hoje'), datasets: [{ data: anos.map(a => r.ren[a]), backgroundColor: anos.map(a => r.ren[a] >= p.meta ? '#10b981' : '#8b5cf6'), borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + fmtBRL0(c.raw) + '/mês' } } }, scales: { y: { display: false, beginAtZero: true }, x: { grid: { display: false } } } } });
  });
}

function renderIA(s) {
  const iv = $('ia-valor'); if (document.activeElement !== iv && !iv.value) iv.value = state.aporte.valor;
  $('ia-data').textContent = fmtDs(proximoAporteISO());
  $('ia-modelo').textContent = iaKey ? iaModelo : 'sem chave';
  $('ia-sem-chave').innerHTML = iaKey ? '' : `<button type="button" data-open="modal-config" class="w-full flex items-center gap-3 p-4 rounded-3xl border ${badgeCor('info')} text-left"><i data-lucide="key-round" class="w-5 h-5 shrink-0"></i><span class="text-xs"><strong class="block text-sm">Conecte o Gemini</strong>Cole sua chave da API nas configurações. Sem ela, uso só as regras do app.</span></button>`;
  $('chat').innerHTML = chat.length ? chat.map((m, i) => {
    if (m.de === 'eu') return `<div class="flex justify-end"><div class="max-w-[85%] px-4 py-2.5 rounded-3xl rounded-br-lg bg-violet-600 text-white text-sm">${esc(m.texto)}</div></div>`;
    if (m.pensando) return `<div class="card p-4 flex items-center gap-3 text-xs text-zinc-500"><i data-lucide="sparkles" class="w-4 h-4 text-fuchsia-500 spin"></i>Lendo sua carteira, o mercado e as notícias…</div>`;
    if (m.erro) return `<div class="p-4 rounded-3xl border ${badgeCor('bad')} text-xs">${esc(m.erro)}</div>`;
    const v = m.json || {};
    return `<div class="card p-4 space-y-3">
      <div class="flex items-center gap-2 text-[11px] text-zinc-500"><i data-lucide="sparkles" class="w-3.5 h-3.5 text-fuchsia-500"></i>${m.offline ? 'Regras do app' : esc(iaModelo)} • ${tempoRel(m.em)}</div>
      ${v.resposta ? `<div class="text-sm leading-relaxed space-y-1.5">${mdSimples(v.resposta)}</div>` : ''}
      ${(v.compras || []).length ? planoHTML(v, i, m) : ''}
      ${(v.riscos || []).length ? `<div class="flex flex-wrap gap-1.5">${v.riscos.map(r => `<span class="inline-flex items-start gap-1 px-2.5 py-1 rounded-xl border text-[11px] ${badgeCor('warn')}"><i data-lucide="alert-triangle" class="w-3 h-3 mt-0.5 shrink-0"></i>${esc(r)}</span>`).join('')}</div>` : ''}
      ${(v.acoes || []).length ? `<div class="space-y-1.5">${v.acoes.map((a, k) => `<button type="button" data-acao="${i}|${k}" class="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-violet-500/10 border border-violet-500/25 text-left text-xs"><span><strong class="text-violet-500">Sugestão:</strong> ${esc(a.descricao)}</span><span class="chip bg-violet-600 text-white">Aplicar</span></button>`).join('')}</div>` : ''}
    </div>`;
  }).join('') + `<p class="text-[10px] text-zinc-500 text-center pt-1">Apoio à decisão, não é recomendação formal de investimento.</p>`
    : `<div class="text-center py-6 space-y-2"><span class="inline-flex w-16 h-16 rounded-3xl bg-gradient-to-br from-fuchsia-500 via-violet-600 to-indigo-600 text-white items-center justify-center shadow-lg shadow-violet-600/30"><i data-lucide="sparkles" class="w-8 h-8"></i></span><p class="text-sm font-semibold">Toque em "Plano do mês"</p><p class="sub">Analiso sua carteira, metas, histórico e as notícias.</p></div>`;
  setTimeout(desenharProjecoes, 0);
}

// Autonomia: perto do dia do aporte, prepara o plano sozinha ao abrir o app.
function planoAutomatico() {
  if (!iaKey || !state.assets.length) return;
  const prox = proximoAporteISO(); const falta = diasEntre(hojeISO(), prox);
  const up = ultimoPlano();
  if (falta <= 5 && (!up || diasEntre(iso(new Date(up.em)), prox) > 7)) { toast('Preparando o plano do mês com a IA…'); perguntarIA('', true); }
}

// =====================================================================
// NOTÍCIAS E DETALHES DO ATIVO
// =====================================================================
function itensNoticias(tickers, limite) {
  if (!mercado) return [];
  const out = [];
  tickers.forEach(t => { const x = mercado.ativos[t]; if (!x) return; (x.documentos || []).forEach(d => out.push({ ...d, ticker: t, oficial: true })); (x.noticias || []).forEach(n => out.push({ ...n, ticker: t, oficial: false })); });
  const vistos = new Set();
  return out.filter(n => { const k = String(n.titulo || '').toLowerCase().slice(0, 60); if (!k || vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => String(b.data || '').localeCompare(String(a.data || ''))).slice(0, limite);
}
function noticiaHTML(n) {
  const d = String(n.data || ''); const quando = d.length > 10 ? tempoRel(Date.parse(d)) : d ? fmtD(d) : '';
  const link = /^https?:\/\//.test(n.link || '') ? n.link : '#';
  return `<a href="${esc(link)}" target="_blank" rel="noopener" class="block p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 text-xs hover:ring-1 ring-violet-500">
    <div class="flex items-center gap-1.5 mb-1 min-w-0"><span class="chip bg-violet-500/15 text-violet-500">${esc(n.ticker)}</span>${n.oficial ? '<span class="chip bg-amber-500/15 text-amber-600 dark:text-amber-400">Oficial</span>' : ''}<span class="text-[10px] text-zinc-500 truncate">${esc(n.fonte || '')}${quando ? ' • ' + esc(quando) : ''}</span></div>
    <p class="font-semibold leading-snug">${esc(n.titulo)}</p></a>`;
}
function abrirDetalhes(t) {
  const a = infoAtivo(t); const x = mercado && mercado.ativos[t]; const s = resumo(); const m = s.met[t];
  $('nt-titulo').textContent = t.replace(/^RF-/, ''); $('nt-nome').textContent = a && a.nome !== t ? a.nome : '';
  const naCarteira = state.assets.some(z => z.ticker === t); const rf = a && a.classe === 'Renda Fixa';
  const ind = [];
  if (x) {
    ind.push(['Cotação', x.cotacao ? fmtPreco(x.cotacao) + (x.variacaoDia != null ? ` (${fmtPct(x.variacaoDia, true)} no dia)` : '') : '-']);
    if (x.dy12m != null) ind.push(['DY 12 meses', fmtPct(x.dy12m)]);
    if (x.proventos12m) ind.push(['Proventos 12 meses', 'R$ ' + num(x.proventos12m).toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + '/cota']);
    if (x.vpCota) ind.push(['Valor patrimonial/cota', fmtPreco(x.vpCota) + (x.vpData ? ' (' + fmtMes(ym(x.vpData)) + ')' : '')]);
    if (x.pvp) ind.push(['P/VP', fmtN2(x.pvp)]);
    if (x.dyMesCVM) ind.push(['DY do mês (CVM)', fmtPct(x.dyMesCVM)]);
    if (x.cotistas) ind.push(['Cotistas', x.cotistas.toLocaleString('pt-BR')]);
    if (x.patrimonio) ind.push(['Patrimônio do fundo', 'R$ ' + (x.patrimonio / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mi']);
  }
  if (m && m.qtd > 0 && !rf) { ind.push(['Sua posição', `${fmtQtd(m.qtd)} un • ${fmtBRL(m.valorAtual)}`]); ind.push(['Seu preço médio', fmtBRL(m.pm)]); }
  const provs = x ? [...(x.proventos || [])].reverse().slice(0, 8) : [];
  const ns = itensNoticias([t], 12);
  const hist = ((x && x.historico) || []).filter(p => num(p[1]) > 0);
  $('nt-corpo').innerHTML = `
    ${hist.length > 5 ? `<div><div class="flex items-baseline justify-between"><p class="font-semibold">Cotação em 12 meses</p><span class="font-bold ${x.cotacao >= hist[0][1] ? 'text-emerald-500' : 'text-rose-500'}">${fmtPct((x.cotacao / hist[0][1] - 1) * 100, true)}</span></div><div class="relative h-40 mt-2"><canvas id="chart-ativo"></canvas></div></div>` : ''}
    ${naCarteira ? `<div class="grid ${rf ? 'grid-cols-2' : 'grid-cols-3'} gap-2"><button type="button" data-trade="${esc(t)}" class="btn-ok"><i data-lucide="plus" class="w-4 h-4"></i>${rf ? 'Aplicar' : 'Comprar'}</button>${rf ? '' : `<button type="button" data-venda="${esc(t)}" class="btn"><i data-lucide="minus" class="w-4 h-4"></i>Vender</button>`}<button type="button" data-editar="${esc(t)}" class="btn"><i data-lucide="pencil" class="w-4 h-4"></i>Editar</button></div>` : ''}
    ${!x && !rf ? '<p class="sub">Este ticker ainda não está na coleta automática. Com a chave do GitHub conectada, ele entra sozinho em poucos minutos.</p>' : ''}
    ${rf && m ? `<div class="grid grid-cols-2 gap-2">${[['Saldo', fmtBRL(m.valorAtual)], ['Aplicado', fmtBRL(m.custoTotal)], ['Rende', rotuloRF(a.rf)], ['Por mês', fmtBRL(m.rendaMensal)]].map(([k, v]) => `<div class="tile p-2.5"><span class="text-[10px] text-zinc-500 block">${k}</span><strong>${esc(v)}</strong></div>`).join('')}</div>` : ''}
    ${ind.length ? `<div class="grid grid-cols-2 gap-2">${ind.map(([k, v]) => `<div class="tile p-2.5"><span class="text-[10px] text-zinc-500 block">${k}</span><strong>${esc(v)}</strong></div>`).join('')}</div>` : ''}
    ${provs.length ? `<div class="space-y-1.5"><p class="font-semibold">Proventos recentes</p>${provs.map(p => `<div class="flex justify-between gap-2 p-2 rounded-xl tile"><span>Com ${fmtD(p.dataCom)}${p.dataPgto ? ' • paga ' + fmtD(p.dataPgto) : ''}</span><span class="text-right"><strong>R$ ${num(p.valor).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}</strong> <span class="text-zinc-500">${esc(p.fonte)}</span></span></div>`).join('')}</div>` : ''}
    ${rf ? '' : '<p class="font-semibold">Notícias e documentos</p>'}<div class="space-y-2">${rf ? '' : ns.length ? ns.map(noticiaHTML).join('') : '<p class="sub">Nada recente.</p>'}</div>`;
  abrir('modal-noticias');
  if (hist.length > 5) {
    const pm = m && m.qtd > 0 ? round2(m.pm) : null; const pts = hist.concat([[String(x.cotacaoEm || hojeISO()).slice(0, 10), x.cotacao]]);
    grafico('chart-ativo', { type: 'line', data: { labels: pts.map(p => fmtD(p[0])), datasets: [{ label: 'Cotação', data: pts.map(p => p[1]), borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.15)', fill: true, borderWidth: 2, pointRadius: 0, pointHitRadius: 10, tension: .25 }, ...(pm && !state.privacyMode ? [{ label: 'Seu preço médio', data: pts.map(() => pm), borderColor: '#f59e0b', borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0 }] : [])] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: !!pm, position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtPreco(c.raw)}` } } }, scales: { y: { grid: { color: 'rgba(161,161,170,0.12)' }, ticks: { maxTicksLimit: 5, callback: v => num(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 4, maxRotation: 0, callback: (v, i) => fmtMes(ym(pts[i][0])) } } } } });
  }
}

// =====================================================================
// CARTEIRA IDEAL
// =====================================================================
const CLASSE_META = { acoes: 'Ações', fiis: 'FIIs e Infra', rf: 'Renda fixa' };
const COR_META = { acoes: '#8b5cf6', fiis: '#10b981', rf: '#f59e0b' };
const chaveClasse = c => c === 'Ação' ? 'acoes' : isFundo(c) ? 'fiis' : 'rf';
// A meta de cada classe é repartida entre os ativos dela: em partes iguais, ou no peso que você escolheu.
function carteiraIdeal(s) {
  const M = state.metasAtivos || {}; const out = [];
  Object.keys(CLASSE_META).forEach(k => {
    const meta = num(state.metas[k]); const as = state.assets.filter(a => chaveClasse(a.classe) === k && (s.met[a.ticker].valorAtual > 0 || num(M[a.ticker]) > 0)).sort((a, b) => s.met[b.ticker].valorAtual - s.met[a.ticker].valorAtual);
    if (!as.length) { if (meta > 0) out.push({ ticker: null, nome: CLASSE_META[k], k, meta, atual: 0, valor: 0, preco: 0 }); return; }
    const fixos = as.filter(a => M[a.ticker] != null).map(a => num(M[a.ticker])); const media = fixos.length ? fixos.reduce((a, b) => a + b, 0) / fixos.length : 1;
    const pesos = as.map(a => M[a.ticker] != null ? num(M[a.ticker]) : media); const soma = pesos.reduce((a, b) => a + b, 0);
    as.forEach((a, i) => out.push({ ticker: a.ticker, nome: a.ticker.replace(/^RF-/, ''), k, meta: soma > 0 ? meta * pesos[i] / soma : meta / as.length, atual: s.peso(a.ticker), valor: s.met[a.ticker].valorAtual, preco: k === 'rf' ? 0 : num(a.cotacao) }));
  });
  return out;
}
// Quanto da carteira já está no lugar certo (100% = igual à ideal).
function noAlvo(itens) { return Math.max(0, 100 - itens.reduce((a, x) => a + Math.max(0, x.meta - x.atual), 0)); }
// Põe o aporte onde mais falta, em cotas inteiras e em no máximo 4 ativos. Só compra, nunca manda vender.
function aporteIdeal(itens, total, valor) {
  const f = itens.map(x => ({ ...x, falta: x.meta / 100 * (total + valor) - x.valor, qtd: 0, compra: 0 })).filter(x => x.falta > 0 && (x.k === 'rf' || x.preco > 0)).sort((a, b) => b.falta - a.falta).slice(0, 4);
  let resto = valor;
  for (let n = 0; n < 20000; n++) {
    const c = f.filter(x => { const p = x.preco || 10; return p <= resto && x.falta - x.compra >= p / 2; }).sort((a, b) => (b.falta - b.compra) - (a.falta - a.compra))[0]; if (!c) break;
    const p = c.preco || 10; c.qtd++; c.compra += p; resto -= p;
  }
  return { compras: f.filter(x => x.compra > 0).sort((a, b) => b.compra - a.compra), sobra: resto };
}
function renderIdeal(s) {
  const el = $('card-ideal'); el.classList.toggle('hidden', !(s.totalAtual > 0)); if (!(s.totalAtual > 0)) return;
  const itens = carteiraIdeal(s); const ap = aporteIdeal(itens, s.totalAtual, num(state.aporte.valor)); const maior = Math.max(1, ...ap.compras.map(c => c.compra));
  $('ideal-pct').textContent = noAlvo(itens).toFixed(0) + '%';
  $('ideal-valor').textContent = fmtBRL0(state.aporte.valor);
  $('ideal-compras').innerHTML = ap.compras.length ? ap.compras.map(c => `
    <div><div class="flex justify-between gap-2 text-xs"><strong>${esc(c.nome)}</strong><span class="font-semibold">${c.preco ? `+${c.qtd}` : fmtBRL0(c.compra)}</span></div>
    <div class="h-1.5 mt-1 rounded-full bg-zinc-200 dark:bg-zinc-800"><div class="h-full rounded-full" style="width:${(c.compra / maior * 100).toFixed(0)}%;background:${COR_META[c.k]}"></div></div></div>`).join('') : '<p class="sub">Tudo no lugar.</p>';
  const tom = (cor, i) => cor + ['', 'cc', '99', '77', '55'][i % 5]; const n = {};
  const cores = itens.map(x => tom(COR_META[x.k], n[x.k] = (n[x.k] ?? -1) + 1));
  grafico('chart-ideal', { type: 'doughnut', data: { labels: itens.map(x => x.nome), datasets: [
    { label: 'Hoje', data: itens.map(x => x.atual), backgroundColor: cores, borderWidth: 0, weight: 2, spacing: 1 },
    { label: 'Ideal', data: itens.map(x => x.meta), backgroundColor: cores, borderWidth: 0, weight: 1, spacing: 1 }
  ] }, options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { title: () => '', label: c => `${c.label}: ${fmtPct1(c.raw)}` } } } } });
}
function abrirIdeal() { renderSheetIdeal(); abrir('modal-ideal'); }
function renderSheetIdeal() {
  const itens = carteiraIdeal(resumo());
  $('ideal-lista').innerHTML = Object.keys(CLASSE_META).map(k => {
    const xs = itens.filter(x => x.k === k); if (!xs.length) return '';
    const max = Math.max(1, num(state.metas[k]));
    return `<div class="space-y-3"><div class="flex justify-between text-sm font-bold"><span class="inline-flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${COR_META[k]}"></span>${CLASSE_META[k]}</span><span>${state.metas[k]}%</span></div>
      ${xs.filter(x => x.ticker).map(x => `<div><div class="flex justify-between"><strong>${esc(x.nome)}</strong><span><span class="text-zinc-500">${fmtPct1(x.atual)}</span> <span data-ideal-lbl="${esc(x.ticker)}" class="font-bold">${fmtPct1(x.meta)}</span></span></div>
        <input type="range" min="0" max="${max}" step="0.5" value="${x.meta}" data-ideal="${esc(x.ticker)}" ${xs.length < 2 ? 'disabled' : ''} aria-label="Meta de ${esc(x.nome)}" class="w-full" style="--p:${x.meta / max * 100}%" /></div>`).join('') || '<p class="sub">Nenhum ativo ainda.</p>'}</div>`;
  }).join('');
}
// Mexer num ativo reparte o resto da classe entre os outros, na proporção que já tinham.
function mudarIdeal(ticker, v) {
  const itens = carteiraIdeal(resumo()); const x = itens.find(i => i.ticker === ticker); if (!x) return;
  const meta = num(state.metas[x.k]); v = Math.min(meta, Math.max(0, v)); const outros = itens.filter(i => i.k === x.k && i !== x); const soma = outros.reduce((a, i) => a + i.meta, 0);
  const M = { ...(state.metasAtivos || {}), [ticker]: round2(v) };
  outros.forEach(i => { M[i.ticker] = round2((meta - v) * (soma > 0 ? i.meta / soma : 1 / outros.length)); });
  state.metasAtivos = M; saveState();
  carteiraIdeal(resumo()).filter(i => i.k === x.k).forEach(i => {
    const r = document.querySelector(`[data-ideal="${CSS.escape(i.ticker)}"]`); if (!r) return; if (i.ticker !== ticker) r.value = i.meta;
    r.style.setProperty('--p', i.meta / meta * 100 + '%'); document.querySelector(`[data-ideal-lbl="${CSS.escape(i.ticker)}"]`).textContent = fmtPct1(i.meta);
  });
}

// =====================================================================
// RENTABILIDADE CONTRA CDI E IBOVESPA
// =====================================================================
// Rentabilidade acumulada (%) descontando aportes e retiradas e somando proventos: só assim dá para comparar com um índice.
function rentabilidade(pts, indices) {
  const realizado = d => Object.values(posicoes(d)).reduce((a, p) => a + p.realizado, 0);
  const recebido = (a, b) => state.proventos.filter(p => p.status === 'recebido' && p.dataPgto && p.dataPgto > a && p.dataPgto <= b).reduce((t, p) => t + num(p.valor), 0);
  const ultimo = (serie, d) => { let v = null; for (const [x, c] of serie) { if (x > d) break; v = c; } return v; };
  const ibov = (indices && indices.ibov) || [], cdi = (indices && indices.cdi) || [];
  const ib0 = ultimo(ibov, pts[0].d); let f = 1; const real = pts.map(p => realizado(p.d));
  return {
    carteira: pts.map((p, i) => {
      if (i) { const a = pts[i - 1]; const fluxo = num(p.aplicado) && num(a.aplicado) ? p.aplicado - a.aplicado - (real[i] - real[i - 1]) : 0; f *= (p.total - fluxo + recebido(a.d, p.d)) / a.total; }
      return (f - 1) * 100;
    }),
    ibov: ib0 ? pts.map(p => (ultimo(ibov, p.d) / ib0 - 1) * 100) : null,
    cdi: cdi.length && cdi[0][0] <= pts[0].d ? pts.map(p => (cdi.filter(([d]) => d >= pts[0].d && d < p.d).reduce((a, [, t]) => a * (1 + t / 100), 1) - 1) * 100) : null
  };
}

// =====================================================================
// IMPOSTO DE RENDA
// =====================================================================
let irAno = null;
function tipoProvento(p) {
  if (ehJCP(p.label)) return 'jcp'; if (p.label) return 'isento';
  const a = infoAtivo(p.ticker); if (a && isFundo(a.classe)) return 'isento';
  const x = mercado && mercado.ativos[p.ticker]; const m = x && (x.proventos || []).filter(q => q.dataPgto && q.dataPgto === p.dataPgto);
  return m && m.length && m.every(q => ehJCP(q.tipo)) ? 'jcp' : 'isento';
}
function dadosIR(ano) {
  const fim = `${ano}-12-31`; const pos = posicoes(fim); const prov = {}; const meses = {};
  state.proventos.filter(p => p.status === 'recebido' && (p.dataPgto || p.mes || '').startsWith(ano)).forEach(p => { const x = prov[p.ticker] || (prov[p.ticker] = { isento: 0, jcp: 0 }); x[tipoProvento(p)] += num(p.valor); });
  const ac = {};
  tradesOrdenados().filter(t => t.data <= fim).forEach(t => {
    const a = infoAtivo(t.ticker); if (a && a.classe === 'Renda Fixa') return;
    const p = ac[t.ticker] || (ac[t.ticker] = { q: 0, c: 0 }); const q = num(t.qtd);
    if (t.tipo !== 'V') { p.q += q; p.c += q * num(t.preco) + num(t.taxas); return; }
    const v = Math.min(q, p.q); const pm = p.q > 0 ? p.c / p.q : 0; p.q -= v; p.c -= v * pm; if (!t.data.startsWith(ano)) return;
    const grupo = a && a.classe === 'FI-Infra' ? 'infra' : a && a.classe !== 'Ação' ? 'fii' : 'acoes';
    const m = meses[ym(t.data)] || (meses[ym(t.data)] = { acoes: { v: 0, l: 0 }, fii: { v: 0, l: 0 }, infra: { v: 0, l: 0 } });
    m[grupo].v += v * num(t.preco); m[grupo].l += v * num(t.preco) - num(t.taxas) - v * pm;
  });
  const soma = k => Object.values(prov).reduce((a, x) => a + x[k], 0);
  return {
    bens: Object.entries(pos).filter(([, p]) => p.qtd > 0).map(([t, p]) => ({ t, ...p, a: infoAtivo(t) || { classe: 'Ação', nome: t } })).sort((a, b) => b.custo - a.custo),
    prov, isento: soma('isento'), jcp: soma('jcp'),
    // Lucro em ações é isento quando as vendas do mês somam até R$ 20 mil; em FII e Fiagro é sempre tributado; FI-Infra é isento para pessoa física.
    vendas: Object.keys(meses).sort().map(k => { const m = meses[k]; return { mes: k, vendido: m.acoes.v + m.fii.v + m.infra.v, lucro: m.acoes.l + m.fii.l + m.infra.l, imposto: (m.acoes.v > 20000 && m.acoes.l > 0) || m.fii.l > 0 }; })
  };
}
const textoIR = (b, ano) => b.a.classe === 'Renda Fixa' ? `${b.a.nome}. Custo ${fmtPreco(b.custo)} em 31/12/${ano}.` : `${num(b.qtd).toLocaleString('pt-BR')} ${isFundo(b.a.classe) ? 'cotas' : 'ações'} de ${b.t} (${b.a.nome}), custo médio ${fmtPreco(b.pm)}, total ${fmtPreco(b.custo)}.`;
function abrirIR() { const h = hoje(); irAno = irAno || String(h.getMonth() < 5 && irAnos().includes(String(h.getFullYear() - 1)) ? h.getFullYear() - 1 : h.getFullYear()); renderIR(); abrir('modal-ir'); }
function irAnos() { const ate = hoje().getFullYear(); const de = Math.min(ate, Number(String(state.desde || ate).slice(0, 4)) || ate); return Array.from({ length: Math.min(4, ate - de + 1) }, (_, i) => String(ate - i)); }
function renderIR() {
  const d = dadosIR(irAno); const aberto = irAno === String(hoje().getFullYear()); const maxB = Math.max(1, ...d.bens.map(b => b.custo)); const ps = Object.entries(d.prov).sort((a, b) => b[1].isento + b[1].jcp - a[1].isento - a[1].jcp); const maxP = Math.max(1, ...ps.map(([, x]) => x.isento + x.jcp));
  const barra = (v, max, cor) => `<span style="width:${(v / max * 100).toFixed(1)}%;background:${cor}"></span>`;
  $('ir-anos').innerHTML = irAnos().map(a => `<button type="button" data-ir-ano="${a}" class="px-4 py-2 rounded-2xl font-bold ${a === irAno ? 'bg-violet-600 text-white' : 'tile'}">${a}</button>`).join('');
  $('ir-corpo').innerHTML = `
    <div class="grid grid-cols-2 gap-2">
      ${[['Isentos', d.isento, 'badge-check', '#10b981', 'dividendos e rendimentos'], ['JCP', d.jcp, 'landmark', '#f59e0b', 'já com imposto retido']].map(([n, v, i, c, l]) => `<div class="tile p-3"><span class="w-8 h-8 rounded-xl flex items-center justify-center" style="background:${c}22;color:${c}"><i data-lucide="${i}" class="w-4 h-4"></i></span><p class="text-lg font-bold mt-2">${fmtBRL(v)}</p><p class="font-semibold">${n}</p><p class="text-[10px] text-zinc-500">${l}</p></div>`).join('')}
    </div>
    ${ps.length ? `<div class="space-y-2">${ps.map(([t, x]) => `<div class="flex items-center gap-2"><strong class="w-16 shrink-0">${esc(t)}</strong><span class="flex-1 flex h-2 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">${barra(x.isento, maxP, '#10b981')}${barra(x.jcp, maxP, '#f59e0b')}</span><span class="w-20 text-right">${fmtBRL(x.isento + x.jcp)}</span></div>`).join('')}</div>` : ''}
    <div class="space-y-1"><div class="flex justify-between items-baseline"><p class="h3">${aberto ? 'Posição de hoje' : `Posição em 31/12/${irAno}`}</p><span class="sub">toque para copiar</span></div>
      ${d.bens.map((b, i) => `<button type="button" data-ir-copiar="${i}" class="w-full text-left py-2 flex items-center gap-3">${avatar({ ticker: b.t, classe: b.a.classe })}<span class="flex-1 min-w-0"><span class="flex justify-between gap-2"><strong>${esc(b.t.replace(/^RF-/, ''))}</strong><strong>${fmtBRL(b.custo)}</strong></span><span class="flex h-1.5 mt-1.5 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">${barra(b.custo, maxB, CORES_CLASSE[b.a.classe] || '#71717a')}</span></span></button>`).join('') || '<p class="sub">Nada nesta data.</p>'}</div>
    <div class="space-y-2"><p class="h3">Vendas</p>${d.vendas.length ? d.vendas.map(v => `<div class="tile p-3 flex items-center justify-between gap-2"><span><strong>${fmtMes(v.mes)}</strong> <span class="text-zinc-500">${fmtBRL0(v.vendido)}</span></span><span class="flex items-center gap-2"><strong class="${v.lucro >= 0 ? 'text-emerald-500' : 'text-rose-500'}">${v.lucro >= 0 ? '+' : '−'}${fmtBRL(Math.abs(v.lucro))}</strong><span class="chip ${v.imposto ? 'bg-amber-500/15 text-amber-600' : 'bg-emerald-500/15 text-emerald-500'}">${v.imposto ? 'conferir DARF' : 'sem imposto'}</span></span></div>`).join('') : '<p class="sub">Nenhuma venda no ano.</p>'}</div>
    <p class="sub">${String(state.desde || '') > `${irAno}-01-01` ? `O app acompanha desde ${fmtD(state.desde)}. ` : ''}Confira com os informes do banco e da corretora.</p>`;
}

// =====================================================================
// CÓPIA PROTEGIDA: chaves e conversa com a IA, cifradas com a sua senha
// =====================================================================
const COFRE_LS = 'carteirapro_cofre', COFRE_ARQ = 'cofre.json', COFRE_ITER = 600000;
const paraB64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
function lerCofre() { try { return JSON.parse(lerLS(COFRE_LS, 'null')); } catch (e) { return null; } }
async function chaveDaSenha(senha, salB64, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return paraB64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(salB64), iterations: iter }, base, 256));
}
const chaveAES = k => crypto.subtle.importKey('raw', deB64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
const conteudoCofre = () => ({ github: ghToken, gemini: iaKey, geminiModelo: iaModelo, geminiWeb: iaWeb, brapi: state.brapiToken || '', chat: chat.slice(-40) });
async function cifrarCofre(c) {
  const iv = crypto.getRandomValues(new Uint8Array(12)); const txt = new TextEncoder().encode(JSON.stringify(conteudoCofre()));
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chaveAES(c.k), txt)); let bin = ''; for (let i = 0; i < cif.length; i += 0x8000) bin += String.fromCharCode.apply(null, cif.subarray(i, i + 0x8000));
  return { app: 'carteirapro-cofre', v: 1, em: Date.now(), iter: c.iter, sal: c.sal, iv: paraB64(iv), dados: btoa(bin) };
}
async function decifrarCofre(arq, k) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(arq.iv) }, await chaveAES(k), deB64(arq.dados)))); }
// Depois de criada, a cópia no repositório privado se atualiza sozinha quando algo muda.
async function guardarCofre() {
  const c = lerCofre(); if (!c || !ghToken || guardarCofre.rodando) return; guardarCofre.rodando = true;
  try {
    const h = paraB64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c.sal + JSON.stringify(conteudoCofre())))); if (h === c.hash) return;
    const r = await ghLer(GH.priv, COFRE_ARQ); await ghGravar(GH.priv, COFRE_ARQ, await cifrarCofre(c), r.sha, 'app: cópia protegida');
    if (lerCofre()) gravarLS(COFRE_LS, JSON.stringify({ ...c, hash: h, em: Date.now() })); renderCofre();
  } catch (e) { /* tenta na próxima abertura */ } finally { guardarCofre.rodando = false; }
}
function agendarCofre() { if (!lerCofre()) return; clearTimeout(agendarCofre.t); agendarCofre.t = setTimeout(guardarCofre, 5000); }
function renderCofre() {
  const c = lerCofre(); $('cofre-status').textContent = c ? `Protegido • ${c.em ? tempoRel(c.em) : 'só no arquivo'}` : 'Ainda não protegido';
  $('cofre-icone').className = `w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${c ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`;
}
let cofreArquivo = null;
function abrirCofre(arq) {
  cofreArquivo = arq || null; $('cofre-titulo').textContent = arq ? 'Restaurar cópia' : 'Criar senha da cópia'; $('cofre-senha').value = ''; $('cofre-senha2').value = '';
  $('cofre-senha2').classList.toggle('hidden', !!arq); $('cofre-dica').textContent = arq ? 'Digite a senha que você criou.' : 'Sem ela não dá para abrir a cópia. Guarde num lugar seguro.';
  $('btn-cofre-ok').textContent = arq ? 'Restaurar' : 'Proteger'; abrir('modal-cofre');
}
async function confirmarCofre(ev) {
  ev.preventDefault(); const senha = $('cofre-senha').value; const b = $('btn-cofre-ok');
  if (cofreArquivo) {
    b.disabled = true;
    try {
      const arq = cofreArquivo; const k = await chaveDaSenha(senha, arq.sal, arq.iter); let d = await decifrarCofre(arq, k).catch(() => { throw new Error('Senha errada.'); });
      if (d.github) { ghToken = d.github; try { const r = await ghLer(GH.priv, COFRE_ARQ); if (r.json && num(r.json.em) > num(arq.em)) d = await decifrarCofre(r.json, k); } catch (e) { /* fica com a do arquivo */ } }
      ghToken = d.github || ghToken; iaKey = d.gemini || ''; iaModelo = d.geminiModelo || IA.modeloPadrao; iaWeb = d.geminiWeb !== false; chat = Array.isArray(d.chat) ? d.chat : [];
      [['carteirapro_gh', ghToken], ['carteirapro_gemini', iaKey], ['carteirapro_gemini_modelo', iaModelo], ['carteirapro_gemini_web', iaWeb ? '1' : '0'], [COFRE_LS, JSON.stringify({ sal: arq.sal, iter: arq.iter, k, em: arq.em })]].forEach(([a, v]) => gravarLS(a, v));
      if (d.brapi) state.brapiToken = d.brapi; salvarChat(); saveState(); fechar('modal-cofre'); fechar('modal-config'); renderAll(); toast('Cópia restaurada.');
      if (ghToken) { await pullPessoal(); carregarCartoes(true); } atualizarDados(false);
    } catch (e) { toast(e.message === 'Senha errada.' ? e.message : 'Não consegui abrir essa cópia.'); } finally { b.disabled = false; }
    return;
  }
  if (senha.length < 8) return toast('Use pelo menos 8 caracteres.');
  if (senha !== $('cofre-senha2').value) return toast('As senhas não são iguais.');
  b.disabled = true;
  try {
    const sal = paraB64(crypto.getRandomValues(new Uint8Array(16))); const c = { sal, iter: COFRE_ITER, k: await chaveDaSenha(senha, sal, COFRE_ITER) };
    cofrePronto = await cifrarCofre(c); gravarLS(COFRE_LS, JSON.stringify(c)); fechar('modal-cofre'); renderCofre(); guardarCofre();
    toast('Cópia protegida.', { txt: 'Salvar arquivo', fn: salvarArquivoCofre });
  } catch (e) { toast('Não consegui proteger: ' + e.message); } finally { b.disabled = false; }
}
let cofrePronto = null;
async function salvarArquivoCofre() { const c = lerCofre(); if (!c) return abrirCofre(); await baixar('carteirapro-copia.json', JSON.stringify(cofrePronto || await cifrarCofre(c)), 'application/json'); cofrePronto = null; }
function lerArquivoCofre(ev) {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; f.text().then(t => { const j = JSON.parse(t); if (j.app !== 'carteirapro-cofre') throw 0; abrirCofre(j); }).catch(() => toast('Este arquivo não é uma cópia protegida.'));
}

// =====================================================================
// AVISOS NO IPHONE (quem envia é a rotina do repositório privado, depois de ler os bancos)
// =====================================================================
const AVISOS_ARQ = 'avisos.json', AVISOS_LS = 'carteirapro_avisos';
const AVISOS_TIPOS = { fatura: ['Fatura vencendo', 'credit-card'], provento: ['Provento caindo', 'coins'], limite: ['Limite quase cheio', 'gauge'] };
const podeAvisar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function lerAvisos() { try { return JSON.parse(lerLS(AVISOS_LS, 'null')); } catch (e) { return null; } }
const b64url = t => t.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), deB64url = t => deB64(t.replace(/-/g, '+').replace(/_/g, '/'));
async function gravarAvisos(tipos) {
  const r = await ghLer(GH.priv, AVISOS_ARQ); const cfg = r.json || {};
  if (!cfg.vapid) {
    const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    cfg.vapid = { publica: b64url(paraB64(await crypto.subtle.exportKey('raw', par.publicKey))), privada: (await crypto.subtle.exportKey('jwk', par.privateKey)).d };
  }
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription(); const chave = deB64url(cfg.vapid.publica);
  if (sub && b64url(paraB64(sub.options.applicationServerKey || new ArrayBuffer(0))) !== cfg.vapid.publica) { await sub.unsubscribe(); sub = null; }
  const algum = Object.values(tipos).some(Boolean);
  if (algum && !sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
  const antigo = (lerAvisos() || {}).endpoint; cfg.aparelhos = (cfg.aparelhos || []).filter(a => a.endpoint !== antigo && (!sub || a.endpoint !== sub.endpoint));
  if (algum) { const j = sub.toJSON(); cfg.aparelhos.push({ endpoint: j.endpoint, keys: j.keys, tipos }); }
  await ghGravar(GH.priv, AVISOS_ARQ, cfg, r.sha, 'app: avisos'); if (!algum && sub) await sub.unsubscribe();
  gravarLS(AVISOS_LS, JSON.stringify({ tipos, endpoint: algum ? sub.endpoint : null }));
}
async function alternarAviso(k) {
  if (alternarAviso.rodando) return;
  if (!podeAvisar()) return toast('Abra pelo ícone na Tela de Início para receber avisos.');
  if (!ghToken) return toast('Conecte o GitHub primeiro.');
  const atual = lerAvisos(); const ligado = atual && atual.endpoint; const tipos = ligado ? { ...atual.tipos } : Object.fromEntries(Object.keys(AVISOS_TIPOS).map(x => [x, !k || x === k]));
  if (ligado && k) tipos[k] = !tipos[k];
  alternarAviso.rodando = true;
  try {
    if (await Notification.requestPermission() !== 'granted') return toast('Avisos bloqueados. Libere em Ajustes, Notificações, CarteiraPro.');
    await gravarAvisos(tipos); if (!ligado) toast('Avisos ligados.');
  } catch (e) { toast('Não consegui mudar os avisos: ' + e.message); } finally { alternarAviso.rodando = false; renderAvisos(); renderAll(); }
}
function renderAvisos() {
  const a = lerAvisos(); $('cfg-avisos').innerHTML = Object.entries(AVISOS_TIPOS).map(([k, [n, i]]) => { const on = !!(a && a.endpoint && a.tipos[k]); return `<button type="button" data-aviso="${k}" aria-pressed="${on}" class="rounded-2xl p-3 text-center border ${on ? 'bg-violet-600 border-violet-600 text-white' : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-iosborder text-zinc-500'}"><i data-lucide="${i}" class="w-6 h-6 mx-auto"></i><span class="block text-[11px] font-semibold mt-1.5 leading-tight">${n}</span></button>`; }).join('');
  lucide.createIcons();
}

// =====================================================================
// IMPORTAR EXCEL DA ÁREA DO INVESTIDOR B3
// =====================================================================
function carregarScript(src) { return new Promise((ok, err) => { if (window.XLSX) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => err(new Error('não carregou o leitor de Excel')); document.head.appendChild(s); }); }
const semAcento = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function numBR(v) { if (typeof v === 'number') return v; let t = String(v || '').replace(/[R$\s]/g, ''); if (!t || t === '-') return 0; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); return Number(t) || 0; }
function dataB3(v) { if (v instanceof Date) return iso(new Date(v.getFullYear(), v.getMonth(), v.getDate(), 12)); const t = String(v || '').trim(); return brToISO(t.slice(0, 10)) || (/^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : null); }
function tickerB3(v) { let t = String(v || '').split(' - ')[0].trim().toUpperCase(); if (/^[A-Z]{4}\d{1,2}F$/.test(t)) t = t.slice(0, -1); return t; }
async function importarB3(ev) {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try {
    await carregarScript('lib/xlsx.full.min.js');
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
    const linhas = [];
    wb.SheetNames.forEach(n => XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '' }).forEach(r => { const o = {}; Object.keys(r).forEach(k => { o[semAcento(k)] = r[k]; }); linhas.push(o); }));
    const desde = state.desde || '2000-01-01';
    const temNeg = linhas.some(r => 'codigo de negociacao' in r);
    const novosT = [], novosP = []; let ignorados = 0;
    const existeTrade = t => state.trades.concat(novosT).some(x => x.ticker === t.ticker && x.tipo === t.tipo && Math.abs(num(x.qtd) - t.qtd) < 1e-6 && Math.abs(num(x.preco) - t.preco) < 0.01 && Math.abs(diasEntre(x.data, t.data)) <= 5);
    const existeProv = (t, d, v) => state.proventos.some(p => p.status === 'recebido' && !p.auto && p.ticker === t && (p.dataPgto ? p.dataPgto === d && Math.abs(num(p.valor) - v) < 0.02 : p.mes === ym(d)));
    linhas.forEach(r => {
      if ('codigo de negociacao' in r) {
        const t = { ticker: tickerB3(r['codigo de negociacao']), tipo: semAcento(r['tipo de movimentacao']).startsWith('v') ? 'V' : 'C', data: dataB3(r['data do negocio']), qtd: numBR(r['quantidade']), preco: numBR(r['preco']) };
        if (!t.ticker || !t.data || t.qtd <= 0 || t.preco <= 0) return;
        if (t.data <= desde || existeTrade(t)) { ignorados++; return; }
        novosT.push({ id: uid(), ...t, taxas: 0, origem: 'B3' });
      } else if ('movimentacao' in r && 'produto' in r) {
        const mov = semAcento(r['movimentacao']); const cred = semAcento(r['entrada/saida']).startsWith('c'); const d = dataB3(r['data']); const t = tickerB3(r['produto']);
        if (!t || !d) return;
        if (/rendimento|dividendo|juros sobre capital/.test(mov) && cred) {
          const v = numBR(r['valor da operacao']); if (v <= 0) return;
          if (existeProv(t, d, v)) { ignorados++; return; }
          novosP.push({ id: uid(), ticker: t, status: 'recebido', valor: v, dataPgto: d, mes: ym(d), origem: 'B3' });
        } else if (!temNeg && mov.includes('transferencia - liquidacao')) {
          const tr = { ticker: t, tipo: cred ? 'C' : 'V', data: d, qtd: numBR(r['quantidade']), preco: numBR(r['preco unitario']) };
          if (tr.qtd <= 0 || tr.preco <= 0) return;
          if (tr.data <= desde || existeTrade(tr)) { ignorados++; return; }
          novosT.push({ id: uid(), ...tr, taxas: 0, origem: 'B3' });
        }
      }
    });
    if (!novosT.length && !novosP.length) return toast(ignorados ? `Nada novo: ${ignorados} linhas já estavam no app ou são anteriores à posição inicial (${fmtD(desde)}).` : 'Não reconheci esse arquivo. Use o Excel de Negociação ou Movimentação da Área do Investidor.');
    novosT.forEach(t => { if (!state.assets.some(a => a.ticker === t.ticker)) { const r = state.radar.find(x => x.ticker === t.ticker); state.assets.push(normalizarAtivo(r ? { ...r } : { ticker: t.ticker, classe: /11$/.test(t.ticker) ? 'FII/Fiagro' : 'Ação', cotacao: t.preco, exposicao: 'Outros' })); } });
    // O extrato da B3 é o valor que caiu na conta: ele substitui o que o app tinha calculado para o mesmo dia.
    const trocados = new Set(state.proventos.filter(p => p.auto && novosP.some(n => n.ticker === p.ticker && n.dataPgto === p.dataPgto)).map(p => String(p.id)));
    state.proventos = state.proventos.filter(p => !trocados.has(String(p.id))); state.removidos = (state.removidos || []).concat([...trocados]);
    state.trades.push(...novosT); state.proventos.push(...novosP);
    saveState(); renderAll(); sincronizarTickers();
    toast(`Importado da B3: ${novosT.length} movimentações e ${novosP.length} proventos${ignorados ? ` (${ignorados} repetidos ignorados)` : ''}.`);
  } catch (e) { toast('Falha ao importar: ' + e.message); }
}

// =====================================================================
// MODAIS
// =====================================================================
let focoAntes = null;
function abrir(id) {
  if (!modalAberto()) focoAntes = document.activeElement;
  const m = $(id); m.classList.remove('hidden'); m.firstElementChild.scrollTop = 0; m.firstElementChild.style.transform = '';
  document.documentElement.classList.add('travado'); lucide.createIcons(); m.firstElementChild.focus({ preventScroll: true });
}
function fechar(id) {
  $(id).classList.add('hidden');
  if (!modalAberto()) { document.documentElement.classList.remove('travado'); if (focoAntes && focoAntes.isConnected) focoAntes.focus({ preventScroll: true }); focoAntes = null; }
}
function modalAberto() { return [...document.querySelectorAll('.sheet')].some(m => !m.classList.contains('hidden')); }

function preencherDatalists() {
  const exps = new Set(['Bancos', 'Seguros', 'Mineração', 'Petróleo', 'Energia', 'Crédito privado', 'Imóveis logísticos', 'Shoppings', 'Lajes corporativas', 'Agronegócio', 'Títulos públicos', 'Outros']);
  state.assets.concat(state.radar).forEach(a => a.exposicao && exps.add(a.exposicao));
  $('lista-exp').innerHTML = [...exps].map(e => `<option value="${esc(e)}">`).join('');
  const tks = new Set(state.assets.map(a => a.ticker).concat(state.radar.map(r => r.ticker)));
  $('lista-tickers').innerHTML = [...tks].map(t => `<option value="${esc(t)}">`).join('');
}

function toggleBlocosAtivo() {
  const rf = $('at-classe').value === 'Renda Fixa';
  $('at-bloco-rv').classList.toggle('hidden', rf); $('at-bloco-rf').classList.toggle('hidden', !rf);
  $('at-ini-preco-box').classList.toggle('hidden', rf); $('at-ini-qtd-lbl').textContent = rf ? 'Valor aplicado (R$)' : 'Quantidade';
  const idx = $('at-rf-idx').value; $('at-rf-taxa-lbl').textContent = idx === 'CDI' ? '% do CDI' : idx === 'SELIC' ? 'Spread a.a. (%)' : 'Taxa a.a. (%)';
}
function abrirAtivo(ticker) {
  preencherDatalists();
  const a = ticker ? state.assets.find(x => x.ticker === ticker) : null;
  $('ativo-titulo').textContent = a ? `Editar ${a.ticker}` : 'Novo ativo';
  $('at-orig').value = a ? a.ticker : '';
  $('at-ticker').value = a ? a.ticker : ''; $('at-classe').value = a ? a.classe : 'Ação'; $('at-nome').value = a ? a.nome : ''; $('at-setor').value = a ? a.setor : ''; $('at-exp').value = a ? a.exposicao : '';
  $('at-cot').value = a ? a.cotacao || '' : ''; $('at-dy').value = a ? a.dy12m || '' : ''; $('at-pvp').value = a && a.pvp ? a.pvp : ''; $('at-div').value = a ? a.ultimoDiv || '' : ''; $('at-freq').value = a ? a.freq : '';
  const rc = (a && a.regraCom) || { tipo: 'manual' }, rp = (a && a.regraPgto) || { tipo: 'manual' };
  $('at-rc-tipo').value = rc.tipo; $('at-rc-n').value = rc.dia || rc.n || ''; $('at-rp-tipo').value = rp.tipo; $('at-rp-n').value = rp.n || ''; $('at-rp-m').value = rp.meses ?? '';
  const rf = (a && a.rf) || { indexador: 'SELIC', taxa: 0.11 };
  $('at-rf-idx').value = rf.indexador; $('at-rf-taxa').value = rf.taxa; $('at-rf-venc').value = rf.vencimento || '';
  $('at-bloco-inicial').classList.toggle('hidden', !!a);
  $('at-ini-data').value = hojeISO(); $('at-ini-qtd').value = ''; $('at-ini-preco').value = '';
  $('btn-at-excluir').classList.toggle('hidden', !a); $('btn-at-excluir').dataset.armed = '';  $('btn-at-excluir').textContent = 'Excluir ativo';
  const h = $('at-hist');
  if (a) {
    const ts = tradesOrdenados().filter(t => t.ticker === a.ticker).reverse();
    h.innerHTML = `<p class="font-semibold">Movimentações de ${esc(a.ticker)}</p>` + (ts.length ? ts.map(t => `<div class="flex justify-between p-2 rounded-xl tile"><span>${t.tipo === 'V' ? 'Venda' : 'Compra'} • ${t.inicial ? 'posição inicial' : fmtD(t.data)}</span><span>${fmtQtd(t.qtd)} × ${fmtPreco(t.preco)}</span></div>`).join('') : '<p class="sub">Nenhuma.</p>');
    h.classList.remove('hidden');
  } else h.classList.add('hidden');
  toggleBlocosAtivo(); abrir('modal-ativo');
}
function salvarAtivo(e) {
  e.preventDefault();
  const orig = $('at-orig').value; const t = $('at-ticker').value.trim().toUpperCase();
  if (!t) return;
  if (t !== orig && state.assets.some(a => a.ticker === t)) { toast(`${t} já existe.`); return; }
  const classe = $('at-classe').value; const rf = classe === 'Renda Fixa';
  const rcT = $('at-rc-tipo').value, rpT = $('at-rp-tipo').value;
  const doRadar = state.radar.find(r => r.ticker === t);
  const dados = normalizarAtivo({
    ...(orig ? state.assets.find(a => a.ticker === orig) : {}),
    ticker: t, classe, nome: $('at-nome').value.trim() || (doRadar && doRadar.nome) || t, setor: $('at-setor').value.trim(), exposicao: $('at-exp').value.trim() || (doRadar && doRadar.exposicao) || 'Outros',
    cotacao: rf ? 1 : num($('at-cot').value) || (doRadar ? doRadar.cotacao : 0), dy12m: num($('at-dy').value), pvp: $('at-pvp').value === '' ? null : num($('at-pvp').value), ultimoDiv: num($('at-div').value), freq: $('at-freq').value.trim(),
    regraCom: rcT === 'manual' || rcT === 'ultimoDU' ? { tipo: rcT } : rcT === 'dia' ? { tipo: 'dia', dia: num($('at-rc-n').value) || 15 } : { tipo: 'nDU', n: num($('at-rc-n').value) || 1 },
    regraPgto: rpT === 'manual' ? { tipo: 'manual' } : rpT === 'du' ? { tipo: 'du', n: num($('at-rp-n').value) || 1, meses: num($('at-rp-m').value) } : { tipo: 'duApos', n: num($('at-rp-n').value) || 1 },
    rf: rf ? { indexador: $('at-rf-idx').value, taxa: num($('at-rf-taxa').value), vencimento: $('at-rf-venc').value || null } : null
  });
  if (orig) {
    state.assets = state.assets.map(a => a.ticker === orig ? dados : a);
    if (t !== orig) { state.trades.forEach(x => { if (x.ticker === orig) x.ticker = t; }); state.proventos.forEach(x => { if (x.ticker === orig) x.ticker = t; }); }
  } else {
    state.assets.push(dados);
    const q = num($('at-ini-qtd').value), pr = rf ? 1 : num($('at-ini-preco').value);
    if (q > 0 && pr > 0) state.trades.push({ id: uid(), ticker: t, tipo: 'C', data: $('at-ini-data').value || hojeISO(), qtd: q, preco: pr, taxas: 0 });
  }
  saveState(); fechar('modal-ativo'); renderAll(); toast(`${t} salvo.`); sincronizarTickers();
}

function abrirTrade(ticker, qtd, preco, tipo = 'C') {
  preencherDatalists(); tradeTipo = tipo;
  $('tr-ticker').value = ticker || ''; $('tr-data').value = $('tr-data').max = hojeISO(); $('tr-qtd').value = qtd || ''; $('tr-taxas').value = '';
  const a = ticker && infoAtivo(ticker);
  $('tr-preco').value = preco || (a && a.classe !== 'Renda Fixa' ? a.cotacao : '') || '';
  atualizarTradeUI(); abrir('modal-trade');
}
function atualizarTradeUI() {
  document.querySelectorAll('.tipo-btn').forEach(b => b.className = 'tipo-btn py-2 rounded-xl font-semibold ' + (b.dataset.tipo === tradeTipo ? (tradeTipo === 'C' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white') : 'text-zinc-500'));
  const t = $('tr-ticker').value.trim().toUpperCase(); const a = infoAtivo(t); const rf = a && a.classe === 'Renda Fixa';
  $('tr-preco-box').classList.toggle('hidden', !!rf); $('tr-qtd-lbl').textContent = rf ? 'Valor (R$)' : 'Quantidade';
  const q = num($('tr-qtd').value), p = rf ? 1 : num($('tr-preco').value), tx = num($('tr-taxas').value);
  const pos = posicoes()[t] || { qtd: 0, custo: 0, pm: 0 };
  let h = '';
  if (!t) h = 'Escolha o ativo.';
  else if (!a) h = `<strong>${esc(t)}</strong> não está cadastrado. Ao confirmar, ele é criado como ${esc(t.endsWith('11') ? 'FII' : 'ação')}; ajuste os detalhes depois em Editar.`;
  else if (tradeTipo === 'C') {
    const nq = pos.qtd + q; const npm = nq > 0 ? (pos.custo + q * p + tx) / nq : 0;
    h = `Total: <strong>${fmtBRL(q * p + tx)}</strong>` + (rf ? '' : `<br>PM ${fmtBRL(pos.pm)} → <strong class="text-emerald-500">${fmtBRL(npm)}</strong> (${fmtQtd(nq)} un)`);
  } else {
    const res = q * p - tx - Math.min(q, pos.qtd) * pos.pm;
    h = q > pos.qtd && !rf ? `<span class="text-rose-500">Você tem só ${fmtQtd(pos.qtd)}.</span>` : `Total: <strong>${fmtBRL(q * p - tx)}</strong>` + (rf ? '' : `<br>Resultado da venda: <strong class="${res >= 0 ? 'text-emerald-500' : 'text-rose-500'}">${fmtBRL(res)}</strong> (PM ${fmtBRL(pos.pm)})`);
  }
  $('tr-preview').innerHTML = h;
}
function salvarTrade(e) {
  e.preventDefault();
  const t = $('tr-ticker').value.trim().toUpperCase(); if (!t) return;
  let a = state.assets.find(x => x.ticker === t);
  if (!a) {
    const r = state.radar.find(x => x.ticker === t);
    a = normalizarAtivo(r ? { ...r } : { ticker: t, classe: t.endsWith('11') ? 'FII/Fiagro' : 'Ação', cotacao: num($('tr-preco').value), exposicao: 'Outros' });
    state.assets.push(a);
  }
  const rf = a.classe === 'Renda Fixa';
  const q = num($('tr-qtd').value), p = rf ? 1 : num($('tr-preco').value);
  if (q <= 0 || p <= 0) { toast('Informe quantidade e preço.'); return; }
  if (tradeTipo === 'V' && !rf && q > (posicoes()[t] || { qtd: 0 }).qtd + 1e-9) { toast('Quantidade maior que a posição.'); return; }
  state.trades.push({ id: uid(), ticker: t, tipo: tradeTipo, data: $('tr-data').value || hojeISO(), qtd: q, preco: p, taxas: num($('tr-taxas').value) });
  if (!rf && $('tr-data').value === hojeISO()) a.cotacao = a.cotacaoEm ? a.cotacao : p;
  saveState(); fechar('modal-trade'); renderAll(); toast(`${tradeTipo === 'C' ? 'Compra' : 'Venda'} de ${t} registrada.`); sincronizarTickers();
}

function abrirProv(modo, ticker, valor, data) {
  $('pv-modo').value = modo;
  $('prov-titulo').textContent = modo === 'anuncio' ? 'Lançar anúncio de provento' : 'Provento recebido';
  $('pv-ticker').innerHTML = state.assets.filter(a => a.classe !== 'Renda Fixa').map(a => `<option value="${esc(a.ticker)}">${esc(a.ticker)} — ${esc(a.nome)}</option>`).join('');
  if (ticker) $('pv-ticker').value = ticker;
  $('pv-bloco-anuncio').classList.toggle('hidden', modo !== 'anuncio'); $('pv-bloco-recebido').classList.toggle('hidden', modo === 'anuncio');
  $('pv-com').value = ''; $('pv-pgto').value = ''; $('pv-cota').value = '';
  $('pv-valor').value = valor || ''; $('pv-data').value = data || hojeISO();
  $('pv-hint').textContent = modo === 'anuncio' ? 'Use quando o fundo ou a empresa divulgar a data e o valor. O anúncio substitui a estimativa do mês na agenda.' : 'Valor líquido que caiu na conta.';
  abrir('modal-prov');
}
function salvarProv(e) {
  e.preventDefault();
  const modo = $('pv-modo').value; const t = $('pv-ticker').value; if (!t) return;
  if (modo === 'anuncio') {
    const com = $('pv-com').value, pg = $('pv-pgto').value, pc = num($('pv-cota').value);
    if (!com || pc <= 0) { toast('Informe Data-Com e valor por cota.'); return; }
    state.proventos.push({ id: uid(), ticker: t, status: 'anunciado', fonte: 'manual', dataCom: com, dataPgto: pg || null, porCota: pc });
    const a = state.assets.find(x => x.ticker === t); if (a) a.ultimoDiv = pc;
  } else {
    const v = num($('pv-valor').value), d = $('pv-data').value || hojeISO();
    if (v <= 0) { toast('Informe o valor.'); return; }
    state.proventos.push({ id: uid(), ticker: t, status: 'recebido', valor: v, dataPgto: d, mes: ym(d) });
  }
  saveState(); fechar('modal-prov'); renderAll(); toast('Provento salvo.');
}

function abrirRadar(ticker) {
  preencherDatalists();
  const r = ticker ? state.radar.find(x => x.ticker === ticker) : null;
  $('rd-titulo').textContent = r ? `Radar: ${r.ticker}` : 'Adicionar ao radar';
  $('rd-orig').value = r ? r.ticker : '';
  $('rd-ticker').value = r ? r.ticker : ''; $('rd-classe').value = r ? r.classe : 'FII/Fiagro'; $('rd-nome').value = r ? r.nome : ''; $('rd-exp').value = r ? r.exposicao : '';
  $('rd-dy').value = r ? r.dy12m || '' : ''; $('rd-pvp').value = r && r.pvp ? r.pvp : ''; $('rd-div').value = r ? r.ultimoDiv || '' : ''; $('rd-nota').value = r ? r.nota : '';
  $('btn-rd-excluir').classList.toggle('hidden', !r);
  abrir('modal-radar');
}
function salvarRadar(e) {
  e.preventDefault();
  const orig = $('rd-orig').value; const t = $('rd-ticker').value.trim().toUpperCase(); if (!t) return;
  const ant = orig ? state.radar.find(r => r.ticker === orig) : null;
  const classe = $('rd-classe').value;
  const r = normalizarAtivo({ ...(ant || {}), ticker: t, classe, nome: $('rd-nome').value.trim() || t, exposicao: $('rd-exp').value.trim() || 'Outros', dy12m: num($('rd-dy').value), pvp: $('rd-pvp').value === '' ? null : num($('rd-pvp').value), ultimoDiv: num($('rd-div').value), nota: $('rd-nota').value.trim(), cotacao: ant ? ant.cotacao : classe === 'Renda Fixa' ? 1 : 0, rf: classe === 'Renda Fixa' ? (ant && ant.rf) || { indexador: 'SELIC', taxa: 0.1 } : null });
  if (ant) state.radar = state.radar.map(x => x.ticker === orig ? r : x); else state.radar.push(r);
  saveState(); fechar('modal-radar'); renderAll(); sincronizarTickers();
}

function abrirConfig() {
  $('cfg-token').value = state.brapiToken || ''; $('cfg-auto').checked = !!state.autoRefresh;
  $('cfg-dia').value = state.aporte.dia; $('cfg-lim').value = state.aporte.limiteAtivo; $('cfg-lime').value = state.aporte.limiteExposicao;
  $('cfg-gh').value = ghToken; renderSyncInfo();
  renderCfgCartoes(); renderCofre(); renderAvisos();
  $('cfg-gemini').value = iaKey; $('cfg-gemini-modelo').value = iaModelo; $('cfg-gemini-web').checked = iaWeb;
  $('cfg-gemini-status').textContent = iaKey ? `Usando ${iaModelo}.` : 'Sem chave: a IA usa só as regras do app.';
  $('cfg-memoria').innerHTML = (state.iaMemoria || []).length ? state.iaMemoria.map(m => `<p class="text-xs p-2 rounded-xl bg-white dark:bg-ioscard">${esc(m)}</p>`).join('') : '<p class="sub">Nada ainda. A IA anota suas preferências conforme vocês conversam.</p>';
  const f = (mercado && mercado.fontes) || {}; const nomes = { yahoo: 'Cotações', bcb: 'Banco Central', b3: 'Proventos de ações (B3)', fnet: 'Proventos de fundos (B3)', cvm: 'CVM fundos', ipe: 'CVM fatos relevantes', tesouro: 'Tesouro', noticias: 'Notícias' };
  $('cfg-status').textContent = mercado ? `Última coleta automática ${tempoRel(Date.parse(mercado.geradoEm))}. ` + Object.entries(nomes).filter(([k]) => f[k]).map(([k, n]) => `${n}: ${f[k].ok ? 'ok' : 'falhou'}${f[k].ok && f[k].detalhe ? ' (' + f[k].detalhe + ')' : ''}`).join(' • ') : 'Ainda sem coleta automática.';
  $('cfg-versao').textContent = `CarteiraPro ${VERSAO}`;
  $('cfg-backup-info').textContent = state.lastBackup ? `Último backup: ${new Date(state.lastBackup).toLocaleDateString('pt-BR')}.` : 'Nenhum backup exportado ainda.';
  $('btn-apagar').dataset.armed = ''; $('btn-apagar').innerHTML = '<i data-lucide="trash-2" class="w-4 h-4"></i>Apagar todos os dados deste aparelho';
  abrir('modal-config');
}
function salvarConfig() {
  state.brapiToken = $('cfg-token').value.trim(); state.autoRefresh = $('cfg-auto').checked;
  state.aporte.dia = Math.min(28, Math.max(1, num($('cfg-dia').value) || 10));
  state.aporte.limiteAtivo = Math.min(100, Math.max(5, num($('cfg-lim').value) || 20));
  state.aporte.limiteExposicao = Math.min(100, Math.max(10, num($('cfg-lime').value) || 40));
  saveState();
}

// =====================================================================
// CALENDÁRIO (.ics) E BACKUP
// =====================================================================
// No iPhone, o app instalado não baixa arquivos: abre a folha de compartilhar.
async function baixar(nome, conteudo, tipo) {
  const f = new File([conteudo], nome, { type: tipo });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(f); const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000); return true;
}
async function gerarICS() {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CarteiraPro//PT-BR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:CarteiraPro'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = (d, titulo, desc, uidS) => { const dt = d.replace(/-/g, ''); const fim = iso(addDias(parseISO(d), 1)).replace(/-/g, ''); L.push('BEGIN:VEVENT', `UID:${uidS}@carteirapro`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${dt}`, `DTEND;VALUE=DATE:${fim}`, `SUMMARY:${titulo}`, `DESCRIPTION:${desc}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${titulo}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT'); };
  aportesFuturos(12).forEach(d => ev(d, 'Dia de aporte (CarteiraPro)', 'Abra o CarteiraPro e toque em IA para ver o plano do mês.', 'aporte-' + d));
  const vistos = new Set();
  eventos(hojeISO(), iso(addDias(hoje(), 90))).forEach(e => {
    if (e.dataCom && e.dataCom >= hojeISO() && !vistos.has(e.ticker + e.dataCom)) { vistos.add(e.ticker + e.dataCom); ev(e.dataCom, `Data-Com ${e.ticker}`, `Último dia para ter ${e.ticker} e receber o provento de ${e.dataPgto ? fmtD(e.dataPgto) : 'a definir'}.`, `com-${e.ticker}-${e.dataCom}`); }
  });
  L.push('END:VCALENDAR');
  if (await baixar('carteirapro-agenda.ics', L.join('\r\n'), 'text/calendar')) toast('Arquivo de calendário gerado. Abra para adicionar ao Calendário.');
}
async function exportar() {
  const ok = await baixar(`carteirapro-backup-${hojeISO()}.json`, JSON.stringify({ ...state, brapiToken: undefined, syncOk: undefined }, null, 2), 'application/json');
  if (!ok) return;
  state.lastBackup = Date.now(); saveState(); abrirConfig(); toast('Backup exportado.');
}
function importarTexto(txt) {
  try {
    const bruto = JSON.parse(txt); const novo = migrar(bruto); if (!bruto.desde) novo.desde = hojeISO();
    if (!novo.brapiToken && state.brapiToken) novo.brapiToken = state.brapiToken;
    novo.syncOk = state.syncOk; novo.theme = state.theme;
    state = novo; saveState(); fechar('modal-config'); renderAll();
    toast(`Importado: ${state.assets.length} ativos, ${state.trades.length} movimentações.`);
    if (state.autoRefresh) atualizarDados(false);
  } catch (e) { toast('Não consegui ler esse JSON: ' + e.message); }
}
function importarArquivo(ev) { const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = x => importarTexto(x.target.result); r.readAsText(f); ev.target.value = ''; }

// =====================================================================
// EVENTOS DE INTERFACE
// =====================================================================
function apagarItem(lista, id, msg) {
  const item = state[lista].find(x => String(x.id) === id); if (!item) return;
  state.removidos = (state.removidos || []).concat(id); state[lista] = state[lista].filter(x => x !== item);
  saveState(); renderAll();
  toast(msg, { txt: 'Desfazer', fn: () => { state.removidos = state.removidos.filter(x => x !== id); state[lista].push(item); saveState(); renderAll(); } });
}
function irPara(tab) { activeTab = tab; window.scrollTo({ top: 0 }); renderAll(); if (tab === 'ia') rolarChat(); if (tab === 'cartoes' || tab === 'inicio') carregarCartoes(false); }

document.addEventListener('click', ev => {
  const el = ev.target.closest('button, label, [data-goto], [data-open]'); if (!el) return;
  const d = el.dataset;
  if (d.tab) return irPara(d.tab);
  if (d.cartao) return abrirCartao(d.cartao);
  if (d.ctMes) { ccMes = d.ctMes; ccCat = null; fechar('modal-cartao'); renderCartoes(); lucide.createIcons(); $('cc-total').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (d.ccMes) { ccMes = d.ccMes; ccCat = null; renderCartoes(); return lucide.createIcons(); }
  if (d.ccDono) { ccDono = d.ccDono; renderCartoes(); return lucide.createIcons(); }
  if (d.ccCat) { ccCat = ccCat === d.ccCat ? null : d.ccCat; renderCartoes(); lucide.createIcons(); if (ccCat) $('cc-lista').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (d.gasto) return abrirGasto(d.gasto);
  if (d.gsDono) { $('gs-donos').dataset.sel = d.gsDono; const cfg = ccCfg(); document.querySelectorAll('[data-gs-dono]').forEach(b => { const on = b.dataset.gsDono === d.gsDono; const c = CC_CORES_DONO[cfg.donos.indexOf(b.dataset.gsDono) % 6]; b.classList.toggle('text-white', on); b.style.background = on ? c : ''; b.style.borderColor = on ? c : ''; }); return; }
  if (d.delRegra) { ccCfg().regras.splice(Number(d.delRegra), 1); saveState(); renderCfgCartoes(); renderAll(); return; }
  if (d.goto) return irPara(d.goto);
  if (d.open === 'modal-config') return abrirConfig();
  if (d.close) return fechar(d.close);
  if (d.filtro) { filtroClasse = d.filtro; renderCarteira(resumo()); return lucide.createIcons(); }
  if (d.trade || d.venda) { fechar('modal-noticias'); return abrirTrade(d.trade || d.venda, '', '', d.venda ? 'V' : 'C'); }
  if (d.editar) { fechar('modal-noticias'); return abrirAtivo(d.editar); }
  if (d.evo) { evoModo = d.evo; renderEvolucao(resumo()); return lucide.createIcons(); }
  if (d.irAno) { irAno = d.irAno; renderIR(); return lucide.createIcons(); }
  if (d.irCopiar) { navigator.clipboard.writeText(textoIR(dadosIR(irAno).bens[d.irCopiar], irAno)).then(() => toast('Descrição copiada.'), () => toast('Não consegui copiar.')); return; }
  if (d.aviso) return alternarAviso(d.aviso);
  if ('avisosSim' in d) return alternarAviso();
  if ('avisosNao' in d) { gravarLS('carteirapro_avisos_nao', '1'); return renderAll(); }
  if (d.tema) { state.theme = d.tema; saveState(); return renderAll(); }
  if (d.noticias) return abrirDetalhes(d.noticias);
  if (d.delTrade) return apagarItem('trades', d.delTrade, 'Movimentação apagada.');
  if (d.delProv) return apagarItem('proventos', d.delProv, 'Lançamento apagado.');
  if (d.confirmar) { const [t, dt, v] = d.confirmar.split('|'); return abrirProv('recebido', t, v, dt); }
  if (d.radarEdit) return abrirRadar(d.radarEdit);
  if (d.valor) { $('ia-valor').value = d.valor; state.aporte.valor = num(d.valor); return saveState(); }
  if (d.perfil) { state.perfil = d.perfil; state.metas = { ...PROFILES[d.perfil].metas }; saveState(); return renderAll(); }
  if (d.tipo) { tradeTipo = d.tipo; return atualizarTradeUI(); }
  if (d.pergunta) return d.pergunta === 'plano' ? perguntarIA('', true) : perguntarIA(d.pergunta, false);
  if (d.acao) { const [i, k] = d.acao.split('|').map(Number); const a = chat[i] && chat[i].json && chat[i].json.acoes && chat[i].json.acoes[k]; if (a) aplicarAcao(a); return; }
});

$('btn-refresh').addEventListener('click', () => atualizarDados(true));
$('btn-toggle-privacy').addEventListener('click', () => { state.privacyMode = !state.privacyMode; saveState(); renderAll(); });
$('btn-open-config').addEventListener('click', abrirConfig);
$('cta-ia').addEventListener('click', () => { irPara('ia'); const up = ultimoPlano(); if (!up || Date.now() - up.em > 3 * 864e5) perguntarIA('', true); });
$('btn-novo-ativo').addEventListener('click', () => abrirAtivo());
$('btn-nova-compra').addEventListener('click', () => abrirTrade());
$('form-ativo').addEventListener('submit', salvarAtivo);
$('at-classe').addEventListener('change', toggleBlocosAtivo); $('at-rf-idx').addEventListener('change', toggleBlocosAtivo);
$('btn-at-excluir').addEventListener('click', e => {
  const b = e.currentTarget; const t = $('at-orig').value;
  if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Toque de novo para apagar'; return; }
  state.removidos = (state.removidos || []).concat('asset:' + t, state.trades.filter(x => x.ticker === t).map(x => String(x.id)));
  state.assets = state.assets.filter(a => a.ticker !== t); state.trades = state.trades.filter(x => x.ticker !== t); state.proventos = state.proventos.filter(x => x.ticker !== t || x.status === 'recebido');
  saveState(); fechar('modal-ativo'); renderAll(); toast(`${t} removido.`);
});
$('form-trade').addEventListener('submit', salvarTrade);
['tr-ticker', 'tr-qtd', 'tr-preco', 'tr-taxas'].forEach(id => $(id).addEventListener('input', atualizarTradeUI));
$('btn-anuncio').addEventListener('click', () => abrirProv('anuncio'));
$('form-prov').addEventListener('submit', salvarProv);
$('btn-ics').addEventListener('click', gerarICS);
$('btn-radar-add').addEventListener('click', () => abrirRadar());
$('form-radar').addEventListener('submit', salvarRadar);
$('btn-rd-excluir').addEventListener('click', () => { const t = $('rd-orig').value; state.radar = state.radar.filter(r => r.ticker !== t); saveState(); fechar('modal-radar'); renderAll(); });
$('input-b3').addEventListener('change', importarB3);

// IA
$('form-chat').addEventListener('submit', e => { e.preventDefault(); const t = $('chat-texto').value.trim(); if (!t) return; $('chat-texto').value = ''; perguntarIA(t, /plano|aport/i.test(t) && t.length < 40); });
$('chat-texto').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('form-chat').requestSubmit(); } });
$('ia-valor').addEventListener('change', e => { const v = num(e.target.value); if (v > 0) { state.aporte.valor = v; saveState(); } });

// Metas
$('meta-renda').addEventListener('input', e => { state.metaRenda = num(e.target.value); saveState(); renderMetas(resumo()); });
['acoes', 'fiis', 'rf'].forEach(k => $('range-meta-' + k).addEventListener('input', e => { state.metas = dividirMetas(state.metas, k, num(e.target.value)); saveState(); renderMetas(resumo()); }));
['sim-aporte', 'sim-taxa', 'sim-cresc', 'sim-real'].forEach(id => $(id).addEventListener('input', e => { e.target.dataset.mexido = 1; renderMetas(resumo()); }));

// Configurações
$('btn-gh-ver').addEventListener('click', () => { const i = $('cfg-gh'); i.type = i.type === 'password' ? 'text' : 'password'; });
$('btn-gh-conectar').addEventListener('click', conectarGitHub);
$('btn-token-ver').addEventListener('click', () => { const i = $('cfg-token'); i.type = i.type === 'password' ? 'text' : 'password'; });
$('btn-cfg-testar').addEventListener('click', () => { salvarConfig(); atualizarDados(true).then(abrirConfig); });
['cfg-dia', 'cfg-lim', 'cfg-lime', 'cfg-auto', 'cfg-token'].forEach(id => $(id).addEventListener('change', () => { salvarConfig(); renderAll(); }));
$('btn-gemini-ver').addEventListener('click', () => { const i = $('cfg-gemini'); i.type = i.type === 'password' ? 'text' : 'password'; });
$('btn-gemini-salvar').addEventListener('click', async () => {
  iaKey = $('cfg-gemini').value.trim(); iaModelo = $('cfg-gemini-modelo').value.trim() || IA.modeloPadrao; iaWeb = $('cfg-gemini-web').checked;
  gravarLS('carteirapro_gemini', iaKey); gravarLS('carteirapro_gemini_modelo', iaModelo); gravarLS('carteirapro_gemini_web', iaWeb ? '1' : '0');
  if (!iaKey) { $('cfg-gemini-status').textContent = 'Sem chave: a IA usa só as regras do app.'; return renderAll(); }
  $('cfg-gemini-status').textContent = 'Testando…';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(iaModelo)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': iaKey }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Responda só: ok' }] }] }) });
    const j = await r.json().catch(() => ({}));
    $('cfg-gemini-status').textContent = r.ok ? `Conectado ao ${iaModelo}.` : `Não aceitou: ${(j.error && j.error.message) || r.status}`;
  } catch (e) { $('cfg-gemini-status').textContent = 'Sem conexão: ' + e.message; }
  renderAll();
});
$('btn-gs-salvar').addEventListener('click', salvarGasto);
$('btn-ct-salvar').addEventListener('click', salvarCartao);
$('cfg-donos').addEventListener('change', e => { const l = [...new Set(e.target.value.split(',').map(x => x.trim()).filter(Boolean))].slice(0, 6); ccCfg().donos = l.length ? l : ['Eu', 'Pais', 'Outro']; saveState(); renderCfgCartoes(); renderAll(); });
$('btn-memoria-limpar').addEventListener('click', () => { state.iaMemoria = []; saveState(); abrirConfig(); toast('Memória da IA apagada.'); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aplicarTema);
$('btn-exportar').addEventListener('click', exportar);
$('input-importar').addEventListener('change', importarArquivo);
$('btn-colar').addEventListener('click', () => importarTexto($('cfg-colar').value));
$('btn-apagar').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Toque de novo para apagar tudo (sem volta)'; return; }
  clearTimeout(sync.timer); ghToken = '';
  try { Object.keys(localStorage).filter(k => k.startsWith('carteirapro')).forEach(k => localStorage.removeItem(k)); } catch (err) { /* sem storage */ }
  location.reload();
});
document.addEventListener('change', e => { if (e.target.id === 'onb-import') importarArquivo(e); if ('cofreArquivo' in e.target.dataset) lerArquivoCofre(e); });
$('btn-ideal').addEventListener('click', abrirIdeal); $('btn-ir').addEventListener('click', abrirIR);
$('ideal-lista').addEventListener('input', e => { if (e.target.dataset.ideal) mudarIdeal(e.target.dataset.ideal, num(e.target.value)); });
$('ideal-lista').addEventListener('change', renderAll);
$('btn-ideal-iguais').addEventListener('click', () => { state.metasAtivos = {}; saveState(); renderSheetIdeal(); renderAll(); });
$('btn-cofre').addEventListener('click', () => lerCofre() ? salvarArquivoCofre() : abrirCofre()); $('form-cofre').addEventListener('submit', confirmarCofre);
// Folhas: tocar fora, Esc ou arrastar para baixo fecha.
document.querySelectorAll('.sheet').forEach(m => {
  const corpo = m.firstElementChild; corpo.tabIndex = -1; corpo.setAttribute('role', 'dialog'); corpo.setAttribute('aria-modal', 'true'); corpo.setAttribute('aria-label', (corpo.querySelector('h3') || {}).textContent || '');
  m.querySelectorAll('[data-close]').forEach(b => { if (!b.textContent.trim()) b.setAttribute('aria-label', 'Fechar'); });
  let y0 = null, dy = 0;
  m.addEventListener('click', e => { if (e.target === m) fechar(m.id); });
  corpo.addEventListener('touchstart', e => { y0 = corpo.scrollTop <= 0 && !e.target.closest('input, select, textarea, canvas, .overflow-y-auto .overflow-y-auto') ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  corpo.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy < 0 || corpo.scrollTop > 0) { y0 = null; dy = 0; } corpo.style.transform = dy > 0 ? `translateY(${dy}px)` : ''; }, { passive: true });
  corpo.addEventListener('touchend', () => { if (dy > 110) fechar(m.id); corpo.style.transform = ''; y0 = null; dy = 0; });
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const m = [...document.querySelectorAll('.sheet:not(.hidden)')].pop(); if (m) fechar(m.id); });
document.querySelectorAll('button[title], label[title]').forEach(b => b.setAttribute('aria-label', b.title));
$('btn-agenda-mais').addEventListener('click', () => { agendaDias = 90; renderAll(); });


// Puxar para atualizar
const ptr = { y0: null, dy: 0 };
window.addEventListener('touchstart', e => { ptr.y0 = window.scrollY <= 0 && !modalAberto() ? e.touches[0].clientY : null; ptr.dy = 0; }, { passive: true });
window.addEventListener('touchmove', e => {
  if (ptr.y0 == null) return; ptr.dy = e.touches[0].clientY - ptr.y0;
  if (ptr.dy > 0) { const el = $('ptr'); const k = Math.min(ptr.dy, 110); el.style.opacity = Math.min(1, k / 70); el.style.transform = `translate(-50%, ${k * 0.5}px) rotate(${k * 3}deg)`; }
}, { passive: true });
window.addEventListener('touchend', () => { if (ptr.y0 != null && ptr.dy > 75) atualizarDados(true); else setRefreshUI(refreshing); ptr.y0 = null; ptr.dy = 0; });

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (sync.timer) pushPessoal(); return; } // não espera: o iPhone congela o app
  renderAll(); if (ghToken) pullPessoal(); if (state.autoRefresh && precisaAtualizar()) atualizarDados(false);
  if (swReg) swReg.update().catch(() => {});
});
window.addEventListener('online', () => { if (ghToken) pullPessoal(); if (state.autoRefresh) atualizarDados(false); });
window.addEventListener('offline', () => { if (ghToken) sync.estado = 'offline'; renderHeader(); });

let swReg = null;
if ('serviceWorker' in navigator && window.isSecureContext) {
  const jaTinha = !!navigator.serviceWorker.controller; const inicio = Date.now(); let trocou = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    swReg = r;
    const assumir = () => { if (r.waiting && navigator.serviceWorker.controller) r.waiting.postMessage('assumir'); };
    const vigiar = w => { if (w) w.addEventListener('statechange', assumir); };
    assumir(); vigiar(r.installing); r.addEventListener('updatefound', () => vigiar(r.installing));
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && ABAS.includes(e.data.aba)) irPara(e.data.aba); });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!jaTinha || trocou) return; trocou = true;
    const livre = !modalAberto() && !iaOcupada && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if (livre && (Date.now() - inicio < 8000 || document.hidden)) location.reload();
    else { toast('Nova versão pronta.', { txt: 'Atualizar', fn: () => location.reload() }); clearTimeout(toast.t); }
  });
}
Chart.defaults.color = '#a1a1aa'; Chart.defaults.font.family = getComputedStyle(document.body).fontFamily; Chart.defaults.font.size = 11;

const abaPedida = new URLSearchParams(location.search).get('aba'); if (ABAS.includes(abaPedida)) { activeTab = abaPedida; history.replaceState(null, '', location.pathname); }
sync.hash = hashPessoal();
renderAll();
window.carteiraproIniciou();
(async () => {
  if (ghToken) { await pullPessoal(); carregarCartoes(false); }
  if (state.autoRefresh && precisaAtualizar()) await atualizarDados(false); else sincronizarTickers();
  planoAutomatico(); guardarCofre();
})();
setInterval(renderHeader, 60000);
}
