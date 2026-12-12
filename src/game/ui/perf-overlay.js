/* ---------- performance overlay: F3, or tap with three fingers on a touch screen.
   renderer.info is reset once per frame here, so the counts cover the whole frame (scene, gun, post effects). ---------- */
renderer.info.autoReset=false;
/* level of detail for things that move: far townsfolk, cars and zombies think 10-20 times a second instead of every frame,
   and limbs stop animating while off screen. LOD.f counts frames; each thing is offset so the work is spread out. */
const LOD={f:0,k:6,near:40,zfar:55,cfar:80,fr:new THREE.Frustum(),m:new THREE.Matrix4(),sp:new THREE.Sphere()};
function lodFrame(){LOD.f++;LOD.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);LOD.fr.setFromProjectionMatrix(LOD.m)}
const onScreen=(x,y,z,r)=>{LOD.sp.center.set(x,y,z);LOD.sp.radius=r;return LOD.fr.intersectsSphere(LOD.sp)};
/* for developers (tests/ai.mjs): run the game's own update without drawing and count how zombies move; classic=true uses the pre-Phase-4 AI */
window.__duskBal={B:BALANCE,diff:id=>{setDiff(id);return DF.n},
 maxBuild(){const sv={c:pCls,t:clT,k:PRK,b:{...BRW},eq:ELS.eq,own:{...ELS.own}},r={cap:DF.atkCap,floor:DF.dmgFloor,dup20:dupM(20)};clT=5;BRW.fury=1;BRW.iron=1;
  pCls='assassin';PRK={power:8};ELS.own.fire=100;ELS.eq='fire';r.atk=atkM();r.atkRaw=atkRaw();
  pCls='tank';PRK={skin:5};ELS.own.earth=100;ELS.eq='earth';r.dmg=dmgM();r.dmgRaw=defRaw();
  pCls=sv.c;clT=sv.t;PRK=sv.k;Object.assign(BRW,sv.b);ELS.eq=sv.eq;ELS.own=sv.own;return r},
 pulls(n){const p0=PITY,tr=TR.on;TR.on=false;PITY=0;let gap=0,maxGap=0,hi=0;for(let i=0;i<n;i++){const id=pull();gap++;if(W[id].r>=5){hi++;maxGap=Math.max(maxGap,gap);gap=0}}maxGap=Math.max(maxGap,gap);PITY=p0;TR.on=tr;LSput('duskPity',PITY);return{hi,maxGap}},
 weapons:()=>W,
 gun(id){if(id){if(!inv.includes(id))inv.push(id);lv[id]=lv[id]||1;equip(id)}const p=G&&G.g.position;return{cur,ok:!!p&&[p.x,p.y,p.z,G.g.rotation.x,G.g.rotation.y,G.g.rotation.z].every(Number.isFinite),visible:!!G&&G.g.visible}},
 arcade(){return arcPool()},odds:()=>oddsHtml(),stats:()=>powStats(),
 goals(jobs){if(jobs!=null){jobLoad();JOB.done=jobs;jobSave();goalsCheck()}gdLoad();return{done:[...GDONE],coins,html:goalsHtml()}}};
window.__duskAI={dump(){return zombies.map(z=>{const c=gi(z.p.x,z.p.z);return[z.type,+Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z).toFixed(1),+z.p.x.toFixed(1),+z.p.y.toFixed(2),+z.p.z.toFixed(1),+Math.hypot(z.v.x,z.v.z).toFixed(2),c<0?'out':grid[c],c<0?-9:flow[c],z.hold?'hold':'',z.lw>0?'lw':'',z.mg?'mg':'',z.cv?'cv':'',z.detour>0?'det':'',z.on?'':'air'].join(' ')})},
 bench(sec,o={}){const c0=AI.classic,classic=!!o.classic;AI.classic=classic;AI.noDir=o.dir===false;let tel=0,lead=1e9,bph=0,bt=0;DIR.reset();AI.st={stuck:0,spawn:0,near:0,seen:0,minD:1e9};if(mapId==='metro'&&!ZN.on)znStart();
 const born=new Map(),reach=[],h=1/30,md={build:0,peak:0,relax:0};let st=0,car=0;let hs=0;for(let i=0;i<sec*30;i++){invT=1e9;if(state==='perk')pickPerk(0);if(state!=='play')continue;if(o.lowHp){const f=i/(sec*30);if(f>.3&&f<.55)P.hp=Math.min(P.hp,P.mhp*.3);else if(f>=.55)P.hp=P.mhp}const sp0=AI.st.spawn,ho=DIR.hold();T+=h;st+=h;lodFrame();update(h);if(ho&&DIR.hold())hs+=AI.st.spawn-sp0;md[DIR.mode]=(md[DIR.mode]||0)+h;const bz=bossZ;if(bz&&bz.b){const b=bz.b;if(b.tt>0&&!b.wasT){tel++;lead=Math.min(lead,b.td)}b.wasT=b.tt>0;if(b.sl>0&&!b.wasS){tel++;lead=Math.min(lead,b.sl)}b.wasS=b.sl>0;bph=Math.max(bph,b.ph);if(o.boss&&(bt+=h)>4){bt=0;hurtZ(bz,bz.hp0*.09,null,false)}}
  for(const z of zombies.slice()){if(z.rise>0||z.t.boss)continue;if(!born.has(z))born.set(z,st);if(TRO.nv&&z.on)for(let m=0;m<TRO.nv;m++){if(Math.hypot(z.p.x-TRO.x[m],z.p.z-TRO.z[m])<TRO.r[m]+z.r-.35){car+=h;break}}
   if(!z.t.ranged&&!z.t.heal&&Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z)<3){reach.push(st-born.get(z));hurtZ(z,1e9,null,false)}}}
 invT=0;AI.classic=c0;AI.noDir=false;reach.sort((a,b)=>a-b);const n=Math.max(1,born.size);
 return{zombies:born.size,reached:reach.length,reachMedian:reach.length?+reach[reach.length>>1].toFixed(1):null,reachMean:reach.length?+(reach.reduce((a,b)=>a+b,0)/reach.length).toFixed(1):null,stuckPerZombie:+(AI.st.stuck/n).toFixed(2),
  spawns:AI.st.spawn,minSpawnDist:AI.st.spawn?+AI.st.minD.toFixed(1):null,spawnsUnder12m:AI.st.near,spawnsInView:AI.st.seen,carOverlapSec:+car.toFixed(1),spawnsWhileRelax:hs,bossAttacks:tel,bossMinWarning:tel?+lead.toFixed(2):null,bossPhase:bph,director:Object.fromEntries(Object.entries(md).map(([k,v])=>[k,Math.round(v)]))}}};
const PF={on:false,el:null,n:0,t0:0,worst:0,prev:0,
 toggle(){this.on=!this.on;if(!this.el){const e=document.createElement('div');e.id='perf';e.setAttribute('aria-hidden','true');document.body.appendChild(e);this.el=e}
  this.el.style.display=this.on?'block':'none';this.n=0;this.t0=this.prev=performance.now();this.worst=0},
 tick(now){this.n++;const ft=now-this.prev;this.prev=now;if(ft>this.worst)this.worst=ft;const el=now-this.t0;if(el<500)return;
  const I=renderer.info,fps=this.n*1000/el,ms=el/this.n,d=this.el.dataset,pr=I.programs?I.programs.length:0,q=(QL.auto?'Auto · ':'')+QLN[QL.lv];
  d.fps=fps.toFixed(1);d.ms=ms.toFixed(1);d.calls=I.render.calls;d.tris=I.render.triangles;d.tex=I.memory.textures;d.geo=I.memory.geometries;d.prog=pr;d.q=q;d.ao=PP.aoLabel();d.det=detLabel();
  this.el.textContent=Math.round(fps)+' FPS   '+ms.toFixed(1)+' ms (slowest '+this.worst.toFixed(0)+')\ndraw calls '+I.render.calls+'   triangles '+(I.render.triangles/1000).toFixed(1)+'k\ntextures '+I.memory.textures+'   geometries '+I.memory.geometries+'   shaders '+pr+'\ngraphics '+q+'   pixel ratio '+renderer.getPixelRatio().toFixed(2)+'   AO '+PP.aoLabel()+'\ndetail '+detLabel()+'\nzombies '+zombies.length+'   director '+DIR.mode+(DIR.relax>0?' '+DIR.relax.toFixed(0)+'s':'')+'   pressure '+DIR.st.toFixed(2);d.dir=DIR.mode;
  this.n=0;this.t0=now;this.worst=0}};
/* for developers (tests/perf.mjs): what is on screen, grouped by kind, to find objects worth instancing or merging */
window.__duskPerf={inv(){const by=new Map(),top=new Map(),idx=new Map();scene.children.forEach((c,i)=>idx.set(c,(c.name||c.type)+'#'+i));
 scene.traverseVisible(o=>{if(!(o.isMesh||o.isSprite||o.isPoints||o.isLine))return;let r=o;while(r.parent&&r.parent!==scene)r=r.parent;const t=idx.get(r)||'?',g=o.geometry,p=g.parameters,
  sz=p?Object.values(p).filter(v=>typeof v==='number').slice(0,3).map(v=>+v.toFixed(2)).join('x'):'',n=g.index?g.index.count:g.attributes.position?g.attributes.position.count:0,
  k=t+' | '+(Array.isArray(o.material)?'multi':o.material.type)+' '+g.type+(sz?' '+sz:'')+' '+n+'v'+(o.isInstancedMesh?' inst'+o.count:'')+(o.castShadow?' shadow':'');
  by.set(k,(by.get(k)||0)+1);top.set(t,(top.get(t)||0)+1)});
 const s=m=>[...m].sort((a,b)=>b[1]-a[1]);return{objects:s(top).slice(0,15),kinds:s(by).slice(0,30)}}};
addEventListener('keydown',e=>{if(e.code==='F3'&&!e.repeat){e.preventDefault();PF.toggle()}});
/* three fingers only work on the pause screen: during play, one finger walks, one looks and one shoots, so three touches are normal */
{let t3=0;addEventListener('touchstart',e=>{if(state==='pause'&&e.touches.length===3&&performance.now()-t3>600){t3=performance.now();PF.toggle()}},{passive:true})}
let last=performance.now();
