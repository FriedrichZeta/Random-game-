/* ---------- destruction & holes ---------- */
const holeT=tex(64,(g,sz)=>{g.clearRect(0,0,sz,sz);g.lineCap='round';for(let i=0;i<9;i++){let x=32,y=32,a=rand(0,6.28);g.strokeStyle=`rgba(25,18,14,${rand(.45,.85)})`;g.lineWidth=rand(.8,2);g.beginPath();g.moveTo(x,y);const L=rand(12,30);for(let q=0;q<L;q+=4){a+=rand(-.5,.5);x+=Math.cos(a)*4;y+=Math.sin(a)*4;g.lineTo(x,y)}g.stroke()}
 const r=g.createRadialGradient(32,32,0,32,32,13);r.addColorStop(0,'rgba(5,4,4,1)');r.addColorStop(.45,'rgba(15,12,10,.95)');r.addColorStop(.6,'rgba(190,170,140,.45)');r.addColorStop(1,'rgba(190,170,140,0)');g.fillStyle=r;g.beginPath();g.arc(32,32,13,0,7);g.fill()});
const woundT=tex(64,(g,sz)=>{g.clearRect(0,0,sz,sz);for(let i=0;i<7;i++){g.fillStyle=`rgba(${rand(60,90)|0},${rand(90,120)|0},35,${rand(.5,.9)})`;g.beginPath();g.arc(32+rand(-14,14),32+rand(-14,14),rand(2,5),0,7);g.fill()}
 const r=g.createRadialGradient(32,32,0,32,32,16);r.addColorStop(0,'rgba(8,4,2,1)');r.addColorStop(.45,'rgba(30,12,8,1)');r.addColorStop(.7,'rgba(90,110,40,.95)');r.addColorStop(1,'rgba(70,90,30,0)');g.fillStyle=r;g.beginPath();g.arc(32,32,16,0,7);g.fill()});
const decM=t=>new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const holeMat=decM(holeT),woundMat=decM(woundT),holeGeo=new THREE.PlaneGeometry(1,1),woundGeo=new THREE.PlaneGeometry(1,1);woundGeo.isSphereShared=true;
const HN=TOUCH?70:180,holeIM=new THREE.InstancedMesh(holeGeo,holeMat,HN),holes=new Array(HN).fill(null),_z0=new THREE.Matrix4().makeScale(0,0,0),_hq=new THREE.Quaternion(),_hq2=new THREE.Quaternion(),_hm=new THREE.Matrix4(),_hs=new V3(),ZV=new V3(0,0,1);let holeI=0;
holeIM.frustumCulled=false;for(let i=0;i<HN;i++)holeIM.setMatrixAt(i,_z0);scene.add(holeIM);
function addHole(p,n,sz){const i=holeI++%HN;_hq.setFromUnitVectors(ZV,n);_hq2.setFromAxisAngle(ZV,rand(0,6.28));_hq.multiply(_hq2);_hm.compose(_hs.copy(p).addScaledVector(n,.012),_hq,new V3(sz,sz,sz));holeIM.setMatrixAt(i,_hm);holeIM.instanceMatrix.needsUpdate=true;holes[i]={x:p.x,y:p.y,z:p.z,t:T}}
function hideHoles(b){let ch=false;for(let i=0;i<HN;i++){const h=holes[i];if(h&&h.x>b.x0-.1&&h.x<b.x1+.1&&h.z>b.z0-.1&&h.z<b.z1+.1&&h.y>b.y0-.1&&h.y<b.top+.1){holes[i]=null;holeIM.setMatrixAt(i,_z0);ch=true}}if(ch)holeIM.instanceMatrix.needsUpdate=true}
function clearHoles(){for(let i=0;i<HN;i++){holes[i]=null;holeIM.setMatrixAt(i,_z0)}holeIM.instanceMatrix.needsUpdate=true}
function bulletHole(p,n,dmg){addHole(p,n,.12+dmg*.0025);let c=0;for(const h of holes)if(h&&T-h.t<25&&Math.abs(h.x-p.x)<.4&&Math.abs(h.y-p.y)<.4&&Math.abs(h.z-p.z)<.4)c++;
 if(c>=6&&T-lastCrack>.4){lastCrack=T;addHole(p,n,rand(.8,1.25));debris(p.clone().addScaledVector(n,.15),0x8a8078,TOUCH?2:4,3);nz(.15,900,.8,.15)}}
function propHole(pr,p,n,sz){if(!pr.holes)pr.holes=[];if(pr.holes.length>=6)pr.g.remove(pr.holes.shift());const m=new THREE.Mesh(holeGeo,holeMat);m.scale.setScalar(sz);pr.g.updateMatrixWorld();
 m.position.copy(pr.g.worldToLocal(_hs.copy(p).addScaledVector(n,.012)));pr.g.add(m);m.lookAt(_hs.copy(p).add(n));m.rotateZ(rand(0,6.28));pr.holes.push(m)}
/* a wound decal where the bullet met the body, stuck to the bone it hit so it moves with the limb. Skinned bodies (Phase 10e) are tested
   against the capsules of their posed bones; anything else against its meshes */
function zWound(z,dmg){let hh;if(z.caps){z.g.updateMatrixWorld(true);hh=zCapHit(z,bray.ray,bray.far+.8)}else{if(!z.bm){z.bm=[];z.g.traverse(o=>{if(o.isMesh&&o!==z.hit)z.bm.push(o)})}const f=bray.far;bray.far=f+.8;hh=bray.intersectObjects(z.bm,false)[0];bray.far=f}if(!hh)return;
 if(!z.wd)z.wd=[];if(z.wd.length>=14){const o=z.wd.shift();o.parent&&o.parent.remove(o)}
 const n=hh.n||faceN(hh)||_pv2.copy(_sd).negate(),m=new THREE.Mesh(woundGeo,woundMat);m.scale.setScalar(.09+dmg*.0016);hh.object.updateMatrixWorld();
 m.position.copy(hh.object.worldToLocal(_hs.copy(hh.point).addScaledVector(n,.008)));hh.object.add(m);m.lookAt(_hs.copy(hh.point).add(n));m.rotateZ(rand(0,6.28));z.wd.push(m)}
function removeProp(pr){const i=props.indexOf(pr);if(i>=0)props.splice(i,1);scene.remove(pr.g);pr.g.traverse(o=>{const k=propMeshes.indexOf(o);if(k>=0)propMeshes.splice(k,1)})}
const chunkG=new THREE.BoxGeometry(1,1,1);
function spawnChunk(pos,mat,toward){if(props.length>(TOUCH?55:100))return;const sx=rand(.4,1),sy=sx*rand(.5,1),sz=sx*rand(.6,1.2),m=new THREE.Mesh(chunkG,mat),g=new THREE.Group();m.scale.set(sx,sy,sz);m.castShadow=!TOUCH;g.add(m);g.position.copy(pos);g.rotation.set(rand(0,3),rand(0,3),rand(0,3));scene.add(g);
 const pr={kind:'chunk',k:{snd:'conc',bn:.15},g,h:new V3(sx/2,sy/2,sz/2),p:pos.clone(),v:new V3(),w:new V3(rand(-4,4),rand(-4,4),rand(-4,4)),e:new V3(),m:Math.max(.5,sx*sy*sz*6),hp:0,ex:false,fuse:0,gr:false,gr2:false,st:0,sleep:false,sT:0,life:30};
 m.userData.prop=pr;propMeshes.push(m);pExt(pr);if(toward){_pv.subVectors(toward,pos).normalize();pr.v.addScaledVector(_pv,rand(3,6))}props.push(pr);return pr}
function ripSnd(){if(!ac||T-lastRipS<.15)return;lastRipS=T;nz(.6,260,.5,.45,'lowpass');tone(60,35,.5,.22,'sawtooth',0,350)}
function ripStatic(e,c){const i=statics.indexOf(e);if(i<0)return;statics.splice(i,1);const b=e.b,bi=boxes.indexOf(b);if(bi>=0)boxes.splice(bi,1);
 for(const o of statics.slice())if(o.b.y0>=b.top-.1&&o.b.x0<b.x1&&o.b.x1>b.x0&&o.b.z0<b.z1&&o.b.z1>b.z0)ripStatic(o,c);
 hideHoles(b);const ob=e.o;ob.traverse(m=>{const k=solids.indexOf(m);if(k>=0)solids.splice(k,1)});if(ob.parent)ob.parent.remove(ob);
 const hx=(b.x1-b.x0)/2,hy=(b.top-b.y0)/2,hz=(b.z1-b.z0)/2,cen=new V3(b.x0+hx,b.y0+hy,b.z0+hz),g=new THREE.Group();g.position.copy(cen);ob.position.sub(cen);g.add(ob);scene.add(g);
 const pr={kind:'rip',k:{snd:e.snd||'conc',bn:.12},g,h:new V3(hx,hy,hz),p:cen,v:new V3(),w:new V3(rand(-1,1),rand(-1,1),rand(-1,1)),e:new V3(),m:Math.min(80,Math.max(2,hx*hy*hz*4)),hp:0,ex:false,fuse:0,gr:false,gr2:false,st:0,sleep:false,sT:0};
 g.traverse(m=>{if(m.isMesh){m.userData.prop=pr;propMeshes.push(m)}});pExt(pr);props.push(pr);if(c){_pv.subVectors(c,cen).normalize();pr.v.addScaledVector(_pv,3);pr.v.y+=2}
 burst(cen,0x8a7a6a,TOUCH?4:8,4,.8);puffs(new V3(cen.x,b.y0+.3,cen.z),3);ripSnd();mapDamaged=true;gridDirty=true;return pr}
function setTop(e,t){const b=e.b,old=b.top;b.top=t;e.o.scale.y=(t-b.y0)/e.h0;e.o.position.y=b.y0+(t-b.y0)/2;
 for(const o of statics.slice())if(o!==e&&o.b.y0>=old-.15&&o.b.y0<old+.15&&o.b.x0<b.x1&&o.b.x1>b.x0&&o.b.z0<b.z1&&o.b.z1>b.z0)ripStatic(o,null);
 hideHoles({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y0:t,top:old+1});
 for(const m of world.children.slice()){if(!m.isMesh||m.isInstancedMesh||m.userData.st)continue;const q=m.position;if(q.x>b.x0-.3&&q.x<b.x1+.3&&q.z>b.z0-.3&&q.z<b.z1+.3&&q.y>t&&q.y<old+3){world.remove(m);const k=solids.indexOf(m);if(k>=0)solids.splice(k,1);burst(q,0x6a6a6a,3,3,.5)}}
 mapDamaged=true;if(t<1.9)gridDirty=true}
function erode(e,c){const b=e.b,np=new V3(clamp(c.x,b.x0,b.x1),clamp(c.y,b.y0,b.top),clamp(c.z,b.z0,b.z1)),n=new V3().subVectors(c,np),nl=n.length();
 if(nl<.01)n.set(0,1,0);else n.divideScalar(nl);const ax=Math.abs(n.x)>Math.abs(n.y)&&Math.abs(n.x)>Math.abs(n.z)?0:Math.abs(n.y)>Math.abs(n.z)?1:2,fn=new V3();fn.setComponent(ax,Math.sign(n.getComponent(ax))||1);
 const mat=e.o.material,hp=np.clone();for(let k=0;k<3;k++)if(k!==ax)hp.setComponent(k,clamp(hp.getComponent(k)+rand(-1.2,1.2),[b.x0,b.y0,b.z0][k]+.2,[b.x1,b.top,b.z1][k]-.2));
 addHole(hp,fn,rand(.7,1.4));spawnChunk(hp.clone().addScaledVector(fn,.6),mat,c);spawnChunk(new V3(clamp(c.x,b.x0+.4,b.x1-.4),b.top+.4,clamp(c.z,b.z0+.4,b.z1-.4)),mat,c);
 debris(hp,0x7a7068,TOUCH?2:4,4);ripSnd();const nt=b.top-rand(.25,.45);if(nt-b.y0<1.2)ripStatic(e,c);else setTop(e,nt)}
function bhDestroy(b,c,dt){b.ripT=(b.ripT||0)-dt;if(b.ripT>0)return;b.ripT=TOUCH?.14:.09;const cand=[];
 for(const e of statics){const bb=e.b,dx=Math.max(bb.x0-c.x,0,c.x-bb.x1),dy=Math.max(bb.y0-c.y,0,c.y-bb.top),dz=Math.max(bb.z0-c.z,0,c.z-bb.z1),d=Math.hypot(dx,dy,dz);if(d<9)cand.push([e,d])}
 if(!cand.length)return;const [e,d]=cand[Math.random()*cand.length|0],bb=e.b,vol=(bb.x1-bb.x0)*(bb.top-bb.y0)*(bb.z1-bb.z0);
 if(vol>40&&e.h0)erode(e,c);else if(d<6||Math.random()<.35)ripStatic(e,c)}

