/* ---------- void realm ---------- */
const voidBoxes=[],stashZ=[],voidRocks=[],sinkV=[],voidRet=new V3(),_vc=new THREE.Color(0x9a5cff),envS={};
let voidG=null,voidDisk=null,inVoid=false,voidT=0,voidQ=[],voidSp=0,voidExit=null,voidClr=false,voidHud='';
const vStoneT=tex(256,(g,sz)=>{g.fillStyle='#1d1428';g.fillRect(0,0,sz,sz);for(let i=0;i<40;i++){g.fillStyle=`rgba(${rand(30,60)|0},${rand(20,40)|0},${rand(50,85)|0},.5)`;g.fillRect(rand(0,sz),rand(0,sz),rand(10,50),rand(10,50))}grain(g,sz,2500,.08);
 g.lineCap='round';g.shadowColor='#b35bff';g.shadowBlur=6;for(let i=0;i<14;i++){let x=rand(0,sz),y=rand(0,sz),a=rand(0,6.28);g.strokeStyle='rgba(190,110,255,.9)';g.lineWidth=rand(1,2.5);g.beginPath();g.moveTo(x,y);for(let k=0;k<12;k++){a+=rand(-.6,.6);x+=Math.cos(a)*9;y+=Math.sin(a)*9;g.lineTo(x,y)}g.stroke()}g.shadowBlur=0},4);
function buildVoid(){voidG=new THREE.Group();const st=new THREE.MeshLambertMaterial({map:vStoneT,emissive:0xffffff,emissiveMap:vStoneT,emissiveIntensity:.35}),rock=new THREE.MeshLambertMaterial({color:0x2a1f38}),
  cry=new THREE.MeshLambertMaterial({color:0x9a5cff,emissive:0x6a20e0,emissiveIntensity:.85}),ad=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const top=new THREE.Mesh(new THREE.CylinderGeometry(VR+1.2,VR-1,2.4,48),st);top.position.set(VC.x,-1.2,VC.z);top.receiveShadow=true;voidG.add(top);
 const und=new THREE.Mesh(new THREE.ConeGeometry(VR-1,26,9,3),rock);und.rotation.x=Math.PI;und.position.set(VC.x,-15.4,VC.z);voidG.add(und);
 for(let i=0;i<7;i++){const a=i/7*6.28+rand(-.3,.3),m=new THREE.Mesh(new THREE.ConeGeometry(rand(2,4),rand(8,14),6),rock);m.rotation.x=Math.PI;m.position.set(VC.x+Math.cos(a)*(VR-5),-6,VC.z+Math.sin(a)*(VR-5));voidG.add(m)}
 const ring=new THREE.Mesh(new THREE.RingGeometry(VR-.25,VR+1,72),ad(0xb35bff,.55));ring.rotation.x=-Math.PI/2;ring.position.set(VC.x,.03,VC.z);voidG.add(ring);
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(VR+.4,VR+.4,2.6,72,1,true),ad(0x8a3cff,.1));wall.position.set(VC.x,1.3,VC.z);voidG.add(wall);
 const ok=(x,z,m)=>Math.hypot(x-VC.x,z-VC.z)>5&&Math.hypot(x-VC.x,z-VC.z-15)>4&&!voidBoxes.some(b=>x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m);
 for(let i=0;i<6;i++){let x,z,n=0;do{const a=i/6*6.28+rand(-.4,.4),r=rand(9,15);x=VC.x+Math.cos(a)*r;z=VC.z+Math.sin(a)*r}while(!ok(x,z,2)&&++n<20);
  const h=rand(4.5,7),c=new THREE.Mesh(new THREE.OctahedronGeometry(1,0),cry);c.scale.set(.85,h/2,.85);c.position.set(x,h/2-.3,z);c.rotation.y=rand(0,3);c.castShadow=true;voidG.add(c);
  for(let k=0;k<3;k++){const s=new THREE.Mesh(new THREE.OctahedronGeometry(1,0),cry),hh=rand(.8,1.8);s.scale.set(.35,hh,.35);s.position.set(x+rand(-1.2,1.2),hh*.6-.3,z+rand(-1.2,1.2));s.rotation.set(rand(-.4,.4),0,rand(-.4,.4));voidG.add(s)}
  voidBoxes.push({x0:x-.75,x1:x+.75,z0:z-.75,z1:z+.75,y0:0,top:h})}
 for(let i=0;i<5;i++){let x,z,n=0;const w=rand(2,3.4),d=rand(1.2,2),h=rand(1,1.5);do{const a=rand(0,6.28),r=rand(6,17);x=VC.x+Math.cos(a)*r;z=VC.z+Math.sin(a)*r}while(!ok(x,z,2.5)&&++n<20);
  const m=new THREE.Mesh(boxGeo(w,h,d,3),st);m.position.set(x,h/2,z);m.castShadow=m.receiveShadow=true;voidG.add(m);voidBoxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:0,top:h})}
 for(let i=0;i<(TOUCH?16:28);i++){const a=rand(0,6.28),r=rand(32,95),m=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1,4.5),0),rock),y=rand(-28,34);m.position.set(VC.x+Math.cos(a)*r,y,VC.z+Math.sin(a)*r);m.rotation.set(rand(0,3),rand(0,3),0);
  if(Math.random()<.4){const c=new THREE.Mesh(new THREE.OctahedronGeometry(1,0),cry);c.scale.set(.5,1.6,.5);c.position.y=1.6;m.add(c)}voidG.add(m);voidRocks.push({m,y,ph:rand(0,6),w:rand(-.25,.25)})}
 const sp=[];for(let i=0;i<(TOUCH?300:600);i++){const u=rand(-1,1),a=rand(0,6.28),r=rand(130,240),q=Math.sqrt(1-u*u);sp.push(VC.x+Math.cos(a)*q*r,u*r*.7+20,VC.z+Math.sin(a)*q*r)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));voidG.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xe6ccff,size:1.3,fog:false,transparent:true,depthWrite:false})));
 voidDisk=new THREE.Mesh(new THREE.RingGeometry(12,95,64,1),new THREE.MeshBasicMaterial({map:bhDiskT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,opacity:.75}));
 voidDisk.rotation.x=-Math.PI/2+.25;voidDisk.position.set(VC.x+30,110,VC.z-90);voidG.add(voidDisk);
 const eye=new THREE.Mesh(new THREE.CircleGeometry(12.5,48),new THREE.MeshBasicMaterial({color:0,fog:false}));eye.rotation.copy(voidDisk.rotation);eye.position.copy(voidDisk.position);voidG.add(eye)}
function envVoid(on){if(on){envS.f=[scene.fog.color.getHex(),scene.fog.near,scene.fog.far];envS.k=[skyU.top.value.getHex(),skyU.mid.value.getHex(),skyU.bot.value.getHex()];envS.h=[hemi.color.getHex(),hemi.groundColor.getHex(),hemi.intensity];envS.s=[sunL.color.getHex(),sunL.intensity];
  scene.fog.color.setHex(0x1c0934);scene.fog.near=20;scene.fog.far=130;skyU.top.value.setHex(0x05010e);skyU.mid.value.setHex(0x4a1590);skyU.bot.value.setHex(0x0a0318);
  hemi.color.setHex(0xc0a0ff);hemi.groundColor.setHex(0x1a0830);hemi.intensity=.8;sunL.color.setHex(0xd0b0ff);sunL.intensity=.85;sky.position.copy(VC);sunL.position.copy(SUN).multiplyScalar(60).add(VC);sunL.target.position.copy(VC)}
 else if(envS.f){scene.fog.color.setHex(envS.f[0]);scene.fog.near=envS.f[1];scene.fog.far=envS.f[2];skyU.top.value.setHex(envS.k[0]);skyU.mid.value.setHex(envS.k[1]);skyU.bot.value.setHex(envS.k[2]);
  hemi.color.setHex(envS.h[0]);hemi.groundColor.setHex(envS.h[1]);hemi.intensity=envS.h[2];sunL.color.setHex(envS.s[0]);sunL.intensity=envS.s[1];sky.position.set(0,0,0);sunL.position.copy(SUN).multiplyScalar(60);sunL.target.position.set(0,0,0);envS.f=null}
 sunL.target.updateMatrixWorld()}
function vFade(){const e=$('vFade');e.style.transition='none';e.style.opacity=1;void e.offsetWidth;e.style.transition='opacity 1s ease-out';e.style.opacity=0}
function banish(z,r){z.dead=true;const i=zombies.indexOf(z);if(i>=0)zombies.splice(i,1);if(z.fl){z.g.remove(z.fl);z.fl.material.dispose();z.fl=null}r.q.push({type:z.type,sc:z.sc,coin:z.coin});
 _r1.set(z.p.x,z.p.y+z.s,z.p.z);burst(_r1,0xb35bff,10,5,.5);sinkV.push({z,c:r.c,sh:1,s0:z.g.scale.x})}
function updSink(dt){for(let i=sinkV.length-1;i>=0;i--){const q=sinkV[i],g=q.z.g;q.sh-=dt*2.2;g.position.lerp(q.c,Math.min(1,dt*6));g.rotation.y+=dt*9;g.rotation.x+=dt*4;g.scale.setScalar(q.s0*Math.max(.02,q.sh));
 if(q.sh<=.05){scene.remove(g);disposeZ(q.z);sinkV.splice(i,1)}}}
function spawnEcho(type){const z=spawnZombie(type);if(!z)return;let x=VC.x,zz=VC.z-12;for(let k=0;k<25;k++){const a=rand(0,6.28),r=rand(7,VR-2);x=VC.x+Math.cos(a)*r;zz=VC.z+Math.sin(a)*r;if(Math.hypot(x-P.pos.x,zz-P.pos.z)>9&&!voidBoxes.some(b=>x>b.x0-1&&x<b.x1+1&&zz>b.z0-1&&zz<b.z1+1))break}
 z.p.set(x,0,zz);z.g.position.set(x,-2*z.s,zz);z.hp*=.6;z.coin*=2;z.echo=1;for(const m of z.mats)if(m.color)m.color.lerp(_vc,.45);burst(_r1.set(x,.4,zz),0xb35bff,12,4,.6);glow(_r1,4,.4,0xb35bff)}
function enterVoid(r){if(!voidG)buildVoid();const q=[];for(const x of rifts){q.push(...x.q);killRift(x)}rifts.length=0;for(const p of riftP)scene.remove(p.m);riftP.length=0;
 for(const s of sinkV){scene.remove(s.z.g);disposeZ(s.z)}sinkV.length=0;
 inVoid=true;voidT=40;voidClr=false;voidRet.set(r.c.x,0,r.c.z);for(const z of zombies){scene.remove(z.g);stashZ.push(z)}zombies.length=0;
 scene.add(voidG);boxes.push(...voidBoxes);envVoid(true);
 P.pos.set(VC.x,0,VC.z+15);P.vel.set(0,0,0);P.vy=0;P.yaw=0;P.pitch=0;slideT=0;
 const list=q.map(e=>e.type);while(list.length<4)list.push(Math.random()<.3?'runner':'walker');voidQ=list.slice(0,TOUCH?14:20);voidSp=1;
 vFade();sfx.riftSlash();shake=Math.max(shake,.6);msg('THE VOID',`${voidQ.length} void echoes · weakened · double coins`,2.8);$('voidT').classList.add('on');voidHud=''}
function openExit(){const g=new THREE.Group(),w=.9,h=3.8,core=new THREE.Mesh(riftShape(w,h,.06),new THREE.MeshBasicMaterial({color:0xffe8c8,side:THREE.DoubleSide})),
  rim=new THREE.Mesh(riftShape(w*1.3,h*1.06,.12),rAdd(0xffb060,.9)),aura=new THREE.Mesh(riftShape(w*2.2,h*1.2,.2),rAdd(0xb35bff,.5)),
  halo=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffc080,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));
 aura.position.z=-.04;rim.position.z=-.02;core.position.z=.02;halo.scale.set(7,9,1);g.add(halo,aura,rim,core);g.position.set(VC.x,2.3,VC.z);g.scale.set(.02,1,1);scene.add(g);
 voidExit={g,p:g.position,parts:[core,rim,aura],halo,t:0};glow(g.position,14,.6,0xffc080);sfx.bhOpen()}
function killExit(){if(!voidExit)return;scene.remove(voidExit.g);for(const m of voidExit.parts){m.geometry.dispose();m.material.dispose()}voidExit.halo.material.dispose();voidExit=null}
function voidCleanup(){for(const z of zombies){scene.remove(z.g);disposeZ(z)}zombies.length=0;voidQ.length=0;
 for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];if(c.p.x>500){scene.remove(c.g);disposeZ(c.z);corpses.splice(i,1)}}
 for(let i=pickups.length-1;i>=0;i--)if(pickups[i].g.position.x>500){scene.remove(pickups[i].g);pickups.splice(i,1)}
 for(let i=orbs.length-1;i>=0;i--)if(orbs[i].position.x>500){scene.remove(orbs[i]);orbs.splice(i,1)}
 for(let i=coinFx.length-1;i>=0;i--){const c=coinFx[i];if(c.m.position.x>500){coins+=c.v;coinTotal+=c.v;scene.remove(c.m);coinFx.splice(i,1)}}
 for(const r of rifts)killRift(r);rifts.length=0;for(const p of riftP)scene.remove(p.m);riftP.length=0;
 for(const z of stashZ){scene.add(z.g);zombies.push(z)}stashZ.length=0;for(const b of voidBoxes){const i=boxes.indexOf(b);if(i>=0)boxes.splice(i,1)}
 if(voidG)scene.remove(voidG);killExit();envVoid(false);inVoid=false;$('voidT').classList.remove('on')}
function leaveVoid(){voidCleanup();P.pos.set(voidRet.x,0,voidRet.z);collide(P.pos,.4,0,.45);P.pos.y=groundAt(P.pos.x,P.pos.z,.4,30);P.vel.set(0,0,0);P.vy=4;P.onGround=false;
 const c=_r1.set(P.pos.x,P.pos.y+1,P.pos.z).clone(),R=9,dm=300*sc_();vFade();sfx.riftClose();shake=Math.max(shake,.8);glow(c,26,.6,0xb35bff);burst(c,0xf0dcff,TOUCH?12:26,12,.6);burst(c,0xb35bff,TOUCH?12:26,9,.7);
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-c.x,dz=z.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R+z.r)continue;const k=1-d/(R+z.r);if(!hurtZ(z,dm*(.4+.6*k),null,false)){z.v.x+=dx/d*14*k;z.v.z+=dz/d*14*k;if(z.type!=='tank')z.vy=5*k}}
 const rm=new THREE.Mesh(new THREE.RingGeometry(.8,1,64),rAdd(0xc07bff));rm.rotation.x=-Math.PI/2;rm.position.set(c.x,P.pos.y+.15,c.z);scene.add(rm);rings.push({m:rm,t:0,R:R*1.4});computeFlow()}
function updRealm(dt){updSink(dt);if(!inVoid)return;voidT-=dt;
 for(const r of voidRocks){r.m.position.y=r.y+Math.sin(T*.5+r.ph)*1.2;r.m.rotation.x+=r.w*dt;r.m.rotation.y+=r.w*.7*dt}if(voidDisk)voidDisk.rotation.z+=dt*.12;
 if(Math.random()<(TOUCH?.3:.7))burst(_r1.set(P.pos.x+rand(-12,12),rand(.2,4),P.pos.z+rand(-12,12)),Math.random()<.5?0xb35bff:0xf0dcff,1,.6,1.2);
 if(voidQ.length&&(voidSp-=dt)<=0){spawnEcho(voidQ.pop());voidSp=.35}
 const left=zombies.length+voidQ.length;
 if(!voidClr&&!left){voidClr=true;const b=25+wave*12;coins+=b;coinTotal+=b;score+=wave*100+200;P.hp=Math.min(P.mhp,P.hp+(20)*P.hk);voidT=Math.min(voidT,20);openExit();msg('Void cleared',`+${b} coins · +20 health · step into the portal`,3);sfx.coin()}
 if(voidExit){const e=voidExit;e.t+=dt;e.g.scale.x=Math.min(1,.02+e.t*2)+Math.sin(T*8)*.04;e.g.rotation.y=Math.atan2(camera.position.x-e.p.x,camera.position.z-e.p.z);e.halo.material.opacity=.5+.25*Math.sin(T*5);
  if(Math.random()<.5)burst(_r1.set(e.p.x+rand(-1,1),rand(.3,4),e.p.z+rand(-1,1)),0xffc080,1,1.5,.5);if(e.t>.4&&Math.hypot(P.pos.x-e.p.x,P.pos.z-e.p.z)<1.3){leaveVoid();msg('Back in the arena','The void spat you out',1.8);return}}
 if(voidT<=0){leaveVoid();msg('The void collapses','You were thrown back to the arena',2.2);return}
 const h=voidExit?`VOID · PORTAL OPEN · ${Math.ceil(voidT)}s`:`VOID · ${left} ECHOES · ${Math.ceil(voidT)}s`;if(h!==voidHud){voidHud=h;$('voidT').textContent=h}}

