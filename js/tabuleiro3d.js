/* Tabuleiro 3D, derivado do Opening Atlas, de Andre Spencer */
function make3D(){
/* ---------- three scene ---------- */
const T=THREE, cv=$('c'), stage=$('stage');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene();S.fog=new T.Fog(0x140e0a,16,34);
const cam=new T.PerspectiveCamera(36,1,.1,100);
const mob=matchMedia('(max-width:760px)').matches;

function woodTex(base,dark,w,h,seed,stripes){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,w,h);let s=seed;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<stripes;i++){const y=r()*h,a=.03+r()*.09,amp=2+r()*6,f=.004+r()*.01,ph=r()*7;
    x.strokeStyle=dark;x.globalAlpha=a;x.lineWidth=.6+r()*2.2;x.beginPath();
    for(let X=0;X<=w;X+=8)x.lineTo(X,y+Math.sin(X*f+ph)*amp);x.stroke()}
  x.globalAlpha=1;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return {t,c,x}
}
// table
const tab=woodTex('#3a2518','#120a05',1024,1024,7,260);tab.t.wrapS=tab.t.wrapT=T.RepeatWrapping;tab.t.repeat.set(3,3);
const table=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({map:tab.t,roughness:.55,metalness:0}));
table.rotation.x=-Math.PI/2;table.position.y=-.36;table.receiveShadow=true;S.add(table);
// frame with coordinates
const fr=woodTex('#4a2c1a','#1a0d06',1024,1024,3,220);
{const x=fr.x,u=1024/9.4;x.font=`italic 500 ${u*.32}px Newsreader, Georgia, serif`;x.fillStyle='#e9c98f';x.textAlign='center';x.textBaseline='middle';
 for(let i=0;i<8;i++){const L='abcdefgh'[i],N=String(8-i),p=(i+1.2)*u;x.fillText(L,p,1024-.35*u);x.fillText(N,.35*u,p);}
 x.strokeStyle='#e9c98f';x.globalAlpha=.5;x.lineWidth=2;x.strokeRect(.68*u,.68*u,8.04*u,8.04*u);fr.t.needsUpdate=true}
const frameMats=[0,0,0,0,0,0].map(()=>new T.MeshStandardMaterial({color:0x3a2214,roughness:.5}));
frameMats[2]=new T.MeshStandardMaterial({map:fr.t,roughness:.45});
const frame=new T.Mesh(new T.BoxGeometry(9.4,.34,9.4),frameMats);frame.position.y=-.18;frame.receiveShadow=true;frame.castShadow=true;S.add(frame);
// squares
const lt=woodTex('#e6c99a','#a87c4a',256,256,11,40),dk=woodTex('#6b3f24','#2a140a',256,256,5,40);
const sqMeshes=[],sqGeo=new T.BoxGeometry(1,.06,1);
const sqPos=(sq,y=0)=>new T.Vector3(sq.charCodeAt(0)-97-3.5,y,3.5-(+sq[1]-1));
for(let f=0;f<8;f++)for(let r=1;r<=8;r++){const sq='abcdefgh'[f]+r,light=(f+r)%2===0;
  const m=new T.Mesh(sqGeo,new T.MeshStandardMaterial({map:(light?lt:dk).t,roughness:light?.42:.38,color:0xffffff}));
  m.material.map.rotation=(f*3+r)%2?0:Math.PI/2;m.position.copy(sqPos(sq,-.03));m.receiveShadow=true;m.userData.sq=sq;S.add(m);sqMeshes.push(m)}
// lights
S.add(new T.HemisphereLight(0xffe9d2,0x1a0f08,.42));
const spot=new T.SpotLight(0xffd29a,2.3,40,.62,.75,1.2);spot.position.set(2.5,13,5);spot.target.position.set(0,0,0);
spot.castShadow=true;spot.shadow.mapSize.set(mob?1024:2048,mob?1024:2048);spot.shadow.bias=-.0004;spot.shadow.radius=4;S.add(spot,spot.target);
const rim=new T.DirectionalLight(0x9db2ff,.35);rim.position.set(-8,5,-9);S.add(rim);
const fill=new T.PointLight(0xff9a5a,.35,20);fill.position.set(-6,2.5,6);S.add(fill);

/* ---------- pieces ---------- */
const matW=new T.MeshPhysicalMaterial({color:0xf1e4cb,roughness:.32,clearcoat:.5,clearcoatRoughness:.35});
const matB=new T.MeshPhysicalMaterial({color:0x1e1713,roughness:.3,clearcoat:.7,clearcoatRoughness:.25});
const lathe=p=>new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),40);
const BASE=[[0,0],[.36,0],[.37,.04],[.35,.08],[.3,.1],[.29,.14],[.24,.17]];
const PROF={
 p:[...BASE,[.17,.22],[.12,.36],[.11,.42],[.19,.45],[.19,.48],[.12,.5],[.0,.5]],
 r:[...BASE,[.25,.2],[.22,.3],[.21,.6],[.26,.66],[.29,.7],[.29,.86],[.22,.86],[.22,.8],[0,.8]],
 b:[...BASE,[.16,.24],[.11,.42],[.1,.56],[.2,.6],[.2,.63],[.12,.66],[.17,.74],[.18,.82],[.15,.92],[.09,.99],[0,1.02]],
 q:[...BASE,[.19,.24],[.13,.42],[.11,.7],[.22,.74],[.22,.77],[.13,.8],[.17,.96],[.25,1.07],[.2,1.1],[.12,1.1],[.08,1.14],[0,1.15]],
 k:[...BASE,[.2,.24],[.14,.44],[.12,.76],[.23,.8],[.23,.83],[.14,.86],[.18,1.02],[.24,1.12],[.2,1.15],[.0,1.16]],
 n:[...BASE,[.26,.22],[.25,.3],[0,.3]]
};
const GEO={};for(const k in PROF)GEO[k]=lathe(PROF[k]);
const ball=(r)=>new T.SphereGeometry(r,24,16);
const knightHead=(()=>{const s=new T.Shape();
 s.moveTo(-.2,.0);s.lineTo(-.22,.32);s.quadraticCurveTo(-.2,.56,-.08,.7);s.lineTo(-.06,.8);s.lineTo(.02,.72);
 s.quadraticCurveTo(.14,.66,.25,.48);s.quadraticCurveTo(.3,.4,.27,.35);s.quadraticCurveTo(.22,.31,.14,.36);s.quadraticCurveTo(.06,.39,.02,.34);
 s.quadraticCurveTo(.12,.2,.2,.0);s.lineTo(-.2,0);
 const g=new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelThickness:.06,bevelSize:.045,bevelSegments:4,curveSegments:10});g.translate(0,0,-.1);return g})();
function makePiece(type,color){
 const g=new T.Group(),m=color==='w'?matW:matB,add=(geo,y=0,x=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,0);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 add(GEO[type]);
 if(type==='p')add(ball(.15),.6);
 if(type==='b'){const t=add(ball(.045),1.04)}
 if(type==='r'){for(let i=0;i<6;i++){const a=i/6*Math.PI*2,b=add(new T.BoxGeometry(.1,.1,.08),.9);b.position.set(Math.cos(a)*.24,.9,Math.sin(a)*.24);b.rotation.y=-a}}
 if(type==='q'){for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=add(ball(.04),1.1);b.position.set(Math.cos(a)*.22,1.1,Math.sin(a)*.22)}add(ball(.06),1.2)}
 if(type==='k'){add(new T.BoxGeometry(.06,.26,.06),1.27);add(new T.BoxGeometry(.18,.06,.06),1.3)}
 if(type==='n'){const h=add(knightHead,.26);h.rotation.y=color==='w'?.75:.75+Math.PI}
 g.userData={type,color};return g
}
let onBoard={},rack=[];
const rackSpot=(color,i)=>{const side=color==='w'?1:-1;return new T.Vector3(side*(5.35+Math.floor(i/8)*.7),-.36,side*(3.2-(i%8)*.85))};
function clearPieces(){for(const k in onBoard)S.remove(onBoard[k]);rack.forEach(p=>S.remove(p));onBoard={};rack=[]}

function rebuild(){clearPieces();const b=game.board();
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const c=b[r][f];if(!c)continue;const sq='abcdefgh'[f]+(8-r),p=makePiece(c.type,c.color);p.position.copy(sqPos(sq));S.add(p);onBoard[sq]=p}
 const cnt={w:0,b:0};for(const mv of line.slice(0,ply))if(mv.captured){const col=mv.color==='w'?'b':'w',p=makePiece(mv.captured,col);p.scale.setScalar(.8);p.position.copy(rackSpot(col,cnt[col]++));S.add(p);rack.push(p)}}
/* ---------- tweens ---------- */
const tweens=[];
function tween(obj,to,dur,lift,done){const from=obj.position.clone();tweens.push({obj,from,to:to.clone(),t0:performance.now(),dur:RM?1:dur,lift,done})}
function stepTweens(now){for(let i=tweens.length-1;i>=0;i--){const w=tweens[i],k=Math.min(1,(now-w.t0)/w.dur),e=k<.5?2*k*k:1-(-2*k+2)**2/2;
 w.obj.position.lerpVectors(w.from,w.to,e);w.obj.position.y+=Math.sin(Math.PI*e)*w.lift;if(k>=1){tweens.splice(i,1);w.done&&w.done()}}}

/* ---------- routes ---------- */
const arcGroup=new T.Group();S.add(arcGroup);let arcs=[];
const markGroup=new T.Group();S.add(markGroup);
function clearArcs(){arcGroup.children.slice().forEach(o=>{arcGroup.remove(o);o.geometry.dispose();o.material.dispose()});arcs=[];$('labels').innerHTML=''}
function roadsHere(){const id=posOf(game.fen()),verb=game.moves({verbose:true});
 return edges(id).map(e=>{const v=verb.find(m=>m.san===e.san);if(!v)return null;const n=nameOf(e.id);return {...e,from:v.from,to:v.to,n,count:ahead(e.id)+(POS[e.id][1]>=0?1:0)}}).filter(Boolean).sort((a,b)=>b.count-a.count)}
function drawArcs(roads){clearArcs();if(!roads.length)return;const max=Math.log(roads[0].count+2);
 roads.forEach((r,i)=>{const a=sqPos(r.from,.12),b=sqPos(r.to,.12),d=a.distanceTo(b),mid=a.clone().lerp(b,.5);mid.y=.3+d*.22;
  const curve=new T.QuadraticBezierCurve3(a,mid,b),top=i===0,rad=(top?.045:.022)+.028*Math.log(r.count+2)/max;
  const geo=new T.TubeGeometry(curve,48,rad,8,false);const mat=new T.MeshBasicMaterial({color:top?0xff5b35:0xf0d39e,transparent:true,opacity:top?.95:.5,toneMapped:false,depthWrite:false});
  const m=new T.Mesh(geo,mat);m.renderOrder=2;arcGroup.add(m);
  const ring=new T.Mesh(new T.RingGeometry(.3,top?.4:.36,40),new T.MeshBasicMaterial({color:top?0xff5b35:0xf0d39e,transparent:true,opacity:top?.9:.45,toneMapped:false,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.copy(sqPos(r.to,.012));arcGroup.add(ring);
  arcs.push({r,m,ring,curve,top,full:geo.index.count,t0:performance.now()+i*45})});
 const K=mob?3:5,box=$('labels'),oo=openName(ply),cur=oo&&oo.n;
 arcs.slice(0,K).forEach(a=>{const b=document.createElement('button');b.type='button';b.className='lab'+(a.top?' sug':'');
  const s=document.createElement('b');s.textContent=pt(a.r.san);const it=document.createElement('i');it.textContent=short(a.r.n,cur);b.append(s,it);
  b.addEventListener('click',e=>{e.stopPropagation();play(a.r.san)});box.appendChild(b);a.lab=b})}
function placeLabels(){const W=stage.clientWidth,H=stage.clientHeight,placed=[];
 for(const a of arcs){if(!a.lab)continue;const p=a.curve.getPoint(.5).project(cam),x=(p.x+1)/2*W,y=(1-p.y)/2*H-6;
  const w=a.lab.offsetWidth||120,clash=placed.some(q=>Math.abs(q.x-x)<(q.w+w)/2+4&&Math.abs(q.y-y)<28);
  const out=x-w/2<6||x+w/2>W-6||y<40;a.lab.style.left=x+'px';a.lab.style.top=y+'px';a.lab.style.opacity=clash||out?0:1;a.lab.style.pointerEvents=clash||out?'none':'auto';a.lab.tabIndex=clash||out?-1:0;if(!clash&&!out)placed.push({x,y,w})}}
function showTargets(sq){markGroup.clear();if(!sq)return;const ms=game.moves({square:sq,verbose:true});
 const sel=new T.Mesh(new T.RingGeometry(.4,.47,40),new T.MeshBasicMaterial({color:0xfff2d6,toneMapped:false}));sel.rotation.x=-Math.PI/2;sel.position.copy(sqPos(sq,.013));markGroup.add(sel);
 for(const m of ms){const d=new T.Mesh(new T.CircleGeometry(m.captured?.42:.13,32),new T.MeshBasicMaterial({color:0xfff2d6,transparent:true,opacity:m.captured?.25:.75,toneMapped:false}));d.rotation.x=-Math.PI/2;d.position.copy(sqPos(m.to,.014));markGroup.add(d)}}


let busy=false,seq=0;
function sync(mv){const k=++seq;showTargets(null);clearArcs();tweens.length=0;if(TR)camT.az=flipped?Math.PI:0;busy=false;const p=mv&&onBoard[mv.from];const fin=()=>{if(k!==seq)return;busy=false;rebuild();drawArcs(TR||game.game_over()?[]:roadsHere())};
 if(!p||off)return fin();busy=true;delete onBoard[mv.from];const capSq=mv.flags.includes('e')?mv.to[0]+mv.from[1]:mv.to,cap=onBoard[capSq];
 if(cap&&mv.captured){delete onBoard[capSq];const col=cap.userData.color,n=rack.filter(x=>x.userData.color===col).length;rack.push(cap);cap.scale.setScalar(.8);tween(cap,rackSpot(col,n),420,1.2)}
 if(mv.flags.includes('k')||mv.flags.includes('q')){const r=mv.color==='w'?'1':'8',f=mv.flags.includes('k')?['h','f']:['a','d'],rk=onBoard[f[0]+r];if(rk){delete onBoard[f[0]+r];onBoard[f[1]+r]=rk;tween(rk,sqPos(f[1]+r),420,.6)}}
 onBoard[mv.to]=p;tween(p,sqPos(mv.to),420,mv.piece==='n'?.9:.45,fin)}
/* ---------- camera + input ---------- */
const camT={az:0,pol:.88,rad:12},camC={az:0,pol:.88,rad:12};let lastInput=0;
let radMin=8,radMax=20,homePol=.82,cmpLast=null;
const CMP=[['cmpH',0],['cmp1',90],['cmpA',180],['cmp8',270]];
function turnCompass(az){const d=az*180/Math.PI;if(cmpLast!==null&&Math.abs(d-cmpLast)<.15)return;cmpLast=d;
 $('cmpNeedle').setAttribute('transform',`rotate(${d.toFixed(2)} 38 38)`);
 for(const [id,b] of CMP){const p=(b+d)*Math.PI/180,el=$(id);el.setAttribute('x',(38+30.5*Math.cos(p)).toFixed(2));el.setAttribute('y',(38+30.5*Math.sin(p)).toFixed(2))}}
$('compass').onclick=()=>{camT.az=2*Math.PI*Math.round(camT.az/(2*Math.PI));camT.pol=homePol;lastInput=performance.now()};
function fit(){const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;R.setSize(W,H,false);
 const wide=W>760,cardW=0,ttlH=0,a=W/H;
 cam.aspect=a;cam.fov=a<1?38:32;const t=Math.tan(cam.fov*Math.PI/360);
 const pol=a<1?.66:.82;camT.pol=camC.pol=pol;homePol=pol;
 const r=Math.max(5.35/(t*a*(W-cardW)/W),(.7+4.7*Math.cos(pol))*1.12/(t*(H-ttlH)/H));
 camT.rad=camC.rad=Math.min(30,Math.max(9,r));S.fog.near=camT.rad+3;S.fog.far=camT.rad+24;radMin=camT.rad*.6;radMax=camT.rad*1.5;
 cam.setViewOffset(W,H,cardW/2,-ttlH/2,W,H);cam.updateProjectionMatrix()}
const ro=new ResizeObserver(fit);ro.observe(stage);
const ptrs=new Map();let drag=null,pinch=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});lastInput=performance.now();
 if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,moved:false,az:camT.az,pol:camT.pol};
 if(ptrs.size===2){const [p,q]=[...ptrs.values()];pinch={d:Math.hypot(p.x-q.x,p.y-q.y),rad:camT.rad};drag=null}});
cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});lastInput=performance.now();
 if(pinch&&ptrs.size===2){const [p,q]=[...ptrs.values()];camT.rad=Math.min(radMax,Math.max(radMin,pinch.rad*pinch.d/Math.max(20,Math.hypot(p.x-q.x,p.y-q.y))));return}
 if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>7)drag.moved=true;
 if(drag.moved){camT.az=drag.az-dx*.006;camT.pol=Math.min(1.25,Math.max(.32,drag.pol-dy*.005))}});
const endPtr=e=>{const wasTap=drag&&!drag.moved&&ptrs.size===1;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(wasTap)tap(e);if(!ptrs.size)drag=null};
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);drag=null;pinch=null});
cv.addEventListener('wheel',e=>{e.preventDefault();camT.rad=Math.min(radMax,Math.max(radMin,camT.rad*(1+e.deltaY*.001)));lastInput=performance.now()},{passive:false});
const ray=new T.Raycaster(),v2=new T.Vector2();
function pick(e){const b=cv.getBoundingClientRect();v2.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(v2,cam);
 const objs=[...sqMeshes];for(const k in onBoard)onBoard[k].traverse(o=>{if(o.isMesh){o.userData.sq=k;objs.push(o)}});
 const hit=ray.intersectObjects(objs,false)[0];return hit?hit.object.userData.sq:null}
function tap(e){if(busy||!mine())return;const sq=pick(e);if(!sq){selected=null;showTargets(null);return}
 if(selected&&selected!==sq&&tryMove(selected,sq))return;
 const pc=game.get(sq);if(pc&&pc.color===game.turn()){selected=sq;showTargets(sq);return}
 const ends=arcs.filter(a=>a.r.to===sq);if(ends.length===1){play(ends[0].r.san);return}
 selected=null;showTargets(null)}

/* ---------- loop ---------- */
const tgt=new T.Vector3(0,-.2,.15);
let off=true;function frame_(now){if(off)return;stepTweens(now);
 const idle=!RM&&now-lastInput>4000?Math.sin(now*.00012)*.05:0;
 for(const k of ['az','pol','rad'])camC[k]+=(camT[k]-camC[k])*(RM?1:.09);
 const az=camC.az+idle,pol=camC.pol,r=camC.rad;cam.position.set(Math.sin(az)*Math.sin(pol)*r,Math.cos(pol)*r,Math.cos(az)*Math.sin(pol)*r).add(tgt);cam.lookAt(tgt);
 for(const a of arcs){const k=RM?1:Math.max(0,Math.min(1,(now-a.t0)/650));const n=Math.floor(a.full*k/6)*6;a.m.geometry.setDrawRange(0,n);a.ring.material.opacity=(a.top?.9:.45)*k;
  if(a.top&&!RM)a.m.material.opacity=.8+.18*Math.sin(now*.003)}
 R.render(S,cam);placeLabels();turnCompass(az);requestAnimationFrame(frame_)}


function shoot(w,h){const pr=R.getPixelRatio(),nf=[S.fog.near,S.fog.far],c2=new T.PerspectiveCamera(30,w/h,.1,100),pol=.74,r=19.3,az=flipped?Math.PI:0,look=new T.Vector3(0,-.2,.35);
 c2.position.set(Math.sin(az)*Math.sin(pol)*r,Math.cos(pol)*r,Math.cos(az)*Math.sin(pol)*r).add(look);c2.lookAt(look);const out=document.createElement('canvas');out.width=w;out.height=h;
 try{R.setPixelRatio(1);R.setSize(w,h,false);S.fog.near=r+3;S.fog.far=r+24;arcGroup.visible=markGroup.visible=false;R.render(S,c2);out.getContext('2d').drawImage(cv,0,0,w,h)}finally{arcGroup.visible=markGroup.visible=true;S.fog.near=nf[0];S.fog.far=nf[1];R.setPixelRatio(pr);fit();R.render(S,cam)}return out}
function wrapT(x,t,W,max){const o=[];let c='';for(const w of t.split(' ')){const n=c?c+' '+w:w;if(x.measureText(n).width<=W||!c)c=n;else{o.push(c);c=w}}if(c)o.push(c);if(o.length>max){o.length=max;o[max-1]=o[max-1].replace(/.{2}$/,'')+'…'}return o}
async function card(n,mv){const W=1200,H=1500,B=930,P=64;try{await Promise.all(['italic 500 60px Newsreader','500 26px "Instrument Sans"'].map(s=>document.fonts.load(s)))}catch(e){}
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#140e0a';x.fillRect(0,0,W,H);x.drawImage(shoot(W,B),0,0);x.fillStyle='#f4ecdc';x.fillRect(0,B,W,H-B);x.fillStyle='#ff5b35';x.fillRect(0,B,W,6);
 let y=B+70;x.fillStyle='#655547';x.font='500 26px "Instrument Sans",sans-serif';x.fillText(n?'Você está em  ·  '+n[0]:'Atlas do Xadrez',P,y);let z=78,L;const nm=n?n[2]:'Posição inicial';do{x.font=`italic 500 ${z}px Newsreader,Georgia,serif`;L=wrapT(x,nm,W-P*2,9);z-=4}while(L.length>3&&z>40);z+=4;x.fillStyle='#1c1512';y+=z+8;L.slice(0,3).forEach(l=>{x.fillText(l,P,y);y+=z*1.06});
 x.font='500 28px "Instrument Sans",sans-serif';x.fillStyle='#3d322a';wrapT(x,mv,W-P*2,3).forEach(l=>{x.fillText(l,P,y+6);y+=40});x.fillStyle='#1c1512';x.font='italic 500 40px Newsreader,Georgia,serif';x.fillText('Atlas do Xadrez',P,H-50);return c.toDataURL('image/jpeg',.92)}
 if(flipped)camT.az=camC.az=Math.PI;
 return {sync,card,olha(){camT.az=flipped?Math.PI:0},cores(l,d,w,b){const e=c=>'#'+new T.Color(c).multiplyScalar(.55).getHexString(),A=woodTex(l,e(l),256,256,11,40),B=woodTex(d,e(d),256,256,5,40);sqMeshes.forEach(m=>{const s=m.userData.sq,L=(s.charCodeAt(0)-97+ +s[1])%2===0;m.material.map=(L?A:B).t;m.material.needsUpdate=true});matW.color.set(w);matB.color.set(b)},flip(){camT.az+=Math.PI},pause(v){if(off===v)return;off=v;if(!v){fit();requestAnimationFrame(frame_)}}}}
