/* ---------- physics ---------- */
const props=[],propMeshes=[],decals=[],shells=[],shots=[];
const UPV=new V3(0,1,0),_pq=new THREE.Quaternion(),_pq2=new THREE.Quaternion(),_pv=new V3(),_pv2=new V3(),_pm=new THREE.Matrix4(),_sd=new V3(),_sh=new V3(),_fn=new V3(),_ex=new V3(),_ex2=new V3(),bray=new THREE.Raycaster();
let PK=null;
function propKit(){if(PK)return PK;
 const M={red:L_({color:0xb8261c}),dark:L_({color:0x2a2628}),yel:L_({color:0xf2c94c}),blue:L_({color:0x2d5c8c}),rub:L_({color:0x1d1c20}),org:L_({color:0xff6a1a}),wht:L_({color:0xf2eee6})};
 const cyl=new THREE.CylinderGeometry(.32,.32,.95,14),ring=new THREE.CylinderGeometry(.335,.335,.05,14),band=new THREE.CylinderGeometry(.326,.326,.16,14),crG=boxGeo(.8,.8,.8,.8),
  torG=new THREE.TorusGeometry(.3,.13,8,18).rotateX(Math.PI/2),coneG=new THREE.ConeGeometry(.2,.6,12),strG=new THREE.CylinderGeometry(.078,.112,.1,12),baseG=new THREE.BoxGeometry(.46,.06,.46);
 const mk=parts=>{const g=new THREE.Group();for(const[geo,mat,y]of parts){const m=new THREE.Mesh(geo,mat);m.position.y=y||0;m.castShadow=!TOUCH;m.receiveShadow=true;g.add(m)}return g};
 PK={crate:{h:[.4,.4,.4],m:2,snd:'wood',make:()=>mk([[crG,mats.crate]])},
  xbarrel:{h:[.32,.475,.32],m:4,snd:'metal',ex:1,make:()=>mk([[cyl,M.red],[ring,M.dark,.3],[ring,M.dark,-.3],[band,M.yel]])},
  drum:{h:[.32,.475,.32],m:5,snd:'metal',make:()=>mk([[cyl,M.blue],[ring,M.dark,.3],[ring,M.dark,-.3]])},
  tire:{h:[.43,.13,.43],m:1.5,snd:'rubber',bn:.5,make:()=>mk([[torG,M.rub]])},
  cone:{h:[.23,.33,.23],m:.6,snd:'plastic',make:()=>mk([[coneG,M.org,.03],[strG,M.wht,.06],[baseG,M.org,-.3]])}};
 return PK}
function pExt(pr){_pm.makeRotationFromQuaternion(pr.g.quaternion);const m=_pm.elements,h=pr.h,e=pr.e;
 e.x=Math.abs(m[0])*h.x+Math.abs(m[4])*h.y+Math.abs(m[8])*h.z;e.y=Math.abs(m[1])*h.x+Math.abs(m[5])*h.y+Math.abs(m[9])*h.z;e.z=Math.abs(m[2])*h.x+Math.abs(m[6])*h.y+Math.abs(m[10])*h.z;return m}
function clearProps(){for(const q of props)scene.remove(q.g);props.length=propMeshes.length=0;for(const q of shells)shDrop(q);shells.length=0;for(const q of decals){scene.remove(q.m);q.m.material.dispose()}decals.length=0;shots.length=0}
function addProp(kind,x,z,y0,yaw){const k=propKit()[kind],g=k.make(),h=new V3(...k.h),pr={kind,k,g,h,p:new V3(x,y0+h.y,z),v:new V3(),w:new V3(),e:new V3(),m:k.m,hp:k.ex?45:0,ex:!!k.ex,fuse:0,gr:true,gr2:false,st:0,sleep:true,sT:0};
 g.position.copy(pr.p);g.rotation.y=yaw;scene.add(g);g.traverse(o=>{if(o.isMesh){o.userData.prop=pr;propMeshes.push(o)}});pExt(pr);props.push(pr);return pr}
function propFloor(x,z,r){let y=0;for(const b of boxes){if(x+r<=b.x0||x-r>=b.x1||z+r<=b.z0||z-r>=b.z1)continue;if(b.top>.3)return -1;y=Math.max(y,b.top)}return y}
function spawnProps(id){clearProps();const L=id==='metro'?[['cone',16],['crate',5],['drum',4],['tire',4],['xbarrel',3]]:id==='port'?[['xbarrel',14],['drum',8],['crate',12],['tire',6],['cone',6]]:id==='city'?[['xbarrel',7],['drum',4],['tire',6],['cone',9],['crate',4]]:id==='hospital'?[['xbarrel',5],['drum',3],['crate',6],['cone',3]]:[['crate',6],['xbarrel',5],['drum',3]],sc=TOUCH?.65:1;
 for(const[kind,n]of L)for(let c=0,tries=0;c<Math.round(n*sc)&&tries<500;tries++){const x=rand(-A+4,A-4),z=rand(-A+4,A-4);if(Math.hypot(x,z)<7||Math.hypot(x-CH.x,z-CH.z)<3||homeZone(x,z))continue;
  const y0=propFloor(x,z,.7);if(y0<0||props.some(q=>Math.hypot(q.p.x-x,q.p.z-z)<1.5))continue;addProp(kind,x,z,y0,rand(0,6.28));c++;
  if(kind==='xbarrel'&&Math.random()<.5){const a=rand(0,6.28),x2=x+Math.cos(a)*.72,z2=z+Math.sin(a)*.72,y2=propFloor(x2,z2,.4);if(y2>=0){addProp('xbarrel',x2,z2,y2,0);c++}}}}
function pImpulse(pr,pt,J){pr.v.addScaledVector(J,1/pr.m);if(pt){_pv.subVectors(pt,pr.p).cross(J);pr.w.addScaledVector(_pv,1/(pr.m*.12))}pr.sleep=false;pr.st=0}
function propAt(p,pad){for(const pr of props)if(Math.abs(p.x-pr.p.x)<pr.e.x+pad&&Math.abs(p.y-pr.p.y)<pr.e.y+pad&&Math.abs(p.z-pr.p.z)<pr.e.z+pad)return pr;return null}
function propTop(x,z,r,feet){let g=0;for(const pr of props){const t=pr.p.y+pr.e.y;if(t>feet+.45||t<=g)continue;if(Math.abs(x-pr.p.x)<pr.e.x+r*.5&&Math.abs(z-pr.p.z)<pr.e.z+r*.5)g=t}return g}
function pSnd(pr,v){if(!ac||T-pr.sT<.09)return;pr.sT=T;const dd=Math.hypot(pr.p.x-P.pos.x,pr.p.z-P.pos.z),vol=Math.min(1,v/8)*Math.max(0,1-dd/35);if(vol<.03)return;const s=pr.k.snd;
 if(s==='metal'){tone(rand(170,260),rand(130,170),.35,.12*vol,'triangle');nz(.15,2400,3,.12*vol)}else if(s==='wood'){nz(.12,450,.9,.35*vol,'lowpass');tone(120,70,.1,.18*vol,'sine')}
 else if(s==='rubber')tone(95,60,.14,.22*vol,'sine');else if(s==='conc'){nz(.18,300,.7,.4*vol,'lowpass');tone(80,45,.15,.2*vol,'sine')}else{nz(.08,1200,.8,.2*vol);tone(300,200,.06,.06*vol,'triangle')}}
function stepProp(pr,dt){const p=pr.p,e=pr.e;pr.v.y-=20*dt;p.addScaledVector(pr.v,dt);
 const wl=pr.w.length();if(wl>25)pr.w.multiplyScalar(25/wl);if(wl>1e-3){_pq.setFromAxisAngle(_pv.copy(pr.w).divideScalar(wl),Math.min(wl,25)*dt);pr.g.quaternion.premultiply(_pq)}
 const m=pExt(pr);let gr=pr.gr2,impV=0;
 for(const b of boxes){if(p.x+e.x<=b.x0||p.x-e.x>=b.x1||p.z+e.z<=b.z0||p.z-e.z>=b.z1||p.y+e.y<=b.y0||p.y-e.y>=b.top)continue;
  const ox=Math.min(p.x+e.x-b.x0,b.x1-p.x+e.x),oz=Math.min(p.z+e.z-b.z0,b.z1-p.z+e.z),oy=b.top-(p.y-e.y);
  if(oy<=Math.min(ox,oz)+.05){p.y+=oy;gr=true}
  else if(ox<oz){const sg=p.x<(b.x0+b.x1)/2?-1:1;p.x+=sg*ox;if(pr.v.x*sg<0){impV=Math.max(impV,Math.abs(pr.v.x));pr.v.x*=-.3;pr.w.multiplyScalar(.7)}}
  else{const sg=p.z<(b.z0+b.z1)/2?-1:1;p.z+=sg*oz;if(pr.v.z*sg<0){impV=Math.max(impV,Math.abs(pr.v.z));pr.v.z*=-.3;pr.w.multiplyScalar(.7)}}}
 if(p.y-e.y<=0){p.y=e.y;gr=true}
 if(gr&&pr.v.y<0){const iv=-pr.v.y;impV=Math.max(impV,iv);pr.v.y=iv>2.2?iv*(pr.k.bn||.25):0;if(iv>2.2){pr.w.x+=rand(-1,1)*iv*.35;pr.w.z+=rand(-1,1)*iv*.35}}
 pr.gr=gr;
 if(gr){const f=Math.max(0,1-dt*(pr.fr||(pr.kind==='tire'?2.5:5)));pr.v.x*=f;pr.v.z*=f;pr.w.multiplyScalar(Math.max(0,1-dt*3.5));
  if(pr.w.lengthSq()<9){const u=[m[1],m[5],m[9]];let bi=0;for(let i=1;i<3;i++)if(Math.abs(u[i])>Math.abs(u[bi]))bi=i;
   _pv.set(m[bi*4],m[bi*4+1],m[bi*4+2]).multiplyScalar(Math.sign(u[bi])||1);_pq.setFromUnitVectors(_pv,UPV);_pq2.copy(_pq).multiply(pr.g.quaternion);pr.g.quaternion.slerp(_pq2,Math.min(1,dt*6))}}
 else pr.w.multiplyScalar(Math.max(0,1-dt*.2));
 if(gr&&pr.v.lengthSq()<.02&&pr.w.lengthSq()<.02){pr.st+=dt;if(pr.st>.7){pr.sleep=true;pr.v.set(0,0,0);pr.w.set(0,0,0)}}else pr.st=0;
 if(pr.kind==='rip'&&pr.h.y>.5){const sp=Math.hypot(pr.v.x,pr.v.y,pr.v.z);if(sp>3)for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;if(Math.abs(z.p.x-p.x)<e.x+z.r&&Math.abs(z.p.z-p.z)<e.z+z.r&&z.p.y<p.y+e.y&&z.p.y+z.s*2>p.y-e.y){if(!hurtZ(z,sp*45*dt,null,false)){z.v.x+=pr.v.x*.5*dt*10;z.v.z+=pr.v.z*.5*dt*10}}}}
 if(impV>2.5)pSnd(pr,impV);if(p.y<-5){p.set(0,-50,0);pr.sleep=true}
 pr.g.position.copy(p)}
function propPairs(){for(let i=0;i<props.length;i++){const a=props[i];for(let j=i+1;j<props.length;j++){const b=props[j];if(a.sleep&&b.sleep)continue;
 const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,ox=a.e.x+b.e.x-Math.abs(dx),oy=a.e.y+b.e.y-Math.abs(dy),oz=a.e.z+b.e.z-Math.abs(dz);if(ox<=0||oy<=0||oz<=0)continue;
 const ia=a.sleep?0:1/a.m,ib=b.sleep?0:1/b.m,sm=ia+ib;if(!sm)continue;let n;
 if(oy<ox&&oy<oz){n=_pv.set(0,Math.sign(dy)||1,0);a.p.y-=n.y*oy*ia/sm;b.p.y+=n.y*oy*ib/sm;if(dy>0)b.gr2=true;else a.gr2=true}
 else if(ox<oz){n=_pv.set(Math.sign(dx)||1,0,0);a.p.x-=n.x*ox*ia/sm;b.p.x+=n.x*ox*ib/sm}
 else{n=_pv.set(0,0,Math.sign(dz)||1);a.p.z-=n.z*oz*ia/sm;b.p.z+=n.z*oz*ib/sm}
 const rv=(b.v.x-a.v.x)*n.x+(b.v.y-a.v.y)*n.y+(b.v.z-a.v.z)*n.z;
 if(rv<0){const ja=1/a.m,jb=1/b.m,jj=-1.2*rv/(ja+jb);a.v.addScaledVector(n,-jj*ja);b.v.addScaledVector(n,jj*jb);if(rv<-1.5){a.sleep=b.sleep=false;a.st=b.st=0}if(rv<-2.5)pSnd(a,-rv)}}}}
function bodyVsProps(pos,r,h,vel,mass){for(const pr of props){const e=pr.e,p=pr.p;if(pos.y>=p.y+e.y-.05||pos.y+h<=p.y-e.y)continue;
 const dx=pos.x-p.x,dz=pos.z-p.z,ox=e.x+r-Math.abs(dx),oz=e.z+r-Math.abs(dz);if(ox<=0||oz<=0)continue;
 const sh=mass/(mass+pr.m);let nx=0,nz=0,pen;if(ox<oz){nx=Math.sign(dx)||1;pen=ox}else{nz=Math.sign(dz)||1;pen=oz}
 p.x-=nx*pen*sh;p.z-=nz*pen*sh;pos.x+=nx*pen*(1-sh);pos.z+=nz*pen*(1-sh);pr.g.position.copy(p);
 const vn=-(vel.x*nx+vel.z*nz);if(vn>.5){const pv=-(pr.v.x*nx+pr.v.z*nz);if(pv<vn*1.1){const dv=vn*1.1-pv;pr.v.x-=nx*dv;pr.v.z-=nz*dv;
  if(vn>3.5){pr.v.y+=vn*.18;pr.w.x+=rand(-1,1)*vn*.5;pr.w.z+=rand(-1,1)*vn*.5;pr.w.y+=rand(-2,2);pSnd(pr,vn)}}}
 pr.sleep=false;pr.st=0}}
const scorchT=tex(64,(g,sz)=>{const r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(12,9,8,.9)');r.addColorStop(.55,'rgba(22,17,15,.55)');r.addColorStop(1,'rgba(22,17,15,0)');g.fillStyle=r;g.fillRect(0,0,sz,sz)}),decalG=new THREE.PlaneGeometry(1,1);
function scorch(pos,R){const gy=Math.max(groundAt(pos.x,pos.z,.1,pos.y+.2),0);if(pos.y-gy>1.6)return;if(decals.length>=10){const o=decals.shift();scene.remove(o.m);o.m.material.dispose()}
 const m=new THREE.Mesh(decalG,new THREE.MeshBasicMaterial({map:scorchT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));m.rotation.set(-Math.PI/2,0,rand(0,6.28));m.scale.setScalar(R*1.15);m.position.set(pos.x,gy+.025,pos.z);scene.add(m);decals.push({m,l:16})}
function puffs(pos,R){for(let i=0;i<(TOUCH?2:4)&&smokes.length<90;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeT,transparent:true,depthWrite:false,opacity:0}));
 sp.position.set(pos.x+rand(-1,1),pos.y+rand(0,1),pos.z+rand(-1,1));sp.userData={l:0,m:rand(1.8,3),b:rand(1.2,R*.45),v:rand(.8,1.8),dx:rand(-.4,.4)};sp.scale.setScalar(sp.userData.b);scene.add(sp);smokes.push(sp)}}
function sparks(pos,n,c,cnt,sp){for(let i=0;i<cnt;i++){if(parts.length>PCAP)pDrop(parts.shift());const q=pNew(c),m=q.m;m.position.copy(pos);m.scale.setScalar(rand(.4,1.1));scene.add(m);
 q.v.set(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(.75).add(n).normalize().multiplyScalar(sp*rand(.4,1.2));q.l=rand(.2,.5);parts.push(q)}}
function debris(pos,c,cnt,sp){for(let i=0;i<cnt;i++){if(parts.length>PCAP)pDrop(parts.shift());const q=pNew(c),m=q.m;m.position.copy(pos);m.scale.set(rand(1.5,4),rand(1,3),rand(1.5,4));scene.add(m);
 q.v.set(rand(-1,1),rand(.3,1.5),rand(-1,1)).normalize().multiplyScalar(sp*rand(.5,1.2));q.l=rand(1.6,2.8);q.w=rand(-12,12);parts.push(q)}}
let shellG=null;const shFree={b:[],s:[],n:[]},shDrop=q=>{scene.remove(q.m);shFree[q.k].push(q)};
function ejectShell(kind){if(shells.length>(TOUCH?14:40))shDrop(shells.shift());
 if(!shellG)shellG={b:new THREE.CylinderGeometry(.011,.011,.045,6),s:new THREE.CylinderGeometry(.02,.02,.07,8),n:new THREE.CylinderGeometry(.015,.015,.075,6),mb:std(0xd0a040,.9,.3),ms:L_({color:0xb02a22})};
 const big=kind==='g',sk=big?'s':kind==='n'?'n':'b',q=shFree[sk].pop()||{k:sk,m:new THREE.Mesh(shellG[sk],big?shellG.ms:shellG.mb),v:new V3(),w:new V3()},m=q.m;camera.updateMatrixWorld();
 m.position.set(.22,-.14,-.45).applyMatrix4(camera.matrixWorld);const r=_pv.set(1,0,0).transformDirection(camera.matrixWorld),u=_pv2.set(0,1,0).transformDirection(camera.matrixWorld);
 const v=q.v.set(0,0,0).addScaledVector(r,rand(2,3.2)).addScaledVector(u,rand(1.2,2.4)).add(P.vel).addScaledVector(P.vel,-.1);m.rotation.set(rand(0,6),rand(0,6),rand(0,6));scene.add(m);
 q.w.set(rand(-20,20),rand(-20,20),rand(-20,20));q.l=TOUCH?2.5:5;q.b=0;q.big=big;q.rest=false;shells.push(q)}
const SHOTMAX=200,shotPos=new Float32Array(SHOTMAX*6),shotCol=new Float32Array(SHOTMAX*6),shotGeo=new THREE.BufferGeometry();
shotGeo.setAttribute('position',new THREE.BufferAttribute(shotPos,3));shotGeo.setAttribute('color',new THREE.BufferAttribute(shotCol,3));
const shotLines=new THREE.LineSegments(shotGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));shotLines.frustumCulled=false;scene.add(shotLines);
const faceN=h=>h.face?_fn.copy(h.face.normal).transformDirection(h.object.matrixWorld):null;
const _hipV=new V3();function updShots(dt){if(!shots.length){shotGeo.setDrawRange(0,0);return}
 const list=solids.concat(propMeshes);for(const z of zombies)list.push(z.hit);if(PEACE()){for(const q of npcs)list.push(q.hm);for(const S of trSets)if(S.list.length)list.push(S.body);for(const q of RNG.t)list.push(q.hm[0],q.hm[1])}let n=0;
 for(let i=shots.length-1;i>=0;i--){const b=shots[i];if(b.dead){shots.splice(i,1);continue}
  b.v.y-=b.g*dt;const sp=b.v.length(),step=sp*dt;_sd.copy(b.v).divideScalar(sp);bray.set(b.p,_sd);bray.far=step;let end=null,ric=false;
  for(const h of bray.intersectObjects(list,false)){const ud=h.object.userData,z=ud.z;
   if(z){if(z.dead||b.hs.has(z))continue;b.hs.add(z);z.head.getWorldPosition(_sh);const head=h.point.distanceTo(_sh)<.34*z.s*(TOUCH?1.25:1);z.L.hip.getWorldPosition(_hipV);const leg=!head&&h.point.y<_hipV.y,fm=RL.fall(b)*(leg?.75:1),k=hurtZ(z,b.dmg*(head?b.hm||2:1)*fm,_sd,head);if(leg&&!k)RL.leg(z,b.dmg*fm);
    if(b.burn&&!k)ignite(z,b.burn,3);if(b.fx)fgHit(b,z,h.point,k);zWound(z,b.dmg);if(head&&k&&b.dmg>=100&&z.headP.visible){z.headP.visible=false;burst(_sh,0x7fb050,18,6,.8);burst(_sh,0x3a2a22,8,5,.8)}if(k)lastKillT=T;hitT=.18;$('hit').className=(T-lastKillT<.2?'k':'')+(head?' h':'');burst(h.point,0x7fb050,4,4,.3);if(head&&!k)score+=5;if(k)sfx.kill(head);else if(T-lastHitS>.04){head?sfx.hitH():sfx.hit();lastHitS=T}
    if(--b.pierce<=0){end=h.point;break}}
   else if(ud.vl){const nn=faceN(h)||UPV;trHit(ud.vl[h.instanceId],h.point);sparks(h.point,nn,0xffd080,6,6);s3(h.point,()=>sfx.ric(h.point),{roll:0,dur:.4});end=h.point;break}
   else if(ud.rng){const nn=faceN(h)||UPV;rngHit(ud.rng);sparks(h.point,nn,0xffe0a0,6,6);end=h.point;break}
   else if(ud.npc){const q=ud.npc;if(b.hs.has(q))continue;b.hs.add(q);npcHit(q,h.point);burst(h.point,0xffe8d0,4,3,.25);end=h.point;break}
   else if(ud.prop){const pr=ud.prop;if(!pr.g.parent)continue;pImpulse(pr,h.point,_pv2.copy(_sd).multiplyScalar(b.dmg*.06));const nn=faceN(h)||UPV,mt=pr.k.snd==='metal';propHole(pr,h.point,nn,.1+b.dmg*.002);
    sparks(h.point,nn,mt?0xffd080:pr.k.snd==='wood'?0xc98a58:0x3a3a3a,mt?6:4,mt?6:3);if(mt)pSnd(pr,5);if(pr.ex&&!pr.fuse){pr.hp-=b.dmg;if(pr.hp<=0)pr.fuse=.06}end=h.point;break}
   else{const nn=faceN(h);
    if(nn&&!b.pel&&b.ric<1&&-_sd.dot(nn)<.3&&Math.random()<.6){b.v.reflect(nn).multiplyScalar(.6);b.dmg*=.5;b.ric++;b.p.copy(h.point).addScaledVector(nn,.03);sparks(h.point,nn,0xffe0a0,6,7);s3(h.point,()=>sfx.ric(h.point),{roll:0,dur:.4});ric=true;break}
    sparks(h.point,nn||UPV,b.burn?0xff7a20:0xc98a58,b.pel?2:5,4);sparks(h.point,nn||UPV,0xffc060,2,6);if(nn)bulletHole(h.point,nn,b.dmg);end=h.point;break}}
  if(b.burn&&Math.random()<.35)burst(b.p,Math.random()<.5?0xff7a20:0xffc040,1,.6,.25);
  if(end){b.d+=b.p.distanceTo(end);b.p.copy(end);b.dead=true}else if(!ric){b.p.addScaledVector(_sd,step);b.d+=step}
  b.t+=dt;if(b.t>1.2||b.p.y<-2){shots.splice(i,1);continue}
  if(n<SHOTMAX){const ok=Math.max(0,1-b.t/.07),L=Math.min(b.d,sp*.018),hx=b.p.x+b.o.x*ok,hy=b.p.y+b.o.y*ok,hz=b.p.z+b.o.z*ok,j=n*6;
   shotPos[j]=hx-_sd.x*L;shotPos[j+1]=hy-_sd.y*L;shotPos[j+2]=hz-_sd.z*L;shotPos[j+3]=hx;shotPos[j+4]=hy;shotPos[j+5]=hz;
   shotCol[j]=b.c.r*.06;shotCol[j+1]=b.c.g*.06;shotCol[j+2]=b.c.b*.06;shotCol[j+3]=b.c.r;shotCol[j+4]=b.c.g;shotCol[j+5]=b.c.b;n++}}
 shotGeo.attributes.position.needsUpdate=shotGeo.attributes.color.needsUpdate=true;shotGeo.setDrawRange(0,n*2)}
function updPhysics(dt){propPairs();
 for(let i=props.length-1;i>=0;i--){const pr=props[i];
  if(pr.fuse>0){pr.fuse-=dt;if(Math.random()<.7)burst(new V3(pr.p.x,pr.p.y+pr.e.y,pr.p.z),0xffa040,1,2,.3);
   if(pr.fuse<=0){scene.remove(pr.g);props.splice(i,1);pr.g.traverse(o=>{const k=propMeshes.indexOf(o);if(k>=0)propMeshes.splice(k,1)});explode(pr.p.clone(),130*sc_(),5.2,{hurt:40});continue}}
  if(pr.life!==undefined){pr.life-=dt;if(pr.life<=0){removeProp(pr);continue}}
  if(!pr.sleep)stepProp(pr,dt);pr.gr2=false}
 bodyVsProps(P.pos,.4,1.8,P.vel,6);for(const z of zombies)if(!(z.rise>0))bodyVsProps(z.p,z.r,1.8*z.s,z.v,z.type==='tank'?30:7);
 for(let i=shells.length-1;i>=0;i--){const q=shells[i],p=q.m.position;q.l-=dt;if(q.l<=0){shDrop(q);shells.splice(i,1);continue}if(q.rest)continue;
  q.v.y-=20*dt;p.addScaledVector(q.v,dt);q.m.rotation.x+=q.w.x*dt;q.m.rotation.y+=q.w.y*dt;q.m.rotation.z+=q.w.z*dt;
  if(solidAt(p)){p.x-=q.v.x*dt;p.z-=q.v.z*dt;q.v.x*=-.4;q.v.z*=-.4}
  const g=groundAt(p.x,p.z,.02,p.y)+.012;if(p.y<g){p.y=g;if(q.v.y<-1.2){if(q.b<3&&ac&&T-lastClink>.03){lastClink=T;const f=q.big?rand(400,520):rand(3200,4400),vv=.035/(q.b+1);tone(f,f*.97,.06,vv,'triangle');if(!q.big)tone(f*1.5,f*1.45,.04,vv*.6,'sine',.012)}
   q.v.y*=-.42;q.v.x*=.55;q.v.z*=.55;q.w.multiplyScalar(.5);q.b++}else{q.v.set(0,0,0);q.rest=1;q.m.rotation.x=0;q.m.rotation.z=Math.PI/2}}}
 for(let i=decals.length-1;i>=0;i--){const q=decals[i];q.l-=dt;q.m.material.opacity=Math.min(1,q.l/3);if(q.l<=0){scene.remove(q.m);q.m.material.dispose();decals.splice(i,1)}}}
function land(v){landD=Math.min(.32,v*.022);sfx.land(Math.min(1,v/12));if(v>9)burst(new V3(P.pos.x,P.pos.y+.05,P.pos.z),0xc8b090,6,3,.5);if(v>17)damage(Math.round((v-17)*5))}

