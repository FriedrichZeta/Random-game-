/* Gun Shops (Metro City): buy guns and ammo with coins. Every gun shop sells the basic guns; Metro Arms, the big store next to your
   house, also sells the rest and has a shooting range. Guns you own are yours to carry at any time in Metro City, day or night, and
   are saved on this device. Every run starts them with full ammo; after that, buy ammo at a counter or pick it up from zombies. */
const GSHOP=Object.entries(BALANCE.metro.guns),GARMORY=Object.entries(BALANCE.metro.armory),GALL=GARMORY.slice(0,1).concat(GSHOP,GARMORY.slice(1));let GOWN=null;
const gunLoad=()=>{if(!GOWN)GOWN=new Set((LSget('duskMetroGuns',[])||[]).filter(id=>W[id]&&GALL.some(g=>g[0]===id)))},gunSave=()=>LSput('duskMetroGuns',[...GOWN]);
const gunRes=id=>Math.round((W[id].mx||W[id].mag*4)*.8),gunAmmoP=id=>{const g=GALL.find(q=>q[0]===id);return Math.max(BALANCE.metro.ammoMin,Math.round((g?g[1]:300)*BALANCE.metro.ammo))},
 gunFull=id=>(ammoOf[id]||0)>=W[id].mag&&(resOf[id]||0)>=gunRes(id);
function znGive(id){if(!W[id])return;if(!inv.includes(id))inv.push(id);lv[id]=lv[id]||1;ammoOf[id]=W[id].mag;resOf[id]=gunRes(id)}
/* carry every gun you own. full: refill them (a new run). Outside Zombie Night only owned guns stay in your hands */
function gunArm(full){if(mapId!=='metro'||!PEACE())return;gunLoad();const own=[...GOWN];
 if(!own.length){GARM=false;if(!ZN.on)document.body.classList.add('unarmed');return}
 for(const id of own){if(!inv.includes(id))inv.push(id);lv[id]=lv[id]||1;if(full||ammoOf[id]==null){ammoOf[id]=W[id].mag;resOf[id]=gunRes(id)}}
 if(!ZN.on){inv=inv.filter(id=>GOWN.has(id));if(!inv.includes(cur)){cur='';equip(inv[0])}}
 GARM=true;document.body.classList.remove('unarmed');lastHud=''}
function gunInfo(id){const w=W[id];return 'Damage '+w.dmg+(w.pel?' × '+w.pel+' pellets':'')+(w.boom?' · explodes':'')+' · '+w.mag+' per magazine'+(w.scope?' · scope':'')}
const GUN_IC={pistol:'🔫',revolver:'🔫',smg:'🔫',ar:'🎯',shotgun:'💥',sniper:'🔭',minigun:'⚙️',plasma:'⚡',rocket:'🚀'};
function gunRender(L,T,S,nav,btn){gunLoad();const big=SHP.k==='armory',list=big?GALL:GSHOP;T.textContent=big?'Metro Arms':'Gun Shop';
 S.innerHTML=`Coins: <b>${csF(coins)}</b> · ${GOWN.size} of ${GALL.length} guns owned`;
 const row=(id,b,own)=>`<div class="ur"><div class="ui" style="font-size:38px;text-align:center">${GUN_IC[id]||'🔫'}</div><div class="un"><b>${W[id].n}${own?' · owned ✓':''}</b><small>${gunInfo(id)}</small></div><div class="ub">${b}</div></div>`;
 const ammo=[...GOWN].filter(id=>W[id]),need=ammo.filter(id=>!gunFull(id)),all=need.reduce((s,id)=>s+gunAmmoP(id),0);
 L.innerHTML='<div class="shh">'+(big?'The biggest gun store in town · every gun you own is yours to carry, day and night · shooting range at the back':'Guns you buy are yours to carry, day and night · Metro Arms, next to your house, sells even more')+'</div>'
  +list.map(([id,p])=>{const own=GOWN.has(id);return row(id,`<button class="upb" type="button" data-a="g_buy" data-i="${id}" ${own||coins<p?'disabled':''}><span>${own?'Owned':'Buy'}</span><em>${csF(p)} coins</em></button>`,own)}).join('')
  +(big?'':'<div class="empty">Looking for a minigun, a plasma ray or a rocket launcher? Visit Metro Arms.</div>')
  +'<div class="shh">Ammo · a full refill for a gun you own</div>'
  +(ammo.length?ammo.map(id=>{const f=gunFull(id);return row(id,`<button class="upb" type="button" data-a="g_ammo" data-i="${id}" ${f||coins<gunAmmoP(id)?'disabled':''}><span>${f?'Full':'Refill'}</span><em>${csF(gunAmmoP(id))} coins</em></button>`,false)}).join(''):'<div class="empty">Buy a gun first, then come back for ammo.</div>');
 nav.innerHTML=(need.length>1?btn('g_ammoAll','Refill all · '+csF(all)+' coins',coins<all?'disabled':''):'')+btn('bag','Open bag')+btn('close','Leave')}
function gunBuy(id){gunLoad();const g=GALL.find(q=>q[0]===id);if(!g||GOWN.has(id))return;if(SHP.k!=='armory'&&!GSHOP.some(q=>q[0]===id))return;if(coins<g[1]){SHP.note='Not enough coins';shopRender();return}
 coins-=g[1];LSput('duskMetroCoins',coins);GOWN.add(id);gunSave();sfx.coin();goalsCheck();
 znGive(id);gunArm(false);equip(id);SHP.note=W[id].n+' bought · it is yours now, with full ammo';shopRender()}
function gunAmmo(ids){let paid=0,n=0;for(const id of ids){if(!GOWN.has(id)||!W[id]||gunFull(id))continue;const p=gunAmmoP(id);if(coins<p)break;coins-=p;paid+=p;n++;
  if(!inv.includes(id))inv.push(id);ammoOf[id]=Math.max(ammoOf[id]||0,W[id].mag);resOf[id]=gunRes(id)}
 if(!n){SHP.note='Not enough coins';shopRender();return}LSput('duskMetroCoins',coins);sfx.coin();lastHud='';SHP.note=(n>1?'Ammo for '+n+' guns':'Ammo for the '+W[ids[0]].n)+' · '+csF(paid)+' coins';shopRender()}
/* Metro Arms shooting range: steel targets at the back of the store (built in interiors.js). A hit knocks one down with a ping;
   it springs back up after a moment. Practice only: the range pays nothing, so it cannot be farmed */
function rngHit(q){if(q.down>0)return;q.down=2.5;RNG.n++;tone(1300,900,.12,.07,'triangle');if(RNG.n%10===0)msg('🎯 '+RNG.n+' targets down','Nice shooting!',1.4)}
function rngTick(dt){for(const q of RNG.t){if(q.down>0)q.down-=dt;const a=q.down>.35?-1.45:0;q.a+=(a-q.a)*Math.min(1,dt*(a<0?18:6));q.t.rotation.x=q.a}}
/* test hook (tests/arms.mjs): read the gun state, set coins, stand at a spot, aim at a range target */
window.__duskArms={state:()=>{gunLoad();return{store:ARMS.x!=null?[ARMS.dx,ARMS.dz]:null,clerk:(INT.find(o=>o.kind==='armory')||{}).x!=null?(o=>[o.x,o.z])(INT.find(o=>o.kind==='armory')):null,own:[...GOWN],inv:inv.slice(),cur,ammo:ammoOf[cur],res:resOf[cur],arm:ARM(),unarmed:document.body.classList.contains('unarmed'),coins,targets:RNG.t.map(q=>{q.t.getWorldPosition(_aimV);return[+_aimV.x.toFixed(2),+_aimV.z.toFixed(2)]}),hits:RNG.n,stars:POL.stars,inside:curBld?curBld.name:null,zn:ZN.on,pend:ZN.pend,h:+DN.h.toFixed(2)}},
 coins(n){coins=n;return coins},at(x,z){P.pos.set(x,.15,z);P.vel.set(0,0,0);return[x,z]},
 aim(i){const q=RNG.t[i];if(!q)return null;q.hm[1].getWorldPosition(_aimV);camera.getWorldPosition(_aimC);const dx=_aimV.x-_aimC.x,dy=_aimV.y-_aimC.y,dz=_aimV.z-_aimC.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(dy,Math.hypot(dx,dz));return[P.yaw,P.pitch]},
 down:i=>RNG.t[i]?RNG.t[i].down>0:null,hour(h){DN.h=h;dnTick(0);ZN.lh=DN.h;return DN.h}};
const _aimV=new THREE.Vector3(),_aimC=new THREE.Vector3();
