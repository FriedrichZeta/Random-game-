/* ---------- progression: stats, daily missions, achievements, skins, modes, weather ---------- */

const STAT=Object.assign({kills:0,runs:0,bestWave:0,bosses:0,heads:0,melee:0,special:0,coins:0,perks:0,time:0,cls:[],bestHorde:0,bestRush:0},LSget('duskStats',{}));
let CRED=+LSget('duskCred',0)||0,ACHV=LSget('duskAch',{}),SKIN=LSget('duskSkin','default'),SKOWN=LSget('duskSkins',['default']);
const RUN={};let progDirty=false,lastCT=0,achT=0,saveT=0,hitW=false,hordeT=26;
function resetRun(){Object.assign(RUN,{kills:0,heads:0,melee:0,special:0,bosses:0,clean:0,coins:0,wave:0,wind:false,maxUp:false,cr:0,cl:false});hitW=false;lastCT=0;achT=0}
resetRun();
const MPOOL=[
 {k:'kills',t:'Kill zombies',v:[30,60,100],r:30},
 {k:'heads',t:'Get headshot kills',v:[10,20,35],r:40},
 {k:'melee',t:'Kill zombies with melee weapons',v:[12,25,40],r:40},
 {k:'wave',t:'Reach wave (in one run)',v:[5,8,12],r:45,mx:1},
 {k:'boss',t:'Defeat bosses',v:[1,2,3],r:60},
 {k:'spec',t:'Kill special zombies',v:[8,15,25],r:40},
 {k:'clean',t:'Clear waves without taking damage',v:[1,2,3],r:50},
 {k:'coins',t:'Collect coins',v:[300,600,1000],r:35}];
const MDEF=k=>MPOOL.find(p=>p.k===k);
const todayKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function rollMissions(){const key=todayKey();const ms=LSget('duskMis',null);if(ms&&ms.d===key&&Array.isArray(ms.m)&&ms.m.length===3)return ms;
 let h=0;for(const c of key)h=(h*31+c.charCodeAt(0))|0;const rnd=()=>{h=(h+0x6D2B79F5)|0;let t=h;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 const pool=MPOOL.slice(),m=[];for(let i=0;i<3;i++){const p=pool.splice(rnd()*pool.length|0,1)[0],vi=rnd()*3|0;m.push({k:p.k,v:p.v[vi],p:0,done:false,r:p.r+vi*15})}
 const n={d:key,m};LSput('duskMis',n);return n}
let MS=rollMissions();
function credit(n){CRED+=n;RUN.cr+=n;progDirty=true}
function toast(t,s,c){const box=$('toasts');if(!box)return;const d=document.createElement('div'),b=document.createElement('b'),sp=document.createElement('span');d.className='toast';d.style.setProperty('--c',c||'#ffd23f');b.textContent=t;sp.textContent=s;d.append(b,sp);box.appendChild(d);while(box.children.length>4)box.firstChild.remove();setTimeout(()=>d.remove(),4200)}
function mAdd(k,n,mx){if(TR.on)return;if(MS.d!==todayKey())MS=rollMissions();for(const m of MS.m){if(m.k!==k||m.done)continue;m.p=mx?Math.max(m.p,n):m.p+n;if(m.p>=m.v){m.p=m.v;m.done=true;credit(m.r);toast('Mission complete',MDEF(m.k).t+' · +'+m.r+' credits','#ffd23f');sfx.coin()}}progDirty=true}
function rkill(z,head){if(allyKill||TR.on)return;RUN.kills++;STAT.kills++;mAdd('kills',1);if(head){RUN.heads++;STAT.heads++;mAdd('heads',1)}if(W[cur]&&W[cur].melee){RUN.melee++;STAT.melee++;mAdd('melee',1)}const t=z.t;if(t.boom||t.heal||t.pc||t.leap){RUN.special++;STAT.special++;mAdd('spec',1)}if(t.boss){RUN.bosses++;STAT.bosses++;mAdd('boss',1)}progDirty=true}
const ACH=[
 {id:'first',n:'First Blood',d:'Kill your first zombie',ok:()=>STAT.kills>=1,r:10},
 {id:'k100',n:'Centurion',d:'Kill 100 zombies in total',ok:()=>STAT.kills>=100,r:20},
 {id:'k1000',n:'Exterminator',d:'Kill 1,000 zombies in total',ok:()=>STAT.kills>=1000,r:60},
 {id:'w5',n:'Survivor',d:'Reach wave 5',ok:()=>STAT.bestWave>=5,r:15},
 {id:'w10',n:'Veteran',d:'Reach wave 10',ok:()=>STAT.bestWave>=10,r:30},
 {id:'w20',n:'Legend',d:'Reach wave 20',ok:()=>STAT.bestWave>=20,r:80},
 {id:'boss1',n:'Giant Slayer',d:'Defeat a boss',ok:()=>STAT.bosses>=1,r:25},
 {id:'boss10',n:'Boss Hunter',d:'Defeat 10 bosses',ok:()=>STAT.bosses>=10,r:70},
 {id:'head50',n:'Sharpshooter',d:'Get 50 headshot kills',ok:()=>STAT.heads>=50,r:30},
 {id:'melee100',n:'Blademaster',d:'Kill 100 zombies with melee',ok:()=>STAT.melee>=100,r:30},
 {id:'spec50',n:'Pest Control',d:'Kill 50 special zombies',ok:()=>STAT.special>=50,r:30},
 {id:'cls5',n:'Class Collector',d:'Play as all 5 classes',ok:()=>STAT.cls.length>=5,r:40},
 {id:'wind',n:'Not Today',d:'Get saved by Second Wind',ok:()=>RUN.wind,r:25},
 {id:'clean',n:'Untouchable',d:'Clear a wave without taking damage',ok:()=>RUN.clean>=1,r:25},
 {id:'max',n:'Fully Loaded',d:'Max out a weapon upgrade',ok:()=>RUN.maxUp,r:25},
 {id:'arm',n:'Arsenal',d:'Carry 6 weapons at once',ok:()=>!TR.on&&inv.length>=6,r:25},
 {id:'ext',n:'Hardcore',d:'Reach wave 8 on Extreme',ok:()=>!TR.on&&MD()==='survival'&&selDiff==='extreme'&&RUN.wave>=8,r:60},
 {id:'horde',n:'Hordebreaker',d:'Reach stage 8 in Horde mode',ok:()=>STAT.bestHorde>=8,r:40},
 {id:'rush',n:'Boss Rush Champion',d:'Defeat 5 bosses in one Boss Rush run',ok:()=>STAT.bestRush>=5,r:60}];
function checkAch(){for(const a of ACH){if(ACHV[a.id]||!a.ok())continue;ACHV[a.id]=Date.now();credit(a.r);toast('Achievement unlocked',a.n+' · +'+a.r+' credits','#7affc0');sfx.fanfare(3)}}
function flushProg(){if(!progDirty)return;progDirty=false;LSput('duskStats',STAT);LSput('duskMis',MS);LSput('duskAch',ACHV);LSput('duskCred',CRED);LSput('duskSkins',SKOWN);LSput('duskSkin',SKIN)}
function updProg(dt){if(state!=='play'||TR.on)return;STAT.time+=dt;const md=MD();
 if(!RUN.cl){RUN.cl=true;if(pCls!=='none'&&!STAT.cls.includes(pCls)){STAT.cls.push(pCls);progDirty=true}}
 if(coinTotal>lastCT){const d=coinTotal-lastCT;mAdd('coins',d);STAT.coins+=d;RUN.coins=coinTotal}lastCT=coinTotal;
 if(wave>RUN.wave){RUN.wave=wave;if(md!=='horde')mAdd('wave',wave,true)}
 if(md==='survival'&&wave>STAT.bestWave){STAT.bestWave=wave;progDirty=true}else if(md==='horde'&&wave>STAT.bestHorde){STAT.bestHorde=wave;progDirty=true}else if(md==='bossrush'&&RUN.bosses>STAT.bestRush){STAT.bestRush=RUN.bosses;progDirty=true}
 if((achT-=dt)<=0){achT=.7;checkAch()}if((saveT-=dt)<=0){saveT=3;flushProg()}}
function finishRun(){endWeather(true);auraHide();if(TR.on)return;STAT.runs++;credit(Math.floor(score/500)+Math.max(0,wave-(CUS?TR.wave-1:0))*2+RUN.bosses*10);checkAch();progDirty=true;flushProg()}
function hordeStage(){const c=8+wave*4;coins+=c;coinTotal+=c;score+=wave*100;P.hp=Math.min(P.mhp,P.hp+P.mhp*.1);if(wave%3===0)perkQ++}
function modeStart(){resetRun();hordeT=26;CUS=!TR.on&&TR.wave>1&&MODE!=='elem';const md=MD();if(md==='bossrush'){coins=PRICE*5;msg('Boss Rush','A boss every wave · perks after each kill · start with '+coins+' coins',3.4)}else if(md==='horde')msg('Horde','No breaks · a new stage every 26 seconds · survive!',3.4);else if(md==='elem')elemKit();
 if(CUS){const n=TR.wave;wave=n-1;waveBreak=2.5;coins+=(n-1)*50;bossN=md==='bossrush'?n-1:Math.floor((n-1)/5);msg('Round '+n,'Custom start · '+(n-1)*50+' bonus coins · leaderboard is off for this run',3.6)}if(PEACE()){peaceKit();npcSpawn();trSpawn()}}
const bossWave=()=>MD()==='bossrush'||MD()==='elem'||wave%5===0;
/* skins (shared gun materials are recoloured in place) */
const GMB={};for(const k of['metal','dark','steel','poly','brass','glove','white','sleeve','cuff'])GMB[k]={c:GM[k].color.getHex(),m:GM[k].metalness,e:GM[k].emissive.getHex()};
const SKINS={
 default:{n:'Standard Issue',cost:0,m:{}},
 crimson:{n:'Crimson Guard',cost:120,m:{metal:{c:0x4a1216},steel:{c:0xc89a9a},dark:{c:0x1e0a0c},poly:{c:0x3a1216},glove:{c:0x5a1018},sleeve:{c:0x4a1a1a},cuff:{c:0x3a1414}}},
 arctic:{n:'Arctic Ops',cost:150,m:{metal:{c:0xaab8c8},steel:{c:0xe8f0ff},dark:{c:0x3a4656},poly:{c:0x6a7a8a},glove:{c:0x2a3a52},white:{c:0xffffff},sleeve:{c:0x5a6a7a},cuff:{c:0x4a5a6a}}},
 toxic:{n:'Toxic Waste',cost:200,m:{metal:{c:0x1c3a1c,e:0x061a06},steel:{c:0xa0e070},dark:{c:0x0e1a0e},poly:{c:0x1c2c1c},glove:{c:0x203a18},sleeve:{c:0x2a4a20},cuff:{c:0x1a3010}}},
 voidx:{n:'Void Walker',cost:350,m:{metal:{c:0x2a1a4a,e:0x1a0a38},steel:{c:0x9a80ff,e:0x180a40},dark:{c:0x120a22},poly:{c:0x1a1230},glove:{c:0x1a1030},sleeve:{c:0x2a1a4a},cuff:{c:0x20123a}}},
 gold:{n:'Gold Plated',cost:500,m:{metal:{c:0x8a6a1a,mt:1},steel:{c:0xf0c850,mt:1},brass:{c:0xffd860,mt:1},dark:{c:0x2a2008},poly:{c:0x3a2c10},glove:{c:0x3a2a10},sleeve:{c:0x4a3818},cuff:{c:0x3a2c10}}}};
function applySkin(id){const s=SKINS[id]||SKINS.default;for(const k in GMB){const b=GMB[k],o=s.m[k]||{};GM[k].color.setHex(o.c!=null?o.c:b.c);GM[k].metalness=o.mt!=null?o.mt:b.m;GM[k].emissive.setHex(o.e!=null?o.e:b.e)}}
if(!SKINS[SKIN]||!SKOWN.includes(SKIN))SKIN='default';applySkin(SKIN);
/* progress panel */
let pgTab='missions',pgFrom='title';
const fmtT=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+m+'m':m+'m'};
function pgRender(){document.querySelectorAll('#pgTabs .lbt').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===pgTab));$('pgCred').textContent='Credits: '+CRED;const body=$('pgBody');let h='';
 if(pgTab==='missions'){if(MS.d!==todayKey())MS=rollMissions();const left=Math.max(0,new Date(new Date().setHours(24,0,0,0))-Date.now()),hh=Math.floor(left/36e5),mm=Math.floor(left%36e5/6e4);
  h=MS.m.map(m=>`<div class="pgr${m.done?' ok':''}"><div><b>${MDEF(m.k).t}</b><small>Target: ${m.v.toLocaleString('en-US')}</small></div><b style="color:#ffd23f">${m.done?'Done ✓':'+'+m.r+' credits'}</b><div class="pgb"><i style="width:${Math.round(m.p/m.v*100)}%"></i></div><small>${m.p.toLocaleString('en-US')} / ${m.v.toLocaleString('en-US')}</small></div>`).join('')+`<small style="opacity:.65;text-align:center">New missions in ${hh}h ${mm}m · training runs do not count</small>`}
 else if(pgTab==='ach'){const n=ACH.filter(a=>ACHV[a.id]).length;h=`<small style="text-align:center;opacity:.75">${n} / ${ACH.length} unlocked</small>`+ACH.map(a=>`<div class="pgr${ACHV[a.id]?' ok':' lk'}"><div><b>${a.n}</b><small>${a.d}</small></div><b style="color:#7affc0">${ACHV[a.id]?'✓':'+'+a.r}</b></div>`).join('')}
 else if(pgTab==='stats'){const S=STAT,it=[['Zombies killed',S.kills],['Runs played',S.runs],['Best wave (Survival)',S.bestWave],['Best Horde stage',S.bestHorde],['Best Boss Rush kills',S.bestRush],['Bosses defeated',S.bosses],['Headshot kills',S.heads],['Melee kills',S.melee],['Special zombies killed',S.special],['Coins collected',S.coins],['Perks picked',S.perks],['Time played',fmtT(S.time)]];h='<div class="pgs">'+it.map(([l,v])=>`<div><b>${typeof v==='number'?v.toLocaleString('en-US'):v}</b><small>${l}</small></div>`).join('')+'</div>'}
 else{h=Object.keys(SKINS).map(id=>{const s=SKINS[id],own=SKOWN.includes(id),on=SKIN===id,sw=['metal','steel','glove'].map(k=>'#'+(((s.m[k]||{}).c!=null?s.m[k].c:GMB[k].c)).toString(16).padStart(6,'0'));
   return `<div class="pgr${on?' ok':''}"><div><span class="sw">${sw.map(c=>`<i style="background:${c}"></i>`).join('')}</span><b>${s.n}</b></div><button class="upb" type="button" data-id="${id}" ${on||(!own&&CRED<s.cost)?'disabled':''}><span>${on?'Equipped':own?'Equip':'Unlock'}</span>${!own?`<em>${s.cost} credits</em>`:''}</button></div>`}).join('')+'<small style="text-align:center;opacity:.65">Skins recolour all weapons and gloves</small>'}
 body.innerHTML=h}
function pgOpen(from){pgFrom=from;if(MS.d!==todayKey())MS=rollMissions();showStep('prog');pgRender()}
$('pgTabs').addEventListener('click',e=>{const b=e.target.closest('.lbt');if(b){pgTab=b.dataset.t;pgRender()}});
$('pgBody').addEventListener('click',e=>{const b=e.target.closest('.upb');if(!b||b.disabled)return;const id=b.dataset.id,s=SKINS[id];if(!SKOWN.includes(id)){if(CRED<s.cost)return;CRED-=s.cost;SKOWN.push(id);sfx.fanfare(2)}SKIN=id;applySkin(id);progDirty=true;flushProg();pgRender()});
/* elements menu */
let elFrom='title';
function elRender(){$('elCred').textContent='Credits: '+CRED;const mn=id=>MAPS[id]?MAPS[id].name:id;
 let h=ELK.map(id=>{const e=ELE[id],L=eleLv(id),own=L>0,on=ELS.eq===id;
  if(!own)return `<div class="elc lk" style="--c:${e.c}"><div class="ei">${e.svg}</div><div><b>${e.n}</b><small>Not found yet</small><small>Defeat the boss in Element Boss mode (pick ${e.n} there)</small></div></div>`;
  const cost=eleCost(L),max=L>=ELMAXL;
  return `<div class="elc${on?' on':''}" style="--c:${e.c}"><div class="ei">${e.svg}</div><div><b>${e.n}<u>Lv ${L} / ${ELMAXL}</u></b>${e.d(L).map(t=>`<small>${t}</small>`).join('')}${max?'':`<small style="opacity:.6">Next level: ${e.d(L+1).join(' · ')}</small>`}</div><div class="pgb"><i style="width:${L}%"></i></div>
   <div class="eb"><button class="upb" type="button" data-a="eq" data-id="${id}"><span>${on?'Unequip':'Equip'}</span></button><button class="upb" type="button" data-a="u1" data-id="${id}" ${max||CRED<cost?'disabled':''}><span>${max?'Max':'Upgrade'}</span>${max?'':`<em>${cost}</em>`}</button><button class="upb" type="button" data-a="u10" data-id="${id}" ${max||CRED<cost?'disabled':''}><span>Upgrade ×10</span></button></div></div>`}).join('');
 h+=['Dark','Light'].map(n=>`<div class="elc lk" style="--c:${n==='Dark'?'#9a5cff':'#ffe27a'}"><div class="ei"><b style="font-size:22px">?</b></div><div><b>??? Secret element</b><small>Hidden. Something is waiting to be discovered.</small></div></div>`).join('');
 $('elBody').innerHTML=h}
function elOpen(from){elFrom=from;showStep('ele');elRender()}
$('elBody').addEventListener('click',e=>{const b=e.target.closest('.upb');if(!b||b.disabled)return;const id=b.dataset.id,a=b.dataset.a;if(!ELE[id]||!eleLv(id))return;
 if(a==='eq'){ELS.eq=ELS.eq===id?null:id;sfx.pick&&sfx.pick()}
 else{let n=a==='u10'?10:1,up=0;while(n-->0&&eleLv(id)<ELMAXL&&CRED>=eleCost(eleLv(id))){CRED-=eleCost(eleLv(id));ELS.own[id]++;up++}if(up){progDirty=true;flushProg();sfx.fanfare&&sfx.fanfare(2)}}
 eleSave();try{recalcMhp();P.hp=Math.min(P.hp,P.mhp)}catch(x){}elRender()});
$('elBtn').addEventListener('click',()=>elOpen('title'));$('bEl').addEventListener('click',()=>elOpen('setup'));$('elBack').addEventListener('click',()=>showStep(elFrom));


