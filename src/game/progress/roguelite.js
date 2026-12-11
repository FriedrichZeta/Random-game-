/* ---------- roguelite layer: perks, upgrades, damage numbers, special zombies, bosses ---------- */
const pct=v=>Math.round(v*100)+'%',PERKS=[
 {id:'swift',n:'Fleet Foot',d:'+'+pct(BALANCE.perks.swift)+' move speed',max:5,c:'#6fe0ff'},
 {id:'hands',n:'Quick Hands',d:'Reload '+pct(BALANCE.perks.hands)+' faster',max:4,c:'#8fe36b'},
 {id:'rate',n:'Hair Trigger',d:'+'+pct(BALANCE.perks.rate)+' fire rate',max:5,c:'#ffd23f'},
 {id:'power',n:'Heavy Hitter',d:'+'+pct(BALANCE.perks.power)+' damage',max:8,c:'#ff7a4a'},
 {id:'skin',n:'Thick Skin',d:'Take '+pct(BALANCE.perks.skin)+' less damage',max:5,c:'#c0a0ff'},
 {id:'vita',n:'Vitality',d:'+'+BALANCE.perks.vita+' max health and heal '+BALANCE.perks.vita,max:6,c:'#ff6a8a'},
 {id:'leech',n:'Bloodthirst',d:'Kills heal '+pct(BALANCE.perks.leech)+' max health',max:5,c:'#ff2a4a'},
 {id:'luck',n:'Gold Rush',d:'+'+pct(BALANCE.perks.luck)+' coins from drops',max:5,c:'#ffc640'},
 {id:'pierce',n:'Armor Piercing',d:'Bullets pierce one more target',max:3,c:'#9ab8ff',ok:()=>inv.some(id=>!W[id].melee)},
 {id:'wind',n:'Second Wind',d:'Revive once at 50% health',max:1,c:'#7affc0'}];
const UPS=[
 {id:'dmg',n:'Damage',d:'+'+pct(BALANCE.upgrades.dmg.v),max:BALANCE.upgrades.dmg.max,cost:l=>BALANCE.upgrades.dmg.base+BALANCE.upgrades.dmg.step*l},
 {id:'cap',n:'Capacity',d:'+'+pct(BALANCE.upgrades.cap.v)+' ammo',max:BALANCE.upgrades.cap.max,cost:l=>BALANCE.upgrades.cap.base+BALANCE.upgrades.cap.step*l,gun:1},
 {id:'rof',n:'Fire rate',d:'+'+pct(BALANCE.upgrades.rof.v),max:BALANCE.upgrades.rof.max,cost:l=>BALANCE.upgrades.rof.base+BALANCE.upgrades.rof.step*l}];
const UP={},WBASE={};
for(const id in W)WBASE[id]={mag:W[id].mag,mx:W[id].mx,rate:W[id].rate,zoom:W[id].zoom,kick:W[id].kick};
let perkCh=[],perkT=0,bossZ=null,bossN=0;const boomQ=[],bRings=[];
const upDmg=id=>1+BALANCE.upgrades.dmg.v*((UP[id]&&UP[id].dmg)||0);
function applyUp(id){const u=UP[id]||{},b=WBASE[id],w=W[id],at=ATT[id]||{};w.rate=b.rate/(1+BALANCE.upgrades.rof.v*(u.rof||0));w.zoom=b.zoom!=null?b.zoom*(at.scp?1.6:1):(at.scp?2.2:b.zoom);w.kick=b.kick*(at.sil?.8:1);if(b.mag!=null&&!w.melee){const om=w.mx;w.mag=Math.round(b.mag*(1+BALANCE.upgrades.cap.v*(u.cap||0))*(at.ext?1.5:1));w.mx=Math.round(b.mx*(1+BALANCE.upgrades.cap.v*(u.cap||0)));if(w.mx>om)resOf[id]=(resOf[id]||0)+(w.mx-om)}}
function freezeInput(){mouseDown=touchFire=adsHeld=adsTog=sprintTog=false;scopeOn=0;$('scope').style.opacity=0;joy.id=look.id=null;joy.x=joy.y=0;$('joy').style.display='none';try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}}
function offerPerk(){const av=PERKS.filter(p=>(PRK[p.id]||0)<p.max&&(!p.ok||p.ok()));if(!av.length){perkQ=0;return}
 for(let i=av.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[av[i],av[j]]=[av[j],av[i]]}
 perkCh=av.slice(0,3);hideClsRoll();state='perk';freezeInput();clearTimeout(msg.t);$('msg').innerHTML='';
 $('pSub').textContent=perkQ>1?`${perkQ} perks to claim · pick one`:'Pick one — it lasts the whole run';
 $('pCards').innerHTML=perkCh.map((p,i)=>`<button class="pkc" type="button" data-i="${i}" style="--c:${p.c}"><kbd>${i+1}</kbd><b>${p.n}</b><span>${p.d}</span><em>${PRK[p.id]?`Level ${PRK[p.id]} → ${PRK[p.id]+1}`:'New perk'}</em></button>`).join('');
 $('perk').classList.add('on');$('pCards').firstChild.focus();sfx.wave()}
function pickPerk(i){const p=perkCh[i];if(!p||state!=='perk')return;PRK[p.id]=(PRK[p.id]||0)+1;if(!TR.on){STAT.perks++;progDirty=true}if(p.id==='vita'){recalcMhp();P.hp=Math.min(P.mhp,P.hp+BALANCE.perks.vita)}
 perkQ=Math.max(0,perkQ-1);perkT=.6;$('perk').classList.remove('on');state='play';lockOn();msg(p.n,p.d,1.8);sfx.coin()}
$('pCards').addEventListener('click',e=>{const b=e.target.closest('.pkc');if(b)pickPerk(+b.dataset.i)});
function renderUpg(){$('uCoins').textContent=coins;const pk=PERKS.filter(p=>PRK[p.id]).map(p=>`${p.n}${p.max>1?' ×'+PRK[p.id]:''}`).join(' · ');$('uPerks').textContent=pk?'Perks: '+pk:'No perks yet — you earn one every 2 waves and after each boss';
 $('uList').innerHTML=drnRow()+inv.map((id,i)=>{const w=W[id],u=UP[id]||{};return `<div class="ur${id===cur?' cur':''}"><div class="ui" style="font:700 22px 'Russo One',sans-serif;color:${RAR[w.r].c};text-align:center">${i+1}</div><div class="un"><b style="color:${RAR[w.r].c}">${w.n}${lv[id]>1?' · Lv '+lv[id]:''}</b><small>${w.melee?'Melee':'Mag '+w.mag+' · Reserve '+w.mx}</small></div><div class="ub">${UPS.filter(x=>!(x.gun&&w.melee)).map(x=>{const l=u[x.id]||0,mx=l>=x.max,c=x.cost(l);return `<button class="upb" type="button" data-w="${id}" data-u="${x.id}" ${mx||coins<c?'disabled':''}><span>${x.n} ${x.d}</span><i>${'■'.repeat(l)}${'□'.repeat(x.max-l)}</i><em>${mx?'MAX':c+' coins'}</em></button>`}).join('')}${attBtns(id)}</div></div>`}).join('')}
function openUpg(){if(state!=='play')return;if(PEACE()){bagOpen();return}hideClsRoll();state='upg';freezeInput();renderUpg();$('upg').classList.add('on');$('uOk').focus()}
function closeUpg(){if(state!=='upg')return;akStop();if(SHP.v==='cs_roul')csRefund();$('upg').classList.remove('on');$('shop').classList.remove('on');document.body.classList.remove('shopOn');state='play';lockOn()}
$('uOk').addEventListener('click',closeUpg);
$('uList').addEventListener('click',e=>{const b=e.target.closest('.upb');if(!b||b.disabled)return;if(b.dataset.a){attBuy(b.dataset.g,b.dataset.a);return}if(b.dataset.d){drnBuy(b.dataset.d);return}const id=b.dataset.w,k=b.dataset.u,x=UPS.find(q=>q.id===k),u=UP[id]||(UP[id]={}),l=u[k]||0,c=x.cost(l);if(l>=x.max||coins<c)return;coins-=c;u[k]=l+1;if(l+1>=x.max)RUN.maxUp=true;applyUp(id);sfx.coin();renderUpg()});
addEventListener('keydown',e=>{
 if(state==='perk'){const m=/^Digit([1-3])$/.exec(e.code);if(m){pickPerk(m[1]-1);e.preventDefault()}e.stopImmediatePropagation();return}
 if(state==='upg'){if(e.code===KB.bag||e.code==='Escape')closeUpg();else if($('shop').classList.contains('on')&&SHP.v==='read'&&(e.code==='ArrowRight'||e.code==='ArrowLeft'))shopAct(e.code==='ArrowRight'?'next':'prev');e.stopImmediatePropagation();return}
 if(state==='play'&&e.code===KB.bag&&!e.repeat){openUpg();e.stopImmediatePropagation()}},true);
/* damage numbers */
const dnPool=[];let dnLast=null;const _dp=new V3();
function dnum(z,dmg,head){if(allyKill||dmg<1)return;const now=T;
 if(dnLast&&dnLast.act&&dnLast.z===z&&now-dnLast.t0<.22){dnLast.v+=dmg;dnLast.h=dnLast.h||head;dnLast.el.textContent=Math.round(dnLast.v);dnLast.el.className='dn'+(dnLast.h?' h':'');return}
 let e=dnPool.find(q=>!q.act);if(!e){if(dnPool.length<28){const el=document.createElement('b');el.className='dn';$('dnl').appendChild(el);e={el,act:false};dnPool.push(e)}else e=dnPool.reduce((a,b)=>a.t>b.t?a:b)}
 e.act=true;e.z=z;e.v=dmg;e.h=!!head;e.t=0;e.t0=now;e.x=z.p.x+rand(-.35,.35);e.y=z.p.y+z.s*(head?2:1.6);e.zz=z.p.z+rand(-.35,.35);e.el.textContent=Math.round(dmg);e.el.className='dn'+(head?' h':'');e.el.style.display='block';dnLast=e}
function updDn(dt){for(const e of dnPool){if(!e.act)continue;e.t+=dt;if(e.t>.8){e.act=false;e.el.style.display='none';continue}
 _dp.set(e.x,e.y,e.zz).project(camera);if(_dp.z>1){e.el.style.opacity=0;continue}
 e.el.style.opacity=1-e.t*e.t*1.4;e.el.style.transform=`translate(${((_dp.x*.5+.5)*innerWidth).toFixed(1)}px,${((-_dp.y*.5+.5)*innerHeight-e.t*60).toFixed(1)}px) translate(-50%,-50%) scale(${(e.h?1.25:1)*(1+Math.max(0,.15-e.t)*3)})`}}
/* enemy projectiles */
const orbMat={};
function fireOrb(from,dmg,col,spd,sp,yo=0,sc=1){const m=orbMat[col]||(orbMat[col]=new THREE.MeshBasicMaterial({color:col})),o=new THREE.Mesh(acidGeo,m);o.position.copy(from);o.scale.setScalar(sc);
 const d=new V3().copy(camera.position).sub(from);d.y-=.2;d.normalize();d.x+=rand(-1,1)*sp*.08;d.y+=rand(-1,1)*sp*.08;d.z+=rand(-1,1)*sp*.08;d.normalize();
 if(yo){const c=Math.cos(yo),s2=Math.sin(yo),x=d.x*c-d.z*s2;d.z=d.x*s2+d.z*c;d.x=x}
 o.userData={v:d.multiplyScalar(spd),l:4,d:dmg,c:col,r:(spd>20?.75:.6)*Math.max(1,sc*.8)};scene.add(o);orbs.push(o)}
/* special zombie behaviours */
function bloatBoom(z){const pos=new V3(z.p.x,z.p.y+.9,z.p.z),R=4.5;glow(pos,R*3,.5,0xd8f040);burst(pos,0xd8f040,28,9,.8);burst(pos,0x6a8a1a,16,6,1);burst(pos,0xff7a2f,10,8,.5);sfx.boom();shake=Math.max(shake,.5);
 const d=Math.hypot(P.pos.x-pos.x,P.pos.z-pos.z);if(d<R&&Math.abs(P.pos.y-z.p.y)<3)damage(z.dmg*(1.2-d/R*.7),pos);
 for(const q of zombies.slice()){if(q===z||q.dead)continue;const e=Math.hypot(q.p.x-pos.x,q.p.z-pos.z);if(e<R)hurtZ(q,70*(1-e/R*.5),null,false)}}
function rmRing(b){if(b.ring){scene.remove(b.ring);b.ring.material.dispose();b.ring.geometry.dispose();const i=bRings.findIndex(r=>r.m===b.ring);if(i>=0)bRings.splice(i,1);b.ring=null}}
const BN=['Bloated Brute','The Warden','Colossus','Abomination','Titan'];
function spawnBoss(){if(MD()==='elem')return spawnElemBoss();$('bsFill').style.background='';const z=spawnZombie('boss');if(!z)return;z.hp*=(1+.4*bossN)*(MD()==='bossrush'?Math.min(1,.4+.15*wave):1);z.hp0=z.hp;z.name=BN[bossN%5]+(bossN>=5?' II':'');bossN++;bossZ=z;z.b={sl:0,cs:3.5,cv:2.5,ph:0,ring:null};$('bsName').textContent=z.name;$('bossBar').classList.add('on');sfx.roar&&sfx.roar()}
function summon(z,n){for(let i=0;i<n;i++){const a=i/n*6.28,m=spawnZombie(pick(['walker','runner','walker','leaper']),z.p.x+Math.cos(a)*3.5,z.p.z+Math.sin(a)*3.5);if(m)m.hp0=m.hp}burst(new V3(z.p.x,1,z.p.z),0xff3a1a,24,8,.8);sfx.roar&&sfx.roar();msg(z.name,'calls for reinforcements',1.6)}
/* boss: every big attack is announced at least 0.8 s ahead (glow, sound, ground marks); phase two at half health adds a charge */
function bTel(z,k,dur,col){const b=z.b;b.tk=k;b.tt=b.td=dur;if(!b.tg){b.tg=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));b.tg.position.set(0,.2,.45);z.headP.add(b.tg)}
 b.tg.material.color.setHex(col);b.tg.visible=true;b.tg.scale.setScalar(.3);sfx.warn(dur);if(k==='charge'){if(!b.ln){b.ln=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xff2a10,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));b.ln.rotation.order='YXZ';bRings.push({m:b.ln,z})}scene.add(b.ln)}}
function bLnOff(b){if(b.ln)scene.remove(b.ln)}
function bossEnrage(z){const b=z.b;b.cc=2.5;z.spd*=1.18;z.body.traverse(o=>{if(o.isSprite&&o!==b.tg){o.scale.multiplyScalar(1.45);o.material.opacity=.95}});shake=Math.max(shake,.6);msg(z.name,'Phase two · it charges now, watch the red line',2.4)}
function bossAI(z,dt,dist,tx,tz){const b=z.b,q=z.hp/z.hp0;if(z.el)elemAI(z,dt,dist,tx,tz);
 if(q<.5&&b.ph<1){b.ph=1;summon(z,4);bossEnrage(z)}if(q<.2&&b.ph<2){b.ph=2;summon(z,5)}
 b.cv-=dt;b.cs-=dt;if(b.ph>0)b.cc-=dt;
 if(b.tt>0){b.tt-=dt;z.lw=.1;z.swing=Math.max(z.swing,.25);const k=1-b.tt/b.td;b.tg.scale.setScalar(.4+2.6*k);b.tg.material.opacity=.55+.45*Math.sin(T*(14+20*k));
  if(b.tk==='charge'){if(b.tt>.3){b.cx=tx;b.cz=tz}const L=Math.min(26,dist+4);b.ln.position.set(z.p.x+b.cx*L/2,z.p.y+.08,z.p.z+b.cz*L/2);b.ln.rotation.set(-Math.PI/2,Math.atan2(b.cx,b.cz),0);b.ln.scale.set(2.6,L,1);b.ln.material.opacity=.15+.45*k}
  if(b.tt<=0){b.tg.visible=false;z.lw=0;
   if(b.tk==='volley'||b.tk==='fvol'){z.head.getWorldPosition(tv);const n=b.tk==='fvol'?4:b.ph>0?3:2;for(let i=-n;i<=n;i++)fireOrb(tv,z.dmg*(b.tk==='fvol'?.35:.45),z.el?EBD[z.el].orb:0xff5a2a,b.tk==='fvol'?13:15,.3,i*(b.tk==='fvol'?.2:.13),b.tk==='fvol'?1.8:2);s3(tv,()=>sfx.orb(.9),{ref:8,dur:.5});z.swing=.4}
   else if(b.tk==='charge'){b.ch=.8;b.hit=false;sfx.roar&&sfx.roar()}}
  return}
 if(b.ch>0){b.ch-=dt;z.kb=.15;z.v.x=b.cx*19;z.v.z=b.cz*19;z.swing=.3;b.ln.material.opacity=Math.max(0,b.ln.material.opacity-dt*1.5);
  if(!b.hit&&Math.hypot(P.pos.x-z.p.x,P.pos.z-z.p.z)<1.2+z.r&&P.pos.y<z.p.y+2){b.hit=true;damage(z.dmg*1.1,z.p);P.vel.x+=b.cx*16;P.vel.z+=b.cz*16;P.vel.y=Math.max(P.vel.y,4);shake=Math.max(shake,.7)}
  if(b.ch<=0){bLnOff(b);b.cc=rand(7,9.5);z.v.x*=.2;z.v.z*=.2}return}
 if(b.sl>0){b.sl-=dt;z.swing=Math.max(z.swing,.2);const k=1-b.sl/.9;b.ring.position.set(z.p.x,z.p.y+.06,z.p.z);b.ring.scale.setScalar(.4+7.1*k);b.ring.material.opacity=.25+.5*k;
  if(b.sl<=0){const R=7.5;rmRing(b);burst(new V3(z.p.x,.3,z.p.z),0x8a7a6a,30,10,.7);glow(new V3(z.p.x,.5,z.p.z),R*2.5,.5,0xff5a2a);sfx.boom();shake=Math.max(shake,.9);
   if(dist<R&&P.pos.y<z.p.y+1.3){damage(z.dmg*1.25,z.p);P.vel.x+=tx*14;P.vel.z+=tz*14;P.vel.y=Math.max(P.vel.y,5)}b.cs=rand(5,7)}}
 else if(b.cs<=0&&dist<9.5){b.sl=.9;const rm=new THREE.Mesh(new THREE.RingGeometry(.9,1,48),new THREE.MeshBasicMaterial({color:0xff2a10,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));rm.rotation.x=-Math.PI/2;rm.scale.setScalar(.4);scene.add(rm);b.ring=rm;bRings.push({m:rm,z});sfx.roar&&sfx.roar();sfx.warn(.9)}
 else if(b.ph>0&&b.cc<=0&&dist>8&&dist<26&&gLine(z.p.x,z.p.z,P.pos.x,P.pos.z)){b.cx=tx;b.cz=tz;bTel(z,'charge',1,0xff3010)}
 else if(b.cv<=0&&dist>6&&dist<32){z.head.getWorldPosition(tv);if(los(tv,camera.position)){bTel(z,'volley',.9,z.el?EBD[z.el].orb:0xff7a2a);b.cv=rand(4.5,6.5)-b.ph*.8}else b.cv=.6}}
function bossDown(z){hitStop=Math.max(hitStop,.06);const p=z.p.clone();p.y+=1.2;dropCoins(p,260+wave*18);P.hp=Math.min(P.mhp,P.hp+P.mhp*.5);addAmmo(.5);if(!z.el)perkQ++;bossZ=null;$('bossBar').classList.remove('on');burst(p,0xff7a2f,40,12,1.2);glow(p,18,.8,0xffd060);shake=Math.max(shake,.8);sfx.fanfare(5);msg('BOSS DOWN','+health · +ammo'+(z.el?'':' · +perk'),3);if(z.el)elemWin(z)}
/* roles: the gunner holds cover and peeks out to shoot, the medic stays behind the pack, the bloater walks inside the horde */
function packOf(z,R){let n=0,x=0,zz=0;for(const q of zombies){if(q===z||q.rise>0||q.t.boss||q.t.ranged||q.t.heal)continue;const d=Math.abs(q.p.x-z.p.x)+Math.abs(q.p.z-z.p.z);if(d>R)continue;n++;x+=q.p.x;zz+=q.p.z}return n<2?null:{x:x/n,z:zz/n,n}}
function findCover(z){let best=null,bs=-1e9;for(let i=0;i<18;i++){const a=Math.random()*6.283,r=rand(1.5,10),x=z.p.x+Math.cos(a)*r,zz=z.p.z+Math.sin(a)*r,c=gi(x,zz);if(c<0||grid[c])continue;
 const pd=Math.hypot(x-P.pos.x,zz-P.pos.z);if(pd<9||pd>26)continue;const ux=(P.pos.x-x)/pd,uz=(P.pos.z-zz)/pd,cc=gi(x+ux*1.4,zz+uz*1.4);if(cc<0||!grid[cc])continue;
 if(gLine(P.pos.x,P.pos.z,x,zz)||!gLine(z.p.x,z.p.z,x,zz))continue;const sc=-Math.abs(pd-16)-r*.6;if(sc>bs){bs=sc;best={x,z:zz}}}return best}
function zRole(z,dt,dist,tx,tz){z.hold=false;
 if(z.type==='gunner'){z.cvT=(z.cvT||rand(0,1))-dt;if(z.cvT<=0){z.cvT=rand(3,4.5);const c=z.cv,pd=c?Math.hypot(c.x-P.pos.x,c.z-P.pos.z):0;if(!c||pd<8||pd>28||gLine(P.pos.x,P.pos.z,c.x,c.z))z.cv=findCover(z)}
  const c=z.cv;if(!c)return null;if(z.pk>0){z.pk-=dt;_zr.x=-tz*z.strafe;_zr.z=tx*z.strafe;return _zr}
  const gx=c.x-z.p.x,gz=c.z-z.p.z,gd=Math.hypot(gx,gz);if(gd<.6){z.hold=true;_zr.x=tx*.01;_zr.z=tz*.01;return _zr}_zr.x=gx/gd;_zr.z=gz/gd;return _zr}
 if(z.t.heal){z.mt=(z.mt||0)-dt;if(z.mt<=0){z.mt=1;const k=packOf(z,16);z.mg=null;if(k){const ax=k.x-P.pos.x,az=k.z-P.pos.z,al=Math.hypot(ax,az)||1,bk=Math.max(4,13-al),x=k.x+ax/al*bk,zz=k.z+az/al*bk,c=gi(x,zz);if(c>=0&&!grid[c]&&gLine(z.p.x,z.p.z,x,zz))z.mg={x,z:zz}}}
  if(dist<11){_zr.x=-tx-tz*z.strafe*.5;_zr.z=-tz+tx*z.strafe*.5;return _zr}const g=z.mg;if(!g)return null;const gx=g.x-z.p.x,gz=g.z-z.p.z,gd=Math.hypot(gx,gz);
  if(gd<1.5){_zr.x=-tz*z.strafe*.35;_zr.z=tx*z.strafe*.35}else{_zr.x=gx/gd;_zr.z=gz/gd}return _zr}
 if(z.t.boom){z.mt=(z.mt||0)-dt;if(z.mt<=0){z.mt=.8;const k=packOf(z,12);z.mg=k&&Math.hypot(k.x-P.pos.x,k.z-P.pos.z)<dist+2&&gLine(z.p.x,z.p.z,k.x,k.z)?k:null}
  const g=z.mg;if(!g||dist<7)return null;const gx=g.x-z.p.x,gz=g.z-z.p.z,gd=Math.hypot(gx,gz)||1,f=gd>2.5?.7:.25,fx0=z.fx==null?tx:z.fx,fz0=z.fz==null?tz:z.fz;_zr.x=gx/gd*f+fx0*(1-f);_zr.z=gz/gd*f+fz0*(1-f);return _zr}
 return null}
function zSpecial(z,dt,dist,tx,tz){
 if(z.t.boss&&z.b)bossAI(z,dt,dist,tx,tz);
 if(z.t.leap){z.leaping=Math.max(0,(z.leaping||0)-dt);z.lcd=(z.lcd==null?rand(1,2.5):z.lcd)-dt;
  if(z.lw>0){z.lw-=dt;const k=Math.min(1,1-z.lw/.6);z.body.position.y=-.24*k;z.spine.rotation.x=.3+.55*k;z.aL.s.rotation.x=z.aR.s.rotation.x=.5*k-.4;z.flash=Math.max(z.flash,.25+.25*Math.sin(T*30));
   if(z.lw<=0){const f=clamp(dist/9,.45,1);z.v.x=tx*15*f;z.v.z=tz*15*f;z.vy=8.5;z.leaping=.9;z.on=false;s3(z.p,()=>sfx.scream(.35,z.s),{ref:5,roll:.6,dy:1.4})}}
  else if(z.lcd<=0&&z.on&&dist>4.5&&dist<13&&!(z.rise>0)){if(AI.classic){z.v.x=tx*15;z.v.z=tz*15;z.vy=8.5;z.leaping=.9;z.on=false;z.lcd=rand(3.2,5);s3(z.p,()=>sfx.scream(.35,z.s),{ref:5,roll:.6,dy:1.4})}else{z.lw=.6;z.lcd=rand(3.8,5.6);s3(z.p,()=>sfx.leapW(clamp(1-dist/28,.2,1)),{roll:0,dy:1.2})}}}
 if(z.t.boom&&!z.fz&&dist<z.r+1.4&&Math.abs(z.p.y-P.pos.y)<1.6){z.fz=true;boomQ.push(z)}
 if(z.t.heal){z.hcd=(z.hcd==null?rand(1,3):z.hcd)-dt;if(z.hcd<=0){z.hcd=3.2;let any=false;for(const q of zombies){if(q===z||q.dead||!q.hp0||q.hp>=q.hp0)continue;if(Math.hypot(q.p.x-z.p.x,q.p.z-z.p.z)<9){q.hp=Math.min(q.hp0,q.hp+q.hp0*.18);burst(new V3(q.p.x,q.p.y+q.s,q.p.z),0x7affc0,6,3,.5);any=true}}if(any){glow(new V3(z.p.x,z.p.y+1.3,z.p.z),6,.4,0x7affc0);z.swing=.35}}}}
function updRogue(dt){updDn(dt);invT=Math.max(0,invT-dt);
 for(const q of boomQ.splice(0))if(!q.dead)hurtZ(q,1e9,null,false);
 for(let i=bRings.length-1;i>=0;i--){const r=bRings[i];if(r.z.dead||!zombies.includes(r.z)){scene.remove(r.m);r.m.material.dispose();r.m.geometry.dispose();if(r.z.b)r.z.b.ring=null;bRings.splice(i,1)}}
 const bz=bossZ;if(bz&&(bz.dead||!zombies.includes(bz))){bossZ=null;$('bossBar').classList.remove('on')}else if(bz){const f=Math.max(0,bz.hp/bz.hp0);if(f!==bz.lf){bz.lf=f;$('bsFill').style.width=f*100+'%';$('bsHp').textContent=Math.ceil(bz.hp)}}
 if(perkQ>0&&state==='play'&&(MD()==='horde'||(!zombies.length&&!toSpawn.length))&&!inVoid&&ultT<=0&&!TR.on){perkT-=dt;if(perkT<=0)offerPerk()}}
function resetRogue(){drnClear();for(const k in ATT){delete ATT[k];delete gunCache[k]}endWeather(true);auraHide();PRK={};for(const k in UP)delete UP[k];for(const id in WBASE){const w=W[id],b=WBASE[id];w.rate=b.rate;w.zoom=b.zoom;w.kick=b.kick;if(b.mag!=null){w.mag=b.mag;w.mx=b.mx}}
 DIR.reset();perkQ=0;windUsed=false;invT=0;bossZ=null;bossN=0;perkT=0;boomQ.length=0;for(const r of bRings.splice(0)){scene.remove(r.m);r.m.material.dispose();r.m.geometry.dispose()}
 for(const e of dnPool){e.act=false;e.el.style.display='none'}dnLast=null;$('bossBar').classList.remove('on');$('perk').classList.remove('on');$('upg').classList.remove('on')}

