/* Gun Shop (Metro City): buy weapons with coins. City law keeps them in the shop safe until Zombie Night; every gun you own is handed to you when an outbreak starts, with full ammo. Owned guns are saved on this device. */
const GSHOP=Object.entries(BALANCE.metro.guns);let GOWN=null;
const gunLoad=()=>{if(!GOWN)GOWN=new Set((LSget('duskMetroGuns',[])||[]).filter(id=>W[id]&&GSHOP.some(g=>g[0]===id)))},gunSave=()=>LSput('duskMetroGuns',[...GOWN]);
function znGive(id){if(!W[id])return;if(!inv.includes(id))inv.push(id);lv[id]=lv[id]||1;ammoOf[id]=W[id].mag;resOf[id]=Math.round((W[id].mx||W[id].mag*4)*.8)}
function gunInfo(id){const w=W[id];return 'Damage '+w.dmg+(w.pel?' × '+w.pel+' pellets':'')+' · '+w.mag+' per magazine'+(w.scope?' · scope':'')}
function gunRender(L,T,S,nav,btn){gunLoad();T.textContent='Gun Shop';S.innerHTML=`Coins: <b>${csF(coins)}</b> · ${GOWN.size} of ${GSHOP.length} guns owned`;
 L.innerHTML='<div class="shh">'+(ZN.on?'Zombie Night is on · what you buy is yours right away':'City law: guns stay in our safe until an outbreak · at 22:00 on Zombie Night you get every gun you own, with full ammo')+'</div>'+GSHOP.map(([id,p])=>{const own=GOWN.has(id);return `<div class="ur"><div class="ui" style="font-size:38px;text-align:center">🔫</div><div class="un"><b>${W[id].n}${own?' · owned ✓':''}</b><small>${gunInfo(id)}</small></div><div class="ub"><button class="upb" type="button" data-a="g_buy" data-i="${id}" ${own||coins<p?'disabled':''}><span>${own?'Owned':'Buy'}</span><em>${csF(p)} coins</em></button></div></div>`}).join('');
 nav.innerHTML=btn('close','Leave')}
function gunBuy(id){gunLoad();const g=GSHOP.find(q=>q[0]===id);if(!g||GOWN.has(id))return;if(coins<g[1]){SHP.note='Not enough coins';shopRender();return}
 coins-=g[1];LSput('duskMetroCoins',coins);GOWN.add(id);gunSave();sfx.coin();goalsCheck();
 if(ZN.on){znGive(id);lastHud='';SHP.note=W[id].n+' bought · it is yours now'}else SHP.note=W[id].n+' bought · you get it when Zombie Night starts';shopRender()}
