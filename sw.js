/* Permite abrir o site sem internet depois da primeira visita.
   Mude VERSAO quando trocar arquivos em dados/ ou motores/. */
const VERSAO='atlas-1f0b8129a6';
const BASE=['./','css/estilo.css','manifest.webmanifest','icones/icone.svg','js/regras-chess.js','js/pecas.js','js/nomes.js','js/temas.js','js/tabuleiro3d.js','js/app.js','js/ajustes.js','js/treino.js','js/sinc.js','js/partidas.js','js/coach.js','js/relogio.js','js/jogar.js','js/cartas.js','js/plano.js','js/livro.js','js/paginas.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('atlas-')&&x!==VERSAO).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  const guarda=r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(VERSAO).then(x=>x.put(e.request,c)))}return r};
  const fixo=/\/(dados|motores)\//.test(u.pathname);
  e.respondWith(fixo?caches.match(e.request).then(r=>r||fetch(e.request).then(guarda)):fetch(e.request).then(guarda).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):Response.error()))));
});
