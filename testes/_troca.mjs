import * as pw from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const [velho,...novos]=process.argv.slice(2);
const est=JSON.stringify({version:2,theme:'dark',autoRefresh:true,desde:'2026-01-01',perfil:'moderado',brapiToken:'',assets:[{ticker:'TEST3',nome:'E',classe:'Ação',exposicao:'x',cotacao:50}],trades:[{id:'t1',ticker:'TEST3',tipo:'C',data:'2026-02-01',qtd:100,preco:45,taxas:0}],proventos:[]});
await Promise.all(['chromium','webkit'].map(async m=>{const nav=await pw[m].launch().catch(e=>console.log(m,'indisponivel'));if(!nav)return;
 await Promise.all(novos.flatMap(novo=>[0,1200].map(async lento=>{let R=velho,L=0;const lin=[];
  const srv=http.createServer((q,r)=>{const f=path.join(R,q.url.split('?')[0].replace(/\/$/,'/index.html'));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
   setTimeout(()=>{r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain','cache-control':'no-cache'});r.end(fs.readFileSync(f))},/lib\/|app\.js/.test(q.url)?L:0)}).listen(0);
  const U=`http://localhost:${srv.address().port}/`;const c=await nav.newContext({...pw.devices['iPhone 14'],defaultBrowserType:undefined});const p=await c.newPage();let er=[];
  p.on('pageerror',e=>er.push(e.message.slice(0,150)));p.on('requestfailed',r=>{if(r.url().startsWith(U))er.push('falhou '+r.url().replace(U,'')+' '+r.failure()?.errorText)});
  await p.addInitScript(e=>{localStorage.carteirapro_v2||=e},est);
  const ver=async k=>lin.push(`[${m}] ${path.basename(novo)} lento=${lento} ${k}:`,await p.evaluate(async()=>[document.querySelector('#kpi-total')?.textContent,document.querySelectorAll('i[data-lucide]').length+' sem ícone',!!document.querySelector('#falha-inicio'),await caches.keys(),!!navigator.serviceWorker.controller]).then(JSON.stringify).catch(e=>e.message.slice(0,120)),JSON.stringify(er.splice(0)));
  await p.goto(U).catch(e=>er.push(e.message));await p.evaluate(()=>navigator.serviceWorker.register('sw.js').then(()=>0));await p.waitForTimeout(2500);await p.goto(U);await ver('velho');
  R=novo;L=lento;for(let k=1;k<4;k++){await p.goto(U,{waitUntil:'commit'}).catch(e=>er.push(e.message.slice(0,100)));await p.waitForTimeout(1200+lento);await ver('abertura '+k);await p.waitForTimeout(k==1?6000:500);await ver('   depois '+k)}
  await c.close();srv.close();console.log(lin.join('\n'))})));
 await nav.close()}));
