// Gera app.css, lib/ e a versão do cache no sw.js. Uso: npm run build (ou --conferir, que só verifica).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const raiz = path.resolve(import.meta.dirname, '..');
const conferir = process.argv.includes('--conferir');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const diferentes = [];
function gravar(arq, txt) {
  const p = path.join(raiz, arq);
  if (fs.existsSync(p) && fs.readFileSync(p, 'utf8') === txt) return;
  diferentes.push(arq);
  if (!conferir) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, txt); }
}

// 1. CSS só com as classes usadas
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cp-')), 'app.css');
execFileSync(process.execPath, [require.resolve('tailwindcss/lib/cli.js'), '-c', 'tailwind.config.cjs', '-i', 'src/estilo.css', '-o', tmp, '--minify'], { cwd: raiz, stdio: ['ignore', 'ignore', 'pipe'] });
gravar('app.css', fs.readFileSync(tmp, 'utf8').trimEnd() + '\n');

// 2. Ícones: só os que aparecem no código
const { icons } = require('lucide');
const pascal = n => n.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join('');
const fonte = ler('index.html') + ler('app.js');
const usados = {};
for (const [, n] of fonte.matchAll(/["'`]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)["'`]/g)) {
  const ic = icons[pascal(n)]; if (!ic || usados[n]) continue;
  usados[n] = ic[2].map(([tag, at]) => `<${tag} ${Object.entries(at).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
}
for (const [, n] of fonte.matchAll(/data-lucide="([a-z0-9-]+)"/g)) if (!usados[n]) throw new Error('Ícone inexistente: ' + n);
gravar('lib/icones.js', `// Gerado por tools/build.mjs a partir do Lucide 0.460 (licença ISC). Não edite.
window.lucide = (() => {
  const I = ${JSON.stringify(Object.fromEntries(Object.entries(usados).sort(([a], [b]) => a < b ? -1 : 1)))};
  function createIcons() {
    document.querySelectorAll('i[data-lucide]').forEach(el => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
      svg.setAttribute('class', el.className); if (el.id) svg.id = el.id;
      svg.innerHTML = I[el.dataset.lucide] || I['circle-dot'];
      el.replaceWith(svg);
    });
  }
  return { createIcons };
})();
`);

// 3. Bibliotecas servidas pelo próprio app
gravar('lib/chart.umd.min.js', fs.readFileSync(path.join(path.dirname(require.resolve('chart.js')), 'chart.umd.js'), 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n'));
gravar('lib/xlsx.full.min.js', fs.readFileSync(path.join(path.dirname(require.resolve('xlsx')), 'dist/xlsx.full.min.js'), 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n'));

// 4. Vigia da abertura embutido na página, liberado na política de segurança pela impressão digital
const vigia = '\n' + ler('src/inicio.js').trim().split('\n').map(l => '    ' + l).join('\n') + '\n  ';
const digital = createHash('sha256').update(vigia).digest('base64');
gravar('index.html', ler('index.html')
  .replace(/<script>[\s\S]*?<\/script>/, () => `<script>${vigia}</script>`)
  .replace(/script-src 'self'(?: 'sha256-[^']+')?/, () => `script-src 'self' 'sha256-${digital}'`));

// 5. Versão do cache = versão do app + impressão digital do conteúdo
const sw = ler('sw.js');
const versao = ler('app.js').match(/const VERSAO = '([^']+)'/)[1];
const lista = eval(sw.match(/const SHELL = (\[[^\]]+\])/)[1]).filter(f => f !== './');
const h = createHash('sha256');
for (const f of lista) h.update(fs.readFileSync(path.join(raiz, f)));
h.update(sw.replace(/const CACHE = '[^']*'/, ''));
gravar('sw.js', sw.replace(/const CACHE = '[^']*'/, `const CACHE = 'carteirapro-v${versao}-${h.digest('hex').slice(0, 8)}'`));

if (conferir && diferentes.length) { console.error(`Rode "npm run build": desatualizado(s) ${diferentes.join(', ')}`); process.exit(1); }
console.log(diferentes.length ? 'Atualizado: ' + diferentes.join(', ') : 'Tudo em dia.');
