/* ---------- black hole ---------- */
const bhHaloT=tex(128,(g,sz)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(.3,'rgba(0,0,0,0)');r.addColorStop(.36,'rgba(255,235,255,1)');r.addColorStop(.43,'rgba(200,120,255,.9)');r.addColorStop(.66,'rgba(120,40,220,.35)');r.addColorStop(1,'rgba(60,0,120,0)');g.fillStyle=r;g.fillRect(0,0,sz,sz)});
const bhDiskT=tex(256,(g,sz)=>{const c=sz/2,r=g.createRadialGradient(c,c,0,c,c,c);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(.3,'rgba(0,0,0,0)');r.addColorStop(.36,'rgba(255,245,220,1)');r.addColorStop(.5,'rgba(255,150,70,.85)');r.addColorStop(.72,'rgba(170,70,255,.5)');r.addColorStop(1,'rgba(80,20,160,0)');g.fillStyle=r;g.fillRect(0,0,sz,sz);
 g.lineCap='round';for(let i=0;i<70;i++){const rr=c*rand(.38,.95),a=rand(0,6.28);g.strokeStyle=`rgba(${Math.random()<.5?'255,230,200':'210,150,255'},${rand(.15,.5)*(1-rr/c)+.05})`;g.lineWidth=rand(1,4);g.beginPath();g.arc(c,c,rr,a,a+rand(.3,1.6));g.stroke()}});
let bhKit=null;
function bhMesh(){if(!bhKit){const ad=c=>new THREE.MeshBasicMaterial({color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
  bhKit={core:new THREE.SphereGeometry(.8,24,16),cm:new THREE.MeshBasicMaterial({color:0}),disk:new THREE.RingGeometry(.85,3.4,64,1),dm:new THREE.MeshBasicMaterial({map:bhDiskT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),pa:ad(0xffb060),pb:ad(0xb36bff)}}
 const g=new THREE.Group(),core=new THREE.Mesh(bhKit.core,bhKit.cm),tilt=new THREE.Group(),d1=new THREE.Mesh(bhKit.disk,bhKit.dm),d2=new THREE.Mesh(bhKit.disk,bhKit.dm),
  halo=new THREE.Sprite(new THREE.SpriteMaterial({map:bhHaloT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true})),
  outer=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0x6a20ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55}));
 tilt.rotation.x=-Math.PI/2+.42;tilt.add(d1);d2.scale.setScalar(.66);d2.rotation.x=.35;halo.scale.setScalar(4.6);outer.scale.setScalar(10);g.add(outer,core,tilt,d2,halo);return{g,d1,d2,halo,outer}}
function throwBH(){const dir=new V3();camera.getWorldDirection(dir);const k=bhMesh(),p=camera.position.clone().addScaledVector(dir,.8);p.y-=.2;k.g.position.copy(p);k.g.scale.setScalar(.18);scene.add(k.g);
 bhs.push(Object.assign(k,{p,v:dir.multiplyScalar(22).add(new V3(0,2,0)),ph:0,t:0,sc:.18}));sfx.throw();sfx.bhThrow();kick=Math.max(kick,.6)}
function bhDrone(dur){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),o2=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter(),g=ac.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(46,t);o.frequency.linearRampToValueAtTime(30,t+dur);o2.type='sine';o2.frequency.value=63;l.frequency.value=5;lg.gain.value=180;l.connect(lg);lg.connect(f.frequency);
 f.type='lowpass';f.frequency.value=320;f.Q.value=6;o.connect(f);o2.connect(f);f.connect(g);g.connect(master);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.28,t+.5);g.gain.setValueAtTime(.28,t+dur-.4);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 for(const x of[o,o2,l]){x.start(t);x.stop(t+dur+.05)}}
function dropBH(p){const g=new THREE.Group(),core=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),new THREE.MeshBasicMaterial({color:0})),
  h=new THREE.Sprite(new THREE.SpriteMaterial({map:bhHaloT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true})),tr=new THREE.Mesh(new THREE.TorusGeometry(.42,.03,6,32),new THREE.MeshBasicMaterial({color:0xc07bff})),
  gl=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0x8a3cff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));
 h.scale.setScalar(1.5);gl.scale.setScalar(2.6);tr.rotation.x=1.2;g.add(gl,core,tr,h);g.position.set(p.x,.9,p.z);scene.add(g);pickups.push({g,l:45,bh:1});
 glow(new V3(p.x,1,p.z),10,.7,0xb36bff);sfx.rare();msg('Black Hole Core!','A rare purple orb dropped, grab it!',2)}
function bhPull(b,dt,s){const c=b.p,R=b.fire?22:13;
 if(!b.fire&&bhP.length<(TOUCH?30:70))for(let n=0;n<(TOUCH?1:3);n++){const a=rand(0,6.28),r=rand(2.6,6.5),m=new THREE.Mesh(pGeo,Math.random()<.5?bhKit.pa:bhKit.pb);
  m.position.set(c.x+Math.cos(a)*r,c.y+rand(-.5,.5),c.z+Math.sin(a)*r);m.scale.setScalar(rand(.6,1.6));scene.add(m);bhP.push({m,v:new V3(-Math.sin(a),rand(-.1,.1),Math.cos(a)).multiplyScalar(rand(4,7)),c,l:2.5})}
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=c.x-z.p.x,dy=c.y-(z.p.y+z.s),dz=c.z-z.p.z,dh=Math.hypot(dx,dz)||.01,d=Math.hypot(dh,dy);if(d>R)continue;
  const k=(1-d/R)*s,m=z.type==='tank'?.45:1;z.sprint=0;z.v.x+=(dx/dh*34-dz/dh*10)*k*m*dt;z.v.z+=(dz/dh*34+dx/dh*10)*k*m*dt;if(k>.15)z.vy+=((22+dy*5*k)*m-z.vy*1.5)*dt;
  const vl=Math.hypot(z.v.x,z.v.z);if(vl>14){z.v.x*=14/vl;z.v.z*=14/vl}hurtZ(z,(20*k+(d<2.4?130:0))*sc_()*dt,null,false)}
 for(let i=corpses.length-1;i>=0;i--){const q=corpses[i];if(q.sink>0)continue;const dx=c.x-q.p.x,dy=c.y-q.p.y-.4,dz=c.z-q.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;const k=(1-d/R)*s;
  if(d<1.3){scene.remove(q.g);disposeZ(q.z);corpses.splice(i,1);burst(c,0xb36bff,4,3,.4);continue}
  q.v.x+=dx/d*30*k*dt;q.v.z+=dz/d*30*k*dt;if(k>.15)q.vy+=(22+dy*5*k-q.vy*1.2)*dt;q.w=q.w||rand(3,7);q.t=0}
 if(s>.5)bhDestroy(b,c,dt);if(gridDirty&&T-gridT>.6){gridDirty=false;gridT=T;buildGrid()}
 for(let i=props.length-1;i>=0;i--){const pr=props[i],dx=c.x-pr.p.x,dy=c.y-pr.p.y,dz=c.z-pr.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;const k=(1-d/R)*s,dh=Math.hypot(dx,dz)||.01;
  if(!pr.ex&&d<1.3+Math.max(pr.e.x,pr.e.y,pr.e.z)*.5){removeProp(pr);burst(c,0xb36bff,5,3,.4);continue}
  pr.v.x+=(dx/d*28-dz/dh*8)*k*dt;pr.v.z+=(dz/d*28+dx/dh*8)*k*dt;if(k>.12)pr.v.y+=(20+dy*4*k-pr.v.y*1.2)*dt;if(d<2)pr.v.multiplyScalar(Math.max(0,1-dt*1.5));
  pr.w.x+=rand(-3,3)*dt*k*4;pr.w.z+=rand(-3,3)*dt*k*4;pr.sleep=false;pr.st=0;if(pr.ex&&!pr.fuse&&d<1.6)pr.fuse=rand(.1,.3)}
 {const dx=c.x-P.pos.x,dz=c.z-P.pos.z,d=Math.hypot(dx,c.y-P.pos.y-1,dz)||.01;if(d<R){const k=(1-d/R)*s;nearBH=Math.max(nearBH,k);shake=Math.max(shake,.15*k);if(d>5.5){P.pos.x+=dx/d*2.4*k*dt;P.pos.z+=dz/d*2.4*k*dt}else if(d<4.5){P.pos.x-=dx/d*3.5*dt;P.pos.z-=dz/d*3.5*dt}}}
 for(const q of shots){const dx=c.x-q.p.x,dy=c.y-q.p.y,dz=c.z-q.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;if(d<.9){q.dead=true;continue}const a=700/(d*d+1)*s*dt;q.v.x+=dx/d*a;q.v.y+=dy/d*a;q.v.z+=dz/d*a}
 for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];if(o.position.distanceTo(c)<9){burst(o.position,0xb36bff,3,2,.3);scene.remove(o);orbs.splice(i,1)}}
 for(const q of parts){const ps=q.m.position,dx=c.x-ps.x,dy=c.y-ps.y,dz=c.z-ps.z,d=Math.hypot(dx,dy,dz)||.01;if(d<R){const a=30*s*dt/d;q.v.x+=dx*a;q.v.y+=dy*a;q.v.z+=dz*a}}}
function updBH(dt){
 for(let i=bhs.length-1;i>=0;i--){const b=bhs[i],p=b.p;b.t+=dt;b.d1.rotation.z+=dt*2.4;b.d2.rotation.z-=dt*1.6;
  if(b.ph===0){b.v.y-=6*dt;const ox=p.x,oy=p.y,oz=p.z;p.addScaledVector(b.v,dt);let hit=b.t>.75||p.y<.3||solidAt(p)||!!propAt(p,.2);
   if(!hit&&b.t>.27)for(const z of zombies){if(z.rise>0)continue;tv.set(z.p.x,z.p.y+z.s,z.p.z);if(tv.distanceTo(p)<.6*z.s+.3){hit=true;break}}
   if(hit){if(solidAt(p))p.set(ox,oy,oz);p.y=Math.max(p.y,Math.max(groundAt(p.x,p.z,.3,p.y+1),0)+1.7);b.ph=1;b.t=0;bhDrone(6.4);sfx.bhOpen();shake=Math.max(shake,.4);glow(p,12,.4,0xb36bff)}}
  else if(b.ph===1){b.sc=.18+.82*Math.min(1,b.t/.45);if(b.t>=.45){b.ph=2;b.t=0}}
  else if(b.ph===2){b.sc=1+Math.sin(T*9)*.04;if(b.t>=(b.fire?3.4:5.5)){b.ph=3;b.t=0;sfx.bhCollapse()}}
  else{b.sc=Math.max(.02,1-b.t/.45);if(b.t>=.45){scene.remove(b.g);b.halo.material.dispose();b.outer.material.dispose();bhs.splice(i,1);if(b.fire){b.d1.material.dispose();b.cor.material.dispose();fireNova(p.clone());continue}
   explode(p.clone(),280*sc_(),7.5);glow(p,22,.6,0xb36bff);const rm=new THREE.Mesh(new THREE.RingGeometry(.8,1,48),new THREE.MeshBasicMaterial({color:0xb36bff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
   rm.rotation.x=-Math.PI/2;rm.position.copy(p);scene.add(rm);rings.push({m:rm,t:0,R:14});shake=Math.max(shake,.9);continue}}
  b.g.position.copy(p);b.g.scale.setScalar(b.sc*(b.fire?1.2:1));if(b.fire)fireBHTick(b,dt);if(b.ph>=1)bhPull(b,dt,b.ph===3?1.8:b.ph===1?b.t/.45:1)}
 for(let i=bhP.length-1;i>=0;i--){const q=bhP[i],ps=q.m.position,dx=q.c.x-ps.x,dy=q.c.y-ps.y,dz=q.c.z-ps.z,d=Math.hypot(dx,dy,dz)||.01;q.l-=dt;const a=(60/(d*d+.4)+6)*dt;
  q.v.x+=dx/d*a;q.v.y+=dy/d*a;q.v.z+=dz/d*a;ps.addScaledVector(q.v,dt);if(d<.85||q.l<=0||!bhs.length){scene.remove(q.m);bhP.splice(i,1)}}}

