/* ---------- tutorial: about two minutes for a new player, skippable, shown once (saved as duskTut) ---------- */
const TUT={on:false,vis:false,i:0,t:0,done:0,acc:0,lx:0,lz:0,ly:0,lp:0,ev:new Set()};
const TUTS=[
 {k:'move',t:'Move',d:()=>TOUCH?'Drag on the left side of the screen to walk.':`Walk with ${KN('fwd')} ${KN('left')} ${KN('back')} ${KN('right')}. Hold ${KN('sprint')} to run.`},
 {k:'look',t:'Look around',d:()=>TOUCH?'Drag on the right side of the screen to turn.':'Move the mouse to turn.'},
 {k:'shoot',t:'Shoot',d:()=>TOUCH?'Hold FIRE to shoot. AIM zooms in.':'Left click shoots. Hold right click to aim.'},
 {k:'reload',t:'Reload',d:()=>TOUCH?'Tap RELOAD to fill your magazine.':`Press ${KN('reload')} to fill your magazine.`},
 {k:'skill',t:'Use a skill',d:()=>TOUCH?'Tap the grenade icon at the top of the screen.':'Press F to throw a grenade. Your skills sit on the bar at the bottom.'},
 {k:'chest',t:'Weapon chest',d:()=>`Zombies drop coins. With ${PRICE} coins, walk to the glowing chest and ${TOUCH?'tap the gold button':'press '+KN('use')} for a new weapon.`,max:40},
 {k:'perk',t:'Perks',d:()=>'Clear the wave. Then you pick one perk, and it lasts the whole run.',max:50}];
function tutWant(){let v=null;try{v=SV.get('duskTut')}catch(e){}if(v==='1'||PEACE()||MD()==='elem')return false;
 if(v!=='0'&&Object.keys(DIFF).some(d=>{try{return +(SV.get(bKey(d))||0)>0}catch(e){return false}})){try{SV.set('duskTut','1')}catch(e){}return false}return true}
function tutVis(v){TUT.vis=v;$('tut').classList.toggle('on',v)}
function tutStep(){const s=TUTS[TUT.i];TUT.t=0;TUT.done=0;TUT.acc=0;TUT.lx=P.pos.x;TUT.lz=P.pos.z;TUT.ly=P.yaw;TUT.lp=P.pitch;$('tut').classList.remove('ok');
 $('tutN').textContent='Tutorial · '+(TUT.i+1)+' of '+TUTS.length;$('tutT').textContent=s.t;$('tutD').textContent=s.d();$('tutBar').style.width=(TUT.i/TUTS.length*100)+'%';
 $('tutSkip').textContent=TOUCH?'Skip tutorial':'Skip tutorial · Backspace';if(TUT.ev.has(s.k)&&s.k!=='move'&&s.k!=='look'){TUT.done=2.4;$('tut').classList.add('ok')}}
function tutStart(){TUT.on=true;TUT.i=0;TUT.ev=new Set();tutStep();tutVis(state==='play')}
function tutEnd(skipped){if(!TUT.on)return;TUT.on=false;tutVis(false);try{SV.set('duskTut','1')}catch(e){}
 toast(skipped?'Tutorial skipped':'Tutorial complete',skipped?'Settings has a Replay tutorial button':'You know the basics. Good luck out there!',skipped?'#ffd23f':'#6ee08a')}
function tutEv(k){if(!TUT.on)return;TUT.ev.add(k);const s=TUTS[TUT.i];if(s&&s.k===k&&!(TUT.done>0)){TUT.done=.9;$('tut').classList.add('ok');$('tutBar').style.width=((TUT.i+1)/TUTS.length*100)+'%';try{sfx.swap()}catch(e){}}}
function tutTick(dt){if(!TUT.on)return;if(!TUT.vis)tutVis(true);const s=TUTS[TUT.i];TUT.t+=dt;
 if(TUT.done>0){TUT.done-=dt;if(TUT.done<=0){TUT.i++;if(TUT.i>=TUTS.length){tutEnd(false);return}tutStep()}return}
 if(s.k==='move'){TUT.acc+=Math.min(1,Math.hypot(P.pos.x-TUT.lx,P.pos.z-TUT.lz));TUT.lx=P.pos.x;TUT.lz=P.pos.z;if(TUT.acc>3)tutEv('move')}
 else if(s.k==='look'){TUT.acc+=Math.abs(P.yaw-TUT.ly)+Math.abs(P.pitch-TUT.lp);TUT.ly=P.yaw;TUT.lp=P.pitch;if(TUT.acc>1.4)tutEv('look')}
 if(TUT.t>(s.max||25)){TUT.done=.01}}
$('tutSkip').addEventListener('click',()=>tutEnd(true));
{const o=modeStart;modeStart=function(){const r=o.apply(this,arguments);TUT.on=false;tutVis(false);if(tutWant())tutStart();return r}}
{const o=fire;fire=function(){const a0=ammoOf[cur],r=o.apply(this,arguments);if(TUT.on&&(ammoOf[cur]!==a0||W[cur].melee))tutEv('shoot');return r}}
{const o=reload;reload=function(){const r=o.apply(this,arguments);if(TUT.on&&reloading>0)tutEv('reload');return r}}
{const o=useSkill;useSkill=function(i){const c0=skCD[i],r=o.apply(this,arguments);if(TUT.on&&skCD[i]!==c0)tutEv('skill');return r}}
{const o=openChest;openChest=function(){const r=o.apply(this,arguments);if(TUT.on&&state==='gacha')tutEv('chest');return r}}
{const o=offerPerk;offerPerk=function(){const r=o.apply(this,arguments);if(TUT.on&&state==='perk')$('pSub').textContent+=TOUCH?' · Tap a card to take it.':' · Press 1, 2 or 3, or click a card.';return r}}
{const o=pickPerk;pickPerk=function(i){const w=state,r=o.apply(this,arguments);if(TUT.on&&w==='perk'&&state!=='perk')tutEv('perk');return r}}
/* test hooks for tests/ui.mjs */
window.__duskUI={get ST(){return ST},KB,KBD_DEF,tut:()=>({on:TUT.on,vis:TUT.vis,i:TUT.i,k:TUTS[TUT.i]&&TUTS[TUT.i].k,n:TUTS.length,flag:SV.get('duskTut')}),tutEv,tutSkip:()=>tutEnd(true),
 goal:()=>curGoal(),calm:()=>document.body.classList.contains('calm'),zn:on=>{ZN.on=!!on;lastHud='';return ZN.on},sub:(w,t)=>{subShow(w,t,5);return $('subs').textContent},
 toChest:()=>{P.pos.x=CH.x+1.3;P.pos.z=CH.z;lastHud='';return[CH.x,CH.z]},pause:()=>{pause();return{info:$('eInfo').innerText,btns:[...$('eActs').querySelectorAll('button')].map(b=>b.textContent)}},
 fov:()=>camera.fov,touch:TOUCH,pos:()=>[+P.pos.x.toFixed(2),+P.pos.z.toFixed(2),state,!!keys[KB.fwd]],coins:n=>{coins=n;lastHud='';return coins},spend:()=>{if(W[cur].melee){const g=inv.find(id=>W[id]&&!W[id].melee);if(g){equip(g);swapT=0}}const d=W[cur];if(!d.melee&&ammoOf[cur]>=d.mag){ammoOf[cur]=Math.max(0,d.mag-3);resOf[cur]=Math.max(resOf[cur]||0,d.mag)}return[ammoOf[cur],resOf[cur]]},apply:()=>{stApply();stSave()},keyName,KN};
/* for developers (tests/gfx.mjs): aim the camera, set the Metro City clock, list what is under part of the screen, and the cars near the start */
window.__duskGfx={look(y,p){P.yaw=y;P.pitch=p||0;return[P.yaw,P.pitch]},hour(h){if(mapId==='metro'){DN.h=h;dnTick(0)}return DN.h},at(x,z){P.pos.x=x;P.pos.z=z;return[x,z]},
 probe(x0,x1,y0,y1,n){const rc=new THREE.Raycaster(),v=new THREE.Vector2(),out=new Map();camera.updateMatrixWorld();
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){v.set(x0+(x1-x0)*i/n,y0+(y1-y0)*j/n);rc.setFromCamera(v,camera);
   const h=rc.intersectObjects(scene.children,true).find(h=>{const o=h.object,m=o.material;if(o===sky||o.isSprite||o.isPoints||o.isLine||!m)return false;if(!Array.isArray(m)&&m.transparent&&m.opacity<.05)return false;let vis=true;o.traverseAncestors(a=>{if(!a.visible)vis=false});return vis&&o.visible});
   if(!h)continue;const o=h.object,k=(o.name||o.type)+'#'+o.id;let e=out.get(k);if(!e){const m=Array.isArray(o.material)?o.material[0]:o.material;e={k,n:0,y:[1e9,-1e9],p:[0,0,0],col:m&&m.color?m.color.getHexString():'',map:!!(m&&m.map),par:o.parent&&(o.parent.name||o.parent.type)};out.set(k,e)}
   e.n++;e.y[0]=Math.min(e.y[0],+h.point.y.toFixed(1));e.y[1]=Math.max(e.y[1],+h.point.y.toFixed(1));e.p=[+h.point.x.toFixed(1),+h.point.y.toFixed(1),+h.point.z.toFixed(1)]}
  return[...out.values()].sort((a,b)=>b.n-a.n)},
 /* the meshes with the most vertices, grouped by batch name without its cell suffix */
 heavy(n=14){const g=new Map();let tot=0,cnt=0;scene.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;let v=true;o.traverseAncestors(a=>{if(!a.visible)v=false});if(!v||!o.visible)return;
  const c=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count,k=(o.name||'('+(o.parent&&o.parent.name||o.type)+')').split('|')[0],e=g.get(k)||{k,v:0,m:0,sh:0};e.v+=c*(o.isInstancedMesh?o.count:1);e.m++;if(o.castShadow)e.sh++;g.set(k,e);tot+=c*(o.isInstancedMesh?o.count:1);cnt++});
  return{tot,cnt,top:[...g.values()].sort((a,b)=>b.v-a.v).slice(0,n)}},
 glow:()=>({on:GLOW.on,n:GLOW.l.length,ql:QL.lv}),
 cars(r=14){const s=MAPS.metro.start||[0,0],d=(x,z)=>+Math.hypot(x-s[0],z-s[1]).toFixed(1),o=[];for(const[x,z]of MAPS.metro.cars||[])if(d(x,z)<r)o.push(['parked',x.toFixed(1),z.toFixed(1),d(x,z)]);
  if(CAR.g)o.push(['yours',CAR.x.toFixed(1),CAR.z.toFixed(1),d(CAR.x,CAR.z)]);for(const c of veh)if(d(c.x,c.z)<r)o.push(['traffic',c.x.toFixed(1),c.z.toFixed(1),d(c.x,c.z)]);return o},
 zombie(type,dist,side=0){const z=spawnZombie(type||'walker',P.pos.x-Math.sin(P.yaw)*dist-Math.cos(P.yaw)*side,P.pos.z-Math.cos(P.yaw)*dist+Math.sin(P.yaw)*side);z.rise=0;z.p.y=0;return zombies.length}};
