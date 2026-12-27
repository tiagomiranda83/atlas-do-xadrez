const $=id=>document.getElementById(id),RM=matchMedia('(prefers-reduced-motion: reduce)').matches,LOCAL=!!window.LOCAL,SITE=!!window.SITE,API=LOCAL||SITE,SERVED=API&&/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const DT=SITE?'dados/':'';const DM=SITE?'motores/':'m/';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const nf=n=>n.toLocaleString('pt-BR');
const ls={get(k,d){try{const v=localStorage.getItem('atlas.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('atlas.'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('atlas.'+k)}catch(e){}}};
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
let notPt=ls.get('notPt',true);
const PTL={K:'R',Q:'D',R:'T',B:'B',N:'C'},EN={R:'K',D:'Q',T:'R',B:'B',C:'N'};
const pt=s=>notPt&&s?s.replace(/[KQRBN]/g,c=>PTL[c]):s;

/* ---------- dados ---------- */
let pack=null;const cache=new Map();
async function raw(n){if(!LOCAL){const r=await fetch(SITE?DT+n:(/^t\//.test(n)?n:'d/'+n));if(!r.ok)throw Error('dados '+r.status);return r.json()}
 if(!pack)pack=(async()=>{const b=Uint8Array.from(atob($('pack').textContent.trim()),c=>c.charCodeAt(0));return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text())})();
 return JSON.parse((await pack)[n])}
function data(n){if(!cache.has(n)){const p=raw(n);cache.set(n,p);p.catch(()=>cache.delete(n))}return cache.get(n)}
const h32=(s,x=2166136261)=>{for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return x>>>0};
const epd=f=>f.split(' ').slice(0,4).join(' ');
let NAMES=[],POS=[],byHash=new Map(),PL=[],PATH=[];
const posOf=f=>{const v=byHash.get(h32(epd(f)).toString(36));return v===undefined?-1:v};
const edges=i=>i>=0&&POS[i][4]?POS[i][4].split(' ').map(t=>{const k=t.lastIndexOf(':');return {san:t.slice(0,k),id:+t.slice(k+1)}}):[];
const own=i=>i>=0&&POS[i][1]>=0?NAMES[POS[i][1]]:null;
const nameOf=i=>{let g=0;while(i>=0&&POS[i][1]<0&&g++<60)i=POS[i][2];return own(i)};
const ahead=i=>i>=0?POS[i][3]:0;
async function stats(fen){const e=epd(fen),k=h32(e),id=k.toString(36)+'.'+h32(e,0x9747b28c).toString(36);const s=await data('p'+k%16+'.json');if(!s.ix)s.ix=new Map(s.map(r=>[r[0],r]));return s.ix.get(id)||null}
async function gameRec(i){const s=await data('g'+i%16+'.json');return s[(i-i%16)/16]}
const who=i=>PL[i]?PL[i][0]:'?';

/* ---------- partida ---------- */
const game=new Chess();
let line=[],ply=0,flipped=false,selected=null,base=null,meta=null,view3=false,tab='lances',last3=null;
let S0=START,TR=null;
const fenAt=p=>p?line[p-1].fen:S0;
function mk(m,f0,prev){const f1=game.fen(),id=posOf(f1);return {san:m.san,from:m.from,to:m.to,color:m.color,piece:m.piece,captured:m.captured,flags:m.flags,promotion:m.promotion,f0,fen:f1,id,say:dizer(m),mot:motifs(m,f0,f1,prev),ev:null,jd:null}}
function setLine(sans,p,f0){S0=f0||START;game.load(S0);line=[];for(const s of sans){const f0=game.fen(),m=game.move(s);if(!m)break;line.push(mk(m,f0,line[line.length-1]))}go(p==null?line.length:p)}
function go(p){p=Math.max(0,Math.min(line.length,p));const fwd=p===ply+1?line[p-1]:null;ply=p;game.load(fenAt(p));selected=null;refresh(fwd)}
function play(a){const f0=fenAt(ply);game.load(f0);const m=game.move(a);if(!m){game.load(f0);return false}
 if(line[ply]&&line[ply].san===m.san){go(ply+1);return true}
 if(ply<line.length&&!base&&meta)base={sans:line.map(x=>x.san),ply,meta,i:S0};
 const it=mk(m,f0,line[ply-1]);line=line.slice(0,ply);line.push(it);ply++;selected=null;refresh(it);return true}
const over=()=>game.game_over()||rep()>=3;
const rep=()=>{const k=epd(fenAt(ply));let n=0;for(let i=0;i<=ply;i++)if(epd(fenAt(i))===k)n++;return n};
function openName(p){for(let i=p;i>0;i--)if(line[i-1]){const n=own(line[i-1].id);if(n)return {n,at:i}}return null}
const off0=()=>{const t=S0.split(' ');return ((+t[5]||1)-1)*2+(t[1]==='b'?1:0)};
const num=i=>{i+=off0();return `${(i>>1)+1}${i%2?'...':'.'}`},numW=i=>{const j=i+off0();return j%2?(i?'':num(i)+' '):num(i)+' '};
const texto=(L,f,f0)=>{const s=S0;if(f0)S0=f0;const t=L.map((m,i)=>numW(i)+f(m.san)).join(' ');S0=s;return t};

/* ---------- tabuleiro 2D ---------- */
const b2=$('b2'),sqEl={};let pcs={};
const xy=sq=>{const f=sq.charCodeAt(0)-97,r=+sq[1]-1;return flipped?[7-f,r]:[f,7-r]};
function drawSquares(){b2.querySelectorAll('.sq').forEach(e=>e.remove());for(let f=0;f<8;f++)for(let r=0;r<8;r++){const sq='abcdefgh'[f]+(r+1),[x,y]=xy(sq),e=el('div','sq '+((f+r)%2?'l':'d'));e.style.left=x*12.5+'%';e.style.top=y*12.5+'%';if(y===7)e.append(el('span','f',sq[0]));if(x===0)e.append(el('span','r',sq[1]));sqEl[sq]=e;b2.prepend(e)}}
const put=(e,sq)=>{const[x,y]=xy(sq);e.style.transform=`translate(${x*100}%,${y*100}%)`};
function sync2(mv){const want={};game.board().forEach((row,i)=>row.forEach((c,f)=>{if(c)want['abcdefgh'[f]+(8-i)]=c.color+c.type}));
 const old=pcs;pcs={};const free=[];for(const s in old){if(want[s]===old[s].k&&!(mv&&mv.to===s)){pcs[s]=old[s]}else free.push([s,old[s]])}
 for(const s in want){if(pcs[s])continue;let i=mv&&s===mv.to?free.findIndex(([q,o])=>q===mv.from):free.findIndex(([q,o])=>o.k===want[s]);let o;if(i>=0){o=free.splice(i,1)[0][1]}else{o=el('div','pc');b2.append(o)}
  if(o.k!==want[s]){o.k=want[s];o.style.backgroundImage=`url("${PIECES[want[s]]}")`}pcs[s]=o;put(o,s)}
 free.forEach(([,o])=>o.remove())}
function marks(){const m=ply?line[ply-1]:null,K=game.in_check()?game.turn():0;const t=selected?game.moves({square:selected,verbose:true}):[];const to={};t.forEach(x=>to[x.to]=x.captured||x.flags.includes('e')?'cap':'to');
 for(const s in sqEl){const e=sqEl[s],p=K&&game.get(s);e.classList.toggle('last',!!m&&(m.from===s||m.to===s));e.classList.toggle('sel',selected===s);e.classList.toggle('chk',!!p&&p.type==='k'&&p.color===K);e.classList.toggle('to',to[s]==='to');e.classList.toggle('cap',to[s]==='cap')}}
function arrow(u,c,o,w){const a=xy(u.slice(0,2)),b=xy(u.slice(2,4)),x1=a[0]+.5,y1=a[1]+.5,x2=b[0]+.5,y2=b[1]+.5,L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L,h=w*2.6,ex=x2-ux*h*1.1,ey=y2-uy*h*1.1;return `<g opacity="${o}"><path d="M${x1+ux*.3} ${y1+uy*.3}L${ex} ${ey}" stroke="${c}" stroke-width="${w}"/><path d="M${x2} ${y2}L${ex-uy*h*.75} ${ey+ux*h*.75}L${ex+uy*h*.75} ${ey-ux*h*.75}Z" fill="${c}"/></g>`}
function drawArrows(){let s='';if(!view3&&AN.on&&AN.pv.length&&AN.fen===game.fen())limpa(AN.pv).slice(0,3).reverse().forEach((p,i,a)=>{if(p.u[0])s+=arrow(p.u[0],'#1f6fb2',i===a.length-1?.85:.4,i===a.length-1?.15:.1)});$('arrows').innerHTML=s}
/* entrada */
let dr=null;
const sqAt=e=>{const r=b2.getBoundingClientRect();let x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);if(x<0||x>7||y<0||y>7)return null;if(flipped){x=7-x;y=7-y}return 'abcdefgh'[x]+(8-y)};
const mine=()=>TR?TR.can():!(BOT.on&&(BOT.busy||game.turn()===BOT.color))&&!over();
function tryMove(a,b){const m=game.moves({square:a,verbose:true}).filter(x=>x.to===b);if(!m.length)return false;if(m[0].promotion){askProm(m[0]);return true}return joga({from:a,to:b})}
const joga=a=>TR?TR.move(a):play(a);
function askProm(m){const d=el('div');d.id='prom';const b=el('div');'qrbn'.split('').forEach(p=>{const x=el('button');x.type='button';x.setAttribute('aria-label',NP[p]);x.style.backgroundImage=`url("${PIECES[m.color+p]}")`;x.onclick=()=>{d.remove();joga({from:m.from,to:m.to,promotion:p})};b.append(x)});d.append(b);d.onclick=e=>{if(e.target===d)d.remove()};$('wrap').append(d)}
function tapSq(s){if(!mine())return;if(selected&&s!==selected&&tryMove(selected,s))return;const p=s&&game.get(s);selected=p&&p.color===game.turn()&&s!==selected?s:null;marks()}
b2.addEventListener('pointerdown',e=>{if(e.button)return;const s=sqAt(e);if(!s||!mine())return;const p=game.get(s);if(p&&p.color===game.turn()){const was=selected===s;selected=s;marks();dr={s,o:pcs[s],x:e.clientX,y:e.clientY,mv:false,was};b2.setPointerCapture(e.pointerId)}else tapSq(s)});
b2.addEventListener('pointermove',e=>{if(!dr)return;if(!dr.mv&&Math.hypot(e.clientX-dr.x,e.clientY-dr.y)<6)return;dr.mv=true;const r=b2.getBoundingClientRect(),w=r.width/8;dr.o.classList.add('drag');dr.o.style.transform=`translate(${e.clientX-r.left-w/2}px,${e.clientY-r.top-w/2}px)`});
const endDr=e=>{if(!dr)return;const d=dr;dr=null;d.o.classList.remove('drag');if(d.mv){const t=e.type==='pointerup'?sqAt(e):null;put(d.o,d.s);if(t&&t!==d.s)tryMove(d.s,t)}else if(d.was){selected=null;marks()}};
b2.addEventListener('pointerup',endDr);b2.addEventListener('pointercancel',endDr);

/* ---------- atualização ---------- */
function refresh(mv){sync2(mv);marks();$('prom')?.remove();if(view3&&V3)V3.sync(mv);
 const m=ply?line[ply-1]:null,o=openName(ply);
 if(!m){$('sayNum').textContent='Posição inicial';$('sayName').textContent='Faça o primeiro lance';$('saySub').textContent='Cada jogada recebe o seu nome aqui.'}
 else{const nn=own(m.id),fresh=nn&&(o.at===ply);$('sayNum').textContent=`${num(ply-1)} ${pt(m.san)}${fresh?'  ·  '+nn[0]:''}`;$('sayName').textContent=fresh?nn[2]:m.mot[0];
  $('saySub').textContent=[m.say,...(fresh?m.mot.filter(x=>!m.say.includes(x)&&!/^(Avanço de peão|Manobra|Lance de rei|Captura|Recuo|Xeque$)/.test(x)):m.mot.slice(1))].join(' · ')+(!fresh&&o?` · ${o.n[2]}`:'')}
 const lk=TR&&TR.lock();$('first').disabled=$('prev').disabled=lk||!ply;$('last').disabled=$('next').disabled=lk||ply>=line.length;$('new').hidden=!!TR;if(TR&&TR.head)TR.head();
 const n=$('note');n.textContent='';
 if(TR){}
 else if(over()){const t=game.in_checkmate()?`Xeque-mate. Vitória das ${game.turn()==='w'?'pretas':'brancas'}.`:game.in_stalemate()?'Empate por afogamento.':rep()>=3?'Empate por tripla repetição.':game.insufficient_material()?'Empate por material insuficiente.':'Empate.';n.append(el('span','',t))}
 else if(meta)n.append(el('span','',`${meta.w} x ${meta.b}${meta.y?', '+meta.y:''}${meta.r?'  ('+res(meta.r)+')':''}`));
 else if(BOT.on)n.append(el('span','',BOT.busy?'O computador está pensando…':'Sua vez.'));
 if(base&&!meta&&!TR){const b=el('button','','Voltar à partida');b.type='button';b.onclick=()=>{const x=base;base=null;meta=x.meta;setLine(x.sans,x.ply,x.i)};n.append(el('span','','Sua variante.'),b)}
 AN.update();render();if(!TR){ls.set('jogo',{s:line.map(x=>x.san),p:ply,f:flipped,i:S0});BOT.maybe()}}
const res=r=>r==='1/2-1/2'?'½–½':r.replace('-','–');

/* ---------- motores ---------- */
const uci2san=(fen,u,max=12)=>{const g=new Chess(fen),o=[];for(const x of u.slice(0,max)){const m=g.move({from:x.slice(0,2),to:x.slice(2,4),promotion:x[4]});if(!m)break;o.push(m.san)}return o};
const pvText=(fen,sans)=>{let w=fen.split(' ')[1]==='w',n=+fen.split(' ')[5],s='';sans.forEach((x,i)=>{s+=(w?n+'. ':i?'':n+'... ')+pt(x)+' ';if(!w)n++;w=!w});return s.trim()};
function avisoCarga(p){let d=$('carga');if(p==null){d&&d.remove();return}if(!d){d=el('div');d.id='carga';d.setAttribute('role','status');d.append(el('span'),el('i','pb'));d.lastChild.append(el('u'));document.body.append(d)}d.firstChild.textContent=`Baixando o motor: ${p}%. Só na primeira vez.`;d.querySelector('u').style.width=p+'%'}
let cargaP=null;
function baixaMotor(){return cargaP=cargaP||(async()=>{try{const r=await fetch(DM+'sf18w.js');if(!r.ok||!r.body)throw 0;const rd=r.body.getReader(),L=[];let n=0,u=-1;const t0=performance.now();for(;;){const{done,value}=await rd.read();if(done)break;L.push(value);n+=value.length;const p=Math.min(99,Math.round(n/97272.31));if(p!==u&&performance.now()-t0>400)avisoCarga(u=p)}const s=await new Blob(L).text(),a=s.indexOf('"'),z=s.lastIndexOf('"');if(z-a<9e6)throw 0;window.SF18W=s.slice(a+1,z)}catch(e){await script(DM+'sf18w.js')}finally{avisoCarga(null)}})().catch(e=>{cargaP=null;throw e})}
function script(src){return new Promise((ok,no)=>{const s=el('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('não carregou '+src));document.head.append(s)})}
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
class Uci{ /* motor UCI dentro de um Web Worker */
 constructor(k){this.k=k;this.job=null;this.ready=this.boot().catch(async e=>{if(k==='sf18'){this.k='sf10';this.fell=true;await this.boot()}else throw e})}
 async boot(){if(this.k==='sf18'){if(!window.SF18JS)await script(DM+'sf18js.js');if(!window.SF18W)await baixaMotor()}else if(!window.SF10JS)await script(DM+'sf10js.js');
  const src=this.k==='sf18'?`self.addEventListener('message',function b(e){if(!e.data||!e.data.wasm)return;self.removeEventListener('message',b);e.stopImmediatePropagation();var B=e.data.wasm;self.fetch=function(){return Promise.resolve(new Response(B,{headers:{'Content-Type':'application/wasm'}}))};self.onmessage=null;(function(){${window.SF18JS}\n}).call(self)});`:window.SF10JS;
  const w=this.w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
  await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('o motor não respondeu')),25000);w.onerror=e=>{clearTimeout(t);no(Error(e.message||'worker'))};w.onmessage=e=>{const s=String(e.data);if(s.startsWith('uciok')){clearTimeout(t);ok()}};if(this.k==='sf18')w.postMessage({wasm:b64(window.SF18W)});setTimeout(()=>w.postMessage('uci'),this.k==='sf18'?60:0)});
  w.onmessage=e=>this.on(String(e.data));w.onerror=null;w.postMessage('setoption name Hash value 64')}
 on(s){const j=this.job;if(s.startsWith('bestmove')){this.job=null;if(j){j.done({best:s.split(' ')[1],info:j.info})}if(this.next){const n=this.next;this.next=null;n()}return}
  if(!j||!s.startsWith('info')||!s.includes(' pv ')||/(lower|upper)bound/.test(s))return;const g=(r,d)=>{const m=s.match(r);return m?m[1]:d};const mpv=+g(/ multipv (\d+)/,1),sg=j.fen.split(' ')[1]==='w'?1:-1,mt=g(/score mate (-?\d+)/),cp=g(/score cp (-?\d+)/);
  j.info[mpv-1]={d:+g(/ depth (\d+)/,0),n:+g(/ nodes (\d+)/,0),nps:+g(/ nps (\d+)/,0),mate:mt!=null?sg*mt:null,cp:cp!=null?sg*cp:null,u:s.split(' pv ')[1].trim().split(' ')};j.on&&j.on(j.info)}
 async run(fen,o,on){await this.ready;if(this.job){await new Promise(r=>{const p=this.next;this.next=()=>{r()};if(p)p('x');this.w.postMessage('stop')})}
  if(o.sig&&o.sig.x)return null;const w=this.w;w.postMessage('setoption name MultiPV value '+(o.mpv||1));if(o.elo!=null){w.postMessage('setoption name UCI_LimitStrength value '+(o.elo<3190));if(o.elo<3190)w.postMessage('setoption name UCI_Elo value '+o.elo);w.postMessage('setoption name Skill Level value '+(o.elo<3190?Math.max(0,Math.min(20,Math.round((o.elo-1320)/93))):20))}
  return new Promise(done=>{this.job={fen,on,done,info:[]};w.postMessage('position fen '+fen);w.postMessage(o.ms?'go movetime '+o.ms:'go depth '+(o.depth||22))})}
 stop(){if(this.job)this.w.postMessage('stop')}
 kill(){this.w&&this.w.terminate()}}
class Remoto{ /* motor aberto pelo programa auxiliar neste computador */
 constructor(k){this.k=k;this.ready=Promise.resolve()}
 async run(fen,o,on){this.ac&&this.ac.abort();const ac=this.ac=new AbortController(),info=[];let best=null;try{const r=await fetch('/api/analisar',{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({motor:this.k.slice(4),fen,mpv:o.mpv||1,ms:o.ms||0,depth:o.depth||24,elo:o.elo||0})});if(!r.ok)throw Error(await r.text());const rd=r.body.getReader(),td=new TextDecoder();let buf='';const fake={job:{fen,info,on,done(x){best=x}}};
   for(;;){const{done,value}=await rd.read();if(done)break;buf+=td.decode(value,{stream:true});const L=buf.split('\n');buf=L.pop();L.forEach(s=>Uci.prototype.on.call(fake,s.trim()))}}catch(e){if(e.name==='AbortError')return null;throw e}return best}
 stop(){this.ac&&this.ac.abort()}kill(){this.stop()}}
const ENG=[['sf18','Stockfish 18 (rede neural)'],['sf10','Stockfish 10 (clássico)']];
const limpa=v=>{const k=new Set();return v.filter(p=>p&&!k.has(p.u[0])&&k.add(p.u[0]))};
const mkEng=k=>k.startsWith('ext:')?new Remoto(k):new Uci(k);
const evTxt=i=>i.mate!=null?(i.mate>0?'+':'−')+'M'+Math.abs(i.mate):(i.cp>=0?'+':'−')+(Math.abs(i.cp)/100).toFixed(2).replace('.',',');
const win=i=>i.mate!=null?(i.mate>0?100:0):50+50*(2/(1+Math.exp(-.00368208*i.cp))-1);
const AN={on:ls.get('an',false),k:ls.get('eng','sf18'),mpv:3,depth:ls.get('depth',22),pv:[],fen:'',e:null,err:'',sig:null,
 async update(force){const fen=game.fen(),on=this.on&&!(TR&&TR.lock());$('bar').hidden=!on;if(!on){this.pv=[];drawArrows();return}if(this.fen===fen&&!force&&this.pv.length)return drawArrows();if(this.sig)this.sig.x=1;const sig=this.sig={x:0};this.fen=fen;this.pv=[];drawArrows();if(REV.on)return;if(game.game_over()){this.e&&this.e.stop();this.pv=[];$('bar').style.transform=flipped?'scaleY(-1)':'';$('bar').querySelector('i').style.height=(game.in_checkmate()?(game.turn()==='w'?0:100):50)+'%';return}
  if(!this.e)this.e=mkEng(this.k);let t=0;try{await this.e.run(fen,{mpv:this.mpv,depth:this.depth,sig},i=>{if(sig.x)return;this.pv=i;const n=performance.now();if(n-t>180){t=n;this.paint()}});if(!sig.x)this.paint()}catch(e){if(!sig.x){this.err='O motor não abriu neste navegador ('+(e.message||e)+').';if(tab==='motor')render()}}},
 paint(){const b=this.pv[0];if(b){$('bar').querySelector('i').style.height=win(b)+'%';$('bar').style.transform=flipped?'scaleY(-1)':''}drawArrows();if(tab==='motor')paintEng()},
 toggle(v){this.on=v;ls.set('an',v);this.err='';if(!v&&this.e){this.sig&&(this.sig.x=1);this.e.stop()}this.fen='';this.update(true);render()},
 swap(k){this.k=k;ls.set('eng',k);if(this.e)this.e.kill();this.e=null;this.err='';this.fen='';this.update(true);render()}};

/* ---------- revisão ---------- */
const REV={on:false,p:0,msg:''};
const JD={livro:'Livro',melhor:'Melhor lance',otimo:'Ótimo',bom:'Bom',impr:'Imprecisão',erro:'Erro',capi:'Capivarada'};
async function review(){if(REV.on||!line.length)return;REV.on=true;REV.p=0;REV.msg='';if(AN.sig)AN.sig.x=1;const L=line,n=L.length;const e=AN.e||(AN.e=mkEng(AN.k));render();
 try{const evs=[];for(let i=0;i<=n;i++){if(!REV.on||L!==line&&line.length<n)break;const f=i?L[i-1].fen:S0,g=new Chess(f);let r;if(g.in_checkmate())r={mate:g.turn()==='w'?-0.5:0.5,cp:null,u:[]};else if(g.game_over())r={cp:0,mate:null,u:[]};else r=(await e.run(f,{mpv:1,depth:AN.k==='sf10'?13:14},null))?.info[0];if(!r)break;evs.push(r);REV.p=i;
   if(i){const m=L[i-1],b=evs[i-1],a=r,s=m.color==='w'?1:-1,loss=s*(win(b)-win(a)),uci=m.from+m.to+(m.promotion||''),st=i<=24?await stats(f).catch(()=>null):null;m.ev=a;m.best=b.u[0];m.loss=Math.max(0,loss);m.jd=st&&st[1]>=20&&loss<8||m.id>=0&&loss<5?'livro':uci===b.u[0]?'melhor':loss<2?'otimo':loss<5?'bom':loss<10?'impr':loss<18?'erro':'capi'}
   const pr=$('rvp');if(pr)pr.textContent=`Analisando o lance ${Math.ceil(i/2)} de ${Math.ceil(n/2)}…`}}
 catch(x){REV.msg='A revisão parou: '+(x.message||x)}
 REV.on=false;AN.fen='';AN.update(true);render()}
const acc=c=>{const l=line.filter(m=>m.color===c&&m.loss!=null);if(!l.length)return null;return l.reduce((a,m)=>a+Math.max(0,Math.min(100,103.1668*Math.exp(-.04354*m.loss)-3.1669)),0)/l.length};

/* ---------- adversário ---------- */
const BOT={on:false,color:'b',elo:2000,book:true,busy:false,e:null,tk:0,
 start(c,elo,book){this.color=c==='w'?'b':'w';this.elo=elo;this.book=book;this.on=true;this.busy=false;this.tk++;meta=base=null;flipped=c==='b';drawSquares();AN.on&&AN.toggle(false);tab='lances';setLine([])},
 stop(){this.on=false;this.busy=false;this.tk++;this.e&&this.e.stop()},
 async maybe(){if(!this.on||this.busy||over()||game.turn()!==this.color||ply<line.length)return;this.busy=true;const tk=++this.tk,fen=game.fen(),p=ply;refreshNote();let mv=null;
  try{if(this.book&&p<24){const s=await stats(fen).catch(()=>null);if(s&&s[1]>=12){let T=0;const c=s[4].filter(m=>m[1]+m[2]+m[3]>=Math.max(3,s[1]*.03));c.forEach(m=>T+=m[1]+m[2]+m[3]);let v=Math.random()*T;for(const m of c){v-=m[1]+m[2]+m[3];if(v<=0){mv=m[0];break}}}}
   if(!mv){this.e=this.e||mkEng('sf18');const r=await this.e.run(fen,{ms:700,elo:this.elo});if(r)mv={from:r.best.slice(0,2),to:r.best.slice(2,4),promotion:r.best[4]}}else await new Promise(r=>setTimeout(r,350))}
  catch(e){this.on=false;this.busy=false;$('note').textContent='O adversário não abriu neste navegador: '+(e.message||e);return}
  if(tk!==this.tk)return;this.busy=false;if(ply!==p||game.fen()!==fen)go(p);if(mv)play(mv)}};
const refreshNote=()=>{const n=$('note');n.textContent='O computador está pensando…'};

/* ---------- professor ---------- */
let sample=null,sampleKnown=false;const IA={txt:'',busy:false,ctl:null,err:'',q:''};
if(!API&&window.claude&&claude.use)claude.use('sample').then(s=>{sample=s;sampleKnown=true;if(tab==='prof')render()}).catch(()=>{sampleKnown=true});else sampleKnown=true;
const cfg=Object.assign({url:'https://api.openai.com/v1',model:'gpt-6.2-sol',key:'',keep:false},ls.get('ia',{}));
async function contexto(perg){const fen=fenAt(ply),g=new Chess(fen),o=openName(ply),b=grid(fen),L={w:[],b:[]};b.forEach((c,f)=>c.forEach((p,r)=>p&&L[p.c].push(({k:'R',q:'D',r:'T',b:'B',n:'C',p:''})[p.t]+isq(f,r))));
 let pv=AN.fen===fen?limpa(AN.pv):[],nome=ENG.find(x=>x[0]===AN.k)?.[1]||AN.k;
 if(!g.game_over()&&(!pv.length||pv[0].d<14)){if(AN.sig)AN.sig.x=1;const e=AN.e||(AN.e=mkEng(AN.k));const r=await e.run(fen,{mpv:3,ms:3000}).catch(()=>null);if(r){pv=limpa(r.info);AN.pv=pv;AN.fen=AN.on?fen:''}}
 const st=await stats(fen).catch(()=>null);const was=notPt;notPt=true;
 const t=['Você é um treinador de xadrez de alto nível. Seu aluno é um jogador avançado. Responda em português do Brasil, com notação algébrica portuguesa (R, D, T, B, C).',
 'Regras: baseie a avaliação e as variantes nos dados do motor abaixo e não invente lances fora deles, a não ser que diga que é um plano geral. Só afirme que uma peça está numa casa se ela constar da lista de peças. Se algo não puder ser verificado com estes dados, diga. Seja concreto: casas, peças, estruturas, planos com lances. Sem elogios nem introdução.','',
 'FEN: '+fen,'Vez das '+(g.turn()==='w'?'brancas':'pretas'),'Brancas: '+L.w.join(', '),'Pretas: '+L.b.join(', '),
 'Partida: '+(texto(line.slice(0,ply),pt)||'posição de partida'),o?`Abertura: ${o.n[2]} (${o.n[0]})`:''];
 if(ply)t.push(`Último lance: ${num(ply-1)} ${pt(line[ply-1].san)} (${line[ply-1].mot.join(', ')})`);
 if(meta)t.push(`Partida de referência: ${meta.w} x ${meta.b}, ${meta.y}`);
 if(pv.length)t.push('',`Motor ${nome}, profundidade ${pv[0].d} (avaliação do ponto de vista das brancas):`,...pv.map((p,i)=>`${i+1}) ${evTxt(p)}  ${pvText(fen,uci2san(fen,p.u,12))}`));
 if(st)t.push('',`Base de mestres: ${st[1]} partidas (brancas ${Math.round(st[2]/st[1]*100)}%, empates ${Math.round(st[3]/st[1]*100)}%). Lances mais jogados: `+st[4].slice(0,6).map(m=>`${pt(m[0])} (${m[1]+m[2]+m[3]})`).join(', '),'Quem mais jogou de brancas: '+st[5].map(p=>who(p[0])).join(', ')+'. De pretas: '+st[6].map(p=>who(p[0])).join(', '));
 notPt=was;t.push('','Pedido: '+perg);return t.join('\n')}
const PED=[['Explicar a posição','Interprete esta posição a fundo: 1) o veredito em uma frase; 2) estrutura de peões, casas fracas e peças boas e ruins; 3) plano concreto de cada lado, com lances; 4) por que o melhor lance do motor é o melhor e o que falha nas alternativas; 5) a armadilha ou o erro típico nesta posição. Use subtítulos com ##.'],
 ['Último lance','Explique o último lance: a ideia, o que ele muda na posição, o que concede ao adversário e se havia algo melhor.'],
 ['Planos da abertura','Explique a lógica estratégica desta abertura a partir daqui: planos típicos dos dois lados, rupturas, trocas desejáveis, finais resultantes e as partidas modelo que valem estudo. Se não tiver certeza de uma partida, não a cite.'],
 ['Final provável','Descreva os finais prováveis que nascem desta estrutura e quem eles favorecem, com o motivo.']];
async function askAI(perg){if(IA.busy)return;IA.busy=true;IA.err='';IA.txt='';IA.ctl=new AbortController();render();const out=t=>{IA.txt=t;const a=$('ans');if(a)a.innerHTML=md(t)};
 try{const st=$('ast');if(st)st.textContent='O motor está calculando as variantes…';const p=await contexto(perg);const s2=$('ast');if(s2)s2.textContent='Escrevendo a análise…';
  if(API){if(!cfg.key)throw Error('Informe a sua chave de API abaixo.');const r=await fetch(cfg.url.replace(/\/+$/,'')+'/chat/completions',{method:'POST',signal:IA.ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+cfg.key},body:JSON.stringify({model:cfg.model,stream:true,messages:[{role:'user',content:p}]})});
   if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}throw Error(r.status===401?'A chave foi recusada. Confira se a copiou inteira.':r.status===429?'Limite de uso ou saldo atingido na sua conta da API.':`A API respondeu ${r.status}. ${m}`)}
   const rd=r.body.getReader(),td=new TextDecoder();let buf='',t='';for(;;){const{done,value}=await rd.read();if(done)break;buf+=td.decode(value,{stream:true});const L=buf.split('\n');buf=L.pop();for(const l of L){if(!l.startsWith('data:'))continue;const d=l.slice(5).trim();if(d==='[DONE]')continue;try{t+=JSON.parse(d).choices[0]?.delta?.content||''}catch(e){}}out(t)}if(!t)throw Error('A resposta veio vazia. Tente outro modelo.')}
  else{if(!sample)throw {code:'not_granted'};const r=await sample(p,{modelTier:'complex',signal:IA.ctl.signal,onText:({text})=>out(text)});out(r.text);if(r.truncated)IA.err='A resposta foi cortada por tamanho.'}}
 catch(e){const c=e&&e.code;if(c==='cancelled'||e.name==='AbortError');else IA.err=c==='not_granted'||c==='sampling_disabled'?'O Claude não está liberado para esta página nesta conta. Você ainda pode copiar a pergunta pronta e colar no ChatGPT.':c==='rate_limited'?'Limite de uso atingido. Tente mais tarde.':c?'A resposta foi interrompida. Tente de novo.':e instanceof TypeError?'Não consegui falar com a API. Confira a internet e o endereço.':(e.message||String(e));if(e&&e.text)IA.txt=e.text}
 IA.busy=false;if(tab==='prof')render()}
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function md(t){let h='',ul=false;for(const l0 of esc(t).split('\n')){const l=l0.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\s)\*([^*\s][^*]*)\*/g,'$1<i>$2</i>');const li=/^\s*[-•*]\s+/.test(l);if(ul&&!li){h+='</ul>';ul=false}if(/^#{1,5}\s/.test(l))h+='<h4>'+l.replace(/^#+\s*/,'')+'</h4>';else if(li){if(!ul){h+='<ul>';ul=true}h+='<li>'+l.replace(/^\s*[-•*]\s+/,'')+'</li>'}else if(l.trim())h+='<p>'+l+'</p>'}return h+(ul?'</ul>':'')}

/* ---------- painéis ---------- */
const TABS=[['lances','Lances'],['linhas','Linhas'],['mestres','Mestres'],['motor','Motor'],['prof','Professor'],['jogar','Jogar']];
TABS.forEach(([k,t])=>{const b=el('button','',t);b.type='button';b.setAttribute('role','tab');b.id='t-'+k;b.onclick=()=>{tab=k;render();$('pane').scrollTop=0};$('tabs').append(b)});
let rtk=0;
function render(){if(vista!=='mesa')return;$('tabs').hidden=!!TR;if(TR){rtk++;$('pane').dataset.t='treino';return TR.panel(rtk)}for(const[k]of TABS)$('t-'+k).setAttribute('aria-selected',k===tab);rtk++;const f=document.activeElement&&document.activeElement.id;if(['q','ask','fq','pgn'].includes(f)&&$('pane').dataset.t===tab&&tab!=='linhas'&&tab!=='mestres')return;$('pane').dataset.t=tab;({lances:pLances,linhas:pLinhas,mestres:pMestres,motor:pMotor,prof:pProf,jogar:pJogar})[tab](rtk)}
const fill=(...n)=>{const p=$('pane'),y=p.scrollTop;p.replaceChildren(...n.filter(Boolean));p.scrollTop=y};
const btn=(t,f,c)=>{const b=el('button','btn '+(c||''),t);b.type='button';b.onclick=f;return b};
const wdl=(w,d,l,s)=>{const e=el('div','wdl'+(s?' s':'')),T=w+d+l||1;[w,d,l].forEach(v=>{const i=el('i','',!s&&v/T>.11?Math.round(v/T*100)+'%':'');i.style.width=v/T*100+'%';e.append(i)});e.title=`Brancas ${Math.round(w/T*100)}%, empates ${Math.round(d/T*100)}%, pretas ${Math.round(l/T*100)}%`;return e};
function graph(){const c=el('canvas');c.id='graph';c.setAttribute('aria-label','Gráfico da avaliação ao longo da partida');const n=line.length;requestAnimationFrame(()=>{const W=c.clientWidth,H=110,r=devicePixelRatio||1;c.width=W*r;c.height=H*r;const x=c.getContext('2d');x.scale(r,r);x.fillStyle='#f4ecdc';x.beginPath();x.moveTo(0,H);line.forEach((m,i)=>x.lineTo((i+.5)/n*W,H-(m.ev?win(m.ev):50)/100*H));x.lineTo(W,H);x.fill();x.strokeStyle='#8a7763';x.beginPath();x.moveTo(0,H/2);x.lineTo(W,H/2);x.stroke();line.forEach((m,i)=>{if(['impr','erro','capi'].includes(m.jd)){x.fillStyle=m.jd==='impr'?'#d39a2d':'#ff5b35';x.beginPath();x.arc((i+.5)/n*W,H-win(m.ev)/100*H,m.jd==='capi'?5:3.5,0,7);x.fill()}});if(ply){x.strokeStyle='#ff5b35';x.lineWidth=2;x.beginPath();x.moveTo((ply-.5)/n*W,0);x.lineTo((ply-.5)/n*W,H);x.stroke()}});c.onclick=e=>go(Math.ceil(e.offsetX/c.clientWidth*n));return c}
function pLances(){const out=[];if(meta){out.push(el('h2','',meta.nick||`${meta.w} x ${meta.b}`));out.push(el('p','mut',[meta.nick?`${meta.w} x ${meta.b}`:'',meta.ev,meta.y,meta.r&&res(meta.r)].filter(Boolean).join(' · ')));if(meta.note)out.push(el('p','',meta.note))}
 else{out.push(el('h2','',BOT.on?'Contra o computador':'A partida, lance a lance'));if(!line.length)out.push(el('p','','Mova uma peça, ou abra uma linha em Linhas ou uma partida em Mestres. Cada lance aparece aqui com o nome da abertura ou do recurso que ele usa.'))}
 if(REV.on){const p=el('p','msg','Analisando…');p.id='rvp';out.push(p)}
 if(REV.msg)out.push(el('p','msg',REV.msg));
 const rv=!REV.on&&line.some(m=>m.jd);if(rv){out.push(graph());const a=acc('w'),b=acc('b'),c=(k,j)=>line.filter(m=>m.color===k&&m.jd===j).length;const w=el('div','two');[['Brancas',a,'w'],['Pretas',b,'b']].forEach(([t,v,k])=>{const d=el('div');d.append(el('b','',`${t}: ${v==null?'–':v.toFixed(1).replace('.',',')}% de precisão`),el('p','mut',[['impr','imprecisão','imprecisões'],['erro','erro','erros'],['capi','capivarada','capivaradas']].map(([j,x,y])=>c(k,j)+' '+(c(k,j)===1?x:y)).join(', ')));w.append(d)});out.push(w)}
 const L=el('div');L.id='moves';let prev='';line.forEach((m,i)=>{const n=own(m.id),nw=n&&n[2]!==prev;if(n)prev=n[2];const b=el('button',i+1===ply?'cur':'');b.type='button';b.append(el('span','n',num(i)),el('span','m',pt(m.san)),el('span','t'+(nw?' new':''),nw?n[2]:m.mot.join(', ')),el('span','j'+(m.jd==='erro'||m.jd==='capi'?' bad':''),m.jd?JD[m.jd]:''));b.title=m.say;b.onclick=()=>go(i+1);L.append(b)});out.push(L);
 const cur=ply&&line[ply-1];if(cur&&cur.jd&&['impr','erro','capi'].includes(cur.jd)&&cur.best){const s=uci2san(cur.f0,[cur.best])[0];if(s)out.splice(-1,0,el('p','msg',`${JD[cur.jd]}: o motor preferia ${pt(s)}. Avaliação depois do lance: ${evTxt(cur.ev)}.`))}
 if(line.length){const r=el('div','row');r.style.marginTop='14px';r.append(btn(REV.on?'Parar revisão':'Revisar a partida',()=>{if(REV.on){REV.on=false;AN.e&&AN.e.stop()}else review()},'pri'),btn('Copiar PGN',e=>copy(pgn(),e.target)),btn('Guardar',e=>{const L=ls.get('partidas',[]);L.unshift({t:new Date().toLocaleDateString('pt-BR'),n:meta?`${meta.w} x ${meta.b}`:(openName(line.length)?.n[2]||'Partida'),s:line.map(x=>x.san),i:S0});ls.set('partidas',L.slice(0,60));e.target.textContent='Guardada'}));out.push(r)}
 fill(...out);const c=L.querySelector('.cur');if(c&&innerWidth>900){const p=$('pane'),a=c.offsetTop-p.offsetTop;if(a<p.scrollTop||a>p.scrollTop+p.clientHeight-60)p.scrollTop=a-p.clientHeight/2}}
function pgn(){const m=meta||{};let r=m.r||'*';if(!m.r&&line.length){const g=new Chess(line[line.length-1].fen);if(g.in_checkmate())r=g.turn()==='w'?'0-1':'1-0';else if(g.game_over())r='1/2-1/2'}const h=[['Event',m.ev||'Atlas do Xadrez'],['Site','?'],['Date',(m.y||new Date().getFullYear())+'.??.??'],['Round','?'],['White',m.w||(BOT.on&&BOT.color==='w'?'Stockfish':'?')],['Black',m.b||(BOT.on&&BOT.color==='b'?'Stockfish':'?')],['Result',r],...(S0!==START?[['SetUp','1'],['FEN',S0]]:[])];return h.map(([a,b])=>`[${a} "${b}"]`).join('\n')+'\n\n'+texto(line,x=>x)+' '+r}
function copy(t,b){const o=b.textContent,ok=()=>{b.textContent='Copiado';setTimeout(()=>b.textContent=o,1600)},no=()=>{const a=el('textarea');a.value=t;a.style.cssText='width:100%;height:140px;margin-top:10px';b.after(a);a.select()};try{navigator.clipboard.writeText(t).then(ok,no)}catch(e){no()}}
const short=(n,cur)=>{if(!n)return'';const f=n[2].split(': ');if(cur&&n[2]===cur[2])return'mesma linha';if(cur&&cur[2].split(': ')[0]===f[0]&&f[1])return f[1].split(', ').pop();return f[1]?f[0]+': '+f[1].split(', ').pop():f[0]};
let qv='';
async function pLinhas(tk){const fen=game.fen(),id=posOf(fen),o=openName(ply),cur=o&&o.n;let st=null,er=false;try{st=await stats(fen)}catch(e){er=true}if(tk!==rtk)return;
 const out=[];const q=el('input');q.id='q';q.type='search';q.placeholder='Buscar abertura: Najdorf, Benko, C42…';q.setAttribute('aria-label','Buscar abertura');q.value=qv;const R=el('ul','list');const doq=()=>{qv=q.value;R.replaceChildren();const n=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),w=n(qv).split(/\s+/).filter(Boolean);if(!w.length)return;let c=0;const S=NAMES.map((x,i)=>[x,i]).filter(([x])=>w.every(y=>n(x.join(' ')).includes(y))).sort((a,b)=>a[0][2].length-b[0][2].length);for(const[x,i]of S){const p=PATH[i];if(p==null)continue;if(c++>=12)break;const li=el('li'),b=el('button');b.type='button';b.append(el('span','nm',x[2]),el('small','mut',x[0]+' · '+x[1]));b.onclick=()=>{qv='';BOT.stop();meta=base=null;setLine(p.split(' '))};li.append(b);R.append(li)}if(!c)R.append(el('li','mut','Nenhuma abertura com esse nome.'))};q.oninput=doq;
 out.push(q,R);
 out.push(Object.assign(el('h2','',cur?cur[2]:'Posição inicial'),{style:'margin-top:14px'}));
 out.push(el('p','mut',[cur&&cur[0],cur&&cur[1],id<0&&ply?'você já saiu das linhas nomeadas':`${nf(ahead(id))} linhas nomeadas a partir daqui`].filter(Boolean).join(' · ')));
 if(st){const[,n,w,d]=st;out.push(el('p','',`${nf(n)} partidas de mestres (${st[9][0]}–${st[9][1]})`),wdl(w,d,n-w-d))}
 else out.push(el('p','msg',er?'Não consegui abrir os dados desta posição. Tente outra vez.':'Esta posição não está na base de partidas de mestres. A partir daqui, use o Motor e o Professor.'));
 const rows=new Map();(st?st[4]:[]).forEach(m=>rows.set(m[0],{m,n:m[1]+m[2]+m[3]}));const E=edges(id);E.forEach(e=>{const r=rows.get(e.san)||{n:0};r.e=e;rows.set(e.san,r)});
 if(rows.size&&!game.game_over()){out.push(el('h3','','Continuações'));const U=el('ul','list mv');[...rows].sort((a,b)=>b[1].n-a[1].n||ahead(b[1].e?.id??-1)-ahead(a[1].e?.id??-1)).slice(0,16).forEach(([s,r])=>{const li=el('li'),b=el('button');b.type='button';const nm=r.e?own(r.e.id)||(ahead(r.e.id)?nameOf(r.e.id):null):null;b.append(el('span','san',pt(s)),el('span','nm',short(nm,cur)||'sem nome próprio'),el('span','ct',r.n?nf(r.n):'–'),r.m?wdl(r.m[1],r.m[2],r.m[3],1):el('span'));b.title=nm?nm[2]:'';b.onclick=()=>play(s);li.append(b);U.append(li)});out.push(U)}
 const r=el('div','row');r.style.marginTop='14px';r.append(btn('Passear',()=>{const c=[...rows].filter(x=>x[1].n||x[1].e);if(!c.length)return;let T=0;c.forEach(x=>T+=x[1].n+1);let v=Math.random()*T;for(const x of c){v-=x[1].n+1;if(v<=0)return play(x[0])}}),btn('Cartão-postal',postcard));if(ply>=4&&S0===START)r.append(btn('Guardar no repertório',e=>{const c=flipped?'b':'w',ok=guardaRep(cur?cur[2]:'Minha linha',line.slice(0,ply).map(m=>m.san).join(' '),c);e.target.textContent=ok?`Guardada para ${c==='w'?'brancas':'pretas'}`:'Já estava guardada'}));out.push(r);
 if(API){const L=el('div');const b=btn('Consultar o Lichess ao vivo',()=>live(L,b,fen));b.style.width='100%';b.style.marginTop='8px';out.push(b,L)}
 const a=el('a','','Abrir esta posição no Lichess');a.href='https://lichess.org/analysis/standard/'+fen.replace(/ /g,'_');a.target='_blank';a.rel='noopener';const pa=el('p','mut');pa.style.marginTop='14px';pa.append(a);out.push(pa);
 const keep=document.activeElement===$('q');fill(...out);if(qv)doq();if(keep){q.focus()}}
async function live(box,b,fen){b.disabled=true;b.textContent='Consultando…';try{const q='masters?topGames=8&moves=8&fen='+encodeURIComponent(fen);const r=await fetch(SERVED?'/api/lichess/'+q:'https://explorer.lichess.ovh/'+q);if(r.status===401)throw Error('O Lichess pediu autenticação. Coloque um token no arquivo motores.json e use o programa auxiliar.');if(!r.ok)throw Error('O Lichess respondeu '+r.status+'.');const d=await r.json(),n=d.white+d.draws+d.black;box.replaceChildren(el('h3','',`Lichess, base de mestres: ${nf(n)} partidas`),n?wdl(d.white,d.draws,d.black):el('p','','Nenhuma partida.'));const U=el('ul','list gm');(d.topGames||[]).forEach(g=>{const li=el('li'),x=el('button');x.type='button';x.append(el('b','',`${g.white.name} (${g.white.rating}) x ${g.black.name} (${g.black.rating})`),el('span','ct',g.winner==='white'?'1–0':g.winner==='black'?'0–1':'½–½'),el('small','',String(g.year)));x.onclick=async()=>{const p=await fetch(SERVED?'/api/lichess/masters/pgn/'+g.id:'https://explorer.lichess.ovh/masters/pgn/'+g.id).then(r=>r.text());loadPgn(p,ply)};li.append(x);U.append(li)});box.append(U);b.remove()}catch(e){b.disabled=false;b.textContent='Consultar o Lichess ao vivo';box.replaceChildren(el('p','msg',e instanceof TypeError?'Não consegui falar com o Lichess.':e.message))}}
async function openGame(i,p){const g=await gameRec(i);BOT.stop();base=null;meta={w:who(g[1]),b:who(g[2]),y:g[3],ev:g[4],r:g[5],nick:g[7],note:g[8]};tab='lances';setLine(g[6].split(' '),p||0)}
const gRow=(g,p)=>{const li=el('li'),b=el('button');b.type='button';if(g[7])b.append(el('span','nick',g[7]));b.append(el('b','',`${who(g[1])} x ${who(g[2])}`),el('span','ct',res(g[5])),el('small','',[g[3],g[4]].filter(Boolean).join(' · ')));b.onclick=()=>openGame(g[0],p);li.append(b);return li};
let fq='',FAM=[];
async function pMestres(tk){const fen=game.fen(),p=ply,o=openName(ply);let st=null;try{st=await stats(fen)}catch(e){}const G=st?await Promise.all(st[8].map(gameRec)).catch(()=>[]):[];if(!FAM.length)FAM=await data('celebres.json').catch(()=>[]);if(tk!==rtk)return;const out=[el('h2','',o?o.n[2]:'Posição inicial')];
 if(st){out.push(el('p','mut',`${nf(st[1])} partidas chegaram a esta posição`));const T=el('div','two');[['De brancas',5],['De pretas',6]].forEach(([t,k])=>{const d=el('div');d.append(el('h3','',t));const u=el('ul','pl');st[k].slice().sort((a,b)=>b[1]-a[1]).forEach(([i,n,s])=>{const li=el('li');li.append(el('span','',who(i)),el('span','',`${n} · ${Math.round(s/n/2*100)}%`));li.title=`${n} partidas, ${Math.round(s/n/2*100)}% dos pontos`;u.append(li)});d.append(u);T.append(d)});out.push(T,Object.assign(el('p','mut','Partidas nesta posição e aproveitamento de pontos.'),{style:'margin-top:8px'}));
  if(st[7].length){out.push(el('h3','','Brasileiros nesta linha'));out.push(el('p','',st[7].map(([i,n])=>`${who(i)} (${n})`).join(', ')))}
  out.push(el('h3','',G.some(g=>g[7])?'Partidas célebres e de referência':'Partidas de referência'));const u=el('ul','list gm');G.forEach(g=>u.append(gRow(g,p)));out.push(u)}
 else out.push(el('p','msg','Nenhuma partida da base chegou a esta posição.'));
 out.push(el('h3','',`Todas as partidas célebres (${FAM.length})`));const q=el('input');q.id='fq';q.type='search';q.placeholder='Filtrar: Tal, 1972, Imortal…';q.setAttribute('aria-label','Filtrar partidas célebres');q.value=fq;const U=el('ul','list gm');const go2=()=>{fq=q.value;const n=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),w=n(fq).split(/\s+/).filter(Boolean);U.replaceChildren(...FAM.filter(f=>w.every(y=>n([f[5],who(f[1]),who(f[2]),f[3]].join(' ')).includes(y))).map(f=>gRow([f[0],f[1],f[2],f[3],'',f[4],'',f[5]],0)))};q.oninput=go2;go2();out.push(q,U);fill(...out)}
function paintEng(){const w=$('engw');if(!w)return;const fen=AN.fen,b=limpa(AN.pv);w.replaceChildren();if(AN.err){w.append(el('p','msg',AN.err));return}if(game.game_over()){w.append(el('p','msg','A partida terminou nesta posição.'));return}if(!b.length){w.append(el('p','mut',AN.on?'Abrindo o motor. Na primeira vez pode levar alguns segundos.':''));return}
 const h=el('div','eng');h.append(el('strong','',evTxt(b[0])),el('span','mut',`profundidade ${b[0].d}${b[0].nps?' · '+nf(Math.round(b[0].nps/1000))+' mil pos./s':''}`));w.append(h,el('p','',verd(b[0])));const u=el('ul','list pv');b.forEach(p=>{const s=uci2san(fen,p.u,14);const li=el('li'),x=el('button');x.type='button';x.append(el('b','',evTxt(p)),el('span','',pvText(fen,s)));x.title='Jogar '+pt(s[0]);x.onclick=()=>play(s[0]);li.append(x);u.append(li)});w.append(u)}
const verd=i=>{if(i.mate!=null)return `Mate forçado das ${i.mate>0?'brancas':'pretas'} em ${Math.ceil(Math.abs(i.mate))}.`;const a=Math.abs(i.cp),s=i.cp>0?'brancas':'pretas';return a<25?'Posição equilibrada.':a<70?`Leve vantagem das ${s}.`:a<150?`Vantagem clara das ${s}.`:a<350?`Vantagem grande das ${s}.`:`Posição ganha para as ${s}.`};
let EXT=[];if(SERVED)fetch('/api/motores').then(r=>r.json()).then(l=>{EXT=l;if(tab==='motor')render()}).catch(()=>{});
function pMotor(){const out=[el('h2','','Análise do motor')];const c=el('label','chk'),i=el('input');i.type='checkbox';i.id='anOn';i.checked=AN.on;i.onchange=()=>AN.toggle(i.checked);c.append(i,el('span','','Analisar cada posição'));out.push(c);
 const f=el('label','fld','Motor');const s=el('select');s.id='engSel';[...ENG,...EXT.map(n=>['ext:'+n,n+' (neste computador)'])].forEach(([k,t])=>{const o=el('option','',t);o.value=k;o.selected=k===AN.k;s.append(o)});s.onchange=()=>AN.swap(s.value);f.append(s);
 const d=el('label','fld');const dt=el('span','',`Profundidade: ${AN.depth}`),r=el('input');r.type='range';r.id='dep';r.min=12;r.max=34;r.value=AN.depth;r.oninput=()=>dt.textContent='Profundidade: '+r.value;r.onchange=()=>{AN.depth=+r.value;ls.set('depth',AN.depth);AN.update(true)};d.append(dt,r);
 const w=el('div');w.id='engw';out.push(w,f,d);if(AN.e&&AN.e.fell)out.push(el('p','mut','O Stockfish 18 não abriu neste navegador; o Stockfish 10 está no lugar dele.'));
 out.push(el('h3','','Outros motores abertos'));out.push(el('p','mut',API?(SERVED?(EXT.length?'Os motores do arquivo motores.json aparecem na lista acima.':'Nenhum motor externo configurado. Escreva o caminho do Leela, Berserk, Ethereal ou outro no arquivo motores.json e reinicie o programa.'):'Para usar o Leela ou outro motor UCI, abra o site no seu computador pelo programa auxiliar (pasta computador, servidor.py).'):'Esta página roda os dois motores acima dentro do navegador. O Leela e outros motores UCI entram pela versão para GitHub, com o programa auxiliar.'));
 fill(...out);paintEng()}
function pProf(){const out=[el('h2','','Professor')];out.push(el('p','mut',`O motor calcula primeiro; ${API?'o ChatGPT':'o Claude'} recebe as variantes, a lista de peças e os números da base de mestres, e explica.`));
 const can=API||sample||!sampleKnown;if(can){const r=el('div','row');PED.forEach(([t,q])=>{const b=btn(t,()=>askAI(q));b.disabled=IA.busy||(t==='Último lance'&&!ply);r.append(b)});out.push(r);
  const f=el('form');const a=el('textarea');a.id='ask';a.rows=2;a.placeholder='Pergunte: e se as pretas jogarem ...b5?';a.setAttribute('aria-label','Sua pergunta');a.value=IA.q;a.oninput=()=>IA.q=a.value;const g=el('div','row');g.style.marginTop='8px';const s=btn('Perguntar',null,'pri');s.type='submit';s.disabled=IA.busy;g.append(s);f.append(a,g);f.onsubmit=e=>{e.preventDefault();if(a.value.trim()){a.blur();askAI(a.value.trim())}};f.style.marginTop='10px';out.push(f)}
 else out.push(el('p','msg','O Claude não está disponível nesta visualização. Copie a pergunta pronta e cole no ChatGPT.'));
 const cp=btn('Copiar pergunta pronta para o ChatGPT',async e=>{const b=e.target;b.disabled=true;const t=b.textContent;b.textContent='Preparando…';const x=await contexto(IA.q.trim()||PED[0][1]);b.disabled=false;b.textContent=t;copy(x,b)});cp.style.cssText='width:100%;margin-top:8px';out.push(cp);
 if(IA.busy){const r=el('div','row msg');const s=el('span','','O motor está calculando as variantes…');s.id='ast';s.style.flex='1';r.append(s,btn('Parar',()=>IA.ctl.abort()));out.push(r)}
 if(IA.err)out.push(el('p','msg',IA.err));const an=el('div');an.id='ans';an.innerHTML=md(IA.txt);out.push(an);
 if(API){const d=el('details');d.open=!cfg.key;d.append(el('summary','','Conexão com a API'));const F=(l,k,ty)=>{const f=el('label','fld',l),i=el('input');i.id='ia-'+k;i.type=ty||'text';i.value=cfg[k];i.autocomplete='off';i.onchange=()=>{cfg[k]=i.value.trim();sv()};f.append(i);return [f,i]};const sv=()=>{if(cfg.keep)ls.set('ia',cfg);else ls.set('ia',{url:cfg.url,model:cfg.model})};const[f1]=F('Chave da API (OpenAI)','key','password'),[f2,mi]=F('Modelo','model'),[f3]=F('Endereço (qualquer serviço compatível com a OpenAI)','url');const dl=el('datalist');dl.id='mods';mi.setAttribute('list','mods');
  const c=el('label','chk'),ci=el('input');ci.type='checkbox';ci.id='ia-keep';ci.checked=cfg.keep;ci.onchange=()=>{cfg.keep=ci.checked;sv()};c.append(ci,el('span','','Lembrar a chave neste navegador'));
  const st=el('p','mut');const b=btn('Buscar os modelos da minha conta',async()=>{st.textContent='Consultando…';try{const r=await fetch(cfg.url.replace(/\/+$/,'')+'/models',{headers:{Authorization:'Bearer '+cfg.key}});if(!r.ok)throw Error(r.status===401?'chave recusada':'resposta '+r.status);const l=(await r.json()).data.map(x=>x.id).sort();dl.replaceChildren(...l.map(x=>{const o=el('option');o.value=x;return o}));st.textContent=l.length+' modelos encontrados. Toque no campo Modelo para escolher.'}catch(e){st.textContent='Não deu certo: '+e.message}});
  d.append(f1,c,f2,dl,b,st,f3,el('p','mut','A chave só é enviada ao endereço acima. Crie uma chave exclusiva para este jogo, com limite de gasto mensal.'));out.push(d)}
 fill(...out)}
let jc='w',je=ls.get('elo',2200),jb=true;
function pJogar(){const out=[el('h2','','Jogar contra o computador')];const f=el('label','fld','Sua cor'),s=el('select');s.id='cor';[['w','Brancas'],['b','Pretas']].forEach(([k,t])=>{const o=el('option','',t);o.value=k;o.selected=k===jc;s.append(o)});s.onchange=()=>jc=s.value;f.append(s);
 const d=el('label','fld');const L=v=>`Força: ${v>=3190?'máxima':v+' de Elo (aproximado)'}`,dt=el('span','',L(je)),r=el('input');r.type='range';r.id='elo';r.min=1320;r.max=3190;r.step=10;r.value=je;r.oninput=()=>{je=+r.value;dt.textContent=L(je)};r.onchange=()=>ls.set('elo',je);d.append(dt,r);
 const c=el('label','chk'),i=el('input');i.type='checkbox';i.id='livro';i.checked=jb;i.onchange=()=>jb=i.checked;c.append(i,el('span','','Na abertura, responder como os mestres respondem'));
 const g=el('div','row');g.append(btn(BOT.on?'Recomeçar':'Começar',()=>BOT.start(jc,je,jb),'pri'));if(BOT.on)g.append(btn('Voltar o lance',()=>{BOT.tk++;BOT.busy=false;BOT.e&&BOT.e.stop();const p=Math.max(0,game.turn()===BOT.color?ply-1:ply-2);line=line.slice(0,p);go(p)}),btn('Encerrar',()=>{BOT.stop();refresh()}));out.push(f,d,c,g);
 out.push(el('h3','','Trazer uma partida'));const t=el('textarea');t.id='pgn';t.rows=4;t.placeholder='Cole aqui um PGN';t.setAttribute('aria-label','PGN');const w=el('div','fld');w.append(t);const m=el('p','mut');const b=btn('Abrir',()=>{const e=loadPgn(t.value,0);if(e)m.textContent=e});out.push(w,b,m);
 const P=ls.get('partidas',[]);if(P.length){out.push(el('h3','','Partidas guardadas neste navegador'));const u=el('ul','list gm');P.forEach((p,k)=>{const li=el('li');li.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center';const x=el('button');x.type='button';x.append(el('b','',p.n),el('span','ct',p.t),el('small','',`${Math.ceil(p.s.length/2)} lances`));x.onclick=()=>{BOT.stop();meta=base=null;tab='lances';setLine(p.s,0,p.i)};const z=btn('Apagar',()=>{P.splice(k,1);ls.set('partidas',P);render()});li.append(x,z);u.append(li)});out.push(u)}
 const n=el('label','chk'),ni=el('input');ni.type='checkbox';ni.id='not';ni.checked=notPt;ni.onchange=()=>{notPt=ni.checked;ls.set('notPt',notPt);refresh()};n.append(ni,el('span','','Notação em português (R, D, T, B, C)'));out.push(el('h3','','Preferências'),n);
 const ft=el('div','foot');ft.innerHTML='<p>Feito a partir do Opening Atlas, de <a href="https://www.linkedin.com/in/andredspencer" target="_blank" rel="noopener">Andre Spencer</a>.</p><p>Aberturas: lista do Lichess (CC0), traduzida. Partidas: 309 mil partidas de mestres até 2022, da coleção <a href="https://github.com/rozim/ChessData" target="_blank" rel="noopener">ChessData</a>, sem as de blitz e online. Motores: <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Stockfish.js</a> (GPLv3). Peças 2D: Colin M. L. Burnett (GPLv2+). Regras: chess.js (BSD).</p>';out.push(ft);fill(...out)}
function loadPgn(t,p){t=t.replace(/\r/g,'');const h={};t.replace(/^\s*\[(\w+)\s+"([^"]*)"\]/gm,(a,k,v)=>{h[k]=v;return''});let b=t.replace(/^\s*\[\w+\s+"[^"]*"\]\s*$/gm,'').replace(/\{[^}]*\}/g,' ').replace(/;[^\n]*/g,' ');for(let q;(q=b.replace(/\([^()]*\)/g,' '))!==b;)b=q;let m=b.replace(/\$\d+/g,' ').replace(/\d+\.(\.\.)?/g,' ').replace(/[!?]+/g,'').split(/\s+/).filter(x=>x&&!/^(1-0|0-1|1\/2-1\/2|\*|…)$/.test(x)).map(x=>x.replace(/0-0-0/,'O-O-O').replace(/^0-0/,'O-O'));const f0=h.FEN&&new Chess().validate_fen(h.FEN).valid?h.FEN:START;if(!m.length)return'Não encontrei lances neste texto.';
 const pt2=m.map(x=>x.replace(/^[RDTC]/,c=>EN[c]).replace(/=([DTC])/,(a,c)=>'='+EN[c])),test=L=>{const g=new Chess(f0);let i=0;for(const s of L){if(!g.move(s,{sloppy:true}))break;i++}return i};const a=test(m),z=a<m.length?test(pt2):0,S=z>a?pt2:m,n=Math.max(a,z);if(!n)return'Não entendi o primeiro lance.';const g=new Chess(f0),out=S.slice(0,n).map(s=>g.move(s,{sloppy:true}).san);BOT.stop();base=null;meta=h.White||h.Black?{w:h.White||'?',b:h.Black||'?',y:(h.Date||h.UTCDate||'').slice(0,4).replace(/\?/g,''),ev:h.Event&&h.Event!=='?'?h.Event:'',r:h.Result&&h.Result!=='*'?h.Result:''}:null;tab='lances';setLine(out,p,f0);return n<m.length?`Abri até o lance ${Math.ceil(n/2)}; o seguinte (${m[n]}) não é legal.`:''}

/* ---------- 3D e cartão ---------- */
let V3=null;const SEC={tat:'taticas',fin:'finais',ab:'aberturas',ms:'mestres'};
async function to3(v){view3=v;ls.set('v3',v);$('b3d').textContent=v?'2D':'3D';$('stage').hidden=!v;b2.style.visibility=v?'hidden':'';drawArrows();if(!v)return V3&&V3.pause(true);
 try{if(!window.THREE)await script(SITE?'js/three.min.js':'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');if(!V3)V3=make3D();$('load3').hidden=true;V3.pause(false);V3.sync(null)}catch(e){console.error(e);to3(false);$('note').textContent='O tabuleiro 3D não abriu neste aparelho. O 2D continua funcionando.'}}
async function postcard(e){const b=e.target,t=b.textContent;b.textContent='Desenhando…';const was=view3;try{if(!V3){await to3(true);await new Promise(r=>setTimeout(r,400))}else V3.sync(null);const o=openName(ply);$('pcImg').src=await V3.card(o?o.n:null,texto(line.slice(0,ply),pt));$('pcImg').alt='Tabuleiro na posição atual, '+(o?o.n[2]:'posição inicial');$('pc').hidden=false;$('pcClose').focus()}catch(x){$('note').textContent='Não consegui desenhar o cartão neste aparelho.'}if(!was)to3(false);b.textContent=t}
$('pcClose').onclick=()=>$('pc').hidden=true;$('pc').onclick=e=>{if(e.target===$('pc'))$('pc').hidden=true};

/* ---------- controles ---------- */
$('first').onclick=()=>go(0);$('prev').onclick=()=>go(ply-1);$('next').onclick=()=>go(ply+1);$('last').onclick=()=>go(line.length);
$('flip').onclick=()=>{flipped=!flipped;drawSquares();for(const s in pcs)put(pcs[s],s);marks();drawArrows();AN.paint();V3&&V3.flip()};
$('inicio').onclick=()=>ver(TR?SEC[TR.k]:'capa');
$('b3d').onclick=()=>to3(!view3);$('new').onclick=()=>{BOT.stop();meta=base=null;setLine([])};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='Escape')$('pc').hidden=true;if(vista!=='mesa'||TR&&TR.lock())return;const k={ArrowLeft:()=>go(ply-1),ArrowRight:()=>go(ply+1),ArrowUp:()=>go(0),ArrowDown:()=>go(line.length)}[e.key];if(k&&e.target.getAttribute('role')!=='tab'){e.preventDefault();k()}});
/* ao desviar de uma partida carregada, o título deixa de valer */
{const p0=play;play=function(a){const was=meta,l=line.length,pp=ply,sans=line.map(x=>x.san);const g=new Chess(fenAt(ply)),m=g.move(a);if(m&&was&&!(line[pp]&&line[pp].san===m.san)){base={sans,ply:pp,meta:was,i:S0};meta=null}return p0(a)}}

function start(d){const s=d&&d.s?d:ls.get('jogo',null)||{s:['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6'],p:10};flipped=!!s.f;drawSquares();if(d&&d.meta){meta=d.meta}setLine(s.s,s.p,s.i);if(ls.get('v3',false))to3(true);rota()}
async function boot(){montaIdx();drawSquares();sync2();try{const[a,n]=await Promise.all([data('atlas.json'),data('nomes.json')]);NAMES=a.names;POS=a.P;PL=n;byHash=new Map(POS.map((p,i)=>[p[0],i]));
  const seen=[''],q=[0];for(let i=0;i<q.length;i++){const k=q[i];for(const e of edges(k))if(seen[e.id]===undefined){seen[e.id]=(seen[k]+' '+e.san).trim();q.push(e.id)}}POS.forEach((p,i)=>{if(p[1]>=0&&(PATH[p[1]]===undefined||PATH[p[1]].length>seen[i].length))PATH[p[1]]=seen[i]})}
 catch(e){$('saySub').textContent='Os dados das aberturas não carregaram. Recarregue a página.';console.error(e)}
 const h=window.claude&&claude.hot;if(h&&h.snapshot)h.snapshot(()=>(TR?{}:{s:line.map(x=>x.san),p:ply,f:flipped,meta,i:S0}));h&&h.ready?h.ready(start):start(h&&h.data||null)}

