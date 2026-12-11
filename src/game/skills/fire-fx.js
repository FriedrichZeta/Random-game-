/* ---------- fire fx: pooled flame sprites ---------- */
const flameT=tex(64,(g,s)=>{const r=g.createRadialGradient(32,34,0,32,34,30);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.28,'rgba(255,255,255,.8)');r.addColorStop(.62,'rgba(255,255,255,.26)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,s,s);
 g.globalCompositeOperation='destination-out';for(let i=0;i<16;i++){g.fillStyle=`rgba(0,0,0,${rand(.12,.38)})`;g.beginPath();g.arc(rand(4,60),rand(4,60),rand(3,9),0,6.28);g.fill()}});
const fdiskT=tex(256,(g,s)=>{const c=s/2,b=g.createRadialGradient(c,c,0,c,c,c);b.addColorStop(0,'rgba(255,200,90,.9)');b.addColorStop(.5,'rgba(255,110,30,.45)');b.addColorStop(1,'rgba(160,20,0,0)');g.fillStyle=b;g.fillRect(0,0,s,s);g.translate(c,c);
 for(let a=0;a<7;a++)for(let i=0;i<110;i++){const t=i/110,r=c*(.3+.68*t),an=a*Math.PI*2/7+t*4.4;g.fillStyle=`rgba(255,${230-170*t|0},${140-130*t|0},${(1-t)*.55})`;g.beginPath();g.arc(Math.cos(an)*r,Math.sin(an)*r,2+14*t*(1-t)*2,0,6.28);g.fill()}
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';const m=g.createRadialGradient(c,c,0,c,c,c);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.27,'rgba(0,0,0,0)');m.addColorStop(.34,'rgba(0,0,0,1)');m.addColorStop(.72,'rgba(0,0,0,.85)');m.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=m;g.fillRect(0,0,s,s)});
const fringT=tex(256,(g,s)=>{const c=s/2,r=g.createRadialGradient(c,c,0,c,c,c);r.addColorStop(0,'rgba(255,90,20,0)');r.addColorStop(.7,'rgba(255,90,20,.08)');r.addColorStop(.86,'rgba(255,120,30,.5)');r.addColorStop(.95,'rgba(255,240,190,1)');r.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const fwallT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d'),gr=g.createLinearGradient(0,64,0,0);gr.addColorStop(0,'rgba(255,240,180,1)');gr.addColorStop(.25,'rgba(255,140,40,.85)');gr.addColorStop(.6,'rgba(220,50,10,.35)');gr.addColorStop(1,'rgba(120,10,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,64);
 g.globalCompositeOperation='destination-out';for(let i=0;i<10;i++){const x=rand(0,128),w=rand(6,16);const q=g.createLinearGradient(0,0,0,64);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(rand(.4,.8),'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.ellipse(x,0,w,rand(30,58),0,0,6.28);g.fill()}
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.repeat.set(12,1);return t})();
const FCOL=[new THREE.Color(0xfff6d0),new THREE.Color(0xffa83a),new THREE.Color(0xf04a10),new THREE.Color(0x5a1206)];
const fxA=[],fxF=[],FXC=()=>Math.round((TOUCH?70:170)*[1,.75,.55,.4][QL.lv]);let fxBud=0;
function fx(x,y,z,vx,vy,vz,l,s0,s1,k){let q;if(fxA.length>=FXC())q=fxA.shift();else if(fxF.length)q=fxF.pop();
 else{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flameT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));q={s,p:s.position,v:new V3()}}
 if(!q.s.parent)scene.add(q.s);q.p.set(x,y,z);q.v.set(vx,vy,vz);q.l=q.m=l;q.s0=s0;q.s1=s1;q.k=k;q.at=null;q.col=null;const M=q.s.material;M.rotation=rand(0,6.28);q.vr=rand(-2.5,2.5);
 if(k===2){M.map=smokeT;M.blending=THREE.NormalBlending;M.color.setHex(0x2c2420)}else{M.map=flameT;M.blending=THREE.AdditiveBlending}q.s.scale.setScalar(s0);return fxA.push(q),q}
function fxTick(dt){for(let i=fxA.length-1;i>=0;i--){const q=fxA[i];q.l-=dt;if(q.l<=0){fxA.splice(i,1);scene.remove(q.s);fxF.push(q);continue}
  const k=1-q.l/q.m,v=q.v,p=q.p,M=q.s.material;
  if(q.at){const dx=q.at.x-p.x,dy=q.at.y-p.y,dz=q.at.z-p.z,d=Math.hypot(dx,dy,dz)||.01,a=Math.min(90,60/(d+.3))*dt;v.x+=dx/d*a;v.y+=dy/d*a;v.z+=dz/d*a;if(d<.7&&q.l>.06)q.l=.06}
  else v.y+=(q.k===0?3.2:q.k===1?-3:q.k===3?0:.7)*dt;
  const dr=1-Math.min(1,dt*(q.k===1?.5:q.k===3?.7:q.at?.3:1.6));v.x*=dr;v.y*=dr;v.z*=dr;p.addScaledVector(v,dt);M.rotation+=q.vr*dt;q.s.scale.setScalar(q.s0+(q.s1-q.s0)*k);
  if(q.k===2)M.opacity=.55*Math.sin(Math.PI*k);else if(q.k===3){M.color.setHex(0xffffff).lerp(q.col||WTEAL,k);M.opacity=.55*Math.sin(Math.PI*Math.min(1,k))}
  else{const t=Math.min(2.999,k*(q.k===1?1.4:2.6)),j=t|0;M.color.copy(FCOL[j]).lerp(FCOL[j+1],t-j);M.opacity=k<.08?k/.08:Math.pow(1-k,1.1)}}}
function flames(p,n,sp,up,l,s0,s1){n=Math.ceil(n*(TOUCH?.5:1));for(let i=0;i<n;i++){const a=rand(0,6.28),r=rand(.3,1)*sp;fx(p.x+rand(-.2,.2),p.y+rand(-.2,.2),p.z+rand(-.2,.2),Math.cos(a)*r,rand(.2,1)*up,Math.sin(a)*r,l*rand(.7,1.2),s0*rand(.8,1.2),s1*rand(.8,1.2),0)}}
function embers(p,n,sp,l){n=Math.ceil(n*(TOUCH?.5:1));for(let i=0;i<n;i++){const d=_ex2.set(rand(-1,1),rand(.2,1.3),rand(-1,1)).normalize().multiplyScalar(sp*rand(.5,1.2));fx(p.x,p.y,p.z,d.x,d.y,d.z,l*rand(.6,1.3),rand(.12,.22),.03,1)}}
function smokeUp(p,n,s){n=Math.ceil(n*(TOUCH?.5:1));for(let i=0;i<n;i++)fx(p.x+rand(-.6,.6),p.y+rand(0,.8),p.z+rand(-.6,.6),rand(-.4,.4),rand(1,2.2),rand(-.4,.4),rand(1.4,2.2),s*rand(.6,1),s*rand(2,3),2)}
function ffRing(p,R,col,dur){const rm=new THREE.Mesh(new THREE.RingGeometry(.8,1,48),rAdd(col));rm.rotation.x=-Math.PI/2;rm.position.set(p.x,p.y+.12,p.z);scene.add(rm);rings.push({m:rm,t:0,R})}
let fFlashK=0;function fireFlash(a){const e=$('fFlash');e.style.setProperty('--a',a);e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
/* lingering ground fire */
const ffs=[];
function fireField(p,R,dur,dps){ffs.push({p:p.clone(),R,l:dur,m:dur,dps,s:0,ig:0})}
function ffTick(dt){for(let i=ffs.length-1;i>=0;i--){const f=ffs[i];f.l-=dt;if(f.l<=0){ffs.splice(i,1);continue}const k=Math.min(1,f.l/.6);
  f.s-=dt;while(f.s<=0){f.s+=(TOUCH?.05:.022)*(6/f.R);const a=rand(0,6.28),r=Math.sqrt(Math.random())*f.R,x=f.p.x+Math.cos(a)*r,z=f.p.z+Math.sin(a)*r;
   fx(x,Math.max(groundAt(x,z,.1,f.p.y+1),0)+.15,z,rand(-.2,.2),rand(1.5,3.2),rand(-.2,.2),rand(.4,.7),rand(.5,.9)*k,.15,0)}
  f.ig-=dt;if(f.ig<=0){f.ig=.4;for(const z of zombies)if(z.rise<=0&&Math.hypot(z.p.x-f.p.x,z.p.z-f.p.z)<f.R+z.r)ignite(z,f.dps,2.5)}}}
/* map-wide inferno wave */
const novas=[];let fwallG=null;
function fireNova(p){const L=eleLv('fire'),dmg=(400+30*L)*atkM(),R=Math.hypot(A+Math.abs(p.x),A+Math.abs(p.z))+6;p.y=Math.max(groundAt(p.x,p.z,.3,p.y),0);
 if(!fwallG){fwallG=new THREE.CylinderGeometry(1,1,1,64,1,true);fwallG.translate(0,.5,0)}
 const ring=new THREE.Mesh(decalG,new THREE.MeshBasicMaterial({map:fringT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,p.y+.15,p.z);scene.add(ring);
 const wall=new THREE.Mesh(fwallG,new THREE.MeshBasicMaterial({map:fwallT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));wall.position.set(p.x,p.y,p.z);scene.add(wall);
 novas.push({p:p.clone(),t:0,R,dmg,hit:new Set(),dur:1.5,ring,wall,er:0});
 const c=_c2.set(p.x,p.y+1.5,p.z);glow(c,44,.9,0xfff0c0);glow(c,30,1.4,0xff6a20);flames(c,46,5,16,1.3,2.2,5.5);embers(c,40,16,1.6);smokeUp(c,12,3);
 fireField(p,7,4.5,fireBurn());scorch(_c2.set(p.x,p.y+.3,p.z),9);fireFlash(.95);sfx.nova();shake=Math.max(shake,1.5)}
function novaTick(dt){for(let i=novas.length-1;i>=0;i--){const n=novas[i];n.t+=dt;const k=Math.min(1,n.t/n.dur),r=Math.max(.5,n.R*(1-Math.pow(1-k,2.2))),fade=n.t>n.dur?Math.max(0,1-(n.t-n.dur)/.5):1;
  n.ring.scale.setScalar(r*2.1);n.ring.material.opacity=fade*(1-k*.5);n.wall.scale.set(r,(3+4*Math.sin(Math.min(1,k*3)*Math.PI/2))*(1-k*.4),r);n.wall.material.opacity=fade*(1-k*.35);fwallT.offset.x=(fwallT.offset.x+dt*.35)%1;
  for(const z of zombies){if(z.rise>0||n.hit.has(z))continue;const dx=z.p.x-n.p.x,dz=z.p.z-n.p.z,d=Math.hypot(dx,dz)||1;if(d>r)continue;n.hit.add(z);
   const f=1-.4*Math.min(1,d/n.R);flames(_c2.set(z.p.x,z.p.y+z.s,z.p.z),5,2,4,.6,.9,1.8);ignite(z,fireBurn()+eleLv('fire')*.4,5);z.v.x+=dx/d*8;z.v.z+=dz/d*8;if(z.type!=='tank'&&z.on){z.vy=4;z.on=false}hurtZ(z,n.dmg*f,null,false)}
  if(k<1){n.er-=dt;while(n.er<=0){n.er+=(TOUCH?.028:.012);const a=rand(0,6.28),x=n.p.x+Math.cos(a)*r,z=n.p.z+Math.sin(a)*r;if(Math.abs(x)>A+4||Math.abs(z)>A+4)continue;
    fx(x,Math.max(groundAt(x,z,.1,9),0)+.3,z,Math.cos(a)*2,rand(5,10),Math.sin(a)*2,rand(.5,.85),rand(1.3,2.2),3,0)}}
  if(n.t>n.dur+.5){scene.remove(n.ring,n.wall);n.ring.material.dispose();n.wall.material.dispose();novas.splice(i,1)}}}
function fireFxTick(dt){fxBud=TOUCH?3:7;fxTick(dt);ffTick(dt);novaTick(dt);windFxTick(dt);waterFxTick(dt)}

function fireReset(){FIRE.max=fireMax();FIRE.mana=fireOn()?FIRE.max:0;FIRE.armor=FIRE.asc=false;FIRE.cd=FIRE.fcd=0;FIRE.fx=FIRE.rt=0;FIRE.ang=0;FIRE.ck=0;fskKey='';
 for(const q of fxA){scene.remove(q.s);fxF.push(q)}fxA.length=0;ffs.length=0;for(const n of novas){scene.remove(n.ring,n.wall);n.ring.material.dispose();n.wall.material.dispose()}novas.length=0;$('fireOv').className='';windReset();waterReset();earthReset();hzReset();if(DRK.g&&!DRK.done&&DRK.b)brewApply(DRK.b);drkCancel()}
function noMana(){if(T-FIRE.nm<.8)return;FIRE.nm=T;msg('Not enough mana','',.9);sfx.empty();for(const o of fskEls.flat()){o.e.classList.remove('nom');void o.e.offsetWidth;o.e.classList.add('nom')}const m=$('mana');m.classList.remove('nom');void m.offsetWidth;m.classList.add('nom')}
/* fire ball */
const fbSp=c=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));GLOW.c(s.material.color);return s};
function fireBall(){if(state!=='play'||!fireOn()||FIRE.fcd>0)return;if(FIRE.mana<20){noMana();return}FIRE.mana-=20;FIRE.fcd=.3;
 const dir=new V3();camera.getWorldDirection(dir);const L=eleLv('fire'),m=new THREE.Group(),out=fbSp(0xff3a08),mid=fbSp(0xff9a30),core=fbSp(0xfff4d0),hot=new THREE.Sprite(new THREE.SpriteMaterial({map:flameT,color:0xffd080,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
 out.scale.setScalar(2);out.material.opacity=.75;mid.scale.setScalar(1.1);core.scale.setScalar(.45);hot.scale.setScalar(.9);m.add(out,mid,hot,core);
 const st=camera.position.clone().addScaledVector(dir,.9);st.y-=.15;m.position.copy(st);scene.add(m);
 const gl=new THREE.Mesh(decalG,new THREE.MeshBasicMaterial({map:flashT,color:0xff7a2a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));gl.rotation.x=-Math.PI/2;scene.add(gl);
 rockets.push({m,v:dir.clone().multiplyScalar(36),l:2.8,dmg:(60+8*L)*atkM(),R:4.6,fire:1,fb:1,burn:18+.8*L,fa:mid,fs:1.4,out,core,hot,gl,tr:0});
 for(let i=0;i<(TOUCH?6:12);i++){const s=rand(2,7);fx(st.x,st.y,st.z,dir.x*s+rand(-1,1),dir.y*s+rand(-.5,1.2),dir.z*s+rand(-1,1),rand(.18,.32),rand(.3,.5),rand(.9,1.4),0)}
 glow(st,4,.15,0xff8a30);sfx.fireCast();kick=Math.max(kick,.5);shake=Math.max(shake,.15)}
const _fbp=new V3();function fbTick(r,dt){const p=r.m.position,prev=_fbp.copy(p).addScaledVector(r.v,-dt);r.core.material.rotation+=dt*9;r.hot.material.rotation-=dt*6;const pl=1+Math.sin(T*40)*.08;r.fa.scale.setScalar(1.1*pl);r.out.scale.setScalar(1.9+Math.random()*.35);
 r.tr-=dt;const n=Math.ceil(dt/(TOUCH?.03:.014));for(let j=0;j<n;j++){const t=j/n,x=prev.x+(p.x-prev.x)*t,y=prev.y+(p.y-prev.y)*t,z=prev.z+(p.z-prev.z)*t;
  fx(x+rand(-.12,.12),y+rand(-.12,.12),z+rand(-.12,.12),-r.v.x*.04+rand(-.6,.6),-r.v.y*.04+rand(-.3,.8),-r.v.z*.04+rand(-.6,.6),rand(.28,.48),rand(.75,1.05),.18,0)}
 if(Math.random()<(TOUCH?.25:.5))fx(p.x,p.y,p.z,rand(-2,2),rand(-.5,2),rand(-2,2),rand(.5,.9),.16,.03,1);
 const gy=Math.max(groundAt(p.x,p.z,.1,p.y),0),h=p.y-gy;r.gl.position.set(p.x,gy+.04,p.z);r.gl.scale.setScalar(3.4+h*.6);r.gl.material.opacity=Math.max(0,.75-h*.12)}
function fbImpact(p,r){scene.remove(r.gl);r.gl.material.dispose();const c=_c2.set(p.x,p.y+.2,p.z);
 flames(c,26,7,6,.75,1.2,2.8);embers(c,18,10,1.1);smokeUp(c,6,1.4);glow(c,9,.18,0xfff0c0);ffRing(p,r.R*1.5,0xff7a2a);fireField(p,2.2,1.6,r.burn);sfx.fireHit()}
/* armor / ascent */
function fireArmorToggle(){if(state!=='play'||!fireOn())return;if(FIRE.armor){FIRE.armor=false;sfx.fireOff();msg('Fire Armor off','',.9);return}if(FIRE.mana<10){noMana();return}
 FIRE.armor=true;FIRE.asc=false;sfx.fireOn();const c=_c2.set(P.pos.x,P.pos.y+.2,P.pos.z);
 for(let i=0;i<(TOUCH?16:32);i++){const a=i/(TOUCH?16:32)*6.283;fx(c.x+Math.cos(a)*.5,c.y,c.z+Math.sin(a)*.5,Math.cos(a)*7,rand(1,2.5),Math.sin(a)*7,rand(.45,.65),.7,1.6,0)}
 embers(_c2.set(P.pos.x,P.pos.y+1,P.pos.z),14,6,1);ffRing(P.pos,5,0xffa040);glow(_c2,8,.4,0xff8a30);fireFlash(.3);shake=Math.max(shake,.3);msg('FIRE ARMOR','Defense +30% · burns attackers and your targets · 10 mana/s',2)}
function fireAscentToggle(){if(state!=='play'||!fireOn())return;if(FIRE.asc){FIRE.asc=false;sfx.fireOff();msg('Fire Ascent off','',.9);return}if(FIRE.mana<30){noMana();return}
 FIRE.asc=true;FIRE.armor=false;sfx.fireAsc();const L=eleLv('fire');
 for(let i=0;i<(TOUCH?22:46);i++){const a=rand(0,6.28),r=rand(.2,1.1);fx(P.pos.x+Math.cos(a)*r,P.pos.y+rand(0,.5),P.pos.z+Math.sin(a)*r,Math.cos(a)*rand(.5,2),rand(8,17),Math.sin(a)*rand(.5,2),rand(.6,1),rand(.8,1.3),rand(1.8,3),0)}
 for(let i=0;i<(TOUCH?14:28);i++){const a=i/(TOUCH?14:28)*6.283;fx(P.pos.x,P.pos.y+.2,P.pos.z,Math.cos(a)*11,rand(.5,2),Math.sin(a)*11,rand(.45,.6),.9,2,0)}
 embers(_c2.set(P.pos.x,P.pos.y+1.2,P.pos.z),26,11,1.4);ffRing(P.pos,9,0xff5a1a);ffRing(P.pos,6,0xffd060,.1);glow(_c2,16,.6,0xff6a20);fireFlash(.6);shake=Math.max(shake,.6);
 for(const z of zombies){if(z.rise>0)continue;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,d=Math.hypot(dx,dz)||1;if(d>7+z.r)continue;const k=1-d/(7+z.r);ignite(z,fireBurn()*1.5,4);z.v.x+=dx/d*12*k;z.v.z+=dz/d*12*k;if(z.type!=='tank'&&z.on){z.vy=4*k;z.on=false}}
 msg('FIRE ASCENT','Speed +30% · defense +50% · fire black hole unlocked · 30 mana/s',2.4)}
/* fire black hole */
function fireHole(){if(state!=='play'||!fireOn())return;if(!FIRE.asc){msg('Fire Black Hole','Needs Fire Ascent active',1.2);sfx.empty();return}if(FIRE.cd>0){sfx.empty();return}if(FIRE.mana<100){noMana();return}
 FIRE.mana-=100;FIRE.cd=10;const dir=new V3();camera.getWorldDirection(dir);ray.setFromCamera({x:0,y:0},camera);ray.far=40;const h=ray.intersectObjects(solids,false)[0];
 const dist=Math.min(26,h?Math.max(6,h.distance-1.2):18),p=camera.position.clone().addScaledVector(dir,dist);p.y=Math.max(p.y,Math.max(groundAt(p.x,p.z,.3,p.y+1),0)+1.8);ray.far=Infinity;
 const k=bhMesh();k.d1.material=k.d2.material=new THREE.MeshBasicMaterial({map:fdiskT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 k.outer.material.color.setHex(0xff3a0a);k.outer.material.opacity=.7;k.halo.material.color.setHex(0xffa050);const cor=fbSp(0xff7020);cor.scale.setScalar(3.6);k.g.add(cor);k.cor=cor;
 k.g.position.copy(p);k.g.scale.setScalar(.18);scene.add(k.g);
 bhs.push(Object.assign(k,{p,v:new V3(),ph:1,t:0,sc:.18,fire:true,fs:0,fi:0}));bhDrone(4);sfx.bhOpen();sfx.fireAsc();shake=Math.max(shake,.4);glow(p,14,.4,0xff6a20);flames(p,20,6,4,.6,1,2);
 for(let i=0;i<6;i++){const a=i/6*6.283;fx(camera.position.x+dir.x*.9,camera.position.y-.1,camera.position.z+dir.z*.9,dir.x*20+Math.cos(a)*2,dir.y*20+Math.sin(a)*2,dir.z*20,.35,.4,.8,0)}
 msg('FIRE BLACK HOLE','It collapses into a map-wide inferno',1.8)}
function fireBHTick(b,dt){const p=b.p;b.cor.material.rotation+=dt*3;const late=b.ph===2&&b.t>2.4;b.d1.rotation.z+=dt*(late?7:2.5);b.d2.rotation.z-=dt*(late?5:1.5);
 b.cor.scale.setScalar((3.4+Math.sin(T*13)*.3)*(late?1.25:1));b.outer.material.opacity=.6+Math.sin(T*7)*.1+(late?.25:0);
 if(b.ph<3){b.fs-=dt;while(b.fs<=0){b.fs+=TOUCH?.04:.013;const a=rand(0,6.28),r=rand(6,13),y=p.y+rand(-2.5,3),x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
   const q=fx(x,y,z,-Math.sin(a)*9,0,Math.cos(a)*9,rand(1.2,1.8),rand(.9,1.5),.2,0);q.at=p}
  b.fi-=dt;if(b.fi<=0){b.fi=.35;for(const z of zombies)if(z.rise<=0&&Math.hypot(z.p.x-p.x,z.p.z-p.z)<9)ignite(z,fireBurn()*.6,1.2)}}
 else if(!b.imp){b.imp=1;glow(p,22,.45,0xfff2d0);for(const q of fxA)if(q.k===0&&q.p.distanceTo(p)<16){q.at=p;q.l=Math.min(q.l,.5)}}}
/* retaliation + aura */
function fireRetaliate(){if(FIRE.rt>0)return;FIRE.rt=.25;let n=0;for(const z of zombies){if(z.rise>0)continue;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,d=Math.hypot(dx,dz)||1;if(d<5+z.r){ignite(z,fireBurn()*1.5,4);z.v.x+=dx*.6;z.v.z+=dz*.6;n++;
   for(let j=0;j<(TOUCH?3:6);j++)fx(P.pos.x+dx/d*.6,P.pos.y+1+rand(-.3,.3),P.pos.z+dz/d*.6,dx/d*rand(6,10)+rand(-1,1),rand(0,1.5),dz/d*rand(6,10)+rand(-1,1),rand(.3,.45),.5,1.3,0)}}
 if(n){glow(_c2.set(P.pos.x,P.pos.y+1,P.pos.z),6,.25,0xff6a20);sfx.fireHit(.5)}}
function fireAura(dt){const asc=FIRE.asc;FIRE.ang=(FIRE.ang||0)+dt*(asc?4.2:3);FIRE.fx-=dt;
 if(FIRE.fx<=0){FIRE.fx=TOUCH?.06:.03;const n=asc?5:3,r=asc?1.3:1.05,vx=P.vel.x*.85,vz=P.vel.z*.85;
  for(let j=0;j<n;j++){const a=FIRE.ang+j*6.283/n,y=P.pos.y+.95+Math.sin(FIRE.ang*1.7+j*2)*.3;fx(P.pos.x+Math.cos(a)*r,y,P.pos.z+Math.sin(a)*r,vx,.6,vz,.3,asc?.4:.32,.06,0)}
  for(let j=0;j<(asc?2:1);j++){const a=rand(0,6.28),rr=rand(.45,.95);fx(P.pos.x+Math.cos(a)*rr,P.pos.y+.05,P.pos.z+Math.sin(a)*rr,vx,rand(1.6,asc?4.5:2.8),vz,rand(.35,.6),rand(.45,.75),.12,0)}
  if(asc&&Math.random()<.5)fx(P.pos.x+rand(-1,1),P.pos.y+rand(.2,1.5),P.pos.z+rand(-1,1),vx,rand(1.5,3),vz,rand(.7,1.1),.14,.03,1)}
 FIRE.ck-=dt;if(FIRE.ck<=0){FIRE.ck=rand(.1,.28);sfx.crackle(asc?1.3:.9)}}
function fireTick(dt){windTick(dt);waterTick(dt);earthTick(dt);elemTick(dt);FIRE.fcd=Math.max(0,FIRE.fcd-dt);FIRE.cd=Math.max(0,FIRE.cd-dt);FIRE.rt=Math.max(0,FIRE.rt-dt);
 if(!fireOn()){FIRE.armor=FIRE.asc=false;return}
 const mx=fireMax();FIRE.max=mx;const use=FIRE.asc?30:FIRE.armor?10:0;
 if(use){FIRE.mana-=use*dt;if(FIRE.mana<=0){FIRE.mana=0;FIRE.armor=FIRE.asc=false;sfx.fireOff();msg('Out of mana','Fire form faded',1.4)}}
 FIRE.mana=Math.min(mx,FIRE.mana+fireRegen()*dt);if(fireLit())fireAura(dt)}
let fskKey='';
function fireHud0(){const on=fireOn()&&state==='play',m=$('mana');const k=on+'|'+Math.floor(FIRE.mana)+'|'+FIRE.max+'|'+FIRE.armor+'|'+FIRE.asc+'|'+Math.ceil(FIRE.cd)+'|'+(FIRE.fcd>0);if(k===fskKey)return;fskKey=k;
 m.classList.toggle('on',on);m.classList.toggle('full',FIRE.mana>=FIRE.max-.5);m.classList.toggle('burn',fireLit());$('mNum').textContent=Math.floor(FIRE.mana)+' / '+FIRE.max;$('mFill').style.width=(FIRE.max?FIRE.mana/FIRE.max*100:0)+'%';
 const ov=$('fireOv'),oc=on&&FIRE.asc?'on asc':on&&FIRE.armor?'on':'';if(ov.className!==oc)ov.className=oc;
 FSK.forEach((f,i)=>{for(const o of fskEls[i]){o.e.classList.toggle('hide',!fireOn());const act=(i===1&&FIRE.armor)||(i===2&&FIRE.asc);const need=[20,10,30,100][i];
  const lock=i===3?!FIRE.asc:false;o.e.classList.toggle('on',act);o.e.classList.toggle('lock',lock);o.e.classList.toggle('lowm',!act&&!lock&&FIRE.mana<need);o.e.classList.toggle('rdy',!act&&!lock&&FIRE.mana>=need&&(i!==3||FIRE.cd<=0));
  o.s.textContent=i===3&&FIRE.cd>0?Math.ceil(FIRE.cd):'';o.cd.style.height=i===3&&FIRE.cd>0?FIRE.cd/10*100+'%':'0%'}})}
function fireUse(i){if(PEACE())return;if(ELS.eq==='wind'){windUse(i);return}if(ELS.eq==='water'){waterUse(i);return}if(ELS.eq==='earth'){earthUse(i);return}[fireBall,fireArmorToggle,fireAscentToggle,fireHole][i]()}
function fireHud(){fireHud0();windHud();waterHud();earthHud()}
