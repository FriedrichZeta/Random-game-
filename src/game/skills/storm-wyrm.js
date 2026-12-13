/* ---------- Storm Wyrm: dragon + lightning weapon ---------- */
const STM={bolts:[],wyrms:[],pool:[],ray:new THREE.Raycaster(),n:0},_stA=new V3(),_stB=new V3(),_stH=new V3(),_stY=new V3(0,1,0);
const stmGeo=new THREE.CylinderGeometry(1,1,1,5,1,true);stmGeo.translate(0,.5,0);stmGeo.isSphereShared=true;
const stmCore=GLOW.reg(new THREE.MeshBasicMaterial({color:0xf2fbff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),2.2,false),
 stmHalo=GLOW.reg(new THREE.MeshBasicMaterial({color:0x3aa8ff,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),2.2,false);
function stmSeg(a,b,r,m){let s=STM.pool.pop();if(!s){s=new THREE.Mesh(stmGeo,m);s.frustumCulled=false}s.material=m;const d=_stA.subVectors(b,a),l=d.length()||.001;
 s.position.copy(a);s.quaternion.setFromUnitVectors(_stY,d.divideScalar(l));s.scale.set(r,l,r);s.userData.r=r;s.visible=true;scene.add(s);return s}
function stmBolt(a,b,o={}){const segs=[],len=a.distanceTo(b),n=Math.max(3,Math.min(o.max||16,Math.round(len/1.1))),jit=o.jit!=null?o.jit:Math.min(1.3,.25+len*.07),w=o.w||1,pts=[a.clone()];
 for(let i=1;i<n;i++){const t=i/n,k=Math.sin(t*Math.PI),p=a.clone().lerp(b,t);p.x+=rand(-1,1)*jit*k;p.y+=rand(-1,1)*jit*k;p.z+=rand(-1,1)*jit*k;pts.push(p)}pts.push(b.clone());
 for(let i=0;i<pts.length-1;i++){segs.push(stmSeg(pts[i],pts[i+1],.02*w,stmCore));segs.push(stmSeg(pts[i],pts[i+1],.075*w,stmHalo))}
 const nb=o.br!=null?o.br:2;for(let k=0;k<nb&&pts.length>2;k++){const s=pts[1+(Math.random()*(pts.length-2)|0)],e=s.clone().add(_stB.set(rand(-1,1),rand(-1,.5),rand(-1,1)).multiplyScalar(rand(.5,1.4)*Math.min(2.2,.4+len*.12))),m=s.clone().lerp(e,.5);m.x+=rand(-.25,.25);m.y+=rand(-.25,.25);m.z+=rand(-.25,.25);
  for(const[p,q]of[[s,m],[m,e]]){segs.push(stmSeg(p,q,.011*w,stmCore));segs.push(stmSeg(p,q,.04*w,stmHalo))}}
 const l=o.life||.13;STM.bolts.push({segs,l,l0:l});return pts}
const stmC=z=>new V3(z.p.x,z.p.y+z.s*1.05,z.p.z);
function stmNear(p,R,ex){let best=null,bd=R;for(const z of zombies){if(z.dead||z.rise>0||ex.has(z))continue;const d=Math.hypot(z.p.x-p.x,z.p.y+z.s-p.y,z.p.z-p.z);if(d<bd&&los(p,_stH.set(z.p.x,z.p.y+z.s,z.p.z))){bd=d;best=z}}return best}
function stmHit(z,dmg,dir,head,pt){if(z.dead)return false;const k=hurtZ(z,dmg,dir,head);burst(pt||stmC(z),0x9fe8ff,TOUCH?4:7,4,.3);if(!k){z.stb=Math.max(z.stb||0,.35);z.shock=Math.max(z.shock||0,.7)}else lastKillT=T;
 hitT=.18;$('hit').className=T-lastKillT<.2?'k':'';if(T-lastHitS>.04){sfx.hit();lastHitS=T}return k}
/* the chain: up to n jumps of 9 m, each losing 20% damage; every Piercing perk level adds a jump */
const STM_R=9,stmJumps=n=>n+(PRK.pierce||0);
function stmChain(z0,dmg,n,f=.8,bk=1){const hit=new Set([z0]);let cur=stmC(z0);for(let i=0;i<n;i++){const z=stmNear(cur,STM_R,hit);if(!z)break;hit.add(z);const c=stmC(z);stmBolt(cur,c,{w:.8,br:1,life:.15,max:TOUCH?6:16});dmg*=f;stmHit(z,dmg*(z.t.boss?bk:1),null,false,c);sfx.zap(.8-i*.15);cur=c}}
function stormFire(d,mult,dir){const mz=muzzleWorld(new V3()),o=camera.position,r=STM.ray;r.set(o,dir);r.far=90;const list=solids.concat(propMeshes);for(const z of zombies)if(!z.dead&&!(z.rise>0))list.push(z.hit);
 const h=r.intersectObjects(list,false)[0],end=h?h.point.clone():o.clone().addScaledVector(dir,90),ud=h?h.object.userData:{},
  /* overcharge: a zombie with nobody in chain range (a lone boss, the last straggler) takes the whole charge, +25% */
  oc=!!ud.z&&!stmNear(stmC(ud.z),STM_R,new Set([ud.z])),dm=d.dmg*mult*(oc?1.25:1);
 stmBolt(mz,end,oc?{w:1.9,br:5,life:.16}:{w:1.25,br:3,life:.12});glow(end,oc?5:3.2,oc?.3:.22,oc?0xc8f0ff:0x7fd8ff);if(!h)return;
 if(ud.z){const z=ud.z;z.head.getWorldPosition(_stH);const head=h.point.distanceTo(_stH)<.34*z.s*(TOUCH?1.25:1);stmHit(z,dm*(head?d.hs||2:1),dir,head,h.point);if(oc)STM.oc=(STM.oc||0)+1;else stmChain(z,dm,stmJumps(d.chain||3));if(head&&!z.dead)score+=5}
 else{const nn=faceN(h)||UPV;sparks(h.point,nn,0x9fe8ff,TOUCH?5:10,7);sparks(h.point,nn,0xffffff,3,9);
  if(ud.prop){const pr=ud.prop;if(pr.g.parent){pImpulse(pr,h.point,_stB.copy(dir).multiplyScalar(dm*.08));if(pr.ex&&!pr.fuse){pr.hp-=dm;if(pr.hp<=0)pr.fuse=.06}}}else bulletHole(h.point,nn,dm);
  const z=stmNear(h.point,4.5,new Set());if(z){const c=stmC(z);stmBolt(h.point,c,{w:.8,br:1});stmHit(z,dm*.6,null,false,c);stmChain(z,dm*.6,stmJumps((d.chain||3)-1))}}}
/* the Thunder Wyrm: a serpent of living lightning that hunts, zaps everything it passes, then calls down a storm.
   Its bite (contact) and its zaps have separate cooldowns per zombie; a boss can be bitten and zapped every 0.3 s (others 0.6 s and 0.45 s), so a zap no longer blocks the bite */
function launchWyrm(mult){const p=muzzleWorld(new V3()),dir=new V3();camera.getWorldDirection(dir);
 const g=new THREE.Group(),bm=new THREE.MeshBasicMaterial({color:0x1f78ff,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),
  hm=new THREE.MeshBasicMaterial({color:0x8fd4ff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}),em=new THREE.MeshBasicMaterial({color:0xffffff});
 const head=new THREE.Group(),cn=(r,h,m,x,y,z,rx,ry=0,rz=0)=>{const o=new THREE.Mesh(new THREE.ConeGeometry(r,h,6),m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);head.add(o);return o};
 cn(.3,1.05,hm,0,0,.45,Math.PI/2);const jaw=cn(.2,.8,bm,0,-.16,.38,Math.PI/2+.35);for(const s of[-1,1]){cn(.07,.6,hm,s*.2,.24,-.2,-.9,0,s*.35);cn(.05,.4,bm,s*.28,.05,-.15,-1.2,0,s*.9);
  const e=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),em);e.position.set(s*.15,.12,.3);head.add(e)}g.add(head);
 const segs=[];for(let i=0;i<18;i++){const r=.24*(1-i/22),m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),bm);g.add(m);segs.push(m);if(i%3===1&&i<15){const f=new THREE.Mesh(new THREE.ConeGeometry(r*.45,r*1.6,5),hm);f.position.y=r*.9;m.add(f)}}
 scene.add(g);const v=dir.clone().multiplyScalar(22);v.y=Math.max(v.y,-2);
 STM.wyrms.push({g,head,jaw,segs,mats:[bm,hm,em],b:p.clone(),p:p.clone(),v,t:0,life:2.8,zt:.1,ct:0,mult,hits:new Map(),zh:new Map(),hist:[p.clone()],ph:rand(0,6.28)});
 sfx.wyrm();msg('THUNDER WYRM','',1.2)}
function wyrmEnd(w,burst_){scene.remove(w.g);w.g.traverse(o=>{if(o.geometry)o.geometry.dispose()});w.mats.forEach(m=>m.dispose());if(burst_)wyrmStorm(w.p.clone(),w.mult)}
function wyrmStorm(p,mult){explode(p,80*mult,3.4);glow(p,26,.6,0x7fd8ff);shake=Math.max(shake,.55);sfx.thunder(1);let n=0;
 const zs=zombies.filter(z=>!z.dead&&!(z.rise>0)&&Math.hypot(z.p.x-p.x,z.p.z-p.z)<11).sort((a,b)=>Math.hypot(a.p.x-p.x,a.p.z-p.z)-Math.hypot(b.p.x-p.x,b.p.z-p.z)).slice(0,7);
 stmBolt(_stA.set(p.x+rand(-2,2),p.y+18,p.z+rand(-2,2)).clone(),new V3(p.x,groundAt(p.x,p.z,.1,p.y+1)+.05,p.z),{w:2.2,br:4,life:.3,jit:1.6});
 for(const z of zs){const c=stmC(z);setTimeout(()=>{if(state!=='play'||z.dead)return;stmBolt(new V3(c.x+rand(-1.5,1.5),c.y+16,c.z+rand(-1.5,1.5)),c,{w:1.7,br:3,life:.25,jit:1.4});glow(c,8,.3,0x9fe8ff);stmHit(z,95*mult,null,false,c);sfx.zap(1)},60+(n++)*70)}}
function stmTick(dt){
 for(let i=STM.bolts.length-1;i>=0;i--){const b=STM.bolts[i];b.l-=dt;if(b.l<=0){for(const s of b.segs){scene.remove(s);if(STM.pool.length<500)STM.pool.push(s)}STM.bolts.splice(i,1);continue}
  const k=b.l/b.l0,fl=Math.random()<.2;for(const s of b.segs){const r=s.userData.r*(.35+.65*k);s.scale.x=s.scale.z=r;s.visible=!fl}}
 for(const z of zombies){if(!(z.shock>0))continue;z.shock-=dt;if(Math.random()<dt*14){const c=stmC(z),a=c.clone().add(_stB.set(rand(-.4,.4),rand(-.8,.6),rand(-.4,.4)).multiplyScalar(z.s)),e=c.clone().add(_stB.set(rand(-.4,.4),rand(-.8,.6),rand(-.4,.4)).multiplyScalar(z.s));stmBolt(a,e,{w:.45,br:0,life:.07,jit:.15})}}
 for(let i=STM.wyrms.length-1;i>=0;i--){const w=STM.wyrms[i];w.t+=dt;
  let best=null,bd=32;const sp=w.v.length()||1;for(const z of zombies){if(z.dead||z.rise>0)continue;_stA.set(z.p.x-w.b.x,z.p.y+z.s-w.b.y,z.p.z-w.b.z);const d=_stA.length();if(d<bd&&_stA.dot(w.v)/(d*sp)>.2){bd=d;best=z}}
  if(best){_stA.set(best.p.x,best.p.y+best.s*1.1,best.p.z).sub(w.b).normalize().multiplyScalar(22);w.v.lerp(_stA,Math.min(1,dt*2.4))}
  w.b.addScaledVector(w.v,dt);const gy=groundAt(w.b.x,w.b.z,.3,w.b.y+2);if(w.b.y<gy+.9){w.b.y=gy+.9;w.v.y=Math.max(w.v.y,0)}
  _stB.set(-w.v.z,0,w.v.x).normalize();const ph=w.t*8+w.ph;w.p.copy(w.b).addScaledVector(_stB,Math.sin(ph)*.9);w.p.y+=Math.sin(ph*.6)*.4;
  if(w.p.distanceTo(w.hist[0])>.28){w.hist.unshift(w.p.clone());if(w.hist.length>60)w.hist.pop()}
  w.head.position.copy(w.p);_stA.copy(w.p).add(w.v);w.head.lookAt(_stA);w.jaw.rotation.x=Math.PI/2+.25+Math.abs(Math.sin(w.t*14))*.35;
  for(let s=0;s<w.segs.length;s++){const q=w.hist[(s+1)*2],m=w.segs[s];m.visible=!!q;if(q){m.position.copy(q);m.scale.setScalar(.85+.15*Math.sin(w.t*20+s))}}
  if(!TOUCH||Math.random()<.5){const n=Math.min(w.hist.length-1,36);if(n>3){let a=w.p;for(let k=3;k<=n;k+=3){const b=w.hist[k];stmBolt(a,b,{w:.55,br:0,life:.05,jit:.12});a=b}}}
  const fade=Math.min(1,(w.life-w.t)/.3);w.segs[0].material.opacity=.75*fade;
  if((w.ct-=dt)<=0&&w.hist.length>6){w.ct=rand(.05,.11);const a=w.hist[(Math.random()*6|0)+1],e=w.hist[Math.min(w.hist.length-1,(Math.random()*12|0)+4)];stmBolt(a,e,{w:.6,br:0,life:.08,jit:.35})}
  for(const z of zombies){if(z.dead||z.rise>0)continue;const d=Math.hypot(z.p.x-w.p.x,z.p.y+z.s-w.p.y,z.p.z-w.p.z);if(d<z.r+.7&&!(w.hits.get(z)>T)){w.hits.set(z,T+(z.t.boss?.3:.6));stmHit(z,70*w.mult,w.v.clone().normalize(),false,stmC(z))}}
  if((w.zt-=dt)<=0){w.zt=.14;const ex=new Set();for(const[z,t]of w.zh)if(t>T)ex.add(z);const z=stmNear(w.p,8,ex);if(z){const c=stmC(z);stmBolt(w.p.clone(),c,{w:1,br:2});w.zh.set(z,T+(z.t.boss?.3:.45));stmHit(z,45*w.mult,null,false,c);sfx.zap(.9)}}
  if(w.t>=w.life||solidAt(w.p)||w.b.y>30){wyrmEnd(w,true);STM.wyrms.splice(i,1)}}}
function stmClear(){for(const b of STM.bolts)for(const s of b.segs){scene.remove(s);if(STM.pool.length<500)STM.pool.push(s)}STM.bolts.length=0;for(const w of STM.wyrms)wyrmEnd(w,false);STM.wyrms.length=0}
{const o=clearWorld;clearWorld=function(){const r=o.apply(this,arguments);stmClear();return r}}
Object.assign(sfx.gun,{z(){gs(.4,()=>{nz(.012,6500,.7,.55,'highpass');tone(2600,260,.13,.13,'sawtooth',0,7000);nzs(.38,6000,500,.9,.36,'bandpass');tone(95,38,.28,.55,'sine');tone(124,118,.18,.08,'square',0,1600);nz(.05,3200,1.5,.15,'bandpass',.02)},.05)}});
Object.assign(sfx,{zap(v){if(v<.05)return;gs(.15,()=>{tone(rand(1800,2700),rand(380,700),.09,.07*v,'sawtooth',0,6000);nz(.05,4800,1,.09*v,'highpass')},.1)},
 thunder(k){gs(.6,()=>{nz(.025,7000,.6,.75*k,'highpass');nz(.08,2400,.6,.5*k);nzs(1.7,3800,110,.6,.6*k,'lowpass');tone(62,26,1.3,.6*k,'sine');nzs(1.3,900,80,.5,.38*k,'lowpass',.18)})},
 wyrm(){gs(.45,()=>{tone(150,62,.8,.32,'sawtooth',0,1000);nzs(.9,2000,280,.8,.32,'bandpass');tone(300,130,.7,.12,'square',.05,1500);tone(2200,900,.4,.06,'sawtooth',.1,6000);nz(.6,5000,.7,.1,'highpass',.05)})}});

/* for developers: fire one Storm Wyrm bolt straight at zombie i (body or head) and report the damage each zombie took and whether it overcharged */
window.__duskStorm={pierce:n=>{PRK.pierce=n;return PRK.pierce},
 shot:(i,head)=>{const z=zombies[i|0];if(!z)return null;camera.updateMatrixWorld();z.g.updateMatrixWorld(true);const t=head?z.head.getWorldPosition(new V3()):stmC(z),dir=t.sub(camera.position).normalize();
  const hp=new Map(zombies.map(q=>[q,q.hp])),oc=STM.oc||0;stormFire(W.storm,1,dir);
  return{oc:(STM.oc||0)>oc,dmg:[...hp].map(([q,h])=>+(h-q.hp).toFixed(1)),types:[...hp.keys()].map(q=>q.type)}},
 hp:()=>zombies.map(z=>[z.type,Math.round(z.hp)]),
 /* hold the trigger with the Storm Wyrm, aimed at the nearest zombie every 50 ms, health kept full: a scripted play test */
 equip:()=>{if(!inv.includes('storm'))inv.push('storm');equip('storm');return cur},
 auto:on=>{clearInterval(STM.auto);touchFire=!!on;if(on)STM.auto=setInterval(()=>{P.hp=P.mhp;let b=null,bd=60;for(const z of zombies){if(z.dead||z.rise>0)continue;const d=Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z);if(d<bd){bd=d;b=z}}
  if(b){const e=camera.position,dx=b.p.x-e.x,dz=b.p.z-e.z,dy=b.p.y+b.s*1.05-e.y;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(dy,Math.hypot(dx,dz))}},50);return touchFire},
 wave:n=>{wave=n-1;waveBreak=.05;return wave},
 stats:()=>({wave,kills,score,shots:STM.n,ammo:ammoOf.storm,res:resOf.storm,cur,zombies:zombies.length,boss:(zombies.find(z=>z.t.boss)||{}).hp}),
 /* a Thunder Wyrm from the gun, aimed at zombie i */
 wyrm:i=>{const z=zombies[i|0];if(z)P.yaw=Math.atan2(-(z.p.x-P.pos.x),-(z.p.z-P.pos.z));P.pitch=0;launchWyrm(1);return STM.wyrms.length}};
