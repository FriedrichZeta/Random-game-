/* ---------- Arcane Forge: an in-match weapon upgrade machine ----------
   One forge per survival map (and in Metro City during Zombie Night), at a random reachable spot, with a hum, a minimap dot and a compass marker.
   E near it puts the weapon in hand into the forge for 3 s (you switch to another gun, or bare hands), then E takes it back one level higher.
   Price in score: 5,000 / 15,000 / 30,000 for levels I / II / III (free in Training). One weapon in the forge at a time.
   Per level: damage ×1.6 / ×2.2 / ×3 (not compounding) applied after the BALANCE attack cap (see wMult), magazine +25% per level,
   ammo refilled, a roman numeral on the name, a glowing animated camo in the level colour (GLOW-registered overlay materials that share
   the gun's geometry), and from level I one special effect per gun (FG_FX).
   Upgrades last for the current match only: reset() restores the weapon table. If you die, the match ends or the map changes while a gun
   is inside, it comes back already upgraded. */
const FG={on:false,x:0,z:0,g:null,ring:null,core:null,hold:null,t:0,ready:false,bare:false,lv:{},base:{},ov:{},hum:0,mk:null},
 FG_COST=[5000,15000,30000],FG_MULT=[1,1.6,2.2,3],FG_COL=[0,0x3ad1ff,0xb06bff,0xffb02a],FG_RN=['','I','II','III'];
let nearFg=false;
const fgM=id=>FG_MULT[FG.lv[id]||0];
/* one special effect per gun from level I: [what the prompt says, weapon-table changes] (shot and swing effects are in fgShot/fgHit/meleeHit) */
const FG_FX={pistol:['explosive rounds'],smg:['extra pierce'],ar:['extra pierce'],shotgun:['burning pellets'],sniper:['freezing rounds'],minigun:['ricochets'],
 plasma:['longer piercing beam',{pierce:9,bs:170}],revolver:['every shot is a Thunder round'],rocket:['cluster bomblets'],dragon:['blue fire, more burn',{burn:29,tr:0x4fb0ff}],
 storm:['chains to 6',{chain:6}],void:['a wave on every swing'],great:['a wave on every swing'],twin:['a wave on every swing']};
const fgCamo=[null,1,2,3].map(l=>l&&GLOW.reg(new THREE.MeshBasicMaterial({color:FG_COL[l],transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),1.8,false));
const fgName=id=>(FG.base[id]||W[id]).n+(FG.lv[id]?' '+FG_RN[FG.lv[id]]:'');

/* placement: after the perk machines, a random open spot reachable from the start, away from the start, the chest and the machines */
function fgPlace(M){FG.on=false;FG.g=null;if(mapId==='colosseum'||MD()==='elem')return;const ST=M.start||[0,0];buildGrid();
 const R=new Uint8Array(GN*GN),q=fq;let h=0,t=0;const s=gi(ST[0],ST[1]);if(s<0||grid[s])return;R[s]=1;q[t++]=s;
 while(h<t){const c=q[h++],ci=c%GN,cj=(c/GN)|0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GN||nj>=GN)continue;const m=nj*GN+ni;if(R[m]||grid[m])continue;R[m]=1;q[t++]=m}}
 const ok=(x,z)=>{const c=gi(x,z);if(c<0||!R[c]||homeZone(x,z))return false;if(Math.hypot(x-ST[0],z-ST[1])<10||Math.hypot(x-M.chest[0],z-M.chest[1])<7)return false;
  for(const b of BM)if(Math.hypot(x-b.x,z-b.z)<7)return false;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const m=gi(x+di,z+dj);if(m<0||grid[m]||!R[m])return false}return true};
 /* big Metro City: look within 70 m of the start so the forge is not across the map */
 const big=PEACE(),cx=big?ST[0]:0,cz=big?ST[1]:0,lim=big?70:A-6,cl=v=>Math.max(-A+6,Math.min(A-6,v));let x=0,z=0,f=false;for(let i=0;i<600&&!f;i++){x=Math.round(cl(cx+rand(-lim,lim)));z=Math.round(cl(cz+rand(-lim,lim)));f=ok(x,z)}if(!f)return;
 FG.x=x;FG.z=z;FG.on=true;addCol(x,z,1.5,1.5,1.3);
 const g=new THREE.Group();g.position.set(x,0,z);world.add(g);FG.g=g;
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.85,1,.9,TOUCH?8:12),std(0x2a2236,.4,.5));base.position.y=.45;base.castShadow=!TOUCH;base.receiveShadow=true;g.add(base);solids.push(base);
 const top=new THREE.Mesh(new THREE.BoxGeometry(1.3,.22,.8),std(0x3a3248,.6,.4));top.position.y=1.0;g.add(top);
 const rune=GLOW.reg(new THREE.MeshBasicMaterial({color:0x9b6bff}),2,false),ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.045,6,TOUCH?20:36),rune);ring.position.y=1.75;g.add(ring);FG.ring=ring;
 const core=new THREE.Mesh(new THREE.OctahedronGeometry(.22),GLOW.reg(new THREE.MeshBasicMaterial({color:0xd6c2ff}),2.4,false));core.position.y=1.75;g.add(core);FG.core=core;
 const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0x9b6bff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.45}));gs.position.y=1.6;gs.scale.set(3.4,3.4,1);g.add(gs);FG.gs=gs;g.traverse(o=>o.frustumCulled=false)}
{const o=brewPlace;brewPlace=function(M){const r=o.apply(this,arguments);fgPlace(M);return r}}
const fgLive=()=>FG.on&&(!PEACE()||ZN.on)&&state==='play';

/* weapon table changes for level l (restored by fgRestore) */
function fgApply(id,l){const b=FG.base[id]||(FG.base[id]={...W[id]}),d=W[id];FG.lv[id]=l;
 d.n=b.n+' '+FG_RN[l];if(!b.melee)d.mag=Math.round(b.mag*(1+.25*l));const x=FG_FX[id]&&FG_FX[id][1];if(x)Object.assign(d,x);
 if(!b.melee){ammoOf[id]=d.mag;resOf[id]=d.mx}fgCamoSet(id)}
function fgRestore(){for(const id in FG.base){const b=FG.base[id],d=W[id];for(const k of Object.keys(d))if(!(k in b))delete d[k];Object.assign(d,b);fgCamoSet(id,0)}FG.base={};FG.lv={}}
/* the camo: an additive overlay mesh on every gun part (not the hands), sharing its geometry; removed again on reset */
function fgCamoSet(id,l=FG.lv[id]||0){const old=FG.ov[id];if(old){for(const o of old)o.parent&&o.parent.remove(o);delete FG.ov[id]}const G0=gunCache[id];if(!G0||!l)return;
 const ov=[];G0.g.traverse(o=>{if(!o.isMesh||o.userData.hand||o.userData.fgo||!o.geometry||(o.material&&(o.material.transparent||o.material.userData.hand)))return;ov.push(o)});
 FG.ov[id]=ov.map(o=>{const m=new THREE.Mesh(o.geometry,fgCamo[l]);m.userData.fgo=1;m.scale.setScalar(1.015);m.renderOrder=1;o.add(m);return m})}
{const o=hand;hand=function(g){const before=new Set();g.traverse(x=>before.add(x));const r=o.apply(this,arguments);g.traverse(x=>{if(!before.has(x)){x.userData.hand=1;if(x.material&&x.material!==GM.metal)x.material.userData.hand=1}});return r}}

/* E at the forge */
function fgInfo(){const id=FG.hold;if(id)return FG.ready?[1,`Take back the ${fgName(id)} from the Arcane Forge`]:[0,`Arcane Forge · the ${(FG.base[id]||W[id]).n} is being forged · ${Math.max(0,FG.t).toFixed(1)}s`];
 const l=FG.lv[cur]||0;if(l>=3)return[0,`Arcane Forge · the ${W[cur].n} is at max level`];const p=TR.on?0:FG_COST[l],fx=FG_FX[cur]?FG_FX[cur][0]:'';
 return score>=p?[1,`Forge the ${W[cur].n} to level ${FG_RN[l+1]} · ${p?p.toLocaleString('en-US')+' score':'free in Training'}`,`Damage ×${FG_MULT[l+1]} · magazine +${25*(l+1)}% · ${fx}`]:[0,`Arcane Forge · level ${FG_RN[l+1]} needs ${p.toLocaleString('en-US')} score (you have ${score})`]}
function fgUse(){if(!fgLive())return;if(FG.hold){if(FG.ready)fgTake();else{msg('Still forging',Math.max(0,FG.t).toFixed(1)+'s',1);sfx.empty()}return}
 const l=FG.lv[cur]||0;if(l>=3){msg('Max level','This weapon is already level III',1.4);sfx.empty();return}
 const p=TR.on?0:FG_COST[l];if(score<p){msg('Not enough score',`Level ${FG_RN[l+1]} costs ${p.toLocaleString('en-US')}`,1.4);sfx.empty();return}
 if(reloading>0||ultT>0||swT>0)return;score-=p;FG.hold=cur;FG.t=3;FG.ready=false;lastHud='';
 const o=inv.find(i=>i!==cur&&(W[i].melee||(ammoOf[i]||0)+(resOf[i]||0)>0))||inv.find(i=>i!==cur);
 if(o){equip(o);FG.bare=false}else{FG.bare=true;if(G)G.g.visible=false}
 sfx.fanfare(2);glow(new V3(FG.x,1.6,FG.z),10,.5,FG_COL[l+1]);burst(new V3(FG.x,1.6,FG.z),FG_COL[l+1],TOUCH?8:18,5,.6);msg('ARCANE FORGE',`Forging the ${W[FG.hold].n}…`,1.6)}
function fgTake(quiet){const id=FG.hold;if(!id)return;FG.hold=null;FG.ready=false;const l=Math.min(3,(FG.lv[id]||0)+1);fgApply(id,l);lastHud='';
 if(quiet)return;if(inv.includes(id)){if(G&&cur===id){G.g.visible=true}else equip(id)}FG.bare=false;if(G)G.g.visible=true;
 sfx.fanfare(3);glow(new V3(FG.x,1.6,FG.z),18,.7,FG_COL[l]);burst(new V3(FG.x,1.6,FG.z),FG_COL[l],TOUCH?12:30,8,.8);shake=Math.max(shake,.25);msg(W[id].n.toUpperCase(),`Damage ×${FG_MULT[l]} · ${FG_FX[id]?FG_FX[id][0]:''}`,2.2)}

/* the held gun is away: no firing it, no equipping it */
{const o=equip;equip=function(id){if(FG.hold&&id===FG.hold&&G){msg('In the Arcane Forge','',1);return}return o.apply(this,arguments)}}
{const o=fire;fire=function(){if(FG.hold&&cur===FG.hold)return;const s0=shots.length?shots[shots.length-1]:null,r0=rockets.length?rockets[rockets.length-1]:null,r=o.apply(this,arguments);if(FG.lv[cur])fgShot(s0,r0);return r}}
function fgShot(s0,r0){const id=cur;let i=shots.length-1;for(;i>=0&&shots[i]!==s0;i--){const b=shots[i];if(b.fq)break;b.fq=1;b.fx=id;
  if(id==='smg'||id==='ar')b.pierce+=2;else if(id==='shotgun')b.burn=Math.max(b.burn,b.dmg*.45);else if(id==='minigun'||id==='sniper'||id==='pistol')b.c.setHex(FG_COL[FG.lv[id]])}
 if(id==='rocket')for(let j=rockets.length-1;j>=0&&rockets[j]!==r0;j--)rockets[j].cl=1}
function fgHit(b,z,p,k){const id=b.fx;
 if(id==='pistol'){burst(p,0xff8a3a,TOUCH?5:10,6,.35);glow(p,3.5,.18,0xff8a3a);tone(140,45,.16,.07,'sawtooth');for(const q of zombies.slice())if(!q.dead&&q!==z&&!(q.rise>0)&&Math.hypot(q.p.x-p.x,q.p.y+q.s-p.y,q.p.z-p.z)<2.2+q.r)hurtZ(q,b.dmg*.5,null,false)}
 else if(id==='sniper'&&!k){if(z.t.boss)z.qs=Math.max(z.qs||0,1.5);else z.stn=Math.max(z.stn||0,1.8);burst(p,0xbfe8ff,TOUCH?6:14,4,.6);glow(p,4,.3,0x9fd8ff)}
 else if(id==='minigun'&&!b.rc){const n=stmNear(p,9,new Set([z]));if(n){const c=stmC(n),r=Object.assign({},b,{p:p.clone(),v:c.sub(p).normalize().multiplyScalar(300),o:new V3(),t:0,d:0,dmg:b.dmg*.6,pierce:1,hs:new Set([z]),rc:1,dead:false,c:new THREE.Color(0xffd27a)});shots.push(r)}}}
/* rocket cluster: 4 bomblets (3 on phones) around the blast */
function fgCluster(p,dmg){const n=TOUCH?3:4;for(let i=0;i<n;i++){const a=i/n*6.283+rand(-.3,.3),q=new V3(p.x+Math.cos(a)*rand(2.5,4),p.y,p.z+Math.sin(a)*rand(2.5,4));setTimeout(()=>{if(state==='play')explode(q,dmg*.35,2.6)},120+i*90)}}
/* swords: a void wave on every swing (the Void Sword's own wave at full strength) */
{const o=meleeHit;meleeHit=function(d){const r=o.apply(this,arguments);if(d&&d.melee&&FG.lv[cur]&&!swHeavy){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);voidWave(fx,fz,d.dmg*swMult*(cur==='void'?.6:.8),.75,.6,cur==='void')}return r}}

/* tick: forge timer, ring spin, hum, compass marker, camo pulse */
function fgTick(dt){const live=fgLive();if(FG.g)FG.g.visible=FG.on&&(!PEACE()||ZN.on);nearFg=live&&Math.hypot(P.pos.x-FG.x,P.pos.z-FG.z)<2.6;
 if(FG.g&&FG.g.visible){FG.ring.rotation.x=Math.PI/2+Math.sin(T*.7)*.3;FG.ring.rotation.z+=dt*(FG.hold?4:1);FG.core.rotation.y+=dt*(FG.hold?6:1.5);FG.core.position.y=1.75+Math.sin(T*2)*.06;FG.gs.material.opacity=.35+.15*Math.sin(T*(FG.hold?9:2.5));
  const d=Math.hypot(P.pos.x-FG.x,P.pos.z-FG.z);if(d<16&&(FG.hum-=dt)<=0){FG.hum=1.4;const v=.06*(1-d/16);tone(62,60,1.35,v,'sine');tone(124,122,1.2,v*.4,'triangle')}}
 if(FG.hold){if(!FG.ready&&(FG.t-=dt)<=0){FG.ready=true;lastHud='';sfx.ready();msg('Arcane Forge',`The ${fgName(FG.hold)} is ready · ${TOUCH?'tap the action button':'press '+KN('use')} at the forge`,2);burst(new V3(FG.x,1.8,FG.z),0xffffff,TOUCH?6:14,5,.5)}
  if(P.hp<=0)fgTake(true)}
 for(let l=1;l<=3;l++){const m=fgCamo[l];m.opacity=.32+.18*Math.sin(T*3+l*2)}
 const mk=FG.mk||(FG.mk=(()=>{const e=document.createElement('span');e.id='fgMark';e.textContent='◆';e.style.cssText='position:absolute;top:20px;left:50%;color:#b98bff;font-size:13px;text-shadow:0 0 6px #9b6bff;display:none;pointer-events:none';$('comp').appendChild(e);return e})());
 if(live){const hd=-P.yaw*180/Math.PI,br=Math.atan2(FG.x-P.pos.x,-(FG.z-P.pos.z))*180/Math.PI;let rel=((br-hd)%360+540)%360-180;const vis=Math.abs(rel)<70;mk.style.display=vis?'':'none';if(vis)mk.style.transform=`translateX(${(rel*COMPK-6).toFixed(1)}px)`}else mk.style.display='none'}
{const o=stmTick;stmTick=function(dt){const r=o.apply(this,arguments);fgTick(dt);return r}}
/* match end, death and leaving the map: a gun still inside comes back upgraded; a new match (reset) clears every upgrade */
{const o=gameOver;gameOver=function(){fgTake(true);return o.apply(this,arguments)}}
{const o=reset;reset=function(){fgTake(true);FG.bare=false;fgRestore();FG.hold=null;return o.apply(this,arguments)}}
{const o=clearWorld;clearWorld=function(){if(FG.hold)fgTake(true);return o.apply(this,arguments)}}
/* for developers: forge state, walk to the forge, set the score */
window.__duskForge={st:()=>({on:FG.on,x:FG.x,z:FG.z,near:nearFg,hold:FG.hold,ready:FG.ready,t:+FG.t.toFixed(2),lv:{...FG.lv},cur,name:W[cur].n,mag:W[cur].mag,ammo:ammoOf[cur],res:resOf[cur],score,mult:+wMult(cur).toFixed(3),ov:Object.fromEntries(Object.entries(FG.ov).map(([k,v])=>[k,v.length])),vis:G?G.g.visible:null,prompt:nearFg?fgInfo()[1]:''}),
 go:()=>{P.pos.x=FG.x+1.6;P.pos.z=FG.z;return nearFg},score:n=>{score=n;lastHud='';return score},give:id=>{if(!inv.includes(id))inv.push(id);equip(id);return cur}};
