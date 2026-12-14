/* Zombie Night (Metro City): on some nights zombies break into the city from 22:00 to 05:00. A radio warning comes at 21:00, the police hand out an emergency pistol and shotgun, the townsfolk flee from the undead, and surviving until 05:00 pays a bonus. Being knocked out costs coins and wakes you at 07:00. */
const ZN_TYPES=[['walker',50],['runner',28],['leaper',8],['bloater',6],['spitter',5],['tank',3]];
function znPick(){let r=Math.random()*100;for(const[k,w]of ZN_TYPES)if((r-=w)<0)return k;return'walker'}
function znClear(){for(const z of zombies){scene.remove(z.g);disposeZ(z)}zombies.length=0}
function znReset(){if(ZN.on)znClear();ZN.on=ZN.arm=ZN.pend=false;ZN.lh=typeof DN!=='undefined'?DN.h:10;ZN.miss=1;ZN.best=Math.max(0,Math.floor(+LSget('duskZNights',0))||0);document.body.classList.remove('znight')}
function znSiren(v){for(let i=0;i<3;i++){tone(520,980,.6,.09*v,'sawtooth',i*1.2);tone(980,520,.6,.09*v,'sawtooth',i*1.2+.6)}}
function znStart(){crClear();ZN.on=ZN.arm=true;ZN.pend=false;ZN.k0=kills;ZN.spT=1.5;ZN.scT=0;
 if(!inv.includes('pistol'))inv.unshift('pistol');if(!inv.includes('shotgun'))inv.push('shotgun');lv.pistol=lv.pistol||1;lv.shotgun=lv.shotgun||1;ammoOf.pistol=W.pistol.mag;resOf.pistol=W.pistol.mag*6;ammoOf.shotgun=W.shotgun.mag;resOf.shotgun=W.shotgun.mag*5;gunLoad();for(const id of GOWN)znGive(id);
 document.body.classList.remove('unarmed');document.body.classList.add('znight');lastHud='';znSiren(1);shake=Math.max(shake,.3);
 msg('🧟 ZOMBIE NIGHT','The police handed out a pistol and a shotgun'+(GOWN.size?' · your guns are reloaded':'')+' · '+(TOUCH?'tap to switch':'number keys to switch')+' · survive until 05:00',5)}
function znEnd(ok){const n=Math.max(0,kills-ZN.k0);znClear();ZN.on=ZN.arm=ZN.pend=false;document.body.classList.remove('znight');document.body.classList.add('unarmed');
 if(cur!=='pistol')equip('pistol');inv=['pistol'];reloading=0;lastHud='';gunArm(false);
 if(ok){const b=BALANCE.metro.night.base+n*BALANCE.metro.night.perKill;coins+=b;ZN.best++;LSput('duskZNights',ZN.best);LSput('duskMetroCoins',coins);sfx.coin();msg('🌅 You survived Zombie Night!',n+' zombies down · +'+b+' coins · nights survived: '+ZN.best,5);goalsCheck()}}
function znKO(){const lost=Math.min(coins,Math.round(coins*BALANCE.metro.night.koShare)+BALANCE.metro.night.koFlat);coins-=lost;LSput('duskMetroCoins',coins);znEnd(false);
 if(CAR.on)carExit();if(JOB.cur){jobEnd();JOB.streak=0}const st=MAPS.metro.start||[0,14];P.pos.set(st[0],.15,st[1]);P.vel.set(0,0,0);P.vy=0;P.onGround=true;P.yaw=MAPS.metro.yaw||0;
 P.hp=P.mhp;invT=3;hurtV=0;DN.h=7;ZN.lh=7;const f=$('sleepFade');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),1500);tone(160,70,.7,.1,'sawtooth');
 msg('You were knocked out','A stranger dragged you to safety · it is 07:00 · you lost '+csF(lost)+' coins',4.5)}
function znCarHit(){if(Math.abs(CAR.v)<4)return;for(const z of zombies.slice()){if(z.dead||z.rise>0)continue;const dx=z.p.x-CAR.x,dz=z.p.z-CAR.z,d=Math.hypot(dx,dz)||.01;if(d>2.3)continue;
 hurtZ(z,Math.abs(CAR.v)*10,{x:dx/d*3,z:dz/d*3},false);CAR.v*=z.type==='tank'?.4:.85;shake=Math.max(shake,.25);if(T-CAR.hs>.25){CAR.hs=T;tone(140,60,.14,.12,'square')}}}
function znTick(dt){if(mapId!=='metro'||inVoid||state!=='play')return;const h=DN.h,l=ZN.lh;ZN.lh=h;const cross=x=>l<x&&h>=x&&h-l<1;
 if(ZN.pend&&!ZN.on&&h>=5&&h<21)ZN.pend=false;
 if(cross(21)&&!ZN.on){ZN.pend=ZN.miss>=1||Math.random()<.5;if(ZN.pend){ZN.miss=0;znSiren(.45);radioCast(5);msg('📻 Emergency broadcast','Zombies are heading for Metro City · the outbreak starts at 22:00',4.5);subShow('📻 Radio','Zombies are heading for Metro City. The outbreak starts at 22:00.',6)}else ZN.miss++}
 if(cross(22)&&ZN.pend&&!ZN.on)znStart();
 if(!ZN.on)return;
 if(cross(5)){znEnd(true);return}
 const e=(h-22+24)%24,cap=(TOUCH?8:16)+Math.floor(Math.min(7,e)*(TOUCH?.6:1.5));
 if((ZN.spT-=dt)<=0){ZN.spT=(TOUCH?2.4:1.5)*DIR.rate();if(zombies.length<cap*DIR.cap()&&!DIR.hold())spawnZombie(znPick())}
 if((ZN.scT-=dt)<=0){ZN.scT=.8;for(const z of zombies){if(z.rise>0)continue;for(const n of npcs){if(n.stay||n.dead||n.st==='flee')continue;if(Math.hypot(n.x-z.p.x,n.z-z.p.z)<16){n.st='flee';n.t=6+Math.random()*3;n.stuck=0;n.lx=n.x;n.lz=n.z;const sx=n.x-z.p.x,sz=n.z-z.p.z,q=Math.hypot(sx,sz)||1;n.sx=sx/q;n.sz=sz/q;if(n.bt<=0||Math.random()<.3)npcSay(n,pick(['Zombies! Run!','Get inside!','Help!','They are everywhere!']),2.2)}}}}}
function polTick(dt){if(mapId!=='metro'||inVoid)return;const cops=POL.cops,want=Math.min(POL.stars,TOUCH?3:5);POL.flash+=dt;
 if(POLM){const on=(POL.flash%.34)<.17;POLM.red.color.setHex(on?0xff2a2a:0x4a0c0c);POLM.blue.color.setHex(on?0x0c1a4a:0x2a6aff)}
 let minD=1e9,chase=0;for(const c of cops)if(c.mode==='chase'){chase++;const d=Math.hypot(c.x-P.pos.x,c.z-P.pos.z);if(d<minD)minD=d;if(d<42||(c.los&&d<70))POL.seen=T}
 const hide=!!curBld&&!CAR.on;POL.cooling=false;
 if(POL.heat>0){let r=0;if(hide)r=3.5;else if(T-POL.seen>8&&minD>55)r=5;if(r>0){POL.cooling=true;POL.heat=Math.max(0,POL.heat-r*dt);polStars()}}
 if(chase<want){POL.spawnT-=dt;if(POL.spawnT<=0){POL.spawnT=2.4;polSpawn()}}
 else if(chase>want){let far=null,fd=-1;for(const c of cops)if(c.mode==='chase'){const d=Math.hypot(c.x-P.pos.x,c.z-P.pos.z);if(d>fd){fd=d;far=c}}if(far)polLeave(far)}
 if(!POL.stars&&cops.length)for(const c of cops)if(c.mode==='chase')polLeave(c);
 for(let i=cops.length-1;i>=0;i--){const c=cops[i];polCop(c,dt);if(c.mode==='leave'){c.life+=dt;if(c.life>22||Math.hypot(c.x-P.pos.x,c.z-P.pos.z)>95){POL.g.remove(c.g);cops.splice(i,1)}}}
 if(!cops.length&&POL.g.parent)POL.g.parent.remove(POL.g);
 if(POL.stars>0){const spd=CAR.on?Math.abs(CAR.v):Math.hypot(P.vel.x,P.vel.z);let near=1e9;for(const c of cops)if(c.mode==='chase')near=Math.min(near,Math.hypot(c.x-P.pos.x,c.z-P.pos.z));
  if(!hide&&near<6.5&&spd<8)POL.bust+=dt;else POL.bust=Math.max(0,POL.bust-dt*1.2);
  if(POL.bust>=2.2){polBusted();return}
  POL.sirT-=dt;if(POL.sirT<=0&&near<1e8){POL.sirT=.42;POL.hi=!POL.hi;const v=.06*Math.max(0,1-near/110);if(v>.006)tone(POL.hi?980:720,POL.hi?720:980,.4,v,'triangle',0,2600)}}
 else POL.bust=0;
 polHud()}
function clearWorld(){crClear();npcClear();trClear();polClear();drnHide();clearClass();if(inVoid||stashZ.length)voidCleanup();for(const s of sinkV){scene.remove(s.z.g);disposeZ(s.z)}sinkV.length=0;killDragon();ultT=0;for(const r of rifts)killRift(r);rifts.length=0;zombies.forEach(disposeZ);corpses.forEach(c=>disposeZ(c.z));for(const l of[zombies,corpses,orbs,pickups,coinFx,rockets,grens,rings,bhs,bhP,voidW,slashFx,slices,riftP]){for(const o of l)scene.remove(o.g||o.m||o);l.length=0}}
function reset(){BRW.speed=BRW.iron=BRW.fury=BRW.rev=BRW.rb=0;fireReset();disposeWorld();clearWorld();resetRogue();if(mapDamaged)buildMap(mapId);clearHoles();spawnProps(mapId);landD=leanR=swX=swY=lastYaw=lastPitch=0;Object.assign(P,{rec:0,hp:100,vy:0,yaw:0,pitch:0,onGround:true});adsHeld=adsTog=sprintTog=slideQ=false;slideT=slideCD=adsB=spB=slideB=0;eyeH=EYE;{const st=MAPS[mapId].start;P.pos.set(st?st[0]:0,0,st?st[1]:0);P.yaw=MAPS[mapId].yaw||0;if(mapId==='port')portReset()}P.vel.set(0,0,0);
 score=kills=wave=coins=coinTotal=0;toSpawn=[];reloading=0;heat=0;hurtV=0;waveBreak=2.5;lastHud='';lidT=0;
 document.body.classList.remove('unarmed','shopOn');BAG={};READ.clear();mSpd.t=0;mSpd.k=1;$('bUp').textContent='UP-\nGRADE';inv=['pistol'];lv={pistol:1};ammoOf={pistol:12};resOf={pistol:36};noAmmoT=-9;skCD=[0,0,0,0,0,0,0,0,0,0];skKey=['','','','','','','','','',''];ultT=0;bhCharges=0;killDragon();nearBH=0;healT=rageT=0;prevW=null;if(G)gunCam.remove(G.g);G=null;cur='pistol';equip('pistol');
 msg('Get ready!',`Collect ${PRICE} coins, then open the golden chest · ammo is limited, grab zombie drops`,3);if(TR.on)applyTraining();setClass(TR.on&&TR.cls&&TR.cls!=='random'?TR.cls:rollCls());modeStart()}
function lockOn(){if(TOUCH)return;try{const r=cvs.requestPointerLock();r&&r.catch&&r.catch(()=>{})}catch(e){}}
function play(){initAudio();if(state!=='pause')reset();state='play';document.body.classList.add('playing');lockOn();
 if(TOUCH){try{const r=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();r&&r.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}}}
let CUS=false;const TR={on:false,wave:1,ammo:true,god:false,nocd:true,cls:'random'};
try{const o=JSON.parse(SV.get('duskArenaTR')||'{}');for(const k of['on','wave','ammo','god','nocd','cls'])if(k in o)TR[k]=o[k];if(TR.cls!=='random'&&!['none','tank','assassin','vampire','demon','fighter'].includes(TR.cls))TR.cls='random';TR.wave=clamp(TR.wave|0,1,100)}catch(e){}
const saveTR=()=>{try{SV.set('duskArenaTR',JSON.stringify(TR))}catch(e){}};
let MODE='survival';try{const m=SV.get('duskMode');if(m==='horde'||m==='bossrush'||m==='elem')MODE=m}catch(e){}
const MD=()=>TR.on?'survival':MODE,MLB={survival:'Survival',horde:'Horde',bossrush:'Boss Rush',elem:'Element Boss'};
function updTag(){const t=$('dTag');$('swNote').textContent=!TR.on&&TR.wave>1&&MODE!=='elem'?'Custom start: you get '+(TR.wave-1)*50+' bonus coins. Only the leaderboard is off for this run.':'';t.textContent=TR.on?'Training':(MODE==='survival'?'':MLB[MODE]+' · ')+DF.n;t.style.setProperty('--dc',TR.on?'#5ff0ff':DF.c);$('bPlay').textContent=TR.on?'Start training':'Deploy'}
function setMode(m){TR.on=m==='training';if(!TR.on){MODE=m==='horde'||m==='bossrush'||m==='elem'?m:'survival';try{SV.set('duskMode',MODE)}catch(e){}}document.querySelectorAll('.mc').forEach(b=>b.setAttribute('aria-checked',b.dataset.mode===(TR.on?'training':MODE)));$('menu').classList.toggle('tr',TR.on);$('menu').classList.toggle('em',!TR.on&&MODE==='elem');if(MODE==='elem')setEB(EB);if(typeof selMap!=='undefined'&&(state==='menu'||state==='over'))setMap();saveTR();updTag();loadBest();showBest()}
function setRound(v){TR.wave=clamp(Math.round(v)||1,1,100);$('wRange').value=TR.wave;$('wVal').textContent=TR.wave;saveTR();updTag()}
function applyTraining(){inv=Object.keys(W);lv={};ammoOf={};resOf={};for(const id of inv){lv[id]=1;ammoOf[id]=W[id].mag;resOf[id]=W[id].mx}
 coins=999;wave=TR.wave-1;waveBreak=2;bhCharges=3;equip('ar');
 msg('Training',`Round ${TR.wave} · every weapon & skill unlocked${TR.god?' · god mode':''}`,3)}
function skipWave(){if(!TR.on||state!=='play')return;for(const z of zombies){z.dead=true;scene.remove(z.g);disposeZ(z)}zombies.length=0;toSpawn=[];waveBreak=.6;msg('Wave skipped',`Round ${wave+1} incoming`,1.2);sfx.swap()}
const DIFF={
 easy:Object.assign({n:'Easy',tag:'Fewer, softer zombies. Learn the arena.',c:'#6ee08a',cg:'rgba(110,224,138,.34)'},BALANCE.diff.easy),
 medium:Object.assign({n:'Medium',tag:'The intended experience. Balanced.',c:'#ffd23f',cg:'rgba(255,210,63,.3)'},BALANCE.diff.medium),
 hard:Object.assign({n:'Hard',tag:'Tougher hordes that hit hard and run.',c:'#ff7a2b',cg:'rgba(255,122,43,.34)'},BALANCE.diff.hard),
 extreme:Object.assign({n:'Extreme',tag:'Relentless swarms. Ammo is scarce.',c:'#ff3b3b',cg:'rgba(255,59,59,.38)'},BALANCE.diff.extreme)};
const SKULL='<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2C7 2 3.5 5.6 3.5 10.2c0 2.8 1.4 4.8 3.3 6V20h2.6v-2h1.4v2h2.6v-2h1.4v2h2.6v-3.8c1.9-1.2 3.3-3.2 3.3-6C20.5 5.6 17 2 12 2zM8.5 8a2 2 0 100 4 2 2 0 000-4zm7 0a2 2 0 100 4 2 2 0 000-4z"/></svg>';
try{const d=SV.get('duskArenaDiff');if(DIFF[d])selDiff=d}catch(e){}
DF=DIFF[selDiff];
const bKey=d=>(MODE==='survival'?'':MODE+'_')+(d==='medium'?'arenaSenjaBest':'arenaSenjaBest_'+d);
const loadBest=()=>{try{best=+SV.get(bKey(selDiff))||0}catch(e){best=0}};
const showBest=()=>{const t=TR.on?'Training mode · scores are not saved':best?`Best ${MODE==='survival'?'':MLB[MODE]+' '}score · ${DIFF[selDiff].n}: ${best.toLocaleString('en-US')}`:'';$('best').textContent=t;$('bestS').textContent=t};
const dEl=$('diffs');Object.keys(DIFF).forEach((id,i)=>{const d=DIFF[id],b=document.createElement('button');b.type='button';b.className='dc';b.dataset.d=id;b.setAttribute('role','radio');b.style.setProperty('--c',d.c);b.style.setProperty('--cg',d.cg);
 b.innerHTML='<div class="sk_">'+[0,1,2,3].map(k=>SKULL.replace('<svg','<svg class="'+(k>i?'off':'')+'"')).join('')+'</div><b>'+d.n+'</b><small>'+d.tag+'</small>';dEl.appendChild(b)});
function infoChips(){const d=DF,f=x=>'×'+(+x.toFixed(2)),row=(l,v,good)=>`<span class="${v===1?'':(good?(v>1?'up':'dn'):(v>1?'dn':'up'))}">${l} <b>${f(v)}</b></span>`;
 $('dInfo').innerHTML=row('Zombie health',d.hp,0)+row('Damage taken',d.dmg,0)+row('Zombie speed',d.spd,0)+row('Horde size',d.cnt,0)+row('Coins',d.coin,1)+row('Score',d.sc,1)+row('Ammo drops',d.ammo,1)+row('Medkits',d.heal,1)}
function setDiff(id){selDiff=DIFF[id]?id:'medium';DF=DIFF[selDiff];document.querySelectorAll('.dc').forEach(b=>b.setAttribute('aria-checked',b.dataset.d===selDiff));try{SV.set('duskArenaDiff',selDiff)}catch(e){}
 updTag();infoChips();loadBest();showBest()}
dEl.addEventListener('click',e=>{const b=e.target.closest('.dc');if(b&&(state==='menu'||state==='over'))setDiff(b.dataset.d)});
let setupFrom='title';
const showStep=st=>{$('menu').dataset.step=st};
function toMenu(){document.body.classList.remove('unarmed');hideClsRoll();$('gacha').classList.remove('on');document.body.classList.remove('playing');mouseDown=touchFire=adsHeld=adsTog=sprintTog=false;scopeOn=0;$('scope').style.opacity=0;if(G)G.g.visible=true;joy.id=look.id=null;joy.x=joy.y=0;showBest()}
function endMenu(title,sub,stats,btns,info){$('eTitle').textContent=title;$('eSub').textContent=sub;$('eInfo').innerHTML=info||'';
 const ms=$('mStats');ms.innerHTML='';(stats||[]).forEach(([l,v])=>{const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=v;s.textContent=l;d.append(b,s);ms.appendChild(d)});
 const ac=$('eActs');ac.innerHTML='';for(const[t,cls,fn]of btns){const b=document.createElement('button');b.className='btn '+cls;b.textContent=t;b.addEventListener('click',fn);ac.appendChild(b)}showStep('end');toMenu()}
function goSetup(from){setupFrom=from;showStep('setup')}
function quitToMenu(){state='menu';endWeather(true);flushProg();clearWorld();if(mapDamaged)buildMap(mapId);spawnProps(mapId);goSetup('title');toMenu()}
function powStats(){const c=DF.atkCap,f=DF.dmgFloor;return[[(atkRaw()>c+1e-9?'Attack · capped at ×':'Attack · cap ×')+c,'×'+atkM().toFixed(2)],[(defRaw()<f-1e-9?'Damage taken · at floor ':'Damage taken · floor ')+Math.round(f*100)+'%',Math.round(dmgM()*100)+'%']]}
function ctrlRows(){return TOUCH?[['Left side','drag to walk'],['Right side','drag to look'+(ST.inv?' (inverted)':'')],['FIRE · AIM','shoot · zoom in'],['RELOAD · SWAP','reload · next weapon'],['JUMP · SLIDE · SPRINT','move'],['Round icons','skills'],['Gold button','interact: chests, doors, cars, people'],['II','pause']]:
 [[KN('fwd')+' '+KN('left')+' '+KN('back')+' '+KN('right'),'walk'],['Mouse','look'+(ST.inv?' (inverted)':'')],['Left click','shoot'],['Right click','aim'],[KN('jump'),'jump'],[KN('sprint'),'sprint'],[KN('slide'),'slide'],[KN('reload'),'reload'],[KN('use'),'interact'],['1 to 8 · wheel','pick a weapon'],[KN('prev'),'last weapon'],['F G H …','skills, as shown on the skill bar'],[KN('bag'),PEACE()?'bag':'upgrades'],[KN('pause')+' · Esc','pause'],['M','music on or off']]}
function pauseInfo(){return'<div class="pinfo"><h3>Goal</h3><p>'+hEsc(curGoal())+'</p><details'+(TOUCH?'':' open')+'><summary>Controls</summary><dl>'+ctrlRows().map(([k,v])=>'<dt>'+hEsc(k)+'</dt><dd>'+hEsc(v)+'</dd>').join('')+'</dl></details></div>'}
function pause(){if(state!=='play')return;state='pause';try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}const calm=PEACE()&&!ZN.on,tb=TUT.on?[['Skip tutorial','alt',()=>{tutEnd(true);play()}]]:[];
 endMenu('Paused',calm?`Metro City · ${dnClock()} · the city carries on without you.`:`${TR.on?'Training · ':''}${DF.n} · wave ${wave} · the zombies are waiting.`,calm?[['Coins',coins],['Time',dnClock()]]:[['Score',score],['Coins',coins],['Wave',wave]].concat(powStats()),
  TR.on?[['Back to menu','alt',quitToMenu],['Settings','alt',()=>stOpen('end')],['Skip wave','alt',()=>{play();skipWave()}],...tb,['Resume','',play]]:[['Back to menu','alt',quitToMenu],['Settings','alt',()=>stOpen('end')],...tb,['Resume','',play]],pauseInfo())}
