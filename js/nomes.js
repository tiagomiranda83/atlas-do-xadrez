/* ===== nome de cada jogada ===== */
const VAL={p:1,n:3,b:3,r:5,q:9,k:100},NP={p:'Peão',n:'Cavalo',b:'Bispo',r:'Torre',q:'Dama',k:'Rei'},np=t=>NP[t].toLowerCase();
const sqi=s=>[s.charCodeAt(0)-97,+s[1]-1],isq=(f,r)=>'abcdefgh'[f]+(r+1);
function grid(fen){const g=Array.from({length:8},()=>Array(8).fill(null));fen.split(' ')[0].split('/').forEach((row,i)=>{let f=0;for(const c of row){if(+c)f+=+c;else g[f++][7-i]={t:c.toLowerCase(),c:c<'a'?'w':'b'}}});return g}
const DIR={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]],n:[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]};DIR.q=DIR.k=[...DIR.b,...DIR.r];
const inb=(f,r)=>f>=0&&f<8&&r>=0&&r<8;
function att(g,f,r){const p=g[f][r];if(!p)return[];const o=[];if(p.t==='p'){const d=p.c==='w'?1:-1;for(const x of[-1,1])if(inb(f+x,r+d))o.push([f+x,r+d]);return o}
 for(const[a,b]of DIR[p.t]){let x=f+a,y=r+b;while(inb(x,y)){o.push([x,y]);if(g[x][y]||p.t==='n'||p.t==='k')break;x+=a;y+=b}}return o}
function attackers(g,f,r,c){const o=[];for(let a=0;a<8;a++)for(let b=0;b<8;b++)if(g[a][b]&&g[a][b].c===c&&att(g,a,b).some(([x,y])=>x===f&&y===r))o.push([a,b,g[a][b].t]);return o}
/* balanço de trocas na casa, para quem acaba de colocar a peça ali */
function see(g,f,r,side){const p=g[f][r];if(!p)return 0;const A=attackers(g,f,r,side).sort((a,b)=>VAL[a[2]]-VAL[b[2]]);if(!A.length)return 0;const h=g.map(x=>x.slice()),[a,b,t]=A[0];if(t==='k'&&attackers(g,f,r,p.c).length)return 0;h[f][r]=h[a][b];h[a][b]=null;return Math.max(0,VAL[p.t]-see(h,f,r,p.c))}
function passed(g,f,r,c){const d=c==='w'?1:-1;for(let y=r+d;y>=0&&y<8;y+=d)for(const x of[f-1,f,f+1])if(inb(x,y)&&g[x][y]&&g[x][y].t==='p'&&g[x][y].c!==c)return false;return true}
/* o que o lance faz, quando não há recurso tático: pressão, defesa, apoio, proposta de troca... */
function ideia(g,g0,f,r,a,b,me,op,rr){const t=g[f][r].t,d=me==='w'?1:-1,nm=(x,y)=>isq(x,y),era=att(g0,a,b).map(q=>q.join()),A=att(g,f,r),pl={q:'damas',r:'torres',b:'bispos',n:'cavalos'};
 if(t==='p'){let K;for(let x=0;x<8;x++)for(let y=0;y<8;y++)if(g[x][y]&&g[x][y].c===op&&g[x][y].t==='k')K=[x,y];const cnt=(c,F)=>F.reduce((n,x)=>n+g[x].filter(p=>p&&p.t==='p'&&p.c===c).length,0);
  if(f<=1&&rr>=3&&rr<=4&&cnt(me,[0,1,2])===2&&cnt(op,[0,1,2])===3&&g[3].filter(p=>p&&p.t==='p').length===2)return'Ataque de minoria';
  if(rr>=3&&K&&Math.abs(K[0]-f)<=1&&(me==='w'?K[1]>=6:K[1]<=1)&&(K[0]>=5||K[0]<=2))return'Assalto de peões ao rei';
  for(const[x,y]of A)if(g[x][y]&&g[x][y].c===me&&g[x][y].t==='p'&&(x===3||x===4))return'Apoio a '+nm(x,y);
  if((f===0||f===7||f===1||f===6)&&rr===2){const x=f===0?1:f===7?6:f,y=r+d;if(x!==f)return'Controle de '+nm(x,y)}
  const ini=b===(me==='w'?1:6),h=me==='w'?0:7,bp=x=>g[x][h]&&g[x][h].t==='b'&&g[x][h].c===me;if(ini&&rr===2&&(f===3&&bp(2)||f===4&&bp(5)))return'Abre caminho para o bispo';if(ini&&rr===2&&(f===6&&bp(5)||f===1&&bp(2)))return'Prepara o fianqueto';if(ini&&(f===2||f===5)&&rr===3)return'Luta pelo centro';return''}
 const V=VAL[t],inim=A.map(([x,y])=>[g[x][y],x,y]).filter(([p])=>p&&p.c===op),nov=inim.filter(([,x,y])=>!era.includes(x+','+y));
 const tr=nov.find(([p,x,y])=>p.t===t&&t!=='k'&&attackers(g,x,y,op).length);if(tr&&attackers(g,f,r,me).length)return'Proposta de troca de '+pl[t];
 if(attackers(g0,a,b,op).some(([, ,z])=>VAL[z]<V)&&!attackers(g,f,r,op).some(([, ,z])=>VAL[z]<V)){if(t!=='k'&&(me==='w'?r<=b:r>=b))return'Retirada d'+(t==='r'||t==='q'?'a ':'o ')+np(t)}
 const pe=nov.filter(([p])=>p.t==='p').map(([,x,y])=>[x,y,attackers(g,x,y,me).length-attackers(g,x,y,op).length]).sort((u,v)=>v[2]-u[2])[0];if(pe)return(t==='k'?'Rei ataca ':'Pressão em ')+nm(pe[0],pe[1]);
 for(const[x,y]of A){const p=g[x][y];if(!p||p.c!==me||p.t==='k'||era.includes(x+','+y))continue;const e=attackers(g,x,y,op).length;if(e&&attackers(g0,x,y,me).length<=e)return'Defesa de '+nm(x,y)}
 for(const[x,y]of A){const p=g[x][y];if(!p||p.c!==me)continue;if('qr'.includes(t)&&'qr'.includes(p.t)&&x===f)return'Bateria na coluna';if('qb'.includes(t)&&'qb'.includes(p.t)&&p.t!==t&&x!==f&&y!==r)return'Bateria na diagonal'}
 if(t==='r'&&rr===2&&(me==='w'?b===0:b===7))return'Torre pela terceira fila';
 const ce=A.find(([x,y])=>(x===3||x===4)&&(y===3||y===4)&&!era.includes(x+','+y));if(ce&&t!=='k')return'Controle de '+nm(ce[0],ce[1]);return''}
function motifs(m,f0,f1,pv){const o=[],g=grid(f1),g0=grid(f0),[f,r]=sqi(m.to),[a,b]=sqi(m.from),me=m.color,op=me==='w'?'b':'w',rr=me==='w'?r:7-r,pc=g[f][r];
 const fl=m.flags;if(fl.includes('k'))return['Roque pequeno'];if(fl.includes('q'))return['Roque grande'];
 const mate=m.san.endsWith('#'),chk=/[+#]$/.test(m.san);if(mate)return['Xeque-mate',...(m.promotion?['Promoção a '+np(m.promotion)]:[])];
 if(m.promotion)o.push(m.promotion==='q'?'Promoção a dama':'Subpromoção a '+np(m.promotion));if(fl.includes('e'))o.push('Captura en passant');
 let K;for(let x=0;x<8;x++)for(let y=0;y<8;y++)if(g[x][y]&&g[x][y].t==='k'&&g[x][y].c===op)K=[x,y];
 if(chk&&!mate){const at=attackers(g,K[0],K[1],me);if(at.length>1)o.push('Xeque duplo');else if(!at.some(([x,y])=>x===f&&y===r))o.push('Xeque descoberto')}
 const lose=see(g,f,r,op),got=m.captured?VAL[m.captured]:0,re=pv&&m.captured&&pv.to===m.to,ofer=re&&pv.mot.find(x=>/^Oferta/.test(x));
 if(ofer)o.push('Aceita a o'+ofer.slice(1));else if(re&&pv.captured)o.push('Retomada');else
 if(m.captured==='q'&&m.piece==='q')o.push(lose>=9?'Troca de damas':'Captura da dama');
 else if(lose-got>=2||m.captured==='p'&&lose>=2&&VAL[m.piece]>=3){if(m.piece==='r'&&(lose-got===2))o.push('Oferta de qualidade');else if(m.piece==='q')o.push('Oferta de dama');else o.push('Oferta de '+np(m.piece))}
 else if(m.captured&&m.captured!=='p'&&Math.abs(lose-got)<=0&&lose>0)o.push('Troca de '+(m.captured===m.piece?NP[m.piece].toLowerCase()+(m.piece==='r'||m.piece==='q'?'s':m.piece==='n'||m.piece==='b'?'s':''):'peças'));
 else if(m.captured&&lose===0&&got>=3)o.push('Ganho de '+np(m.captured));
 const safe=lose===0;
 if(safe&&pc.t!=='k'){const T=att(g,f,r).map(([x,y])=>[g[x][y],x,y]).filter(([p])=>p&&p.c===op);const big=T.filter(([p,x,y])=>p.t==='k'||VAL[p.t]>VAL[pc.t]||(p.t!=='p'&&!attackers(g,x,y,op).length));if(big.length>1&&pc.t!=='q')o.push('Garfo'+(pc.t==='n'?' de cavalo':pc.t==='p'?' de peão':''));else if(big.length>1&&pc.t==='q'&&T.some(([p])=>p.t==='k'))o.push('Ataque duplo da dama');else if(!o.length&&!chk){const v=T.filter(([p])=>VAL[p.t]>VAL[pc.t]&&p.t!=='k').sort((a,b)=>VAL[b[0].t]-VAL[a[0].t])[0];if(v)o.push('Ataque '+(v[0].t==='r'||v[0].t==='q'?'à ':'ao ')+np(v[0].t))}}
 if('brq'.includes(pc.t))for(const[dx,dy]of DIR[pc.t]){let x=f+dx,y=r+dy,h=[];while(inb(x,y)&&h.length<2){if(g[x][y])h.push(g[x][y]);x+=dx;y+=dy}
  if(h.length===2&&h[0].c===op&&h[1].c===op){if(h[1].t==='k'&&h[0].t!=='p'&&safe)o.push('Cravada');else if(h[1].t==='q'&&pc.t!=='q'&&(h[0].t==='n'||h[0].t==='b')&&h[0].t!==pc.t&&safe)o.push('Cravada contra a dama');else if((h[0].t==='k'||h[0].t==='q')&&VAL[h[1].t]>=VAL[pc.t]&&h[1].t!=='p'&&VAL[h[0].t]>VAL[pc.t]&&safe)o.push('Espeto')}}
 if(pc.t==='b'&&!m.captured&&['f1','c1','f8','c8'].includes(m.from)&&((me==='w'?['b2','g2']:['b7','g7']).includes(m.to)))o.push('Fianqueto');
 if(pc.t==='n'&&rr>=4&&rr<=6&&!m.captured){const d=me==='w'?-1:1,sup=[f-1,f+1].some(x=>inb(x,r+d)&&g[x][r+d]&&g[x][r+d].t==='p'&&g[x][r+d].c===me);let hit=false;for(const x of[f-1,f+1])for(let y=r-d;y>=0&&y<8;y-=d)if(inb(x,y)&&g[x][y]&&g[x][y].t==='p'&&g[x][y].c===op)hit=true;if(sup&&!hit)o.push('Posto avançado')}
 if(pc.t==='r'){if(rr===6)o.push('Torre na sétima');const col=g[f].filter(p=>p&&p.t==='p');if(a!==f){if(!col.length)o.push('Torre na coluna aberta');else if(!col.some(p=>p.c===me))o.push('Torre na coluna semiaberta')}const same=[...Array(8).keys()].some(y=>y!==r&&g[f][y]&&g[f][y].t==='r'&&g[f][y].c===me);if(same&&a!==f)o.push('Torres dobradas')}
 if(pc.t==='p'){if(passed(g,f,r,me)&&(rr>=3))o.push(passed(g0,a,b,me)&&!m.captured?'Avanço do peão passado':'Peão passado');
  if(!m.captured){const hits=att(g,f,r).some(([x,y])=>g[x][y]&&g[x][y].t==='p'&&g[x][y].c===op);if(hits)o.push(f>1&&f<6?(f===3||f===4?'Ruptura central':'Ruptura'):'Ruptura no flanco');else if((f<2||f>5)&&rr>=3)o.push('Avanço no flanco');else if((f===3||f===4)&&rr===3&&!o.length)o.push('Ocupação do centro')}}
 let n=0;for(const x of g)for(const p of x)if(p&&!'pk'.includes(p.t))n+=VAL[p.t];
 if(pc.t==='k'&&n<=26&&rr>=1&&rr>(me==='w'?b:7-b))o.push('Rei ativo');
 if((pc.t==='n'||pc.t==='b')&&b===(me==='w'?0:7)&&!m.captured&&!o.length)o.push('Desenvolvimento');
 if(!m.captured&&!chk&&(!o.length||o[0]==='Desenvolvimento')){const x=ideia(g,g0,f,r,a,b,me,op,rr);if(x)o.push(x)}
 if(!o.length&&!m.captured&&!chk&&(pc.t==='n'||pc.t==='q')&&(f===3||f===4)&&(r===3||r===4))o.push((pc.t==='n'?'Cavalo centralizado':'Dama centralizada'));
 if(!o.length&&chk)o.push('Xeque');
 if(!o.length&&m.captured)o.push(lose>0?'Captura':'Captura de '+np(m.captured));
 if(!o.length){const back=me==='w'?r<b:r>b;o.push(back?'Recuo d'+(pc.t==='r'||pc.t==='q'?'a ':'o ')+np(pc.t):pc.t==='k'?'Lance de rei':pc.t==='p'?'Avanço de peão':'Manobra d'+(pc.t==='r'||pc.t==='q'?'a ':'o ')+np(pc.t))}
 return[...new Set(o)].slice(0,3)}
function dizer(m){if(m.flags.includes('k'))return'Roque pequeno';if(m.flags.includes('q'))return'Roque grande';let s=NP[m.piece]+(m.captured?` captura ${np(m.captured)} em ${m.to}`:` para ${m.to}`);if(m.flags.includes('e'))s+=', en passant';if(m.promotion)s+=` e promove a ${np(m.promotion)}`;return s+(m.san.endsWith('#')?', xeque-mate':m.san.endsWith('+')?', com xeque':'')}
