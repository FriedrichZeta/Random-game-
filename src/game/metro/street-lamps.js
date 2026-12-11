/* Metro City nights: street lamps light the ground around them (a few real lights follow the lamps nearest to you, every lamp gets a soft pool of light on the road), the roads are wet on most nights and reflect the lamps as long streaks, and building windows go dark one by one as the night goes on. */
var NL={lights:[],pool:null,strk:null,P:null,tx:null,t:0,wet:0,wetT:1,on:false,first:true},_nlc=null,_nlo=null,_nli=[];
function nlWet(w){if(!MC||!MC.asph)return;for(const m of[MC.asph,MC.pave]){if(!m)continue;if(m.isMeshPhongMaterial){m.shininess=8+52*w;m.specular.setScalar(.083+.3*w)}m.color.setScalar(1-.25*w)}}
function nlBuild(lp){const n=lp.length/3|0;NL.lights.length=0;if(!n)return;NL.P=lp;if(!_nlc){_nlc=new THREE.Color();_nlo=new THREE.Object3D()}
 if(!NL.tx)NL.tx=tex(128,(g,S)=>{const r=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,S,S)});
 const mk=c=>{const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:NL.tx,color:c,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),n);m.frustumCulled=false;m.visible=false;m.renderOrder=2;world.add(m);return m},o=_nlo;
 NL.pool=mk(0xffc078);for(let i=0;i<n;i++){o.position.set(lp[i*3],.025,lp[i*3+2]);o.rotation.set(0,0,0);o.scale.set(11,1,11);o.updateMatrix();NL.pool.setMatrixAt(i,o.matrix)}NL.pool.instanceMatrix.needsUpdate=true;
 NL.strk=mk(0xffffff);NL.strk.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<n;i++){o.position.set(0,-50,0);o.scale.set(0,0,0);o.updateMatrix();NL.strk.setMatrixAt(i,o.matrix);NL.strk.setColorAt(i,_nlc.setRGB(0,0,0))}
 if(!TOUCH)for(let i=0;i<6;i++){const l=new THREE.PointLight(0xffc888,0,19,1.4);l.position.set(0,-50,0);world.add(l);NL.lights.push(l)}}
function metroNight(dt){const nt=DN.nt;
 if(DN.st){const h=DN.h,sg=nt<.05?0:(h>=23||h<1.5)?1:h<5?2:0;if(sg!==DN.stg){DN.stg=sg;for(const[m,r]of DN.st)m.emissiveMap=r[sg]||r[0]}}
 if(nt>.05&&!NL.on){NL.on=true;NL.wetT=NL.first?1:(Math.random()<.6?1:.35);NL.first=false}else if(nt<.01&&NL.on)NL.on=false;
 const w=nt*NL.wetT;if(Math.abs(w-NL.wet)>.01||(w===0&&NL.wet!==0)){NL.wet=w;nlWet(w)}
 if(!NL.P||!NL.pool)return;const P_=NL.P,n=P_.length/3|0,e=camera.matrixWorld.elements,cx=e[12],cy=Math.max(.5,e[13]),cz=e[14],dark=nt>.02;
 NL.pool.visible=dark;NL.pool.material.opacity=nt*(TOUCH?.4:.24);
 /* the real lights jump to the lamps nearest the camera a few times a second and fade with distance, so the swap never shows */
 if(NL.lights.length){if(!dark||QL.lv>=2){for(const l of NL.lights)l.intensity=0}else{NL.t-=dt;if(NL.t<=0){NL.t=.25;_nli.length=0;for(let i=0;i<n;i++){const dx=P_[i*3]-cx,dz=P_[i*3+2]-cz;_nli.push([dx*dx+dz*dz,i])}_nli.sort((a,b)=>a[0]-b[0]);
   NL.lights.forEach((l,k)=>{const q=_nli[k];if(q){l.position.set(P_[q[1]*3],P_[q[1]*3+1]-.4,P_[q[1]*3+2])}else l.position.set(0,-50,0)})}
  for(const l of NL.lights){const d=Math.hypot(l.position.x-cx,l.position.z-cz);l.intensity=1.6*nt*Math.min(1,Math.max(0,(32-d)/10))}}}
 /* wet road: each lamp leaves a long streak on the road, stretched towards you like a real reflection on wet asphalt */
 const S=NL.strk,show=dark&&w>.02;S.visible=show;if(!show)return;S.material.opacity=w*.55;const o=_nlo;
 for(let i=0;i<n;i++){const lx=P_[i*3],ly=P_[i*3+1],lz=P_[i*3+2],dx=lx-cx,dz=lz-cz,d=Math.hypot(dx,dz);
  if(d<1.5||d>70){o.position.set(0,-50,0);o.scale.set(0,0,0);_nlc.setRGB(0,0,0)}else{const f=cy/(cy+ly),fd=Math.pow(1-d/70,1.5);
   o.position.set(cx+dx*f,.03,cz+dz*f);o.rotation.set(0,Math.atan2(dx,dz),0);o.scale.set(.9+d*.012,1,Math.min(14,1.5+d*.35));_nlc.setRGB(fd,fd*.78,fd*.5)}
  o.updateMatrix();S.setMatrixAt(i,o.matrix);S.setColorAt(i,_nlc)}
 S.instanceMatrix.needsUpdate=true;if(S.instanceColor)S.instanceColor.needsUpdate=true}
