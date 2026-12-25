#!/usr/bin/env python3
"""
CarteiraPro - coletor de dados de mercado (roda no GitHub Actions).

Fontes gratuitas, sem dado pessoal:
  - Yahoo Finance: cotação, histórico semanal e proventos dos últimos 12 meses (ações, FIIs, Fiagro, FI-Infra)
  - brapi.dev: proventos com data de pagamento (PETR4, VALE3, ITUB4, MGLU3 grátis; demais com BRAPI_TOKEN pago)
  - Banco Central (SGS): Selic meta, CDI, IPCA 12 meses
  - B3 (empresas listadas): dividendos e JCP das ações, com data de pagamento
  - B3 / FNET: avisos estruturados de rendimentos dos fundos (Data-Com, valor, pagamento) e documentos oficiais
  - CVM: valor patrimonial por cota dos FIIs (informe mensal) e FI-Infra (informe diário); fatos relevantes das companhias (IPE)
  - Tesouro Transparente: taxas e preços dos títulos do Tesouro Direto
  - Google Notícias (RSS): manchetes por ticker (só título, fonte, data e link)

Grava dados/mercado.json. Se uma fonte falhar, mantém o último valor bom.
Só usa a biblioteca padrão do Python.
"""
import base64, csv, datetime as dt, email.utils, html, io, json, os, re, sys, time, urllib.parse, urllib.request, zipfile
import xml.etree.ElementTree as ET

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARQ_ATIVOS = os.path.join(RAIZ, 'coletor', 'ativos.json')
ARQ_SAIDA = os.path.join(RAIZ, 'dados', 'mercado.json')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
BRAPI_TOKEN = os.environ.get('BRAPI_TOKEN', '').strip()
TESTE_BRAPI = {'PETR4', 'VALE3', 'ITUB4', 'MGLU3'}
AGORA = dt.datetime.now(dt.timezone.utc)
HOJE = (AGORA - dt.timedelta(hours=3)).date()  # horário de Brasília
LOG = []


def log(msg):
    LOG.append(msg)
    print(msg, flush=True)


def http(url, tentativas=3, espera=4.0, timeout=40, headers=None, binario=False):
    h = {'User-Agent': UA, 'Accept': '*/*', 'Accept-Language': 'pt-BR,pt;q=0.9'}
    h.update(headers or {})
    ultimo = None
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers=h)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                dados = r.read()
                return dados if binario else dados.decode('utf-8', 'replace')
        except Exception as e:  # noqa: BLE001
            ultimo = e
            time.sleep(espera * (i + 1))
    raise RuntimeError(f'{url[:80]}: {ultimo}')


def http_json(url, **kw):
    txt = http(url, **kw)
    if not txt.lstrip().startswith(('{', '[')):
        raise RuntimeError('resposta não é JSON (provável bloqueio anti-robô)')
    return json.loads(txt)


# ---------------------------------------------------------------- calendário B3
def pascoa(y):
    a, b, c = y % 19, y // 100, y % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mes = (h + l - 7 * m + 114) // 31
    dia = (h + l - 7 * m + 114) % 31 + 1
    return dt.date(y, mes, dia)


_FER = {}


def feriados(y):
    if y not in _FER:
        s = {dt.date(y, m, d) for m, d in [(1, 1), (4, 21), (5, 1), (9, 7), (10, 12), (11, 2), (11, 15), (11, 20), (12, 24), (12, 25), (12, 31)]}
        p = pascoa(y)
        s |= {p + dt.timedelta(days=k) for k in (-48, -47, -2, 60)}
        _FER[y] = s
    return _FER[y]


def du(d):
    return d.weekday() < 5 and d not in feriados(d.year)


def du_anterior(d):
    d -= dt.timedelta(days=1)
    while not du(d):
        d -= dt.timedelta(days=1)
    return d


def iso(d):
    return d.isoformat() if d else None


def br_para_date(s):
    try:
        return dt.datetime.strptime(s.strip()[:10], '%d/%m/%Y').date()
    except Exception:  # noqa: BLE001
        return None


def num(v):
    try:
        return float(str(v).replace(',', '.'))
    except Exception:  # noqa: BLE001
        return None


# ---------------------------------------------------------------- fontes
def macro_bcb():
    out = {}
    for chave, cod in (('selic', 432), ('cdi', 4389), ('ipca', 13522)):
        j = http_json(f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados/ultimos/1?formato=json', headers={'Cache-Control': 'no-cache', 'Pragma': 'no-cache'})
        it = j[-1]
        out[chave] = float(it['valor'].replace(',', '.'))
        out[chave + 'Data'] = iso(br_para_date(it['data']))
    return out


def indices(ant):
    """Fechamento diário do Ibovespa e CDI diário (%), para comparar com a carteira."""
    out = dict(ant or {})
    try:
        r = http_json('https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP?range=2y&interval=1d', tentativas=2)['chart']['result'][0]
        closes = r['indicators']['quote'][0]['close']
        dias = {iso(dt.datetime.fromtimestamp(s, dt.timezone.utc).date()): round(c) for s, c in zip(r['timestamp'], closes) if c}
        if dias:
            out['ibov'] = [[d, dias[d]] for d in sorted(dias)]
    except Exception as e:  # noqa: BLE001
        log(f'Ibovespa: {e}')
    try:
        de = (HOJE - dt.timedelta(days=730)).strftime('%d/%m/%Y')
        j = http_json(f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial={de}&dataFinal={HOJE.strftime("%d/%m/%Y")}', headers={'Cache-Control': 'no-cache', 'Pragma': 'no-cache'})
        if j:
            out['cdi'] = [[iso(br_para_date(x['data'])), float(x['valor'].replace(',', '.'))] for x in j]
    except Exception as e:  # noqa: BLE001
        log(f'CDI diário: {e}')
    return out


def semanal(hist):
    """Último fechamento de cada semana: suficiente para o gráfico de 12 meses e bem leve."""
    semanas = {d.isocalendar()[:2]: [iso(d), round(c, 2)] for d, c in hist}
    return [semanas[k] for k in sorted(semanas)]


def yahoo(ticker):
    j = http_json(f'https://query1.finance.yahoo.com/v8/finance/chart/{ticker}.SA?range=1y&interval=1d&events=div', tentativas=2)
    r = j['chart']['result'][0]
    m = r['meta']
    preco = m.get('regularMarketPrice')
    ant = m.get('chartPreviousClose') or m.get('previousClose')
    closes = (r.get('indicators', {}).get('quote') or [{}])[0].get('close') or []
    hist = [(dt.datetime.fromtimestamp(s, dt.timezone.utc).date(), c) for s, c in zip(r.get('timestamp') or [], closes) if c]
    closes = [c for c in closes if c]
    if len(closes) >= 2:
        ant = closes[-2]
    provs = []
    for ev in (r.get('events', {}).get('dividends') or {}).values():
        ex = dt.datetime.fromtimestamp(ev['date'], dt.timezone.utc).date()
        provs.append({'dataCom': iso(du_anterior(ex)), 'dataEx': iso(ex), 'dataPgto': None, 'valor': round(ev['amount'], 6), 'fonte': 'Yahoo'})
    return {
        'cotacao': round(preco, 2) if preco else None,
        'cotacaoEm': dt.datetime.fromtimestamp(m['regularMarketTime'], dt.timezone.utc).isoformat() if m.get('regularMarketTime') else None,
        'variacaoDia': round((preco / ant - 1) * 100, 2) if preco and ant else None,
        'nome': m.get('longName') or m.get('shortName'),
        'proventos': sorted(provs, key=lambda p: p['dataCom']),
        'historico': semanal(hist),
    }


def brapi_dividendos(ticker):
    if ticker not in TESTE_BRAPI and not BRAPI_TOKEN:
        return None
    q = '?dividends=true' + ('' if ticker in TESTE_BRAPI else '&token=' + urllib.parse.quote(BRAPI_TOKEN))
    try:
        j = http_json(f'https://brapi.dev/api/quote/{ticker}{q}', tentativas=2)
    except Exception as e:  # noqa: BLE001
        log(f'  brapi {ticker}: {e}')
        return None
    res = (j.get('results') or [{}])[0]
    cash = ((res.get('dividendsData') or {}).get('cashDividends')) or []
    out = []
    lim0, lim1 = HOJE - dt.timedelta(days=400), HOJE + dt.timedelta(days=150)
    for c in cash:
        dc = (c.get('lastDatePrior') or '')[:10]
        if not dc:
            continue
        d = dt.date.fromisoformat(dc)
        if not (lim0 <= d <= lim1):
            continue
        out.append({'dataCom': dc, 'dataPgto': (c.get('paymentDate') or '')[:10] or None, 'valor': round(float(c.get('rate') or 0), 6), 'tipo': c.get('label') or '', 'fonte': 'brapi'})
    return sorted(out, key=lambda p: p['dataCom'])


B3_CIA = 'https://sistemaswebb3-listados.b3.com.br/listedCompaniesProxy/CompanyCall/GetListedSupplementCompany/'
ISIN_TIPO = {'3': 'ACNOR', '4': 'ACNPR', '5': 'ACNPA', '6': 'ACNPB', '11': 'CDAM'}


def b3_proventos(ticker):
    """Dividendos e JCP oficiais de uma ação (Data-Com, pagamento, valor bruto e tipo)."""
    corpo = base64.b64encode(json.dumps({'issuingCompany': ticker[:4], 'language': 'pt-br'}).encode()).decode()
    j = http_json(B3_CIA + corpo, tentativas=2)
    if isinstance(j, str):
        j = json.loads(j)
    cia = (j[0] if isinstance(j, list) else j) if j else {}
    marca = ISIN_TIPO.get(ticker[4:])
    out, lim0, lim1 = [], HOJE - dt.timedelta(days=400), HOJE + dt.timedelta(days=400)
    for c in cia.get('cashDividends') or []:
        com, pg = br_para_date(c.get('lastDatePrior') or ''), br_para_date(c.get('paymentDate') or '')
        valor = num(str(c.get('rate') or '').replace('.', '').replace(',', '.'))
        if not marca or marca not in (c.get('assetIssued') or c.get('isinCode') or '') or not com or not valor or not lim0 <= com <= lim1:
            continue
        rot = (c.get('label') or '').upper()
        tipo = 'JCP' if 'JRS' in rot or 'JUROS' in rot else 'Dividendo' if 'DIVID' in rot else rot.capitalize()
        out.append({'dataCom': iso(com), 'dataPgto': iso(pg) if pg and pg.year < 9999 else None, 'valor': round(valor, 6), 'tipo': tipo, 'fonte': 'B3'})
    return sorted(out, key=lambda p: p['dataCom'])


FNET = 'https://fnet.bmfbovespa.com.br/fnet/publico'


def fnet_docs(cnpj):
    q = urllib.parse.urlencode({'d': 1, 's': 0, 'l': 10, 'o[0][dataEntrega]': 'desc', 'cnpjFundo': cnpj})
    j = http_json(f'{FNET}/pesquisarGerenciadorDocumentosDados?{q}', tentativas=3, espera=6, headers={'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'Referer': f'{FNET}/abrirGerenciadorDocumentosCVM'})
    return j.get('data') or []


def fnet_rendimento(doc_id, ticker):
    txt = http(f'{FNET}/downloadDocumento?id={doc_id}', tentativas=3, espera=6)
    if not txt.lstrip().startswith('<'):
        try:
            txt = base64.b64decode(txt).decode('utf-8', 'replace')
        except Exception:  # noqa: BLE001
            return []
    txt = re.sub(r'^﻿', '', txt.strip())
    raiz = ET.fromstring(txt.encode('utf-8'))
    out = []
    for p in raiz.iter('Provento'):
        cod = (p.findtext('CodNegociacao') or '').strip().upper()
        if cod != ticker:
            continue
        for r in list(p.iter('Rendimento')) + list(p.iter('Amortizacao')):
            dc, val, pg = r.findtext('DataBase'), num(r.findtext('ValorProvento')), r.findtext('DataPagamento')
            if dc and val:
                out.append({'dataCom': dc.strip()[:10], 'dataPgto': (pg or '').strip()[:10] or None, 'valor': val, 'tipo': 'Rendimento' if r.tag == 'Rendimento' else 'Amortização', 'fonte': 'B3/FNET'})
    return out


def cvm_zip(url):
    z = zipfile.ZipFile(io.BytesIO(http(url, binario=True, timeout=120)))
    return {n: z.read(n).decode('latin1') for n in z.namelist()}


def cvm_fii(cnpjs_por_ticker, tickers_sem_cnpj):
    """Valor patrimonial por cota e DY mensal (informe mensal FII). Descobre CNPJ pelo ISIN."""
    arqs = None
    for ano in (HOJE.year, HOJE.year - 1):
        try:
            arqs = cvm_zip(f'https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_{ano}.zip')
            break
        except Exception as e:  # noqa: BLE001
            log(f'  CVM FII {ano}: {e}')
    if not arqs:
        return {}, {}
    geral = next(v for k, v in arqs.items() if 'geral' in k)
    comp = next(v for k, v in arqs.items() if 'complemento' in k)
    descobertos = {}
    for r in csv.DictReader(io.StringIO(geral), delimiter=';'):
        isin = (r.get('Codigo_ISIN') or '').upper()
        for t in tickers_sem_cnpj:
            if isin.startswith('BR' + t[:4]) and 'CTF' in isin:
                descobertos[t] = re.sub(r'\D', '', r['CNPJ_Fundo_Classe'])
    alvo = {re.sub(r'\D', '', c): t for t, c in {**cnpjs_por_ticker, **descobertos}.items()}
    ult = {}
    for r in csv.DictReader(io.StringIO(comp), delimiter=';'):
        c = re.sub(r'\D', '', r['CNPJ_Fundo_Classe'])
        if c in alvo and (c not in ult or r['Data_Referencia'] >= ult[c]['Data_Referencia']):
            ult[c] = r
    info = {}
    for c, r in ult.items():
        info[alvo[c]] = {
            'vpCota': num(r.get('Valor_Patrimonial_Cotas')),
            'vpData': r.get('Data_Referencia'),
            'dyMesCVM': round((num(r.get('Percentual_Dividend_Yield_Mes')) or 0) * 100, 3),
            'patrimonio': num(r.get('Patrimonio_Liquido')),
            'cotistas': int(num(r.get('Total_Numero_Cotistas')) or 0) or None,
        }
    return info, descobertos


def cvm_fi_diario(cnpjs_por_ticker):
    """Valor da cota (informe diário) para FI-Infra e outros fundos fora do informe de FII."""
    alvo = {re.sub(r'\D', '', c): t for t, c in cnpjs_por_ticker.items()}
    if not alvo:
        return {}
    info = {}
    for k in range(0, 2):
        ref = (HOJE.replace(day=1) - dt.timedelta(days=1)).replace(day=1) if k else HOJE.replace(day=1)
        try:
            arqs = cvm_zip(f'https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS/inf_diario_fi_{ref:%Y%m}.zip')
        except Exception as e:  # noqa: BLE001
            log(f'  CVM diário {ref:%Y%m}: {e}')
            continue
        for txt in arqs.values():
            rd = csv.DictReader(io.StringIO(txt), delimiter=';')
            col_cnpj = next((c for c in rd.fieldnames if c.startswith('CNPJ_FUNDO')), None)
            for r in rd:
                c = re.sub(r'\D', '', r.get(col_cnpj) or '')
                if c in alvo:
                    t = alvo[c]
                    if t not in info or r['DT_COMPTC'] >= info[t]['vpData']:
                        info[t] = {'vpCota': num(r['VL_QUOTA']), 'vpData': r['DT_COMPTC'], 'patrimonio': num(r.get('VL_PATRIM_LIQ')), 'cotistas': int(num(r.get('NR_COTST')) or 0) or None}
        if len(info) == len(alvo):
            break
    return info


def cvm_ipe(tickers_acoes):
    """Fatos relevantes e comunicados das companhias (últimos 30 dias)."""
    if not tickers_acoes:
        return {}
    fca = cvm_zip(f'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_{HOJE.year}.zip')
    vm = next(v for k, v in fca.items() if 'valor_mobiliario' in k)
    cnpj_t = {}
    for r in csv.DictReader(io.StringIO(vm), delimiter=';'):
        t = (r.get('Codigo_Negociacao') or '').strip().upper()
        if t in tickers_acoes:
            cnpj_t.setdefault(re.sub(r'\D', '', r['CNPJ_Companhia']), set()).add(t)
    ipe = cvm_zip(f'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/IPE/DADOS/ipe_cia_aberta_{HOJE.year}.zip')
    txt = next(iter(ipe.values()))
    lim = iso(HOJE - dt.timedelta(days=30))
    out = {}
    cats = ('Fato Relevante', 'Comunicado ao Mercado', 'Aviso aos Acionistas')
    for r in csv.DictReader(io.StringIO(txt), delimiter=';'):
        c = re.sub(r'\D', '', r['CNPJ_Companhia'])
        if c not in cnpj_t or r['Categoria'] not in cats or (r.get('Data_Entrega') or '') < lim:
            continue
        for t in cnpj_t[c]:
            out.setdefault(t, []).append({'titulo': f"{r['Categoria']}: {r.get('Assunto') or r.get('Tipo') or ''}".strip(': '), 'data': r['Data_Entrega'], 'link': r['Link_Download'], 'fonte': 'CVM'})
    for t in out:
        vistos, lista = set(), []
        for d in sorted(out[t], key=lambda x: x['data'], reverse=True):
            if d['titulo'] + d['data'] in vistos:
                continue
            vistos.add(d['titulo'] + d['data'])
            lista.append(d)
        out[t] = lista[:6]
    return out


def tesouro():
    txt = http('https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/PrecoTaxaTesouroDireto.csv', timeout=180)
    linhas = list(csv.DictReader(io.StringIO(txt), delimiter=';'))
    datas = [br_para_date(r['Data Base']) for r in linhas]
    ult = max(d for d in datas if d)
    out = []
    for r, d in zip(linhas, datas):
        if d != ult:
            continue
        venc = br_para_date(r['Data Vencimento'])
        out.append({'titulo': r['Tipo Titulo'].strip(), 'vencimento': iso(venc), 'taxaCompra': num(r['Taxa Compra Manha']), 'taxaVenda': num(r['Taxa Venda Manha']), 'puCompra': num(r['PU Compra Manha']), 'puVenda': num(r['PU Venda Manha'])})
    out.sort(key=lambda x: (x['titulo'], x['vencimento'] or ''))
    return {'data': iso(ult), 'titulos': out}


# Como cada empresa ou fundo aparece nas manchetes. Para os demais, o nome sai do cadastro do Yahoo.
APELIDOS = {'BBAS': ['Banco do Brasil', 'BB'], 'BBDC': ['Bradesco'], 'ITUB': ['Itaú'], 'VALE': ['Vale'], 'BBSE': ['BB Seguridade'], 'TAEE': ['Taesa'], 'PETR': ['Petrobras'], 'BTLG': ['BTG Pactual Logística'],
            'HGLG': ['Pátria Log', 'CSHG Logística'], 'KNCA': ['Kinea Crédito Agro'], 'KNCR': ['Kinea Rendimentos'], 'JURO': ['Sparta Infra'], 'SNEL': ['Suno Energias Limpas'], 'MXRF': ['Maxi Renda'], 'ITSA': ['Itaúsa'],
            'WEGE': ['WEG'], 'B3SA': ['B3'], 'ABEV': ['Ambev'], 'EGIE': ['Engie'], 'CMIG': ['Cemig'], 'SANB': ['Santander'], 'CPLE': ['Copel'], 'SAPR': ['Sanepar'], 'XPML': ['XP Malls'], 'VISC': ['Vinci Shopping']}
GENERICAS = {'fundo', 'de', 'do', 'da', 'e', 'investimento', 'investimentos', 'imobiliário', 'imobiliario', 'imobiliaro', 'fii', 'fiagro', 's.a.', 'sa', 's/a', '-', 'companhia', 'cia', 'cia.', 'banco'}


def termos(ticker, nome=None):
    raiz = ticker[:4]
    if raiz in APELIDOS:
        return [ticker, raiz] + APELIDOS[raiz]
    ps = [p for p in re.split(r'\s+', nome or '') if p and p.lower() not in GENERICAS]
    return [ticker, raiz] + ([' '.join(ps[:2])] if ps and ps[0].upper()[:4] != raiz else [])


def relevante(titulo, lista):
    return any(re.search(r'(?<!\w)' + re.escape(t) + r'(?!\w)' if len(t) < 5 or t == lista[0] else re.escape(t), titulo) for t in lista)


def noticias(ticker, nome=None, n=6):
    nomes = termos(ticker, nome)
    busca = ' OR '.join(f'"{t}"' for t in [ticker] + [t for t in nomes[2:] if len(t) > 4])
    q = urllib.parse.quote(f'({busca}) when:14d')
    txt = http(f'https://news.google.com/rss/search?q={q}&hl=pt-BR&gl=BR&ceid=BR:pt-419', tentativas=2)
    raiz = ET.fromstring(txt.encode('utf-8'))
    out, vistos = [], set()
    for it in raiz.iter('item'):
        titulo = html.unescape(it.findtext('title') or '').strip()
        fonte = (it.findtext('source') or '').strip()
        if fonte and titulo.endswith(' - ' + fonte):
            titulo = titulo[: -len(fonte) - 3]
        chave = titulo.lower()[:70]
        if not titulo or chave in vistos or not relevante(titulo, nomes):
            continue
        vistos.add(chave)
        try:
            data = email.utils.parsedate_to_datetime(it.findtext('pubDate')).astimezone(dt.timezone.utc).isoformat()
        except Exception:  # noqa: BLE001
            data = None
        out.append({'titulo': titulo, 'fonte': fonte, 'data': data, 'link': it.findtext('link')})
    out.sort(key=lambda x: x['data'] or '', reverse=True)
    return out[:n]


def mesclar_proventos(*listas):
    """Junta proventos de várias fontes; para a mesma Data-Com e valor, a fonte oficial ganha.
    Parcelas iguais com datas de pagamento diferentes continuam separadas."""
    prio = {'B3/FNET': 4, 'B3': 3, 'brapi': 2, 'Yahoo': 1}
    todos = sorted((p for lista in listas for p in lista or []), key=lambda p: (-prio.get(p['fonte'], 0), p.get('dataPgto') is None))
    res = []
    for p in todos:
        iguais = [x for x in res if x['dataCom'] == p['dataCom'] and abs(x['valor'] - p['valor']) < 0.0001]
        if any(not p.get('dataPgto') or x.get('dataPgto') == p['dataPgto'] or x['fonte'] != p['fonte'] for x in iguais):
            for x in iguais:
                if not x.get('dataPgto'):
                    x['dataPgto'] = p.get('dataPgto')
            continue
        res.append(dict(p))
    # A fonte oficial da B3 lista tudo o que foi pago numa Data-Com: nela, as demais só sobram se ela não falar nada.
    # O Yahoo soma ou ajusta valores: só vale para as Datas-Com que nenhuma outra fonte tem.
    b3 = {p['dataCom'] for p in res if p['fonte'].startswith('B3')}
    oficiais = {p['dataCom'] for p in res if p['fonte'] != 'Yahoo'}
    res = [p for p in res if p['fonte'].startswith('B3') or (p['fonte'] == 'brapi' and p['dataCom'] not in b3) or (p['fonte'] == 'Yahoo' and p['dataCom'] not in oficiais)]
    return sorted(res, key=lambda p: (p['dataCom'], p.get('dataPgto') or ''))


# ---------------------------------------------------------------- principal
def main():
    cfg = json.load(open(ARQ_ATIVOS, encoding='utf-8'))
    try:
        ant = json.load(open(ARQ_SAIDA, encoding='utf-8'))
    except Exception:  # noqa: BLE001
        ant = {}
    ant_ativos = ant.get('ativos', {})
    fontes = ant.get('fontes', {})

    def marcar(nome, ok, extra=''):
        fontes[nome] = {**fontes.get(nome, {}), 'ok': ok, 'tentativa': AGORA.isoformat(), **({'sucesso': AGORA.isoformat()} if ok else {}), 'detalhe': extra}

    def vencido(nome, horas):
        s = (fontes.get(nome) or {}).get('sucesso')
        return not s or (AGORA - dt.datetime.fromisoformat(s)).total_seconds() > horas * 3600

    ativos_cfg = {a['ticker'].upper(): a for a in cfg['ativos']}
    saida = {t: dict(ant_ativos.get(t, {})) for t in ativos_cfg}
    for t, a in ativos_cfg.items():
        saida[t]['classe'] = a.get('classe')
        if a.get('cnpj'):
            saida[t]['cnpj'] = re.sub(r'\D', '', a['cnpj'])

    # 1. Macro
    try:
        macro = macro_bcb(); marcar('bcb', True)
    except Exception as e:  # noqa: BLE001
        macro = ant.get('macro', {}); marcar('bcb', False, str(e)); log(f'BCB: {e}')

    # 2. Cotações + proventos (Yahoo) e proventos com pagamento (brapi)
    ok_y, ok_b, acoes = 0, 0, [t for t, a in ativos_cfg.items() if a.get('classe') == 'Ação']
    for t in ativos_cfg:
        try:
            y = yahoo(t)
            s = saida[t]
            for k in ('cotacao', 'cotacaoEm', 'variacaoDia', 'nome', 'historico'):
                if y.get(k) not in (None, []):
                    s[k] = y[k]
            s['_yahoo'] = y['proventos']
            ok_y += 1
        except Exception as e:  # noqa: BLE001
            log(f'Yahoo {t}: {e}')
            saida[t]['_yahoo'] = saida[t].get('proventos')  # sem a fonte hoje: mantém o que já se sabia
        b = brapi_dividendos(t)
        if b is not None:
            saida[t]['_brapi'] = b
        if t in acoes:
            try:
                saida[t]['_b3'] = b3_proventos(t); ok_b += bool(saida[t]['_b3'])
            except Exception as e:  # noqa: BLE001
                log(f'B3 {t}: {e}')
                saida[t]['_b3'] = [p for p in saida[t].get('proventos', []) if p['fonte'] == 'B3']
        time.sleep(0.6)
    marcar('b3', ok_b > 0 or not acoes, f'{ok_b}/{len(acoes)}')
    marcar('yahoo', ok_y > 0, f'{ok_y}/{len(ativos_cfg)}')

    # 3. CVM: VP por cota (1x por dia)
    fundos = {t: a for t, a in ativos_cfg.items() if a.get('classe') in ('FII/Fiagro', 'FI-Infra')}
    if vencido('cvm', 20):
        try:
            fii_cnpj = {t: saida[t]['cnpj'] for t in fundos if saida[t].get('cnpj')}
            sem = [t for t in fundos if not saida[t].get('cnpj')]
            info, desc = cvm_fii(fii_cnpj, sem)
            for t, c in desc.items():
                saida[t]['cnpj'] = c
            faltam = {t: saida[t]['cnpj'] for t in fundos if saida[t].get('cnpj') and t not in info}
            info.update(cvm_fi_diario(faltam))
            for t, i in info.items():
                saida[t].update({k: v for k, v in i.items() if v is not None})
            marcar('cvm', True, f'{len(info)} fundos')
        except Exception as e:  # noqa: BLE001
            marcar('cvm', False, str(e)); log(f'CVM fundos: {e}')

    # 4. B3/FNET: rendimentos oficiais e documentos dos fundos
    ok_f = 0
    for t in fundos:
        c = saida[t].get('cnpj')
        if not c:
            continue
        try:
            docs = fnet_docs(c)
            cache = {p['id']: p for p in saida[t].get('_fnetCache', [])}
            provs, lista_docs = [], []
            for d in docs:
                did = d['id']
                tipo = d.get('tipoDocumento') or d.get('categoriaDocumento') or 'Documento'
                lista_docs.append({'titulo': f"{d.get('categoriaDocumento', '')}: {tipo}".strip(': '), 'data': iso(br_para_date(d.get('dataEntrega') or '')) or d.get('dataReferencia'), 'link': f'{FNET}/exibirDocumento?id={did}', 'fonte': 'B3/FNET'})
                if 'Estruturado' in (d.get('categoriaDocumento') or '') and 'Rendimento' in tipo:
                    if did not in cache:
                        time.sleep(2.5)
                        cache[did] = {'id': did, 'provs': fnet_rendimento(did, t)}
                    provs += cache[did]['provs']
            saida[t]['_fnet'] = provs
            saida[t]['_fnetCache'] = list(cache.values())[-12:]
            saida[t]['documentos'] = lista_docs[:6]
            ok_f += 1
        except Exception as e:  # noqa: BLE001
            log(f'FNET {t}: {e}')
            saida[t]['_fnet'] = [p for x in saida[t].get('_fnetCache', []) for p in x['provs']]
        time.sleep(3)
    marcar('fnet', ok_f > 0 or not fundos, f'{ok_f}/{len(fundos)}')

    # 5. CVM IPE: fatos relevantes das ações (1x por dia)
    if vencido('ipe', 20):
        try:
            docs = cvm_ipe(set(acoes))
            for t in acoes:
                saida[t]['documentos'] = docs.get(t, [])
            marcar('ipe', True)
        except Exception as e:  # noqa: BLE001
            marcar('ipe', False, str(e)); log(f'CVM IPE: {e}')

    # 6. Notícias (a cada execução, leve)
    ok_n = 0
    for t in ativos_cfg:
        try:
            saida[t]['noticias'] = noticias(t, saida[t].get('nome')); ok_n += 1
        except Exception as e:  # noqa: BLE001
            log(f'Notícias {t}: {e}')
        time.sleep(0.8)
    marcar('noticias', ok_n > 0, f'{ok_n}/{len(ativos_cfg)}')

    # 7. Tesouro (1x por dia)
    tes = ant.get('tesouro')
    if vencido('tesouro', 20):
        try:
            tes = tesouro(); marcar('tesouro', True, tes['data'])
        except Exception as e:  # noqa: BLE001
            marcar('tesouro', False, str(e)); log(f'Tesouro: {e}')

    # 8. Consolidar proventos e indicadores
    lim_hist = iso(HOJE - dt.timedelta(days=400))
    for t, s in saida.items():
        provs = mesclar_proventos(s.pop('_fnet', None), s.pop('_b3', None), s.pop('_brapi', None), s.pop('_yahoo', None)) or s.get('proventos', [])
        provs = [p for p in provs if p['dataCom'] >= lim_hist]
        s['proventos'] = provs
        ano = iso(HOJE - dt.timedelta(days=365))
        ult12 = [p for p in provs if ano <= p['dataCom'] <= iso(HOJE) and p.get('tipo') != 'Amortização']
        if s.get('cotacao') and ult12:
            s['dy12m'] = round(sum(p['valor'] for p in ult12) / s['cotacao'] * 100, 2)
            s['proventos12m'] = round(sum(p['valor'] for p in ult12), 4)
        passados = [p for p in provs if p['dataCom'] <= iso(HOJE) and p.get('tipo') != 'Amortização']
        if passados:
            u = passados[-1]
            s['ultimoProvento'] = u
        if s.get('vpCota') and s.get('cotacao'):
            s['pvp'] = round(s['cotacao'] / s['vpCota'], 3)

    resultado = {
        'versao': 1,
        'geradoEm': AGORA.isoformat(),
        'macro': macro,
        'indices': indices(ant.get('indices')),
        'tesouro': tes,
        'ativos': dict(sorted(saida.items())),
        'fontes': fontes,
        'log': LOG[-40:],
    }
    os.makedirs(os.path.dirname(ARQ_SAIDA), exist_ok=True)
    with open(ARQ_SAIDA, 'w', encoding='utf-8') as f:
        json.dump(resultado, f, ensure_ascii=False, separators=(',', ':'))
    log(f'OK: {len(saida)} ativos, fontes: ' + ', '.join(f"{k}={'ok' if v.get('ok') else 'falhou'}" for k, v in fontes.items()))


if __name__ == '__main__':
    main()
