/* ---------- earth element skills (energy) ---------- */
var EAR={en:0,max:1000,fcd:0,nm:0};
const earOn=()=>ELS.eq==='earth'&&eleLv('earth')>0,earMax=()=>1000+20*(Math.max(1,eleLv('earth'))-1),earRegen=()=>25+.3*eleLv('earth'),EARC=[100,500,300];
const ESK=[{id:'ball',n:'Earth Ball',k:'K',c:'#c09a58',cost:'100',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6.500"/><path d="M3 5l2.500 2M20 4l-2 2.500M4 19l2.500-2M21 18l-2.500-2M12 1.500v2.500M12 20v2.500" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" fill="none"/><path d="M8.500 10.500l2-1.500 2.500 1-1 2.500-3 .5z" fill="#2a1a08" opacity=".4"/></svg>'},{id:'golem',n:'Earth Golem',k:'L',c:'#a07840',cost:'500',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 3h8l2 4v4l2 2v4h-3l-1-2v6h-3v-5h-2v5H8v-6l-1 2H4v-4l2-2V7z"/><rect x="9.500" y="6.500" width="2" height="1.600" fill="#2a1a08" opacity=".6"/><rect x="13" y="6.500" width="2" height="1.600" fill="#2a1a08" opacity=".6"/></svg>'},{id:'quake',n:'Earthquake',k:'O',c:'#d8a860',cost:'300',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M1.500 21h21v1.500h-21z"/><path d="M12 21l-1.400-4 2-3-1.600-3.500 1.400-3.500" stroke="currentColor" stroke-width="1.900" fill="none" stroke-linejoin="round"/><path d="M3 21l2.500-6 2 3 1.500-4L11 21zM13 21l2-5 1.500 2.500 2-5.500L21 21z"/><path d="M2 5.500q2-2 4 0t4 0M14 5.500q2-2 4 0t4 0" stroke="currentColor" stroke-width="1.600" fill="none" stroke-linecap="round"/></svg>'}];
const eskEls=ESK.map(()=>[]);
{const mk=(par,touch)=>ESK.forEach((k,i)=>{const e=document.createElement('div');e.className=(touch?'tb ':'')+'sk fe etk hide';e.dataset.fe=i;e.style.setProperty('--c',k.c);e.title=k.n+' ('+k.cost+' energy)';
  e.innerHTML=k.svg+'<em class="cd"></em><s></s><i class="fmc">'+k.cost+'</i><kbd>'+k.k+'</kbd>';par.appendChild(e);eskEls[i].push({e})});
 mk($('csk'),false);mk($('tfe'),true)}
const eRockT=tex(128,(g,s)=>{g.fillStyle='#8a6c44';g.fillRect(0,0,s,s);for(let i=0;i<60;i++){g.fillStyle=`rgba(${60+rand(0,70)|0},${45+rand(0,50)|0},${25+rand(0,30)|0},.55)`;g.beginPath();g.ellipse(rand(0,s),rand(0,s),rand(4,18),rand(3,12),rand(0,3),0,7);g.fill()}grain(g,s,1400,.12);cracks(g,s,4,.45)});
const eRockM=new THREE.MeshLambertMaterial({map:eRockT}),eRockG=new THREE.IcosahedronGeometry(1,1),eChG=new THREE.DodecahedronGeometry(1,0),EBRN=new THREE.Color(0xb88a50);
const eballs=[];
function eNoEn(){if(T-EAR.nm<.8)return;EAR.nm=T;msg('Not enough energy','',.9);sfx.empty();for(const o of eskEls.flat()){o.e.classList.remove('nom');void o.e.offsetWidth;o.e.classList.add('nom')}const m=$('mana');m.classList.remove('nom');void m.offsetWidth;m.classList.add('nom')}
function earthReset(){for(const a of allies.slice())if(a.kind==='golem'||a.kind==='mgolem')killAlly(a,false,true);EAR.max=earMax();EAR.en=earOn()?EAR.max:0;EAR.fcd=0;for(const b of eballs)eKill(b);eballs.length=0;for(const q of quakes)qKill(q);quakes.length=0;eskKey=''}
function eKill(b){scene.remove(b.g,b.sh);b.dust.material.dispose();b.sh.material.dispose()}
function earthUse(i){if(state!=='play'||!earOn())return;if(i===0)earthBall();else if(i===1)earthGolem();else if(i===2)earthQuake()}
function earthBall(){if(EAR.fcd>0)return;if(EAR.en<100){eNoEn();return}EAR.en-=100;EAR.fcd=.5;
 const d=new V3();camera.getWorldDirection(d);const o=camera.position.clone().addScaledVector(d,1.2);o.y-=.2;
 const g=new THREE.Group(),rock=new THREE.Mesh(eRockG,eRockM),dust=wSp(0xb88a50,6,.55),orb=[];g.add(rock,dust);
 const sh=new THREE.Mesh(decalG,new THREE.MeshBasicMaterial({map:flashT,color:0xb88a50,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.35}));sh.rotation.x=-Math.PI/2;scene.add(sh);
 g.position.copy(o);g.scale.setScalar(.01);scene.add(g);rock.castShadow=!TOUCH;
 eballs.push({p:o.clone(),v:d.clone().multiplyScalar(38),ph:0,t:0,hov:0,mass:0,rs:.4,g,rock,dust,sh,orb,sp:0,rip:0,fxT:0,L:eleLv('earth'),n:0});
 for(let i=0;i<(TOUCH?6:14);i++)fx(o.x,o.y,o.z,d.x*rand(4,14)+rand(-3,3),rand(-1,3),d.z*rand(4,14)+rand(-3,3),rand(.3,.5),.5,1,3).col=EBRN;
 glow(o,5,.3,0xd0a060);sfx.earthCast();kick=Math.max(kick,.5);shake=Math.max(shake,.2);msg('EARTH BALL','Pulls in zombies, barrels, cars and buildings · grows · explodes in 5s',2.6)}
function eAbsorb(b,m){b.mass+=m;if(b.orb.length<(TOUCH?7:12)&&Math.random()<.7){const c=new THREE.Mesh(eChG,eRockM);c.userData={a:rand(0,6.28),h:rand(-.8,.8),s:rand(.25,.55),w:rand(1.2,2.6)};b.g.add(c);b.orb.push(c)}
 burst(_c3.set(b.p.x,b.p.y,b.p.z),0xb88a50,3,3,.4)}
function ePull(b,dt){const c=b.p,rs=b.rs,R=16+rs*2.5,K=Math.min(1,b.hov/.45);
 for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const dx=c.x-z.p.x,dy=c.y-(z.p.y+z.s),dz=c.z-z.p.z,dh=Math.hypot(dx,dz)||.01,d=Math.hypot(dh,dy);if(d>R)continue;
  const big=z.t.boss,tk=z.type==='tank',k=(1-d/R)*K,m=big?.12:tk?.45:1;
  if(d<rs+.5&&!big){const mm=tk?4:1.2;hurtZ(z,1e9,null,false);eAbsorb(b,mm);continue}
  z.sprint=0;z.v.x+=(dx/dh*36-dz/dh*9)*k*m*dt;z.v.z+=(dz/dh*36+dx/dh*9)*k*m*dt;if(k>.15)z.vy+=((22+dy*5*k)*m-z.vy*1.5)*dt;
  const vl=Math.hypot(z.v.x,z.v.z);if(vl>14){z.v.x*=14/vl;z.v.z*=14/vl}hurtZ(z,(18*k+(d<rs+2?60:0))*atkM()*dt,null,false)}
 for(let i=corpses.length-1;i>=0;i--){const q=corpses[i];if(q.sink>0)continue;const dx=c.x-q.p.x,dy=c.y-q.p.y-.4,dz=c.z-q.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;const k=(1-d/R)*K;
  if(d<rs+.8){scene.remove(q.g);disposeZ(q.z);corpses.splice(i,1);continue}
  q.v.x+=dx/d*32*k*dt;q.v.z+=dz/d*32*k*dt;if(k>.15)q.vy+=(22+dy*5*k-q.vy*1.2)*dt;q.w=q.w||rand(3,7);q.t=0}
 b.rip-=dt;if(b.hov>.3&&b.rip<=0){b.rip=TOUCH?.12:.07;const cand=[];for(const e of statics){const bb=e.b,d=Math.hypot(Math.max(bb.x0-c.x,0,c.x-bb.x1),Math.max(bb.y0-c.y,0,c.y-bb.top),Math.max(bb.z0-c.z,0,c.z-bb.z1));if(d<R*.8)cand.push([e,d])}
  if(cand.length){const[e,d]=cand[Math.random()*cand.length|0],bb=e.b,vol=(bb.x1-bb.x0)*(bb.top-bb.y0)*(bb.z1-bb.z0);if(vol>40&&e.h0)erode(e,c);else ripStatic(e,c)}}
 if(gridDirty&&T-gridT>.6){gridDirty=false;gridT=T;buildGrid()}
 for(let i=props.length-1;i>=0;i--){const pr=props[i],dx=c.x-pr.p.x,dy=c.y-pr.p.y,dz=c.z-pr.p.z,d=Math.hypot(dx,dy,dz)||.01;if(d>R)continue;const k=(1-d/R)*K,dh=Math.hypot(dx,dz)||.01;
  if(!pr.ex&&d<rs+.6+Math.max(pr.e.x,pr.e.y,pr.e.z)*.4){const m=Math.min(5,Math.max(.5,pr.m/8));removeProp(pr);eAbsorb(b,m);continue}
  pr.v.x+=(dx/d*30-dz/dh*8)*k*dt;pr.v.z+=(dz/d*30+dx/dh*8)*k*dt;if(k>.12)pr.v.y+=(20+dy*4*k-pr.v.y*1.2)*dt;if(d<rs+2)pr.v.multiplyScalar(Math.max(0,1-dt*1.5));
  pr.w.x+=rand(-3,3)*dt*k*4;pr.w.z+=rand(-3,3)*dt*k*4;pr.sleep=false;pr.st=0;if(pr.ex&&!pr.fuse&&d<rs+1.2)pr.fuse=rand(.1,.3)}
 {const dx=c.x-P.pos.x,dz=c.z-P.pos.z,d=Math.hypot(dx,c.y-P.pos.y-1,dz)||.01;if(d<R){shake=Math.max(shake,.12*(1-d/R)*K);if(d<rs+3.5){P.pos.x-=dx/d*3*dt;P.pos.z-=dz/d*3*dt}}}}
function eBoom(b,i){eballs.splice(i,1);const p=b.p.clone(),L=b.L,mass=b.mass,R=9+b.rs*1.8,dmg=(230+22*L)*atkM()*(1+Math.min(3,mass*.05));eKill(b);
 explode(p,dmg,R);const c=_c2.set(p.x,p.y,p.z);
 for(let k=0;k<3;k++)ffRing(p,R*(.6+k*.3),k?0xd0a060:0xffffff);glow(c,R*4.5,.8,0xd0a060);glow(c,R*2.5,.5,0xffe0a0);
 for(let k=0;k<(TOUCH?14:34);k++){const a=rand(0,6.28),s=rand(8,22);fx(p.x,p.y,p.z,Math.cos(a)*s,rand(2,12),Math.sin(a)*s,rand(.7,1.3),rand(.8,1.6),.3,3).col=EBRN}
 burst(c,0x8a6a40,TOUCH?30:60,16,1);burst(c,0x4a3a28,20,12,1.2);debris(c,0x6a5a40,TOUCH?10:22,14);
 for(let k=0;k<Math.min(TOUCH?6:12,3+Math.floor(mass*.6));k++)spawnChunk(new V3(p.x+rand(-1,1),p.y+rand(0,1.5),p.z+rand(-1,1)),eRockM,new V3(p.x,p.y-2,p.z));
 shake=Math.max(shake,1.5);hitStop=Math.max(hitStop,.08);sfx.earthBoom();msg('EARTH BALL','Absorbed '+Math.round(mass)+' · blast radius '+R.toFixed(0)+'m',1.8)}
/* skill 2: golem */
const gDmg=a=>a.gb*atkM();
function eGolem(x,z,mini){const q=grabZ('tank',x,z),L=eleLv('earth'),S=mini?1.55:2.7;q.elite=false;tint(q,mini?0x8f7248:0x735a38,[.07,.04,.01],1);q.g.scale.setScalar(S);q.s=S;q.r=mini?.62:1.1;
 for(const sd of[-1,1]){const r=new THREE.Mesh(eChG,eRockM);r.scale.setScalar(mini?.3:.36);r.position.set(sd*.4,.32,0);r.rotation.set(rand(0,3),rand(0,3),rand(0,3));q.spine.add(r)}
 const eg=wSp(0xffa040,.5,.95);eg.position.set(0,.2,.24);q.headP.add(eg);const au=wSp(0xb88a50,2.4,.3);au.position.y=1.1;q.g.add(au);
 const bg=new THREE.Sprite(new THREE.SpriteMaterial({color:0x120c06,transparent:true,opacity:.75,depthTest:false})),br=new THREE.Sprite(new THREE.SpriteMaterial({color:0xd8b070,transparent:true,depthTest:false})),W0=(mini?1.6:2.4)/S;
 for(const sp of[bg,br]){sp.center.set(0,.5);sp.position.set(-W0/2,2.5,0);sp.renderOrder=9;q.g.add(sp)}bg.scale.set(W0*1.04,.2/S,1);br.scale.set(W0,.14/S,1);
 const hp=mini?1500:5000,gb=mini?(70+7*L):(170+14*L);
 addAlly(q,{kind:mini?'mgolem':'golem',max:hp,hp,gb,dmg:gb*atkM(),spd:mini?5.4:4.2,rate:mini?.8:1.15,reach:mini?1.1:1.8,life:null,em:[.07,.04,.01],rise:mini?0:1.1,extra:[],bar:br,bw:W0});
 if(!mini)q.p.y=-2*q.s;return q}
function earthGolem(){const n=allies.filter(a=>a.kind==='golem').length;if(n>=2){msg('Max 2 golems','',1.2);sfx.empty();return}if(EAR.en<500){eNoEn();return}EAR.en-=500;EAR.fcd=.5;
 const fx_=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),x=clamp(P.pos.x+fx_*5.5+(n?3:-3)*fz*-1,-A+4,A-4),z=clamp(P.pos.z+fz*5.5+(n?3:-3)*fx_,-A+4,A-4);eGolem(x,z,false);
 const c=_c2.set(x,.4,z);burst(c,0x8a6a40,34,10,.9);debris(c,0x6a5a40,TOUCH?8:16,9);glow(c,12,.6,0xd0a060);ffRing(new V3(x,.1,z),9,0xd0a060);for(let k=0;k<(TOUCH?10:24);k++){const a=rand(0,6.28),sp=rand(5,13);fx(x,.4,z,Math.cos(a)*sp,rand(1,5),Math.sin(a)*sp,rand(.6,1),rand(.8,1.4),.3,3).col=EBRN}
 sfx.earthBoom();shake=Math.max(shake,.7);msg('EARTH GOLEM '+(n+1)+' / 2','5000 HP · fights forever · splits into 2 mini golems when it falls',2.6)}
function golemFall(a){const p=a.p.clone();for(const sd of[-1,1]){const m=eGolem(p.x+sd*2,p.z+rand(-1,1),true);m.p.y=Math.max(ground(m.p.x,m.p.z),0)+.3;m.vy=7}
 burst(_c2.set(p.x,p.y+1.5,p.z),0x8a6a40,30,9,.8);debris(_c2,0x6a5a40,14,10);ffRing(new V3(p.x,.1,p.z),7,0xd0a060);sfx.earthBoom();shake=Math.max(shake,.8);msg('GOLEM FALLEN','Two mini golems rise from the rubble',2)}
function miniBoom(a){const p=new V3(a.p.x,a.p.y+1,a.p.z),L=eleLv('earth');explode(p,(140+14*L)*atkM(),5.8);ffRing(p,6,0xd0a060);glow(p,16,.5,0xffd090);burst(p,0x8a6a40,26,11,.8);
 for(let k=0;k<(TOUCH?8:18);k++){const an=rand(0,6.28),sp=rand(6,15);fx(p.x,p.y,p.z,Math.cos(an)*sp,rand(1,6),Math.sin(an)*sp,rand(.5,.9),rand(.6,1.1),.2,3).col=EBRN}}
/* skill 3: earthquake */
const quakes=[],QDUR=4.5,qSpG=new THREE.ConeGeometry(1,1,5),qCrM=new THREE.MeshBasicMaterial({color:0x120a04,transparent:true,depthWrite:false}),qLvM=rAdd(0xff8a30,.9),qSegG=new THREE.PlaneGeometry(1,1);
function qKill(q){scene.remove(q.g);for(const s of q.sp)scene.remove(s.m);q.crM.dispose();q.lvM.dispose()}
function earthQuake(){if(EAR.fcd>0)return;if(quakes.length){msg('Earthquake already active','',1);sfx.empty();return}if(EAR.en<300){eNoEn();return}EAR.en-=300;EAR.fcd=.5;
 const L=eleLv('earth'),c=new V3(P.pos.x,Math.max(groundAt(P.pos.x,P.pos.z,.3,P.pos.y+.5),0),P.pos.z),R=26+.12*L,g=new THREE.Group(),crM=qCrM.clone(),lvM=qLvM.clone(),cr=[];
 g.position.set(c.x,c.y+.04,c.z);scene.add(g);
 const N=TOUCH?8:13;for(let i=0;i<N;i++){let a=i/N*6.283+rand(-.2,.2),x=0,z=0,d=0;const len=R*rand(.55,1);
  while(d<len){const sl=rand(1.6,3.2),na=a+rand(-.45,.45),nx=x+Math.sin(na)*sl,nz=z+Math.cos(na)*sl,w=Math.max(.12,.5*(1-d/len))+.08,mx=(x+nx)/2,mz=(z+nz)/2;
   const m=new THREE.Mesh(qSegG,crM),gl=new THREE.Mesh(qSegG,lvM);for(const o of[m,gl]){o.rotation.set(-Math.PI/2,0,na);o.position.set(mx,o===gl?.015:.03,mz);o.scale.set(.01,sl+.15,1);g.add(o)}
   cr.push({m,gl,w,d,sl});x=nx;z=nz;a=na;d+=sl}}
 quakes.push({p:c,t:0,R,L,g,cr,crM,lvM,sp:[],pt:0,st:.15,rt:0,fxT:0});
 ffRing(c,R*.35,0xffffff);ffRing(c,R*.7,0xd0a060);glow(_c2.set(c.x,c.y+.5,c.z),18,.6,0xd0a060);burst(_c2,0x8a6a40,TOUCH?24:50,12,1);debris(_c2,0x6a5a40,TOUCH?8:18,11);
 sfx.earthBoom();sfx.quake();shake=Math.max(shake,1.2);hitStop=Math.max(hitStop,.06);kick=Math.max(kick,.6);msg('EARTHQUAKE','The ground splits · zombies are thrown, stunned and crushed by rock spikes',2.6)}
function qSpike(q,x,z,big){const gy=Math.max(groundAt(x,z,.3,20),0),h=(big?4.2:2.6)*rand(.8,1.2),r=(big?1.1:.75)*rand(.8,1.2),m=new THREE.Mesh(qSpG,eRockM);m.castShadow=!TOUCH;m.rotation.set(rand(-.2,.2),rand(0,6),rand(-.2,.2));m.position.set(x,gy-h*.55,z);m.scale.set(r,h,r);scene.add(m);
 q.sp.push({m,x,z,gy,h,t:0});const c=_c3.set(x,gy+.3,z);burst(c,0x8a6a40,TOUCH?6:12,8,.7);debris(c,0x6a5a40,TOUCH?3:6,8);
 for(let k=0;k<(TOUCH?3:7);k++){const a=rand(0,6.28),s=rand(3,8);fx(x,gy+.3,z,Math.cos(a)*s,rand(2,6),Math.sin(a)*s,rand(.5,.9),rand(.6,1.1),.2,3).col=EBRN}
 const dmg=(120+12*q.L)*atkM()*(big?1.5:1);
 for(const zz of zombies.slice()){if(zz.rise>0||zz.dead)continue;const d=Math.hypot(zz.p.x-x,zz.p.z-z);if(d>r+zz.r+1.2)continue;hurtZ(zz,dmg,null,false);if(!zz.t.boss){zz.vy=Math.max(zz.vy,zz.type==='tank'?7:13);zz.on=false;zz.qs=Math.max(zz.qs||0,1.6)}}
 for(const pr of props){if(Math.hypot(pr.p.x-x,pr.p.z-z)<r+1.5){pr.v.y+=rand(8,13);pr.w.x+=rand(-4,4);pr.w.z+=rand(-4,4);pr.sleep=false;pr.st=0}}}
function quakeTick(dt){for(let i=quakes.length-1;i>=0;i--){const q=quakes[i],c=q.p,R=q.R;q.t+=dt;const t=q.t,on=t<QDUR,gr=Math.min(1,t/.9),fade=on?1:Math.max(0,1-(t-QDUR)/1.2);
  for(const s of q.cr){const k=clamp((gr*R*1.05-s.d)/s.sl,0,1);s.m.scale.x=Math.max(.01,s.w*k);s.gl.scale.x=Math.max(.01,s.w*k*1.35)}
  q.crM.opacity=.9*fade;q.lvM.opacity=(.3+.2*Math.sin(t*9))*fade*(on?1:.6);
  for(let j=q.sp.length-1;j>=0;j--){const s=q.sp[j];s.t+=dt;const u=s.t<.18?s.t/.18:s.t<1.3?1:Math.max(0,1-(s.t-1.3)/.6);s.m.position.y=s.gy-s.h*.55+s.h*.9*u;if(s.t>1.95){scene.remove(s.m);q.sp.splice(j,1)}}
  if(on){shake=Math.max(shake,.3+.25*Math.sin(t*3)**2);
   q.pt-=dt;if(q.pt<=0){q.pt=.5;sfx.earthOpen();
    for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const d=Math.hypot(z.p.x-c.x,z.p.z-c.z);if(d>R)continue;const k=1-d/R*.6,big=z.t.boss;
     hurtZ(z,(28+3*q.L)*atkM()*k,null,false);z.qs=Math.max(z.qs||0,big?.4:.9);if(z.on&&!big){z.vy=(z.type==='tank'?3:rand(4.5,7))*k;z.on=false;z.v.x+=rand(-3,3);z.v.z+=rand(-3,3);z.kb=.3}}
    for(const pr of props){const d=Math.hypot(pr.p.x-c.x,pr.p.z-c.z);if(d>R)continue;pr.v.y+=rand(2.5,5.5)*(1-d/R*.5);pr.v.x+=rand(-1.5,1.5);pr.v.z+=rand(-1.5,1.5);pr.w.x+=rand(-2,2);pr.w.z+=rand(-2,2);pr.sleep=false;pr.st=0;if(pr.ex&&!pr.fuse&&d<R*.5&&Math.random()<.25)pr.fuse=rand(.3,1)}
    for(const cp of corpses){if(cp.sink>0)continue;if(Math.hypot(cp.p.x-c.x,cp.p.z-c.z)<R){cp.vy=rand(3,6);cp.t=0}}}
   q.st-=dt;if(q.st<=0){q.st=TOUCH?.32:.2;const tg=zombies.filter(z=>!z.dead&&z.rise<=0&&Math.hypot(z.p.x-c.x,z.p.z-c.z)<R);
    if(tg.length&&Math.random()<.7){const z=tg[Math.random()*tg.length|0];qSpike(q,z.p.x+rand(-.5,.5),z.p.z+rand(-.5,.5),z.type==='tank'||z.t.boss)}
    else{const a=rand(0,6.28),r=rand(4,R);qSpike(q,clamp(c.x+Math.sin(a)*r,-A+1,A-1),clamp(c.z+Math.cos(a)*r,-A+1,A-1),false)}}
   q.rt-=dt;if(q.rt<=0){q.rt=TOUCH?.3:.16;const cand=[];for(const e of statics){const bb=e.b,d=Math.hypot(Math.max(bb.x0-c.x,0,c.x-bb.x1),Math.max(bb.z0-c.z,0,c.z-bb.z1));if(d<R*.85)cand.push(e)}
    if(cand.length){const e=cand[Math.random()*cand.length|0],bb=e.b,vol=(bb.x1-bb.x0)*(bb.top-bb.y0)*(bb.z1-bb.z0),hp=new V3(clamp(c.x,bb.x0-2,bb.x1+2),bb.y0+rand(0,Math.max(.5,bb.top-bb.y0)),clamp(c.z,bb.z0-2,bb.z1+2));if(vol>40&&e.h0)erode(e,hp);else ripStatic(e,hp)}}
   if(gridDirty&&T-gridT>.6){gridDirty=false;gridT=T;buildGrid()}
   q.fxT-=dt;let n=0;while(q.fxT<=0&&n++<4){q.fxT+=TOUCH?.06:.025;const a=rand(0,6.28),r=rand(1,R),x=c.x+Math.sin(a)*r,z=c.z+Math.cos(a)*r,gy=Math.max(groundAt(x,z,.1,c.y+2),0)+.15;fx(x,gy,z,rand(-1.5,1.5),rand(1,3),rand(-1.5,1.5),rand(.7,1.2),rand(.8,1.5),2.2,3).col=EBRN}
   if(t+dt>=QDUR){const L=q.L,dmg=(260+24*L)*atkM(),p=new V3(c.x,c.y+.6,c.z);
    for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const d=Math.hypot(z.p.x-c.x,z.p.z-c.z);if(d>R)continue;const k=1-d/R*.7;hurtZ(z,dmg*k,null,false);if(!z.t.boss){z.vy=Math.max(z.vy,(z.type==='tank'?5:10)*k);z.on=false;z.qs=Math.max(z.qs||0,1.4)}}
    for(let k=0;k<3;k++)ffRing(c,R*(.4+k*.3),k?0xd0a060:0xffffff);glow(p,R*2.2,.8,0xd0a060);burst(p,0x8a6a40,TOUCH?30:70,16,1.1);debris(p,0x6a5a40,TOUCH?10:24,14);
    for(let k=0;k<(TOUCH?5:9);k++){const a=k/(TOUCH?5:9)*6.28,r=R*rand(.3,.7);qSpike(q,clamp(c.x+Math.sin(a)*r,-A+1,A-1),clamp(c.z+Math.cos(a)*r,-A+1,A-1),true)}
    sfx.earthBoom();shake=Math.max(shake,1.6);hitStop=Math.max(hitStop,.08);msg('EARTHQUAKE','Final tremor',1.4)}}
  else if(fade<=0&&!q.sp.length){qKill(q);quakes.splice(i,1)}}}
function earthTick(dt){EAR.fcd=Math.max(0,EAR.fcd-dt);quakeTick(dt);
 for(let i=eballs.length-1;i>=0;i--){const b=eballs[i],p=b.p;b.t+=dt;
  if(b.ph===0){b.rs=.4+Math.min(1,b.t/.2)*.5;const ox=p.x,oy=p.y,oz=p.z;b.v.y-=3*dt;p.addScaledVector(b.v,dt);
   if(Math.random()<.9)fx(p.x+rand(-.3,.3),p.y+rand(-.3,.3),p.z+rand(-.3,.3),rand(-1,1),rand(-1,1),rand(-1,1),rand(.3,.5),.6,.15,3).col=EBRN;
   let hit=b.t>.7||p.y<.4||solidAt(p)||!!propAt(p,.3);if(!hit)for(const z of zombies){if(z.rise>0)continue;if(Math.hypot(z.p.x-p.x,z.p.z-p.z)<z.r+.7&&Math.abs(p.y-z.p.y-z.s)<z.s+.6){hit=true;break}}
   if(hit){if(solidAt(p))p.set(ox,oy,oz);p.y=Math.max(p.y,Math.max(groundAt(p.x,p.z,.3,p.y+1),0)+2.6);b.ph=1;b.hov=0;sfx.earthOpen();shake=Math.max(shake,.5);glow(_c2.set(p.x,p.y,p.z),10,.4,0xd0a060);ffRing(p,8,0xd0a060)}}
  else{b.hov+=dt;ePull(b,dt);
   const tr=Math.min(8,2.2+.6*Math.sqrt(b.mass));b.rs+=(tr-b.rs)*Math.min(1,dt*5);
   const grow=Math.min(1,b.hov/.4),late=b.hov>4.3;b.fxT-=dt;let n=0;while(b.fxT<=0&&n++<4){b.fxT+=TOUCH?.05:.022;const a=rand(0,6.28),r=rand(b.rs*1.4,b.rs*3.6+6),y=p.y+rand(-3,4);
    fx(p.x+Math.cos(a)*r,y,p.z+Math.sin(a)*r,-Math.sin(a)*8,0,Math.cos(a)*8,rand(1,1.6),rand(.7,1.3),.2,3).col=EBRN.clone?EBRN:EBRN;}
   if(Math.random()<dt*14){const q=fx(p.x,Math.max(groundAt(p.x,p.z,.1,p.y),0)+.2,p.z,rand(-6,6),rand(.5,2),rand(-6,6),rand(.5,.9),1.2,2.4,3);q.col=EBRN}
   b.sh.position.set(p.x,Math.max(groundAt(p.x,p.z,.1,p.y),0)+.07,p.z);b.sh.scale.setScalar((6+b.rs*3.5)*grow);
   if(b.hov>=5)eBoom(b,i)}
  b.g.position.copy(p);const sc=b.ph===0?b.rs:b.rs*(1+Math.sin(T*18)*(b.hov>4.3?.05:.012))*Math.min(1,.4+b.hov/.45);b.rock.scale.setScalar(Math.max(.05,sc));b.g.scale.setScalar(1);b.dust.scale.setScalar(sc*3.4);
  b.rock.rotation.y+=dt*1.4;b.rock.rotation.x+=dt*.8;for(const c of b.orb){const u=c.userData;u.a+=u.w*dt;c.position.set(Math.cos(u.a)*sc*1.55,u.h*sc,Math.sin(u.a)*sc*1.55);c.scale.setScalar(u.s*(.6+sc*.25));c.rotation.x+=dt*3;c.rotation.z+=dt*2}}
 if(!earOn()){for(const a of allies.slice())if(a.kind==='golem'||a.kind==='mgolem')killAlly(a,false,true);return}const mx=earMax();EAR.max=mx;EAR.en=Math.min(mx,EAR.en+earRegen()*dt)}
let eskKey='';
function earthHud(){const w=earOn()&&state==='play',m=$('mana');
 if(w){m.classList.add('on','earth');m.classList.remove('wind','burn','water');m.classList.toggle('full',EAR.en>=EAR.max-.5);const gc=allies.filter(a=>a.kind==='golem').length,tx='EN '+Math.floor(EAR.en)+' / '+EAR.max+(gc?' · golems '+gc+'/2':''),mn=$('mNum'),wd=(EAR.max?EAR.en/EAR.max*100:0).toFixed(1)+'%',mf=$('mFill');if(mn.textContent!==tx)mn.textContent=tx;if(mf.style.width!==wd)mf.style.width=wd}
 else if(m.classList.contains('earth'))m.classList.remove('earth');
 const k=w+'|'+Math.floor(EAR.en/3)+'|'+earOn();if(k===eskKey)return;eskKey=k;
 ESK.forEach((f,i)=>{for(const o of eskEls[i]){o.e.classList.toggle('hide',!earOn());o.e.classList.toggle('lowm',EAR.en<EARC[i]);o.e.classList.toggle('rdy',EAR.en>=EARC[i])}})}
Object.assign(sfx,{
 earthCast(){tone(110,60,.4,.3,'sawtooth',0,500);nz(.4,300,.6,.3,'lowpass');tone(500,200,.2,.06,'triangle')},
 earthOpen(){tone(70,40,1,.35,'sine');nz(.9,250,.5,.4,'lowpass');nz(.8,900,.8,.12,'bandpass',.1)},
 quake(){for(let i=0;i<6;i++){nz(.85,110+rand(0,40),.9,.5,'lowpass',i*.75);nz(.7,450,.4,.12,'bandpass',i*.75+.1)}tone(48,30,4.4,.45,'sine')},
 earthBoom(){nz(.9,160,.5,1,'lowpass');tone(70,20,2,.6,'sine');nz(.7,1200,.6,.3,'bandpass',.05);nz(.5,3000,.6,.15,'highpass',.02);tone(140,35,1.2,.3,'sawtooth',.05,300)}});
function recalcMhp(){P.mhp=Math.round((CL[pCls].hp+(pCls==='fighter'&&clT>0?100:0)+(pCls==='demon'?dmnK:0)+PB.vita*(PRK.vita||0)+(BRW.iron?BB.iron.hp:0))*(1+eleB('earth',BE.earthHp)));P.hk=Math.sqrt(P.mhp/100);if(P.hp>P.mhp)P.hp=P.mhp}
function setClsUI(){const c=CL[pCls];for(let i=0;i<2;i++){const sk=c.sk[i],K=SK[7+i];if(sk){K.n=sk.n;K.cd=sk.cd;K.c=sk.c}
  for(const o of skEls[7+i]){const e=o.e;if(!sk){e.classList.add('hide');continue}e.classList.remove('hide');e.style.setProperty('--c',sk.c);e.title=sk.n;
   e.innerHTML=sk.svg+'<em class="cd"></em><s></s><b class="n"></b><kbd>'+K.k+'</kbd>';o.cd=e.querySelector('.cd');o.s=e.querySelector('s');o.n=e.querySelector('b.n')}}
 skKey[7]=skKey[8]='';const t=$('clsTag');t.textContent=c.n;t.style.setProperty('--cc',c.c)}
function setClass(id){clearClass();pCls=id;const c=CL[id];dmnK=0;recalcMhp();P.hp=P.mhp;setClsUI();
 const sw={fighter:'great',assassin:'twin'}[id];if(sw){if(!inv.includes(sw)){inv.push(sw);lv[sw]=1;ammoOf[sw]=W[sw].mag;resOf[sw]=W[sw].mx}if(!TR.on)equip(sw)}
 lastHud='';showClass(id)}
function showClass(id){const c=CL[id],el=$('clsRoll'),nm=$('crName');el.style.setProperty('--cc',c.c);el.classList.add('on');$('crOdds').textContent=c.odds+'% chance';
 const k1=TOUCH?'tap icon':'H',k2=TOUCH?'tap icon':'J';$('crPerks').innerHTML=c.perks.map(p=>'<li>'+p.replace('{1}',k1).replace('{2}',k2)+'</li>').join('');
 let n=0;const tok=++crTok;nm.className='roll';el.classList.add('rolling');const step=()=>{if(tok!==crTok)return;if(n<13){const r=CL[CLK[Math.random()*CLK.length|0]];nm.textContent=r.n;nm.style.color=r.c;n++;setTimeout(step,55+n*13)}else{nm.textContent=c.n;nm.style.color=c.c;nm.className='';el.classList.remove('rolling');if(id!=='none')sfx.rare();else sfx.pick()}};step();
 clearTimeout(crTimer);crTimer=setTimeout(()=>el.classList.remove('on'),6200)}
function hideClsRoll(){crTok++;clearTimeout(crTimer);const el=$('clsRoll');el.classList.remove('on','rolling')}
function classFx(col,R=7){const rm=new THREE.Mesh(new THREE.RingGeometry(.8,1,48),rAdd(col));rm.rotation.x=-Math.PI/2;rm.position.set(P.pos.x,P.pos.y+.12,P.pos.z);scene.add(rm);rings.push({m:rm,t:0,R});glow(_c2.set(P.pos.x,P.pos.y+1,P.pos.z),9,.5,col);burst(_c2,col,14,6,.6);shake=Math.max(shake,.3)}
function onKill(z){if(allyKill)return;DIR.kr++;if(pCls==='vampire'){P.hp=Math.min(P.mhp,P.hp+P.mhp*.2);burst(_c2.set(P.pos.x+rand(-.5,.5),P.pos.y+rand(.6,1.5),P.pos.z+rand(-.5,.5)),0xff2040,3,2,.5)}
 else if(pCls==='demon'&&dmnK<9200){dmnK=Math.min(9200,dmnK+10);recalcMhp();P.hp=Math.min(P.mhp,P.hp+10)}}
function clsInfo(s){if(pCls==='demon')return{act:!!DM.a,txt:DM.a?Math.ceil(DM.a.hp/DM.a.max*100)+'%':''};
 if(pCls==='vampire')return{act:orbT>0,txt:Math.ceil(orbT)};
 if(pCls==='assassin'&&s===1){let n=0;for(const a of allies)if(a.kind==='clone')n++;return{act:n>0,txt:skCD[8]>0?Math.ceil(skCD[8]):'×'+n}}
 return{act:clT>0,txt:Math.ceil(clT)}}
function hudCls(i){const sk=CL[pCls].sk[i-7];if(!sk)return;const cd=skCD[i],f=clsInfo(i-7),k=pCls+'|'+f.act+'|'+f.txt+'|'+Math.ceil(cd)+'|'+Math.round(cd/SK[i].cd*40);if(k===skKey[i])return;skKey[i]=k;
 for(const o of skEls[i]){o.cd.style.height=f.act?'0%':Math.min(100,cd/SK[i].cd*100)+'%';o.s.textContent=f.act?f.txt:cd>0?Math.ceil(cd):'';o.s.style.fontSize=f.act&&pCls==='demon'?'13px':'';o.e.classList.toggle('on',f.act);o.e.classList.toggle('rdy',cd<=0&&!f.act)}}
function hudAl(){const a=DM.a,on=!!a,k=on+'|'+(on?Math.ceil(a.hp):0);if(k===hudAl.k)return;hudAl.k=k;const b=$('alBar');b.classList.toggle('on',on);if(on){$('alHp').textContent=Math.ceil(a.hp)+' / '+a.max;$('alFill').style.width=Math.max(0,a.hp/a.max*100)+'%'}}
function clsSkill(s){const sk=CL[pCls].sk[s];if(!sk)return;const i=7+s;
 if(pCls==='tank'){clT=30;skCD[i]=sk.cd;sfx.rage();classFx(0x4fa3ff);msg('IRON FORTRESS','Defense 80% · movement −20% · 30s',1.8)}
 else if(pCls==='fighter'){clT=30;skCD[i]=sk.cd;recalcMhp();P.hp=P.mhp;sfx.rage();classFx(0xff8a3a);msg('BERSERKER','Health 300 · attack +20% · defense 30% · 30s',1.8)}
 else if(pCls==='assassin'){if(s===0){clT=40;skCD[i]=sk.cd;sfx.rage();classFx(0xb07bff);msg('SHADOW FRENZY','Attack +100% · speed +80% · 80% dodge · 40s',2)}else{summonClones();skCD[i]=sk.cd}}
 else if(pCls==='vampire'){if(orbT>0)return;startOrb();skCD[i]=sk.cd}
 else if(pCls==='demon'){if(DM.a)return;if(inVoid){msg('The void rejects summons','',1.2);sfx.empty();return}summonDemon();skCD[i]=999}}
