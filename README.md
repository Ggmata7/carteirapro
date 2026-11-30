# CarteiraPro

App pessoal (PWA) para acompanhar carteira de ações, FIIs, FI-Infra e renda fixa da B3.

## Como funciona
- **App**: `index.html`, publicado no GitHub Pages.
- **Dados de mercado (públicos)**: `dados/mercado.json`, gerado por `coletor/coletar.py` via GitHub Actions em dias úteis (10h17, 13h17, 16h47 e 20h41 de Brasília) ou sob demanda pelo app.
  Fontes: Yahoo Finance, Banco Central (SGS), B3/FNET, CVM (dados abertos), Tesouro Transparente, Google Notícias e brapi.dev (opcional, via secret `BRAPI_TOKEN`).
- **Dados pessoais (privados)**: ficam no repositório privado `carteirapro-dados` e no aparelho. Nada de quantidade, preço médio ou valores fica aqui.
- `coletor/ativos.json`: lista de tickers acompanhados (o app atualiza sozinho).
