/* ---------- element boss mode ---------- */
var EBX={slow:0,win:0,t0:0,id:'fire',reward:''};
let EB='fire';try{const v=SV.get('duskEB');if(ELK.includes(v))EB=v}catch(e){}
const EBD={
 fire:{n:'Inferno Colossus',c:0xff6a2b,css:'#ff6a2b',tint:0xff8060,em:0x501000,spd:1,hp:1,orb:0xff5a2a},
 wind:{n:'Tempest Wraith',c:0x7ff0d0,css:'#7ff0d0',tint:0x90ffe0,em:0x0a3a30,spd:1.35,hp:.85,orb:0x7ff0d0},
 earth:{n:'Stone Titan',c:0xb0864a,css:'#b0864a',tint:0xc0a070,em:0x2a1a08,spd:.8,hp:1.45,orb:0xb0864a},
 water:{n:'Tide Leviathan',c:0x4aa8ff,css:'#4aa8ff',tint:0x70b0ff,em:0x0a2050,spd:1,hp:1.1,orb:0x4aa8ff}};
const HZ=[],hzRingG=new THREE.RingGeometry(.88,1,48),EBLUE=new THREE.Color(0x4aa8ff);
function setEB(id){if(!EBD[id])id='fire';EB=id;try{SV.set('duskEB',id)}catch(e){}
 document.querySelectorAll('.ebb').forEach(b=>b.setAttribute('aria-checked',b.dataset.el===id));
 const L=eleLv(id);$('ebNote').textContent=EBD[id].n+' · '+(L?ELE[id].n+' owned (Lv '+L+') · victory gives +500 credits':'beat it to unlock the '+ELE[id].n+' element')+' · Arena: Colosseum'}
function hzAdd(o){o.t=0;o.fired=false;o.tk=0;o.fq=0;const col=EBD[o.el].c;o.p.y=Math.max(groundAt(o.p.x,o.p.z,.3,o.p.y+1),0);
 o.m=new THREE.Mesh(hzRingG,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));
 o.d=new THREE.Mesh(decalG,new THREE.MeshBasicMaterial({map:flashT,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.2}));
 for(const m of[o.m,o.d]){m.rotation.x=-Math.PI/2;m.position.set(o.p.x,o.p.y+.12,o.p.z)}o.m.scale.setScalar(o.R);o.d.scale.setScalar(o.R*2);scene.add(o.m,o.d);HZ.push(o);if(HZ.length>40)hzKill(0)}
function hzKill(i){const h=HZ[i];scene.remove(h.m,h.d);h.m.material.dispose();h.d.material.dispose();HZ.splice(i,1)}
function hzReset(){while(HZ.length)hzKill(HZ.length-1);EBX.slow=0;EBX.win=0}
function ebReset(){EBX.armed=0;EBX.sp=0;EBX.dead=0}
function hzBurst(h){const el=h.el,c=_c2.set(h.p.x,h.p.y+.4,h.p.z),dx=P.pos.x-h.p.x,dz=P.pos.z-h.p.z,d=Math.hypot(dx,dz)||.01,q=h.kind==='quake',inR=d<h.R&&P.pos.y<h.p.y+(q?1:2.4);
 if(inR){damage(h.dmg,h.p);const ux=dx/d,uz=dz/d;if(el==='wind'){P.vel.x+=ux*16;P.vel.z+=uz*16;P.vel.y=Math.max(P.vel.y,6)}else if(el==='earth'){P.vel.x+=ux*8;P.vel.z+=uz*8;P.vel.y=Math.max(P.vel.y,q?9:7)}else if(el==='water'){P.vel.x+=ux*6;P.vel.z+=uz*6;P.vel.y=Math.max(P.vel.y,10)}else{P.vel.x+=ux*6;P.vel.z+=uz*6;P.vel.y=Math.max(P.vel.y,4)}}
 if(el==='fire'){flames(c,22,h.R*1.6,6,.8,1.2,2.8);embers(c,14,10,1);glow(c,h.R*3,.4,0xff7a2a);sfx.fireHit()}
 else if(el==='wind'){for(let i=0;i<(TOUCH?14:30);i++){const a=rand(0,6.28),s=rand(6,16);fx(c.x,c.y,c.z,Math.cos(a)*s,rand(1,9),Math.sin(a)*s,rand(.5,.9),rand(.6,1.2),.2,3)}ffRing(h.p,h.R*1.4,0x9ff0e0);sfx.gust()}
 else if(el==='earth'){burst(c,0x8a6a40,q?60:34,12,.9);burst(c,0x5a4a34,14,9,1);glow(c,h.R*2.5,.35,0xd0a060);sfx.boom();if(q)ffRing(h.p,h.R,0xd0a060)}
 else{burst(c,0x4aa8ff,30,11,.8);for(let i=0;i<(TOUCH?10:20);i++){const a=rand(0,6.28),s=rand(2,6),f=fx(c.x+Math.cos(a)*rand(0,h.R*.6),c.y,c.z+Math.sin(a)*rand(0,h.R*.6),Math.cos(a)*s,rand(6,12),Math.sin(a)*s,rand(.6,1),rand(.5,1),.2,3);f.col=EBLUE}ffRing(h.p,h.R*1.4,0x4aa8ff);glow(c,h.R*2.5,.35,0x7ac0ff);sfx.fireHit(.6)}
 shake=Math.max(shake,q?1.3:.45);if(h.pool>0){h.kind='pool';h.life=h.pool;h.m.material.opacity=.45}else h.dead=true}
function hzTick(dt){EBX.slow=Math.max(0,EBX.slow-dt);
 for(let i=HZ.length-1;i>=0;i--){const h=HZ[i];h.t+=dt;
  if(!h.fired){h.d.material.opacity=.12+.28*Math.min(1,h.t/h.w);h.m.material.opacity=.45+.35*Math.sin(h.t*18);if(h.t>=h.w){h.fired=true;hzBurst(h);if(h.dead)hzKill(i);else h.d.material.opacity=.14}continue}
  h.life-=dt;if(h.life<=0){hzKill(i);continue}h.m.material.opacity=Math.min(.5,h.life*.5);
  const dx=P.pos.x-h.p.x,dz=P.pos.z-h.p.z,d=Math.hypot(dx,dz)||.01,inR=d<h.R&&P.pos.y<h.p.y+2.2;
  if(inR){if(h.el==='water')EBX.slow=.3;if(h.el==='wind'){const f=(.4+d/h.R*.6)*18*dt;P.vel.x-=dx/d*f;P.vel.z-=dz/d*f}h.tk-=dt;if(h.tk<=0){h.tk=.5;damage(h.dps*.5,h.p)}}
  h.fq-=dt;let n=0;while(h.fq<=0&&n++<4){h.fq+=TOUCH?.1:.045;const a=rand(0,6.28),r=Math.sqrt(Math.random())*h.R,x=h.p.x+Math.cos(a)*r,z=h.p.z+Math.sin(a)*r;
   if(h.el==='fire')fx(x,h.p.y+.15,z,rand(-.2,.2),rand(1.5,3.2),rand(-.2,.2),rand(.4,.7),rand(.5,.9),.15,0);
   else if(h.el==='wind')fx(h.p.x+Math.cos(a)*r,h.p.y+rand(0,7),h.p.z+Math.sin(a)*r,-Math.sin(a)*10,2,Math.cos(a)*10,.5,.6,.2,3);
   else{const f=fx(x,h.p.y+.2,z,0,rand(1,3),0,.7,.5,.15,3);f.col=EBLUE}}}}
function elemAI(z,dt,dist,tx,tz){const b=z.b,el=z.el,ph=b.ph,e=EBD[el];b.ha-=dt;b.hb-=dt;b.af-=dt;
 if(b.af<=0){b.af=TOUCH?.1:.05;const x=z.p.x+rand(-.9,.9),y=z.p.y+rand(.4,4.6),zz=z.p.z+rand(-.9,.9);
  if(el==='fire')fx(x,y,zz,0,rand(1,3),0,.5,1.2,.2,0);else if(el==='wind'){const a=T*4+rand(0,6.28);fx(z.p.x+Math.cos(a)*1.7,y,z.p.z+Math.sin(a)*1.7,-Math.sin(a)*8,.5,Math.cos(a)*8,.4,.5,.1,3)}
  else if(el==='earth'){if(Math.random()<.3)burst(_c2.set(x,y,zz),0x7a6a4a,1,2.5,.6)}else{const f=fx(x,y,zz,0,-3,0,.6,.4,.1,3);f.col=EBLUE}}
 if(el==='water')z.hp=Math.min(z.hp0,z.hp+z.hp0*.002*dt);
 if(b.dw>0){b.dw-=dt;z.swing=Math.max(z.swing,.3);if(b.dw<=0)b.dd=.55}if(b.dd>0){b.dd-=dt;z.kb=.2;z.v.x=tx*30;z.v.z=tz*30}
 if(b.ha<=0){b.ha=rand(6,8)-ph*.9;z.swing=.5;sfx.roar&&sfx.roar();const px=P.pos.x,pz=P.pos.z,mk=(x,zz,o)=>{let qx=clamp(x,-A+3,A-3),qz=clamp(zz,-A+3,A-3);const d=Math.hypot(qx,qz);if(d>33){qx*=33/d;qz*=33/d}hzAdd(Object.assign({p:new V3(qx,0,qz),el,kind:'burst'},o))};
  if(el==='fire'){const n=4+ph;for(let i=0;i<n;i++)mk(i?px+rand(-12,12):px,i?pz+rand(-12,12):pz,{R:3.8,w:1.1+i*.12,dmg:z.dmg*.9,pool:3.5,dps:z.dmg*.12})}
  else if(el==='wind'){for(let i=0;i<1+(ph>0?1:0);i++)mk(px+rand(-6,6),pz+rand(-6,6),{R:7,w:.9+i*.3,dmg:z.dmg*.5,pool:5.5,dps:z.dmg*.14})}
  else if(el==='earth'){const n=6+ph*2;for(let i=0;i<n;i++)mk(i?px+rand(-11,11):px,i?pz+rand(-11,11):pz,{R:3.1,w:1+i*.08,dmg:z.dmg*.85})}
  else{const n=4+ph;for(let i=0;i<n;i++)mk(i?px+rand(-10,10):px,i?pz+rand(-10,10):pz,{R:3.5,w:1+i*.1,dmg:z.dmg*.75})}}
 if(b.hb<=0){b.hb=rand(9,12)-ph*1.2;sfx.roar&&sfx.roar();
  if(el==='fire'){if(!(b.tt>0||b.ch>0))bTel(z,'fvol',.9,e.orb);else b.hb=1}
  else if(el==='wind'){b.dw=.9;z.swing=.8;sfx.warn(.9);msg(z.name,'Gale dash!',1)}
  else if(el==='earth'){hzAdd({p:z.p.clone(),el,kind:'quake',R:16,w:1.2,dmg:z.dmg*1.3});msg(z.name,'Quake · jump!',1.2)}
  else hzAdd({p:P.pos.clone(),el,kind:'burst',R:8,w:.9,dmg:z.dmg*.5,pool:7,dps:z.dmg*.1})}}
function spawnElemBoss(){const e=EBD[EB],z=spawnZombie('boss');if(!z)return;z.el=EB;z.hp=z.hp0=z.hp*7*e.hp;z.dmg*=1.25;z.spd*=e.spd;z.name=e.n;bossZ=z;bossN++;EBX.sp=1;EBX.gone=0;
 z.b={sl:0,cs:3.5,cv:2.5,ph:0,ring:null,ha:5,hb:9,af:0,dw:0,dd:0};for(const m of z.mats){if(m.color){m.color.setHex(e.tint);if(m.emissive)m.emissive.setHex(e.em)}}
 $('bsName').textContent=z.name;$('bsFill').style.background=e.css;$('bossBar').classList.add('on');sfx.roar&&sfx.roar()}
function elemKit(){EBX.armed=0;EBX.sp=0;EBX.gone=0;inv=Object.keys(W);lv={};ammoOf={};resOf={};for(const id of inv){lv[id]=1;ammoOf[id]=W[id].mag;resOf[id]=W[id].mx}coins=400;bhCharges=3;equip('ar');EBX.t0=T;wave=0;waveBreak=3;
 msg(EBD[EB].n,'Defeat the boss to claim the '+ELE[EB].n+' element',3.4)}
function elemWin(z){if(EBX.armed)return;atmEvent('cheer');setTimeout(()=>atmEvent('cheer'),1800);EBX.armed=1;EBX.rt=performance.now();const id=z.el,had=eleLv(id)>0;let note;if(!had){ELS.own[id]=1;note=ELE[id].n+' element unlocked! Equip it from the main menu'}else{credit(500);note='Already owned · +500 credits'}
 eleSave();RUN.ele=(RUN.ele||[]).concat(id);for(const m of zombies.slice())if(m!==z)hurtZ(m,1e9,null,false);hzReset();EBX.win=3.2;EBX.id=id;EBX.reward=note;
 setTimeout(()=>{if(state==='play'){sfx.fanfare(5);msg(ELE[id].n.toUpperCase()+' ELEMENT',note,3.2)}},900)}
function elemVictory(){if(state==='over'&&!EBX.armed)return;EBX.armed=0;for(const id of['gacha','upg','perk'])$(id)&&$(id).classList.remove('on');state='over';finishRun();try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}
 const e=EBD[EBX.id],t=Math.round(T-EBX.t0);
 endMenu('VICTORY',e.n+' defeated. '+EBX.reward+'.',[['Time',Math.floor(t/60)+':'+String(t%60).padStart(2,'0')],['Score',score],['Zombies',kills],['Credits','+'+RUN.cr]],[['Change mode','alt',()=>goSetup('end')],['Play again','',play]])}
setInterval(()=>{if(EBX.armed&&state!=='over'&&MD()==='elem'&&performance.now()-EBX.rt>4300){EBX.win=0;elemVictory()}},400);
function elemTick(dt){if(state!=='play')return;hzTick(dt);if(EBX.sp&&!EBX.armed&&!inVoid&&MD()==='elem'){if(zombies.some(q=>q.el&&!q.dead))EBX.gone=0;else if((EBX.gone+=dt)>1.5)elemWin({el:EB})}if(EBX.win>0){EBX.win-=dt;if(EBX.win<=0)elemVictory()}}
document.querySelectorAll('.ebb').forEach(b=>b.addEventListener('click',()=>setEB(b.dataset.el)));
