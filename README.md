# CarteiraPro

App pessoal (PWA) para acompanhar carteira de ações, FIIs, FI-Infra e renda fixa da B3.

## Como funciona
- **App**: `index.html`, `app.js`, `app.css` e `lib/`, publicados no GitHub Pages. Não carrega nada de outros sites: abre na hora e funciona sem internet.
- **Dados de mercado (públicos)**: `dados/mercado.json`, gerado por `coletor/coletar.py` via GitHub Actions em dias úteis (10h17, 13h17, 16h47 e 20h41 de Brasília) ou sob demanda pelo app.
  Fontes: Yahoo Finance, Banco Central (SGS), B3 (dividendos das ações), B3/FNET (fundos), CVM (dados abertos), Tesouro Transparente, Google Notícias e brapi.dev (opcional, via secret `BRAPI_TOKEN`).
- **Dados pessoais (privados)**: ficam no repositório privado `carteirapro-dados` e no aparelho. Nada de quantidade, preço médio ou valores fica aqui.
- `coletor/ativos.json`: lista de tickers acompanhados (o app atualiza sozinho).

## Desenvolvimento
Precisa de Node 22 e Python 3.12.
- `npm ci`: instala as ferramentas (não vão para o app).
- `npm run build`: gera `app.css` (a partir de `src/estilo.css`), `lib/` e **a versão do cache no `sw.js`**. Rode sempre antes de publicar; o teste automático reclama se faltar.
- `npm test`: confere o build e testa app e coletor com dados inventados.
- A versão do app fica em `VERSAO`, no começo do `app.js`.
