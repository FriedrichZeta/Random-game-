/* ---------- dimension rift (void sword ultimate) ---------- */
const RIFT_D=1.15,rifts=[],riftP=[],_r1=new V3(),_r2=new V3();
const riftT=tex(128,(g,sz)=>{const r=g.createLinearGradient(0,0,sz,0);r.addColorStop(0,'#1c0634');r.addColorStop(.5,'#030008');r.addColorStop(1,'#1c0634');g.fillStyle=r;g.fillRect(0,0,sz,sz);
 g.lineCap='round';for(let i=0;i<26;i++){g.strokeStyle=`rgba(${Math.random()<.5?'150,60,255':'90,20,180'},${rand(.15,.45)})`;g.lineWidth=rand(1,3);g.beginPath();const x=rand(0,sz),y=rand(0,sz);g.moveTo(x,y);g.bezierCurveTo(x+rand(-30,30),y+rand(-40,40),x+rand(-30,30),y+rand(-40,40),x+rand(-20,20),y+rand(-60,60));g.stroke()}
 for(let i=0;i<70;i++){g.fillStyle=`rgba(${Math.random()<.6?'255,255,255':'210,160,255'},${rand(.4,1)})`;const q=Math.random()<.85?1:2;g.fillRect(rand(0,sz),rand(0,sz),q,q)}});
riftT.wrapS=riftT.wrapT=THREE.RepeatWrapping;riftT.repeat.set(.32,.16);
const rAdd=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
function riftShape(w,h,jit){const s=new THREE.Shape(),N=18;s.moveTo(0,h/2);
 for(let i=1;i<=N;i++){const t=1-2*i/N;s.lineTo(i===N?0:w*Math.pow(1-t*t,.75)*(1+rand(-jit,jit)),t*h/2)}
 for(let i=1;i<N;i++){const t=-1+2*i/N;s.lineTo(-w*Math.pow(1-t*t,.75)*(1+rand(-jit,jit)),t*h/2)}
 s.closePath();return new THREE.ShapeGeometry(s)}
function riftCracks(w,h){const v=[];for(let i=0;i<(TOUCH?10:18);i++){const t=rand(-.88,.88),sd=Math.random()<.5?-1:1;let x=sd*w*Math.pow(1-t*t,.75),y=t*h/2,a=sd>0?rand(-.9,.9):Math.PI+rand(-.9,.9);const L=rand(1.4,4.6);
  for(let q=0;q<L;q+=.45){a+=rand(-.6,.6);const nx=x+Math.cos(a)*.45,ny=y+Math.sin(a)*.45;v.push(x,y,0,nx,ny,0);x=nx;y=ny;if(Math.random()<.2){const b=a+rand(-1.2,1.2);v.push(x,y,0,x+Math.cos(b)*rand(.3,.8),y+Math.sin(b)*rand(.3,.8),0)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));return g}
function openRift(c,mult){const g=new THREE.Group(),w=1.7,h=8.6,
  core=new THREE.Mesh(riftShape(w,h,.08),new THREE.MeshBasicMaterial({map:riftT,side:THREE.DoubleSide})),
  rim=new THREE.Mesh(riftShape(w*1.2,h*1.03,.14),rAdd(0xf0d0ff,.95)),aura=new THREE.Mesh(riftShape(w*2,h*1.12,.22),rAdd(0x7a2cff,.55)),
  cr=new THREE.LineSegments(riftCracks(w*1.12,h),new THREE.LineBasicMaterial({color:0xd8a8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})),
  halo=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0x8a3cff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6}));
 aura.position.z=-.04;rim.position.z=-.02;core.position.z=.02;cr.position.z=.04;halo.scale.set(15,19,1);
 g.add(halo,aura,rim,core,cr);g.position.copy(c);g.scale.set(.05,.01,1);scene.add(g);
 const r={g,core,rim,aura,cr,halo,c:c.clone(),t:0,ph:0,mult,ripT:0,gc:null,gl:1,k0:kills,q:[]};rifts.push(r);return r}
function killRift(r){scene.remove(r.g);for(const m of[r.core,r.rim,r.aura,r.cr]){m.geometry.dispose();m.material.dispose()}r.halo.material.dispose();if(r.gc){scene.remove(r.gc);r.gc.geometry.dispose();r.gc.material.dispose();r.gc=null}}
function riftCast(){ultT=RIFT_D;ultHit=false;fireCD=Math.max(fireCD,RIFT_D);sfx.riftCharge();msg('DIMENSION RIFT','The Void Sword tears reality open',1.6)}
function splitStatic(e,fx,fz,pt){const b=e.b,ax=Math.abs(fx)>Math.abs(fz)?'z':'x',lo=ax==='x'?b.x0:b.z0,hi=ax==='x'?b.x1:b.z1;if(hi-lo<1.6)return false;
 const s=clamp(ax==='x'?pt.x:pt.z,lo+.7,hi-.7),H=b.top-b.y0,u=e.u||5,b2=Object.assign({},b);if(ax==='x'){b2.x0=s;b.x1=s}else{b2.z0=s;b.z1=s}
 const mk=bb=>boxGeo(bb.x1-bb.x0,H,bb.z1-bb.z0,u);e.o.geometry.dispose();e.o.geometry=mk(b);e.o.scale.set(1,1,1);e.o.position.set((b.x0+b.x1)/2,b.y0+H/2,(b.z0+b.z1)/2);e.h0=H;
 const m2=new THREE.Mesh(mk(b2),e.o.material);m2.position.set((b2.x0+b2.x1)/2,b2.y0+H/2,(b2.z0+b2.z1)/2);m2.castShadow=!TOUCH;m2.userData.st=1;(e.o.parent||world).add(m2);boxes.push(b2);
 const e2={o:m2,b:b2,h0:H,u,snd:e.snd};statics.push(e2);
 const ln=new THREE.Mesh(ax==='x'?new THREE.BoxGeometry(.1,H+.1,b.z1-b.z0+.15):new THREE.BoxGeometry(b.x1-b.x0+.15,H+.1,.1),new THREE.MeshBasicMaterial({color:0xe0b8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 ln.position.set(ax==='x'?s:(b.x0+b.x1)/2,b.y0+H/2,ax==='x'?(b.z0+b.z1)/2:s);scene.add(ln);slashFx.push({o:ln,l:1.2,m:1.2,ns:1});
 for(let k=0;k<(TOUCH?5:12);k++)burst(_r2.set(ax==='x'?s:rand(b.x0,b.x1),rand(b.y0,b.top),ax==='x'?rand(b.z0,b.z1):s),Math.random()<.5?0xb35bff:0xf0dcff,2,3,.5);
 const p1=ripStatic(e,null),p2=ripStatic(e2,null);
 for(const[pr,sg]of[[p1,-1],[p2,1]])if(pr){if(ax==='x'){pr.v.x+=sg*2.5;pr.w.set(0,rand(-.2,.2),-sg*1.3)}else{pr.v.z+=sg*2.5;pr.w.set(sg*1.3,rand(-.2,.2),0)}pr.v.y+=.5}
 return true}
function riftStrike(){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),mult=dupM(lv.void)*(rageT>0?1.5:1)*atkM(),dmg=W.void.dmg*6*mult,L=24,ax=P.pos.x,az=P.pos.z;
 sfx.riftSlash();hitStop=.16;shake=Math.max(shake,1);kick=.6;
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-ax,dz=z.p.z-az,t=dx*fx+dz*fz,side=dx*fz-dz*fx;if(t<-.5||t>L||Math.abs(side)>1.3+z.r)continue;
  _r1.set(z.p.x,z.p.y+z.s,z.p.z);burst(_r1,0xb35bff,8,6,.45);burst(_r1,0x7fb050,6,5,.4);if(!hurtZ(z,dmg,_r2.set(fx,0,fz),false)){const sg=side>=0?1:-1;z.v.x+=fz*sg*9;z.v.z-=fx*sg*9}}
 const hit=[];for(const e of statics){const b=e.b;if(b.top<P.pos.y-.5)continue;let t0=0,t1=L;
  const sl=(o,d,lo,hi)=>{if(Math.abs(d)<1e-6)return o>lo&&o<hi;let a=(lo-o)/d,c=(hi-o)/d;if(a>c){const q=a;a=c;c=q}t0=Math.max(t0,a);t1=Math.min(t1,c);return t0<=t1};
  if(sl(ax,fx,b.x0,b.x1)&&sl(az,fz,b.z0,b.z1))hit.push([e,t0])}
 for(const[e,t]of hit){if(statics.indexOf(e)<0)continue;const b=e.b,vol=(b.x1-b.x0)*(b.top-b.y0)*(b.z1-b.z0);
  if(vol>40&&e.h0&&e.o.isMesh&&splitStatic(e,fx,fz,_r1.set(ax+fx*t,0,az+fz*t)))continue;
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,sg=((cx-ax)*fz-(cz-az)*fx)>=0?1:-1,pr=ripStatic(e,null);if(pr){pr.v.set(fz*sg*8,5,-fx*sg*8);pr.w.set(rand(-3,3),rand(-3,3),rand(-3,3))}}
 for(const pr of props){const dx=pr.p.x-ax,dz=pr.p.z-az,t=dx*fx+dz*fz,side=dx*fz-dz*fx;if(t<0||t>L||Math.abs(side)>1.8)continue;const sg=side>=0?1:-1;pImpulse(pr,null,_r2.set(fz*sg*7,5,-fx*sg*7).multiplyScalar(pr.m));pr.w.set(rand(-5,5),rand(-5,5),rand(-5,5))}
 let D=10;for(let s=2;s<=12;s+=.5){_r1.set(ax+fx*s,P.pos.y+1.2,az+fz*s);if(solidAt(_r1)){D=Math.max(3.5,s-1.8);break}}
 const gx=ax+fx*D,gz=az+fz*D,gy=Math.max(0,groundAt(gx,gz,.3,P.pos.y+1)),r=openRift(new V3(gx,gy+4.6,gz),mult);
 const gg=new THREE.PlaneGeometry(.5,1);gg.rotateX(-Math.PI/2);gg.translate(0,0,-.5);const gc=new THREE.Mesh(gg,rAdd(0xc07bff,.95));
 gc.position.set(ax,Math.max(0,groundAt(ax,az,.1,P.pos.y+.5))+.05,az);gc.rotation.y=P.yaw;gc.scale.set(1,1,.01);scene.add(gc);r.gc=gc;r.gl=D;
 for(let k=1;k<=2;k++)scorch(_r1.set(ax+fx*D*k/2.2,gc.position.y,az+fz*D*k/2.2),1.2);
 for(let s=1;s<D;s+=TOUCH?1.5:.7)burst(_r1.set(ax+fx*s,gc.position.y+.2,az+fz*s),Math.random()<.5?0xb35bff:0xf0dcff,2,4,.5);
 debris(_r1.set(gx,gy+.3,gz),0x5a5048,TOUCH?5:10,7);glow(r.c,30,.4,0xd6a0ff);bhDrone(7.6);if(gridDirty){gridDirty=false;buildGrid()}}
function riftPull(r,dt,s){const c=r.c,R=26;
 if(riftP.length<(TOUCH?40:120))for(let n=0;n<(TOUCH?2:5);n++){const a=rand(0,6.28),rr=rand(3,13),m=new THREE.Mesh(pGeo,pm(Math.random()<.55?0xb35bff:Math.random()<.5?0xf0dcff:0x5a1aa0));
  m.position.set(c.x+Math.cos(a)*rr,c.y+rand(-4.5,4),c.z+Math.sin(a)*rr);m.scale.setScalar(rand(.8,2.2));scene.add(m);riftP.push({m,v:new V3(-Math.sin(a),rand(-.2,.2),Math.cos(a)).multiplyScalar(rand(3,7)),c,l:3})}
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=c.x-z.p.x,dy=c.y-(z.p.y+z.s),dz=c.z-z.p.z,dh=Math.hypot(dx,dz)||.01,d=Math.hypot(dh,dy),m_=z.type==='tank'?.55:1;let F;z.sprint=0;
  if(d<R){const k=(1-d/R)*s;F=(10+42*k)*m_;if(k>.12)z.vy+=((16+dy*4*k)*m_-z.vy*1.4)*dt;hurtZ(z,25*k*sc_()*dt,null,false)}else F=8*s*m_;
  z.v.x+=(dx/dh*F-dz/dh*F*.28)*dt;z.v.z+=(dz/dh*F+dx/dh*F*.28)*dt;const vl=Math.hypot(z.v.x,z.v.z);if(vl>18){z.v.x*=18/vl;z.v.z*=18/vl}
  if(d<2.6&&!z.dead){if(inVoid){_r1.set(z.p.x,z.p.y+z.s,z.p.z);burst(_r1,0xb35bff,6,4,.4);hurtZ(z,1e7,null,false)}else banish(z,r)}}
 for(let i=corpses.length-1;i>=0;i--){const q=corpses[i];if(q.sink>0)continue;const dx=c.x-q.p.x,dy=c.y-q.p.y-.4,dz=c.z-q.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;const k=Math.max(.25,1-d/R)*s;
  if(d<3.4){if(q.s0==null){q.s0=q.g.scale.x;q.sh=1}q.sh-=dt*2.4;q.g.scale.setScalar(q.s0*Math.max(.04,q.sh));if(q.sh<=.08||d<1.2){scene.remove(q.g);disposeZ(q.z);corpses.splice(i,1);burst(c,0xb35bff,4,3,.4);continue}}
  q.v.x+=dx/d*34*k*dt;q.v.z+=dz/d*34*k*dt;if(k>.1)q.vy+=(20+dy*5*k-q.vy*1.2)*dt;q.w=q.w||rand(3,7);q.t=0}
 r.ripT-=dt;if(r.ripT<=0&&s>.5){r.ripT=TOUCH?.12:.07;const cand=[];
  for(const e of statics){const bb=e.b,d=Math.hypot(Math.max(bb.x0-c.x,0,c.x-bb.x1),Math.max(bb.y0-c.y,0,c.y-bb.top),Math.max(bb.z0-c.z,0,c.z-bb.z1));if(d<17)cand.push([e,d])}
  if(cand.length){cand.sort((a,b)=>a[1]-b[1]);const[e,d]=cand[Math.random()<.6?0:Math.random()*cand.length|0],bb=e.b,vol=(bb.x1-bb.x0)*(bb.top-bb.y0)*(bb.z1-bb.z0);
   if(d<9||vol<=40||!e.h0){const pr=ripStatic(e,c);if(pr)pr.v.y+=3}else erode(e,c)}}
 if(gridDirty&&T-gridT>.6){gridDirty=false;gridT=T;buildGrid()}
 for(let i=props.length-1;i>=0;i--){const pr=props[i],dx=c.x-pr.p.x,dy=c.y-pr.p.y,dz=c.z-pr.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;const k=Math.max(.2,1-d/R)*s,dh=Math.hypot(dx,dz)||.01,ext=Math.max(pr.e.x,pr.e.y,pr.e.z);
  if(d<2.2+ext*.45){if(pr.s0==null){pr.s0=pr.g.scale.x;pr.sh=1}pr.sh-=dt*2.6;pr.g.scale.setScalar(pr.s0*Math.max(.02,pr.sh));if(pr.sh<=.08||d<1.4){removeProp(pr);burst(c,0xb35bff,4,3,.4);continue}}
  pr.v.x+=(dx/d*32-dz/dh*9)*k*dt;pr.v.z+=(dz/d*32+dx/dh*9)*k*dt;if(k>.1)pr.v.y+=(22+dy*4*k-pr.v.y*1.2)*dt;if(d<3)pr.v.multiplyScalar(Math.max(0,1-dt*1.5));
  pr.w.x+=rand(-3,3)*dt*k*4;pr.w.z+=rand(-3,3)*dt*k*4;pr.sleep=false;pr.st=0}
 for(let i=slices.length-1;i>=0;i--){const q=slices[i],gp=q.g.position,dx=c.x-gp.x,dy=c.y-gp.y,dz=c.z-gp.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;
  q.t=Math.min(q.t,.95);q.vy=0;const sp=(6+30*(1-d/R))*s*dt;gp.x+=dx/d*sp;gp.y+=dy/d*sp;gp.z+=dz/d*sp;q.g.rotateOnWorldAxis(q.ax,dt*1.5);
  if(d<7){q.sh=(q.sh||1)-dt*1.6;q.g.scale.setScalar(Math.max(.02,q.sh));if(q.sh<=.08){scene.remove(q.g);q.g.traverse(o=>{if(o.geometry&&o.geometry!==pGeo)o.geometry.dispose()});slices.splice(i,1);burst(c,0xb35bff,6,4,.4)}}}
 for(const q of shots){const dx=c.x-q.p.x,dy=c.y-q.p.y,dz=c.z-q.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;if(d<1.2){q.dead=true;continue}const a=900/(d*d+1)*s*dt;q.v.x+=dx/d*a;q.v.y+=dy/d*a;q.v.z+=dz/d*a}
 for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];if(o.position.distanceTo(c)<14){burst(o.position,0xb36bff,3,2,.3);scene.remove(o);orbs.splice(i,1)}}
 for(const q of parts){const ps=q.m.position,dx=c.x-ps.x,dy=c.y-ps.y,dz=c.z-ps.z,d=Math.hypot(dx,dy,dz)||.01;if(d<R){const a=30*s*dt/d;q.v.x+=dx*a;q.v.y+=dy*a;q.v.z+=dz*a}}
 {const dx=c.x-P.pos.x,dz=c.z-P.pos.z,d=Math.hypot(dx,c.y-P.pos.y-1,dz)||.01,k=Math.max(0,1-d/R)*Math.min(1,s);nearBH=Math.max(nearBH,k*.8+.1);shake=Math.max(shake,.12*k+.04);
  }}
function riftSnap(r){if(r.q.length){let cn=0;for(const e of r.q){score+=e.sc;kills++;cn+=e.coin}r.q.length=0;dropCoins(new V3(P.pos.x,P.pos.y+1.4,P.pos.z),cn)}const c=r.c,R=14,dmg=420*sc_()*r.mult,gy=c.y-4.6;glow(c,40,.7,0xd6a0ff);glow(c,18,.35,0xffffff);burst(c,0xf0dcff,TOUCH?14:30,14,.6);burst(c,0xb35bff,TOUCH?14:30,10,.8);shake=Math.max(shake,1);
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-c.x,dz=z.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R+z.r)continue;const k=1-d/(R+z.r);if(!hurtZ(z,dmg*(.4+.6*k),null,false)){z.v.x+=dx/d*16*k;z.v.z+=dz/d*16*k;if(z.type!=='tank')z.vy=6*k}}
 for(const pr of props){const dx=pr.p.x-c.x,dz=pr.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R)continue;pImpulse(pr,null,_r2.set(dx/d*10,6,dz/d*10).multiplyScalar(Math.sqrt(pr.m)))}
 const rm=new THREE.Mesh(new THREE.RingGeometry(.8,1,64),rAdd(0xc07bff));rm.rotation.x=-Math.PI/2;rm.position.set(c.x,gy+.15,c.z);scene.add(rm);rings.push({m:rm,t:0,R:R*1.4});
 const rv=new THREE.Mesh(new THREE.RingGeometry(.8,1,64),rAdd(0xf0dcff));rv.position.copy(c);rv.lookAt(camera.position);scene.add(rv);rings.push({m:rv,t:0,R:10});
 const n=kills-r.k0;if(n>0)msg('Rift sealed',`${n} zombie${n>1?'s':''} erased by the void`,2.2)}
function updRift(dt){
 for(let i=rifts.length-1;i>=0;i--){const r=rifts[i],g=r.g;r.t+=dt;let s=1;g.rotation.y=Math.atan2(camera.position.x-r.c.x,camera.position.z-r.c.z);riftT.offset.y-=dt*.12;
  if(r.gc){r.gc.scale.z=r.gl*eo3(Math.min(1,(r.ph?9:r.t)/.18));r.gc.material.opacity=r.ph>=2?Math.max(0,.95-r.t*.25):.95}
  if(r.ph===0){const k=Math.min(1,r.t/.3);g.scale.set(.05,.02+.98*eo3(k),1);s=0;if(r.t>=.3){r.ph=1;r.t=0;sfx.bhOpen();shake=Math.max(shake,.6);glow(r.c,26,.5,0xb35bff)}}
  else if(r.ph===1){const k=Math.min(1,r.t/.5);g.scale.set(.05+.95*eo3(k),1,1);s=k;if(r.t>=.5){r.ph=2;r.t=0;if(!inVoid)msg('The rift is open','Walk into it to enter the Void',2.2)}}
  else if(r.ph===2){g.scale.set(1+Math.sin(T*7)*.05+Math.sin(T*17)*.02,1,1);if(r.t>=6.2){r.ph=3;r.t=0;sfx.riftClose()}}
  else{const k=Math.min(1,r.t/.55);g.scale.set(Math.max(.01,1-eio(k)),1+k*.08,1);s=2.2;if(r.t>=.55){riftSnap(r);killRift(r);rifts.splice(i,1);continue}}
  r.cr.material.opacity=(.5+.5*Math.random())*Math.min(1,g.scale.x*1.5);r.halo.material.opacity=(.45+.2*Math.sin(T*5))*Math.min(1,g.scale.x*2+.3);r.aura.material.opacity=.4+.2*Math.sin(T*9);
  if(s>0)riftPull(r,dt,s);
  if(!inVoid&&r.ph>=1&&r.ph<3&&g.scale.x>.5&&Math.hypot(P.pos.x-r.c.x,P.pos.z-r.c.z)<1.7&&P.pos.y<r.c.y+2){enterVoid(r);break}}
 for(let i=riftP.length-1;i>=0;i--){const q=riftP[i],ps=q.m.position,dx=q.c.x-ps.x,dy=q.c.y-ps.y,dz=q.c.z-ps.z,d=Math.hypot(dx,dy,dz)||.01;q.l-=dt;const a=(80/(d*d+.5)+9)*dt;
  q.v.x+=dx/d*a;q.v.y+=dy/d*a;q.v.z+=dz/d*a;q.v.multiplyScalar(1-dt*.4);ps.addScaledVector(q.v,dt);if(d<2.5)q.m.scale.multiplyScalar(1-dt*3);if(d<.8||q.l<=0||!rifts.length){scene.remove(q.m);riftP.splice(i,1)}}}
function ultPose(g,idle){const p=1-ultT/RIFT_D,up=_pb,dn=_pc,j=p<.5?Math.sin(T*90)*.006*Math.min(1,p/.4):0;
 poseSet(up,GP.x-.1,GP.y+.26,GP.z+.06,2.55,0,.22);poseSet(dn,GP.x-.04,GP.y-.3,GP.z-.24,-.75,0,0);
 let A,B,t;if(p<.5){A=idle;B=up;t=eo3(Math.min(1,p/.3))}else if(p<.6){A=up;B=dn;t=esl((p-.5)/.1)}else if(p<.82){A=dn;B=dn;t=0}else{A=dn;B=idle;t=eio((p-.82)/.18)}
 const L=i=>A[i]+(B[i]-A[i])*t;g.position.set(L(0)+j,L(1)+j,L(2));g.rotation.set(L(3),L(4),L(5));
 if(p<.5)swCX=.035*Math.min(1,p/.3);else if(p<.75)swCX=-.09*Math.sin((p-.5)/.25*Math.PI);
 const q=(p-.5)/.16;if(q>0&&q<1){const sp=esl(Math.min(1,q/.62));trail.visible=true;trail.geometry=trB;trail.material.opacity=Math.sin(q*Math.PI);trail.scale.set(.7,1.35,1);trail.position.set(.02,-.02,-.6);trail.rotation.z=Math.PI/2+.1-sp*(Math.PI+.2)}else trail.visible=false;
 if(p<.5&&Math.random()<.5){camera.getWorldDirection(_r2);_r1.copy(camera.position).addScaledVector(_r2,1.4);_r1.x+=rand(-.6,.6);_r1.y+=rand(.2,.9);_r1.z+=rand(-.6,.6);burst(_r1,Math.random()<.5?0xb35bff:0xf0dcff,1,1,.3)}}
function hudRift(i){const own=inv.includes('void'),cd=skCD[i],act=rifts.length>0||ultT>0,k=own+'|'+act+'|'+Math.ceil(cd)+'|'+Math.round(cd/SK[i].cd*40)+'|'+(cur==='void');if(k===skKey[i])return;skKey[i]=k;
 for(const o of skEls[i]){o.e.classList.toggle('hide',!own);o.cd.style.height=(cd/SK[i].cd*100)+'%';o.s.textContent=cd>0?Math.ceil(cd):'';o.s.style.fontSize='';o.e.classList.toggle('on',act);o.e.classList.toggle('rdy',cd<=0&&!act);o.e.classList.toggle('dim',cur!=='void'&&!act)}}

