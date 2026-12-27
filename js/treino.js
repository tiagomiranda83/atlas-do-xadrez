/* ===== progresso ===== */
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dnum=s=>{const[a,b,c]=s.split('-');return Math.round(Date.UTC(+a,b-1,+c)/864e5)};
const PZERO=()=>({v:1,t:0,ini:0,r:1500,rd:350,n:0,ok:0,xp:0,seq:0,mseq:0,meta:10,dia:{},tema:{},est:{},log:[],err:[],rec:{},conq:{},dd:{},fin:{},ab:{},ms:{},vis:[]});
let P=Object.assign(PZERO(),ls.get('prog',{}));let nuvem=null,svT=0,svB=false;
function salva(){P.t=Date.now();ls.set('prog',P);if(nuvem){clearTimeout(svT);svT=setTimeout(sobe,2500)}}
async function sobe(){if(svB){svT=setTimeout(sobe,2500);return}svB=true;try{await nuvem.set(JSON.parse(JSON.stringify(P)))}catch(e){if(['not_granted','permission_denied','not_writer'].includes(e&&e.code))nuvem=null}svB=false}
async function ligaNuvem(){if(API||!window.claude||!claude.use)return;try{const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!u)return;const id=await u.id();if(!id)return;const d=db.collection('data/users/'+id).doc('progresso'),s=await d.get();if(s.exists){const x=JSON.parse(JSON.stringify(s.data()));if((x.n||0)>P.n||x.n===P.n&&x.t>P.t){P=Object.assign(PZERO(),x);ls.set('prog',P);if(vista!=='mesa')ver(vista)}}else if(s.metadata&&s.metadata.fromCache)return;nuvem=d;if(P.n&&(!s.exists||s.data().t!==P.t))sobe()}catch(e){}}
const PAT=[['Peão','p',1],['Cavalo','n',5],['Bispo','b',10],['Torre','r',15],['Dama','q',22],['Rei','k',30]];
const nivel=x=>Math.floor(Math.sqrt(x/60))+1,patente=n=>PAT.filter(p=>n>=p[2]).pop(),nivXp=n=>60*(n-1)*(n-1);
function dias(){let d=dnum(hoje()),n=0;const S=new Set(Object.keys(P.dia).filter(k=>P.dia[k][0]).map(dnum));if(!S.has(d))d--;while(S.has(d)){n++;d--}return n}
function ganha(v){P.xp+=v;const h=hoje();(P.dia[h]=P.dia[h]||[0,0,0])[2]+=v}
function conta(ok){const h=hoje(),d=P.dia[h]=P.dia[h]||[0,0,0];d[0]++;if(ok)d[1]++}
const CONQ=[['c1','Primeiro acerto','Resolver um problema',()=>P.ok>=1],['c100','Cem acertos','Resolver 100 problemas',()=>P.ok>=100],['c1000','Mil acertos','Resolver 1.000 problemas',()=>P.ok>=1000],['s10','Dez em série','10 acertos seguidos sem dica',()=>P.mseq>=10],['s25','Vinte e cinco em série','25 acertos seguidos sem dica',()=>P.mseq>=25],['d7','Uma semana inteira','Treinar 7 dias seguidos',()=>dias()>=7],['d30','Um mês inteiro','Treinar 30 dias seguidos',()=>dias()>=30],['r2000','Barreira dos 2000','Chegar a 2000 de rating tático',()=>P.n>=20&&P.r>=2000],['r2400','Barreira dos 2400','Chegar a 2400 de rating tático',()=>P.n>=20&&P.r>=2400],['t15','Repertório amplo','Acertar 15 temas diferentes',()=>Object.values(P.tema).filter(x=>x[1]).length>=15],['mate10','Colecionador de mates','Acertar 10 padrões de mate',()=>TEMAS[3][1].filter(([k])=>P.tema[k]&&P.tema[k][1]).length>=10],['f8','Técnico em finais','Concluir 8 finais',()=>Object.keys(P.fin).length>=8],['fT','Mestre dos finais','Concluir todos os finais',()=>Object.keys(P.fin).length>=FINAIS.length],['e0','Dívida quitada','Corrigir 20 erros antigos',()=>(P.rec.corr||0)>=20],['m80','No lugar do mestre','80% dos pontos em uma partida',()=>Object.values(P.ms).some(x=>x>=80)]];
let novas=[];
function checa(){for(const c of CONQ)if(!P.conq[c[0]]&&c[3]()){P.conq[c[0]]=hoje();ganha(50);novas.push(c)}}
/* Glicko: o rating oscila menos conforme a amostra cresce */
function glicko(rp,s){const q=Math.log(10)/400,g=1/Math.sqrt(1+3*q*q*75*75/Math.PI**2),E=1/(1+10**(-g*(P.r-rp)/400)),d2=1/(q*q*g*g*E*(1-E)),k=1/P.rd**2+1/d2,a=P.r;P.r=Math.max(400,Math.min(3200,P.r+Math.max(-60,Math.min(60,q/k*g*(s-E)))));P.rd=Math.max(55,Math.min(350,Math.sqrt(1/k)));return Math.round(P.r)-Math.round(a)}

/* ===== banco de problemas ===== */
let IDX=null;const ALF='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_!#$%()*+';
const indice=async()=>IDX||(IDX=await data('t/indice.json'));
const temasDe=r=>[...r[4]].map(c=>IDX.temas[ALF.indexOf(c)]);
const usados=new Set();
async function sorteia(alvo,o={}){await indice();const fs=IDX.faixas.map(x=>x[0]);const vis=new Set([...P.vis,...usados]),cs=(o.temas||[]).map(t=>ALF[IDX.temas.indexOf(t)]);alvo=Math.max(400,Math.min(2790,alvo));const min=o.min||0,max=o.max||9999;
 const ord=fs.filter(f=>f+99>=min&&f<=max).sort((a,b)=>Math.abs(a+50-alvo)-Math.abs(b+50-alvo));let pool=[],n=0;
 for(const f of ord){const L=await data('t/t'+f+'.json');for(const r of L)if(r[3]>=min&&r[3]<=max&&(!cs.length||cs.some(c=>r[4].includes(c)))&&!vis.has(r[0]))pool.push(r);n++;const perto=pool.filter(r=>Math.abs(r[3]-alvo)<=60);if(perto.length>=12||n>=2&&pool.length>=20||n>=8&&pool.length)break}
 if(!pool.length)return null;pool.sort((a,b)=>Math.abs(a[3]-alvo)-Math.abs(b[3]-alvo));const c=pool.slice(0,Math.max(12,Math.min(60,pool.filter(r=>Math.abs(r[3]-alvo)<=60).length)));const r=c[Math.floor((o.rnd||Math.random)()*c.length)];if(!o.rnd)usados.add(r[0]);return r}
const semente=s=>{let x=h32(s)||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296}};
let DIAP=null;async function doDia(){const h=hoje();if(DIAP&&DIAP.h===h)return DIAP.l;await indice();const rn=semente('dia'+h),l=[];for(const a of[1200,1500,1800,2100,2400]){const L=await data('t/t'+a+'.json');l.push(L[Math.floor(rn()*L.length)])}DIAP={h,l};return l}

/* ===== táticas ===== */
const uciDe=m=>m.from+m.to+(m.promotion||'');
const vez=()=>game.turn()==='w'?'Brancas':'Pretas';
function marca(q){for(const s in sqEl)sqEl[s].classList.remove('dica','ruim','boa');for(const k in q||{})if(sqEl[k])sqEl[k].classList.add(q[k])}
function sai(){if(TR&&TR.fim)TR.fim();TR=null;marca();$('mtit').textContent='Atlas do Xadrez';$('inicio').textContent='Início'}
function entra(t,tit){BOT.stop();meta=base=null;REV.on=false;TR=t;$('mtit').textContent=tit;$('inicio').textContent='Voltar';ver('mesa')}
const CORR={c3:['Corrida de 3 minutos',180],c5:['Corrida de 5 minutos',300],sv:['Sobrevivência',0]};
async function tatica(cfg){const T={k:'tat',cfg,est:'carrega',i:0,q:[],ok:0,er:0,feito:0,alvo:cfg.alvo||P.r,hist:[],
 lock(){return this.est!=='fim'},can(){return this.est==='joga'},
 fim(){clearInterval(this.tm);clearTimeout(this.to)},
 async prox(){marca();novas=[];this.res=null;this.dica=0;this.falhou=false;this.est='carrega';this.err='';this.panel();let r=null,erro=null;try{await indice();
   if(cfg.m==='dia'){const l=await doDia();r=l[this.feito];if(!r){this.est='final';return this.panel()}}
   else if(cfg.m==='erros'){const h=dnum(hoje());const L=P.err.filter(e=>e.d<=h&&!this.hist.includes(e.p[0]));if(!L.length){this.est='final';return this.panel()}erro=L[0];r=erro.p;this.hist.push(r[0])}
   else if(cfg.m==='corrida')r=await sorteia(600+this.ok*(cfg.c==='sv'?45:cfg.c==='c5'?40:50)+(this.ok>15?(this.ok-15)*15:0));
   else if(cfg.m==='escada')r=await sorteia(this.alvo);
   else if(cfg.m==='faixa')r=await sorteia(cfg.min+Math.random()*(cfg.max-cfg.min),{min:cfg.min,max:cfg.max,temas:cfg.temas});
   else r=await sorteia(P.r+(cfg.off||0),{temas:cfg.temas})}catch(e){this.err='Não consegui carregar os problemas. Confira a internet e tente de novo.'}
  if(TR!==this)return;if(!r){this.est='final';this.err=this.err||'Você já resolveu todos os problemas deste filtro. Escolha outra faixa ou outro tema.';return this.panel()}
  this.p=r;this.sol=r[2].split(' ');this.i=0;this.est='abre';const lado=r[1].split(' ')[1]==='w'?'b':'w';this.lado=lado;flipped=lado==='b';drawSquares();setLine([],0,r[1]);if(view3&&V3)V3.olha();
  this.to=setTimeout(()=>{if(TR!==this)return;this.adv();this.t0=performance.now()},RM?200:550)},
 adv(){const u=this.sol[this.i++];this.est=this.i>=this.sol.length?'fim':'joga';play({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]})},
 move(a){const g=new Chess(game.fen()),m=g.move(a);if(!m)return false;const u=uciDe(m),certo=u===this.sol[this.i]||g.in_checkmate();
  if(certo){this.i++;this.est=this.i>=this.sol.length||g.in_checkmate()?'fim':'espera';if(this.est==='fim'){this.registra(1);this.res=this.res||{ok:0}}play(a);marca({[m.to]:'boa'});if(this.est==='fim')this.acaba();else this.to=setTimeout(()=>{if(TR===this){marca();this.adv()}},RM?150:420);return true}
  if(!this.falhou)this.erra(m);this.est='espera';const p=ply;play(a);marca({[m.to]:'ruim',[m.from]:'ruim'});
  this.to=setTimeout(()=>{if(TR!==this)return;if(cfg.m==='corrida')return this.segue();line=line.slice(0,p);this.est='joga';go(p);marca();this.panel()},RM?500:800);return true},
 estilo(m){const s=(performance.now()-this.t0)/1000,g=new Chess(game.fen()),u=this.sol[this.i],c=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}),x=/[+#]/,mu=uciDe(m),t=temasDe(this.p);if(this.sol.slice(this.i+2).some((v,j)=>j%2===0&&v===mu))return'ordem';if(s<6&&this.i===1)return'pressa';if(this.i>1)return'curto';if(t.includes('defensiveMove'))return'defesa';if(c&&x.test(c.san)&&!x.test(m.san))return'xeque';if(c&&!c.captured&&!x.test(c.san)&&(m.captured||x.test(m.san)))return'silencio';if(m.captured&&c&&!c.captured)return'ganancia';if(m.from===u.slice(0,2))return'peca';return'padrao'},
 erra(m){this.falhou=true;this.sty=m?this.estilo(m):'padrao';P.est[this.sty]=(P.est[this.sty]||0)+1;this.registra(0)},
 registra(ok){const r=this.p,s=Math.round((performance.now()-this.t0)/1000),h=dnum(hoje()),dic=this.dica>0;const primeira=ok?!this.falhou:true;if(!primeira)return;let dr=0,pts=0;
  const vale=cfg.m==='adapt'||cfg.m==='tema'||cfg.m==='escada'||cfg.m==='dia'||cfg.m==='faixa';if(vale&&!(ok&&dic))dr=glicko(r[3],ok?1:0);
  P.n++;conta(ok);if(ok){P.ok++;this.ok++;if(!dic){P.seq++;P.mseq=Math.max(P.mseq,P.seq)}pts=dic?3:Math.round(5+r[3]/200)+Math.min(5,Math.floor(P.seq/3));ganha(pts)}else{P.seq=0;this.er++}
  for(const t of temasDe(r)){const x=P.tema[t]=P.tema[t]||[0,0];x[0]++;if(ok)x[1]++}
  P.vis.push(r[0]);if(P.vis.length>4000)P.vis=P.vis.slice(-4000);P.log.push([Math.floor(Date.now()/1000),r[0],r[3],ok?(dic?2:1):0,Math.min(s,999),Math.round(P.r),ok?'':this.sty]);if(P.log.length>1200)P.log=P.log.slice(-1200);
  const e=P.err.find(x=>x.p[0]===r[0]),J=[1,3,7,16,35];if(!ok){if(e){e.b=0;e.d=h+1}else{P.err.push({p:r,b:0,d:cfg.m==='corrida'?h:h+1,s:this.sty});if(P.err.length>250)P.err.shift()}}else if(e&&!dic){e.b++;if(e.b>=J.length||e.b>=3&&cfg.m!=='erros'){P.err=P.err.filter(x=>x!==e);P.rec.corr=(P.rec.corr||0)+1}else e.d=h+J[e.b]}
  if(cfg.m==='escada'){this.alvo=Math.max(400,Math.min(2790,this.alvo+(ok?(dic?0:30):-45)));P.rec.esc=Math.max(P.rec.esc||0,ok&&!dic?r[3]:0)}
  if(cfg.m==='dia'){const d=P.dd[hoje()]=P.dd[hoje()]||[];if(d[this.feito]===undefined)d[this.feito]=ok?(dic?2:1):0;const k=Object.keys(P.dd).sort();while(k.length>60)delete P.dd[k.shift()]}
  this.res={ok,dr,pts,s};checa();salva()},
 acaba(){if(cfg.m==='corrida'){this.to=setTimeout(()=>TR===this&&this.segue(),RM?100:350);return}this.panel()},
 segue(){if(cfg.m==='corrida'&&(this.er>=3||cfg.c!=='sv'&&this.resta<=0))return this.termina();this.feito++;this.prox()},
 termina(){clearInterval(this.tm);this.est='final';this.recorde=this.ok>(P.rec[cfg.c]||0);if(this.recorde)P.rec[cfg.c]=this.ok;salva();this.panel()},
 mostra(){if(!this.falhou)this.erra(null);this.est='espera';marca();const passo=()=>{if(TR!==this)return;if(this.i>=this.sol.length){this.est='fim';this.res=this.res||{ok:0};refresh();return}const u=this.sol[this.i++];play({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});this.to=setTimeout(passo,RM?200:800)};passo()},
 ajuda(){this.dica++;const u=this.sol[this.i];marca(this.dica>1?{[u.slice(0,2)]:'dica',[u.slice(2,4)]:'dica'}:{[u.slice(0,2)]:'dica'});this.panel()},
 head(){if(this.est==='carrega'||this.est==='final'||!this.p)return;const tm=cfg.m==='tema'&&cfg.temas.length===1?TN[cfg.temas[0]]:'';if(this.est!=='fim'){$('sayNum').textContent=[cfg.m==='corrida'?CORR[cfg.c][0]:`Problema de ${this.p[3]}`,tm].filter(Boolean).join('  ·  ');$('sayName').textContent=this.lado==='w'?'Brancas jogam':'Pretas jogam';$('saySub').textContent=this.dica&&cfg.m!=='tema'?'Pista: '+(temasDe(this.p).filter(t=>TN[t]&&!TEMAS[6][1].some(x=>x[0]===t))[0]?TN[temasDe(this.p).filter(t=>TN[t]&&!TEMAS[6][1].some(x=>x[0]===t))[0]].toLowerCase():'procure os lances forçados'):ply?`Último lance: ${line[ply-1].say.toLowerCase()}`:'O adversário vai jogar.'}},
 panel(){if(TR!==this)return;const o=[],R=this.res;
  if(cfg.m==='corrida'){const e=el('div','eng');e.append(el('strong','',String(this.ok)),el('span','mut',`acertos · ${'✕'.repeat(this.er)||'nenhum erro'}`));o.push(el('h2','',CORR[cfg.c][0]),e);if(cfg.c!=='sv'){const t=el('p','rel',fmtT(this.resta));t.id='rel';o.push(t)}
   if(this.est==='final'){o.push(el('p','msg',this.recorde?`Novo recorde: ${this.ok}.`:`Fim. Seu recorde é ${P.rec[cfg.c]||0}.`));if(this.er)o.push(el('p','mut','Os problemas que você errou já estão em Meus erros.'));o.push(acoes([['Correr de novo',()=>tatica(cfg),'pri'],['Rever meus erros',()=>tatica({m:'erros'})],['Outros treinos',()=>ver('taticas')]]))}else o.push(el('p','mut','Três erros encerram. Os problemas começam fáceis e sobem.'),acoes([['Encerrar',()=>this.termina()]]));fill(...o);return}
  const NM={adapt:'Treino no seu nível',tema:'Treino por tema',escada:'Escada',faixa:`De ${cfg.min} a ${cfg.max}`,erros:'Meus erros',dia:'Desafio do dia'};o.push(el('h2','',NM[cfg.m]));const st=el('div','tres');[['Seu rating',Math.round(P.r)+(P.rd>110?'?':'')],['Em série',P.seq],['Hoje',`${(P.dia[hoje()]||[0])[0]}/${P.meta}`]].forEach(([a,b])=>{const d=el('div');d.append(el('span','',a),el('b','',String(b)));st.append(d)});o.push(st);
  if(cfg.m==='dia'){const d=P.dd[hoje()]||[];const l=el('div','bol');for(let i=0;i<5;i++)l.append(el('i',d[i]===undefined?'':d[i]?'ok':'no',d[i]===undefined?String(i+1):d[i]?'✓':'✕'));l.setAttribute('aria-label',`${d.filter(x=>x!==undefined).length} de 5 feitos`);o.push(l)}
  if(cfg.m==='escada')o.push(el('p','mut',`Degrau atual: ${Math.round(this.alvo)}. Acerto sobe 30, erro desce 45. Seu recorde: ${P.rec.esc||'nenhum ainda'}.`));
  if(this.err)o.push(el('p','msg',this.err));
  if(this.est==='carrega'&&!this.err)o.push(el('p','mut','Buscando um problema…'));
  if(this.est==='final'){if(cfg.m==='dia'){const d=P.dd[hoje()]||[];o.push(el('p','msg',`Desafio completo: ${d.filter(Boolean).length} de 5. Amanhã tem outro.`))}else if(cfg.m==='erros'&&!this.err)o.push(el('p','msg',P.err.length?'Nada a rever agora. Os erros voltam em 1, 3, 7, 16 e 35 dias.':'Você não tem erros pendentes.'));o.push(acoes([['Treinar no meu nível',()=>tatica({m:'adapt'}),'pri'],['Outros treinos',()=>ver('taticas')]]));fill(...o);return}
  if(this.est==='joga'||this.est==='espera'||this.est==='abre'){if(this.falhou)o.push(errBox(this.sty),el('p','','Tente de novo: a posição continua no tabuleiro.'));else o.push(el('p','',this.dica?(this.dica>1?'As duas casas estão marcadas.':'A peça que joga está marcada.'):'Ache o melhor lance. Continue até o fim da sequência.'));
   const a=acoes([[this.dica?'Mostrar a casa':'Dica',()=>this.ajuda()],['Ver solução',()=>this.mostra()]]);a.querySelectorAll('button').forEach((b,i)=>b.disabled=this.est!=='joga'||i===0&&this.dica>1);o.push(a,el('p','mut','Com dica, o acerto vale 3 pontos e não mexe no rating.'))}
  if(this.est==='fim'){const lim=!this.falhou&&R.ok;const c=el('div','res '+(lim?'ok':'no'));c.append(el('b','',lim?(this.dica?'Certo, com dica':'Certo'):'Resolvido, com erro'),el('span','',[R.pts?`+${R.pts} pontos`:'',R.dr?`rating ${R.dr>0?'+':'−'}${Math.abs(R.dr)}`:'',R.s!=null?`${R.s} s`:''].filter(Boolean).join(' · ')));o.push(c);
   novas.forEach(n=>o.push(el('p','msg conq',`Conquista: ${n[1]}. +50 pontos`)));if(this.falhou)o.push(errBox(this.sty));
   const u=el('ul','tms');temasDe(this.p).filter(t=>TN[t]).forEach(t=>{const l=el('li');l.append(el('b','',TN[t]),TD[t]?el('span','',' '+TD[t]):'');u.append(l)});o.push(el('h3','','Temas deste problema'),u,el('h3','','Solução'),el('p','',texto(line,pt)));
   o.push(acoes([['Próximo',()=>this.segue(),'pri']]),acoes([['Analisar',()=>analisa('motor')],['Pedir explicação',()=>analisa('prof')]]));const a=el('a','','Partida de origem no Lichess');a.href='https://lichess.org/'+this.p[5];a.target='_blank';a.rel='noopener';const p=el('p','mut');p.append(a,` · problema ${this.p[0]}, rating ${this.p[3]}`);o.push(p)}
  fill(...o)}};
 entra(T,'Táticas');if(cfg.m==='dia')T.feito=(P.dd[hoje()]||[]).length;if(cfg.m==='corrida'&&cfg.c!=='sv'){const f=Date.now()+CORR[cfg.c][1]*1000;T.resta=CORR[cfg.c][1];T.tm=setInterval(()=>{T.resta=Math.max(0,Math.round((f-Date.now())/1000));const r=$('rel');if(r)r.textContent=fmtT(T.resta);if(T.resta<=0){clearInterval(T.tm);clearTimeout(T.to);if(T.est!=='final')T.termina()}},250)}
 T.prox()}
const fmtT=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const acoes=L=>{const r=el('div','row ac');L.filter(Boolean).forEach(([t,f,c])=>r.append(btn(t,f,c)));return r};
const errBox=s=>{const e=ESTILO[s]||ESTILO.padrao,d=el('div','msg erro');d.append(el('b','',e[0]),el('p','',e[1]),el('p','',e[2]));return d};
function analisa(t){const x={s:line.map(m=>m.san),i:S0,p:t==='motor'?1:line.length};sai();tab=t;setLine(x.s,x.p,x.i);render();if(t==='motor'){if(!AN.on)AN.toggle(true)}else if(API?cfg.key:sample)askAI('Explique a combinação desta sequência: qual é o motivo tático, como reconhecê-lo na posição inicial da sequência, por que cada lance é forçado e o que falha nas defesas alternativas.')}

/* ===== finais ===== */
async function final(k){const F=FINAIS[k],T={k:'fin',est:'espera',n:0,ev:null,lock(){return this.est==='espera'},can(){return this.est==='joga'},fim(){this.e&&this.e.stop();this.morto=true},
 async adv(){this.est='espera';this.panel();try{this.e=this.e||mkEng('sf18');const fen=game.fen(),r=await this.e.run(fen,{ms:650,mpv:1});if(this.morto||TR!==this||game.fen()!==fen||!r)return;this.ev=r.info[0]||null;const b=r.best;this.est='joga';play({from:b.slice(0,2),to:b.slice(2,4),promotion:b[4]});this.julga()}catch(e){this.err='O motor não abriu neste navegador.';this.est='joga';this.panel()}},
 move(a){if(!play(a))return false;this.n++;if(!this.julga())this.adv();return true},
 julga(){const s=F[1]==='w'?1:-1,mate=game.in_checkmate(),dr=!mate&&over(),v=this.ev?(this.ev.mate!=null?(this.ev.mate>0?1:-1)*s*(100-Math.abs(this.ev.mate)):s*this.ev.cp/100):0;let r=0;
  if(mate)r=game.turn()!==F[1]?(F[2]==='g'?1:1):-1;else if(dr)r=F[2]==='e'?1:-1;else if(F[2]==='e'&&this.n>=25&&v>-2)r=1;else if(F[2]==='e'&&this.n>1&&v<-6)r=-1;else if(this.n>=70)r=-1;
  if(!r)return false;this.est=r>0?'ganhou':'perdeu';novas=[];if(r>0&&!P.fin[k]){P.fin[k]=hoje();ganha(25)}conta(r>0);checa();salva();refresh();return true},
 head(){$('sayNum').textContent=F[2]==='g'?'Objetivo: vencer':'Objetivo: empatar';$('sayName').textContent=F[3]},
 panel(){if(TR!==this)return;const o=[el('h2','',F[3]),el('p','',F[4])];if(this.err)o.push(el('p','msg',this.err));
  if(this.est==='ganhou'){const c=el('div','res ok');c.append(el('b','','Final concluído'),el('span','',`em ${this.n} lances`));o.push(c);novas.forEach(n=>o.push(el('p','msg conq',`Conquista: ${n[1]}. +50 pontos`)))}else if(this.est==='perdeu'){const c=el('div','res no');c.append(el('b','',F[2]==='g'?'A vitória escapou':'A defesa cedeu'),el('span','','Compare com o motor'));o.push(c)}else o.push(el('p','mut',this.est==='espera'?'O Stockfish está pensando…':`Você joga de ${F[1]==='w'?'brancas':'pretas'}. O Stockfish responde com força máxima.`));
  o.push(acoes([['Recomeçar',()=>final(k),this.est==='perdeu'?'pri':''],['Analisar',()=>analisa('motor')],k+1<FINAIS.length&&['Próximo final',()=>final(k+1),this.est==='ganhou'?'pri':'']]),acoes([['Todos os finais',()=>ver('finais')]]),el('h3','','Lances'),el('p','',texto(line,pt)||'Nenhum ainda.'));fill(...o)}};
 entra(T,'Finais');flipped=F[1]==='b';drawSquares();setLine([],0,F[0]);if(F[0].split(' ')[1]!==F[1])T.adv();else{T.est='joga';refresh()}}

/* ===== aberturas ===== */
async function treinaAb(nome,san,lado){const L=san.split(' '),T={k:'ab',est:'espera',ok:0,er:0,msg:'',fim(){clearTimeout(this.to)},lock(){return this.est==='espera'},can(){return this.est==='joga'},
 async passo(){marca();if(TR!==this)return;const st=await stats(game.fen()).catch(()=>null);if(TR!==this)return;this.st=st;const p=ply;if(p>=L.length&&(!st||st[1]<40||p>=L.length+14)){this.est='acabou';const t=this.ok+this.er,pc=Math.round(this.ok/(t||1)*100),k=nome+'|'+lado;P.ab[k]=Math.max(P.ab[k]||0,pc);ganha(Math.round(pc/10)+this.ok);conta(pc>=70);novas=[];checa();salva();return refresh()}
  if(game.turn()===lado){this.est='joga';return refresh()}this.est='espera';refresh();let m=L[p];if(!m){let S=0;const c=st[4].filter(x=>x[1]+x[2]+x[3]>=st[1]*.05);c.forEach(x=>S+=x[1]+x[2]+x[3]);let v=Math.random()*S;for(const x of c){v-=x[1]+x[2]+x[3];if(v<=0){m=x[0];break}}m=m||st[4][0][0]}this.to=setTimeout(()=>{if(TR===this){play(m);this.passo()}},RM?100:450)},
 move(a){const g=new Chess(game.fen()),m=g.move(a);if(!m)return false;const p=ply,e=L[p],rk=(this.st?this.st[4]:[]).map(x=>[x[0],x[1]+x[2]+x[3]]),i=rk.findIndex(x=>x[0]===m.san),n=this.st?this.st[1]:0;const bom=e?m.san===e:i>=0&&(i<2||rk[i][1]>=n*.1);
  if(bom){if(!this.tent)this.ok++;this.tent=0;this.msg=n&&i>=0?`${pt(m.san)}: jogado em ${Math.round(rk[i][1]/n*100)}% das ${nf(n)} partidas de mestres.`:'';this.est='espera';play(a);this.passo()}
  else{if(!this.tent)this.er++;this.tent=(this.tent||0)+1;this.msg=e?(this.tent>1?`Nesta linha se joga ${pt(e)}.`:`${pt(m.san)} sai da linha. Tente de novo.`):this.tent>1?`Os mestres preferem ${rk.slice(0,3).map(x=>`${pt(x[0])} (${Math.round(x[1]/n*100)}%)`).join(', ')}.`:`${pt(m.san)} é raro aqui${i>=0?`: ${Math.max(1,Math.round(rk[i][1]/n*100))}% das partidas`:''}. Tente de novo.`;marca({[m.to]:'ruim'});this.panel()}return true},
 panel(){if(TR!==this)return;const o=[el('h2','',nome),el('p','mut',`Você joga de ${lado==='w'?'brancas':'pretas'}. ${ply<L.length?'Repita a linha de memória.':'A teoria segue: jogue o que os mestres jogam.'}`)];const s=el('div','tres');[['Certos',this.ok],['Erros',this.er],['Melhor',P.ab[nome+'|'+lado]!=null?P.ab[nome+'|'+lado]+'%':'–']].forEach(([a,b])=>{const d=el('div');d.append(el('span','',a),el('b','',String(b)));s.append(d)});o.push(s);if(this.msg)o.push(el('p','msg',this.msg));
  if(this.est==='acabou'){const c=el('div','res ok');c.append(el('b','','Fim da linha'),el('span','',`${Math.round(this.ok/((this.ok+this.er)||1)*100)}% de acerto`));o.push(c,acoes([['Repetir',()=>treinaAb(nome,san,lado),'pri'],['Trocar de cor',()=>treinaAb(nome,san,lado==='w'?'b':'w')]]),acoes([['Explorar esta posição',()=>{const x=line.map(m=>m.san);sai();tab='linhas';setLine(x)}],['Todas as aberturas',()=>ver('aberturas')]]))}else o.push(acoes([['Trocar de cor',()=>treinaAb(nome,san,lado==='w'?'b':'w')],['Todas as aberturas',()=>ver('aberturas')]]));
  o.push(el('h3','','Lances'),el('p','',texto(line,pt)||'Nenhum ainda.'));fill(...o)}};
 entra(T,'Aberturas');flipped=lado==='b';drawSquares();setLine([]);T.passo()}

/* ===== no lugar do mestre ===== */
async function mestre(gi){const g=await gameRec(gi),S=g[6].split(' '),lado=g[5]==='0-1'?'b':'w';let ini=0;{const c=new Chess();for(let i=0;i<S.length&&i<24;i++){c.move(S[i]);if(posOf(c.fen())>=0)ini=i+1}}ini=Math.max(6,Math.min(ini,S.length-12));if((ini%2===0?'w':'b')!==lado)ini++;
 const T={k:'ms',est:'joga',pts:0,max:0,msg:'',h:[],lock(){return this.est!=='acabou'},can(){return this.est==='joga'},fim(){this.e&&this.e.stop()},
 async move(a){const f=game.fen(),c=new Chess(f),m=c.move(a);if(!m)return false;const real=S[ply];this.max+=3;let v=0,t='';this.est='espera';
  if(m.san===real){v=3;t=`${pt(real)}: o mesmo lance de ${who(lado==='w'?g[1]:g[2])}.`}else{marca({[m.from]:'dica',[m.to]:'dica'});this.msg='Comparando com o motor…';this.panel();try{this.e=this.e||mkEng(AN.k.startsWith('ext:')?'sf18':AN.k);const c2=new Chess(f);c2.move(real);const val=async x=>{if(x.in_checkmate())return x.turn()==='w'?0:100;if(x.game_over())return 50;const r=await this.e.run(x.fen(),{ms:600});return win(r.info[0])};const s=lado==='w'?1:-1,A=await val(c),B=await val(c2),d=s*(B-A);if(TR!==this)return true;v=d<=2.5?2:d<=7?1:0;t=`Na partida: ${pt(real)}. O seu ${pt(m.san)} ${v===2?(d<-3?'é até melhor, segundo o motor.':'vale o mesmo, segundo o motor.'):v===1?'é um pouco inferior.':'perde muito do que havia.'}`}catch(e){t=`Na partida: ${pt(real)}.`}}
  this.pts+=v;this.h.push(v);this.msg=t+` +${v}`;marca();play(real);setTimeout(()=>{if(TR!==this)return;if(ply<S.length)play(S[ply]);this.prossegue()},RM?200:700);return true},
 prossegue(){if(ply>=S.length){this.est='acabou';const pc=Math.round(this.pts/(this.max||1)*100);P.ms[gi]=Math.max(P.ms[gi]||0,pc);ganha(Math.round(pc/4));conta(pc>=60);novas=[];checa();salva()}else this.est='joga';refresh()},
 head(){if(this.est!=='acabou'){$('sayNum').textContent=`${who(g[1])} x ${who(g[2])}, ${g[3]}`;$('sayName').textContent=this.est==='joga'?`O que jogou ${who(lado==='w'?g[1]:g[2])}?`:line[ply-1]?.mot[0]||'';$('saySub').textContent=ply?`Último lance: ${line[ply-1].say.toLowerCase()}`:''}},
 panel(){if(TR!==this)return;const o=[el('h2','',g[7]||'No lugar do mestre'),el('p','mut',`Você joga de ${lado==='w'?'brancas':'pretas'}, a partir do lance ${Math.floor(ini/2)+1}.`)];const s=el('div','tres');[['Pontos',`${this.pts}/${this.max}`],['Aproveitamento',this.max?Math.round(this.pts/this.max*100)+'%':'–'],['Faltam',Math.max(0,Math.ceil((S.length-ply)/2))]].forEach(([a,b])=>{const d=el('div');d.append(el('span','',a),el('b','',String(b)));s.append(d)});o.push(s);if(this.msg)o.push(el('p','msg',this.msg));
  if(this.est==='acabou'){const c=el('div','res ok');c.append(el('b','','Partida completa'),el('span','',`${Math.round(this.pts/(this.max||1)*100)}% dos pontos`));o.push(c);novas.forEach(n=>o.push(el('p','msg conq',`Conquista: ${n[1]}. +50 pontos`)));o.push(acoes([['Rever com análise',()=>{sai();openGame(gi,0)},'pri'],['Outra partida',()=>ver('mestres')]]))}else o.push(el('p','mut','3 pontos pelo lance da partida, 2 por um equivalente, 1 por um pouco inferior.'),acoes([['Mostrar o lance',()=>{if(this.est!=='joga')return;this.max+=3;this.h.push(0);this.msg=`Na partida: ${pt(S[ply])}.`;this.est='espera';play(S[ply]);setTimeout(()=>{if(TR!==this)return;if(ply<S.length)play(S[ply]);this.prossegue()},700)}],['Sair',()=>ver('mestres')]]));fill(...o)}};
 entra(T,'No lugar do mestre');flipped=lado==='b';drawSquares();setLine(S.slice(0,ini))}
