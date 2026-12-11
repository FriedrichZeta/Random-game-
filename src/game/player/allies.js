/* allies */
function tint(z,col,e,op){for(const m of z.mats){if(m.color)m.color.set(col);if(m.emissive)m.emissive.setRGB(e[0],e[1],e[2]);if(op<1){m.transparent=true;m.opacity=op}}}
function addAlly(z,o){z.ally=true;z.dead=false;z.rise=0;z.v.set(0,0,0);z.vy=0;z.acd=.4;z.tg=null;z.tcd=0;z.flash=0;z.stk=0;z.sc2=0;z.det=0;z.ds=1;z.fi=rand(0,3);z.hid=0;z.sprint=0;z.swing=0;z.extra=[];
 if(z.hit){z.g.remove(z.hit);z.hit=null}Object.assign(z,o);allies.push(z);return z}
function grabZ(type,x,zz){const q=spawnZombie(type,x,zz),i=zombies.indexOf(q);if(i>=0)zombies.splice(i,1);return q}
function ground(x,z){return Math.max(0,groundAt(x,z,.3,3))}
const cloneHP=()=>Math.min(5000,500+Math.max(0,wave-1)*200);
function cloneDmg(){let b=0;for(const id of inv){const d=W[id];if(!d)continue;b=Math.max(b,d.dmg*(d.pel||1)*dupM(lv[id])*upDmg(id))}return Math.max(40,b)*atkM()}
function cloneGrow(){const m=cloneHP();for(const a of allies)if(a.kind==='clone'&&m>a.max){a.hp=Math.min(m,a.hp+(m-a.max));a.max=m}}
function dodgeFx(){burst(_c2.set(P.pos.x+rand(-.4,.4),P.pos.y+rand(.8,1.5),P.pos.z+rand(-.4,.4)),0xb07bff,8,5,.5);glow(_c2,4,.35,0x9a7bff);nz(.15,900,.8,.15)}
function summonClones(){let have=0;for(const a of allies)if(a.kind==='clone'){a.max=cloneHP();a.hp=a.max;have++;burst(_c2.set(a.p.x,a.p.y+1,a.p.z),0xa080ff,10,4,.5)}
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=-fz,rz=fx,bm=new THREE.MeshBasicMaterial({color:0xcdb8ff});
 for(let k=have;k<2;k++){const s=k?1:-1;let x=P.pos.x+rx*s*2+fx*1.2,z=P.pos.z+rz*s*2+fz*1.2;const q=grabZ('walker',x,z);q.elite=false;
  tint(q,0x4a3a9a,[.14,.05,.4],.9);q.g.position.set(x,ground(x,z),z);q.p.set(x,ground(x,z),z);
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.035,.55,.02),bm);blade.position.set(0,-.7,0);q.aL.e.add(blade);const b2=blade.clone();q.aR.e.add(b2);
  const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0x8a6bff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));gs.position.y=1;gs.scale.set(1.6,2.2,1);q.g.add(gs);
  const hp=cloneHP();addAlly(q,{kind:'clone',max:hp,hp:hp,dmg:cloneDmg(),spd:6.4,rate:.42,reach:.75,life:null,em:[.14,.05,.4],extra:[bm],runL:1});q.runB=1;
  burst(_c2.set(x,q.p.y+1,z),0xa080ff,14,5,.6);glow(_c2,5,.5,0x9a7bff)}
 sfx.riftSlash();msg(have?'SHADOWS RENEWED':'SHADOW CLONES',have?'Shadows healed to full'+(have<2?' · lost one returns':''):'Two shadows fight for you until they fall · '+cloneHP()+' HP',2)}
function summonDemon(){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);let x=P.pos.x+fx*4.5,z=P.pos.z+fz*4.5;const q=grabZ('tank',x,z);q.elite=false;
 tint(q,0x9a2420,[.2,.02,0],1);q.g.scale.setScalar(2.35);q.s=2.35;q.r=.95;
 const horn=new THREE.MeshPhongMaterial({color:0x1c0f0c,emissive:0x400a00}),wm=new THREE.MeshBasicMaterial({color:0x2a0608,side:THREE.DoubleSide}),wings=[];
 for(const s of[-1,1]){const h=new THREE.Mesh(new THREE.ConeGeometry(.085,.55,6),horn);h.position.set(s*.15,.5,.02);h.rotation.set(-.3,0,-s*.5);q.headP.add(h);
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.5,.6);sh.lineTo(1.3,1);sh.lineTo(1.05,.4);sh.lineTo(1.6,.15);sh.lineTo(1.05,-.1);sh.lineTo(1.15,-.55);sh.lineTo(.5,-.28);sh.lineTo(0,-.3);sh.closePath();
  const w=new THREE.Mesh(new THREE.ShapeGeometry(sh),wm);w.scale.set(s*1.1,1.1,1);w.position.set(s*.2,.45,-.22);w.rotation.y=s*.7;q.spine.add(w);wings.push(w)}
 const cr=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xff5a1a,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));cr.position.set(0,.75,0);cr.scale.set(1.1,1.1,1);q.headP.add(cr);
 const au=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xff3a10,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55}));au.position.set(0,.2,0);au.scale.set(2.4,.9,1);q.g.add(au);
 const eg=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffe040,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));eg.position.set(0,.215,.25);eg.scale.set(.6,.25,1);q.headP.add(eg);
 addAlly(q,{kind:'demon',max:1000,hp:1000,dmg:170*sc_(),spd:4.8,rate:.85,reach:1.5,life:null,em:[.2,.02,0],rise:1.1,wings,extra:[horn,wm]});q.p.y=-2*q.s;DM.a=q;
 burst(_c2.set(x,.4,z),0xff3a10,30,9,.9);glow(_c2,14,.7,0xff4a1a);sfx.roar();shake=Math.max(shake,.6);msg('DEMON SUMMONED','1000 HP · zombies it kills join your side',2.2);hudAl.k=''}
function convertZ(q){const i=zombies.indexOf(q);if(i<0)return;zombies.splice(i,1);const c=_c2.set(q.p.x,q.p.y+q.s,q.p.z);kills++;score+=q.sc;dropCoins(c.clone(),q.coin);
 burst(c,0xff3a1a,16,6,.8);burst(c,0x2a0a0a,8,5,.9);glow(c,5,.5,0xff4a1a);if(q.fl){q.g.remove(q.fl);q.fl.material.dispose();q.fl=null}q.burn=0;
 const mx=Math.max(60,q.t.hp*DF.hp)*1.3;tint(q,0xd06050,[.34,.04,.02],1);
 addAlly(q,{kind:'thrall',max:mx,hp:mx,dmg:Math.max(q.dmg*3,25*sc_()),spd:q.spd*1.2,rate:1,reach:.7,life:null,em:[.34,.04,.02]});
 const th=allies.filter(a=>a.kind==='thrall');if(th.length>MAXT)killAlly(th[0],false,true)}
function hurtAlly(a,d){if(a.dead)return;a.hp-=d;a.flash=1;if(a.hp<=0)killAlly(a,true)}
function killAlly(a,slain,silent){const i=allies.indexOf(a);if(i>=0)allies.splice(i,1);a.dead=true;a.ally=false;
 _c2.set(a.p.x,a.p.y+a.s,a.p.z);burst(_c2,a.kind==='wclone'?0x4aa8ff:a.kind==='clone'?0xa080ff:0xff3a1a,a.kind==='demon'?30:14,a.kind==='demon'?9:5,.7);if(a.kind==='demon')glow(_c2,12,.6,0xff4a1a);
 scene.remove(a.g);if(a.bar){a.bar.material.dispose()}disposeZ(a);for(const m of a.extra||[])m.dispose();if(slain&&a.kind==='golem')golemFall(a);else if(slain&&a.kind==='mgolem')miniBoom(a);
 if(a===DM.a){DM.a=null;if(!silent){skCD[7]=100;msg('Your demon has fallen','Summon ready again in 100s',2)}else skCD[7]=Math.min(skCD[7],0)}}
function clearClass(){for(const a of allies.slice())killAlly(a,false,true);allies.length=0;DM.a=null;endOrb(true);orbT=0;clT=0;skCD[7]=skCD[8]=0;hudAl.k=''}
function strikeOne(a,q,dir){if(a.kind==='demon'&&q.hp-a.dmg<=0){convertZ(q);return}
 const k=hurtZ(q,a.dmg,dir,false);if(!k){q.v.x+=dir.x*(a.kind==='demon'?8:2);q.v.z+=dir.z*(a.kind==='demon'?8:2);if(a.kind==='demon'&&q.type!=='tank'){q.vy=4;q.on=false}}
 burst(_c3.set(q.p.x,q.p.y+q.s,q.p.z),a.kind==='clone'?0xa080ff:a.kind==='demon'?0xff5a1a:0xff3a1a,5,4,.4)}
function allyStrike(a,tg){const dir=_c2.set(tg.p.x-a.p.x,0,tg.p.z-a.p.z).normalize().clone();allyKill=true;
 if(a.kind==='demon'){shake=Math.max(shake,.25);sfx.hit();for(const q of zombies.slice()){if(q.rise>0)continue;const dx=q.p.x-a.p.x,dz=q.p.z-a.p.z,d=Math.hypot(dx,dz);if(d>3.8+q.r)continue;if(d>q.r+1&&(dx*dir.x+dz*dir.z)/d<.1)continue;strikeOne(a,q,dir)}}
 else if(a.gb){const R=a.kind==='golem'?4.2:2.8;shake=Math.max(shake,a.kind==='golem'?.45:.15);sfx.hit();const c=_c2.set(a.p.x+dir.x*1.6,a.p.y+.2,a.p.z+dir.z*1.6);burst(c,0x8a6a40,a.kind==='golem'?14:6,6,.5);debris(c,0x6a5a40,a.kind==='golem'?6:2,6);if(a.kind==='golem')ffRing(new V3(c.x,c.y,c.z),R,0xd0a060);
  for(const q of zombies.slice()){if(q.rise>0)continue;const dx=q.p.x-c.x,dz=q.p.z-c.z,d=Math.hypot(dx,dz);if(d>R+q.r)continue;const k=hurtZ(q,a.dmg*(1-.4*d/(R+q.r)),dir,false);if(!k){const f=a.kind==='golem'?(q.type==='tank'?3:11):5;q.v.x+=dx/(d||1)*f;q.v.z+=dz/(d||1)*f;if(q.type!=='tank'&&a.kind==='golem'){q.vy=5;q.on=false}}}}
 else strikeOne(a,tg,dir);allyKill=false}
function updAllies(dt){for(let i=allies.length-1;i>=0;i--){const a=allies[i];
  if(inVoid){if(!a.hid){a.hid=1;a.g.visible=false}continue}
  if(a.hid){a.hid=0;a.g.visible=true;a.p.set(P.pos.x+rand(-2.5,2.5),P.pos.y,P.pos.z+rand(-2.5,2.5));a.stk=0}
  if(a.kind==='wclone')wCloneTick(a,dt);if(a.gb){a.dmg=gDmg(a);a.bar.scale.x=a.bw*Math.max(.001,a.hp/a.max)}if(a.kind==='clone'){a.dmgT=(a.dmgT||0)-dt;if(a.dmgT<=0){a.dmgT=1;a.dmg=cloneDmg()}a.hp=Math.min(a.max,a.hp+a.max*.015*dt)}
  if(a.life!=null){a.life-=dt;if(a.life<=0){burst(_c2.set(a.p.x,a.p.y+1,a.p.z),0xa080ff,14,5,.6);killAlly(a,false,true);continue}}
  a.flash=Math.max(0,a.flash-dt*6);{const f=a.flash,e=a.em;for(const m of a.mats)m.emissive.setRGB(e[0]+f*.8,e[1]+f*.5,e[2]+f*.3)}
  if(a.wings)a.wings.forEach((w,k)=>{w.rotation.z=(k?-1:1)*(.1+Math.sin(T*2.8)*.28)});
  if(a.rise>0){a.rise-=dt;a.p.y=-2*a.s*Math.max(0,a.rise/1.1);a.g.position.copy(a.p);animZ(a,dt,0);a.aL.s.rotation.x=a.aR.s.rotation.x=-2.9-a.t.lean+Math.min(1,1-a.rise/1.1)*1.45;if(a.rise<=0)a.p.y=0;continue}
  a.tcd-=dt;if(a.tcd<=0||!a.tg||a.tg.dead||zombies.indexOf(a.tg)<0){a.tcd=.35;a.tg=null;let bd=a.kind==='demon'?70:a.gb?55:36;for(const q of zombies){if(q.rise>0)continue;const d=Math.hypot(q.p.x-a.p.x,q.p.z-a.p.z);if(d<bd){bd=d;a.tg=q}}}
  const tg=a.tg;let wx,wz,dist,fight=false;
  if(tg){wx=tg.p.x-a.p.x;wz=tg.p.z-a.p.z;dist=Math.hypot(wx,wz)||.01;fight=true}else{wx=P.pos.x-a.p.x;wz=P.pos.z-a.p.z;dist=Math.hypot(wx,wz)||.01}
  const reach=a.r+(tg?tg.r:0)+a.reach;let sp=a.spd;if(fight&&dist<reach*.85)sp=0;if(!fight&&dist<3.5+a.fi)sp=0;
  wx/=dist;wz/=dist;const fx=wx,fz=wz;if(a.det>0){a.det-=dt;[wx,wz]=[-wz*a.ds,wx*a.ds]}
  for(const q of allies){if(q===a)continue;const ex=a.p.x-q.p.x,ez=a.p.z-q.p.z,e=Math.hypot(ex,ez),rr=a.r+q.r+.2;if(e<rr&&e>0){wx+=ex/e*(rr-e)*2;wz+=ez/e*(rr-e)*2}}
  const ka=Math.min(1,dt*6);a.v.x+=(wx*sp-a.v.x)*ka;a.v.z+=(wz*sp-a.v.z)*ka;const ox=a.p.x,oz=a.p.z;a.p.x+=a.v.x*dt;a.p.z+=a.v.z*dt;collide(a.p,a.r,a.p.y,.45);
  const g0=groundAt(a.p.x,a.p.z,a.r,a.p.y);a.vy-=22*dt;a.p.y+=a.vy*dt;if(a.p.y<=g0){a.p.y=g0;a.vy=0;a.on=true}else a.on=false;
  const moved=Math.hypot(a.p.x-ox,a.p.z-oz);
  if(sp>0&&moved<sp*dt*.3){a.stk+=dt;if(a.stk>.45){a.stk=0;a.sc2++;if(a.on&&a.kind!=='demon'&&Math.random()<.6)a.vy=8.6;else{a.det=rand(.8,1.4);a.ds=Math.random()<.5?1:-1}}}else a.stk=Math.max(0,a.stk-dt);
  if(Math.hypot(a.p.x-P.pos.x,a.p.z-P.pos.z)>46||(a.sc2>6&&!fight)){burst(_c2.set(a.p.x,a.p.y+1,a.p.z),0xa080ff,8,4,.5);a.p.set(P.pos.x+rand(-3,3),P.pos.y,P.pos.z+rand(-3,3));a.sc2=0;a.v.set(0,0,0)}
  if(sp>0||fight){let dy=Math.atan2(fx,fz)-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=dy*Math.min(1,dt*8)}
  a.g.position.copy(a.p);a.g.rotation.y=a.yaw;a.ph+=moved*2.6/a.s;a.swing=Math.max(0,a.swing-dt);
  a.runB+=((a.runL||a.type==='runner'?1:0)-a.runB)*Math.min(1,dt*5);animZ(a,dt,moved);
  a.acd-=dt;if(fight&&dist<reach&&a.acd<=0){a.acd=a.rate;a.swing=.35;allyStrike(a,tg)}}}
