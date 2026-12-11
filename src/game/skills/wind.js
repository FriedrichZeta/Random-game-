/* ---------- wind element skills (energy) ---------- */
var WIND={en:0,max:400,ult:false,fcd:0,nm:0,fx:0,ang:0,hum:0};
const windOn=()=>ELS.eq==='wind'&&eleLv('wind')>0,windMax=()=>400+10*(Math.max(1,eleLv('wind'))-1),windRegen=()=>10+.15*eleLv('wind');
const WSK=[
 {id:'gust',n:'Gale Blast',k:'K',c:'#7ff0d0',cost:'30',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 8h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M2 16h8a2.500 2.500 0 1 1-2.500 2.500"/><path d="M19 4l3 3-3 3" stroke-width="1.800"/></svg>'},
 {id:'tor',n:'Tornado',k:'L',c:'#9fd8ff',cost:'200',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M3 4h18M5 8.500h14M7 13h10M9 17.500h6M11.500 22h1"/></svg>'},
 {id:'ult',n:'Wind Pressure',k:'O',c:'#c8fff0',cost:'80/s',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2.500a9.500 9.500 0 0 1 9.500 9.500M12 21.500A9.500 9.500 0 0 1 2.500 12M17 12a5 5 0 0 0-5-5"/></svg>'}];
const wskEls=WSK.map(()=>[]);
{const mk=(par,touch)=>WSK.forEach((k,i)=>{const e=document.createElement('div');e.className=(touch?'tb ':'')+'sk fe wk hide';e.dataset.fe=i;e.style.setProperty('--c',k.c);e.title=k.n+' ('+k.cost+' energy)';
  e.innerHTML=k.svg+'<em class="cd"></em><s></s><i class="fmc">'+k.cost.replace('/s','')+'</i><kbd>'+k.k+'</kbd>';par.appendChild(e);wskEls[i].push({e})});
 mk($('csk'),false);mk($('tfe'),true)}
{const o=$('windOv');for(let i=0;i<18;i++){const e=document.createElement('i');e.style.top=rand(2,98)+'%';e.style.width=rand(14,40)+'%';e.style.animationDuration=rand(.5,1.1)+'s';e.style.animationDelay=-rand(0,1.1)+'s';e.style.opacity=rand(.3,.9);o.appendChild(e)}}
const WTEAL=new THREE.Color(0x7ff0d0);
const twT=tex(256,(g,s)=>{g.fillStyle='rgba(120,150,155,.3)';g.fillRect(0,0,s,s);for(let i=0;i<90;i++){const y=rand(0,s),x=rand(0,s),w=rand(30,120),h=rand(1.2,3.5),a=rand(.25,.9),gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,`rgba(255,255,255,${a})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,w,h)}});
twT.wrapS=twT.wrapT=THREE.RepeatWrapping;twT.repeat.set(3,1);twT.needsUpdate=true;
const wfx=[],tors=[],wl=[],TORR=24,TORD=4.6;let torGeo=null,wRingG=null;
function windFlash(a){const e=$('wFlash');e.style.setProperty('--a',a);e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function noEn(){if(T-WIND.nm<.8)return;WIND.nm=T;msg('Not enough energy','',.9);sfx.empty();for(const o of wskEls.flat()){o.e.classList.remove('nom');void o.e.offsetWidth;o.e.classList.add('nom')}const m=$('mana');m.classList.remove('nom');void m.offsetWidth;m.classList.add('nom')}
function windReset(){WIND.max=windMax();WIND.en=windOn()?WIND.max:0;WIND.ult=false;WIND.fcd=0;WIND.ang=0;
 for(const t of tors){scene.remove(t.g,t.gl);t.mat.dispose();t.gl.material.dispose()}tors.length=0;for(const w of wfx){scene.remove(w.m);w.m.material.dispose()}wfx.length=0;wl.length=0;$('windOv').classList.remove('on')}
function windUse(i){if(state!=='play'||!windOn())return;[windGust,windTornado,windUlt][i]&&[windGust,windTornado,windUlt][i]()}
/* skill 1: horizontal gale */
function windGust(){if(WIND.fcd>0)return;if(WIND.en<30){noEn();return}WIND.en-=30;WIND.fcd=.25;
 const d=new V3();camera.getWorldDirection(d);d.y=0;if(d.lengthSq()<1e-3)d.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));d.normalize();const L=eleLv('wind'),R=34,px=P.pos.x,pz=P.pos.z;
 for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const rx=z.p.x-px,rz=z.p.z-pz,al=rx*d.x+rz*d.z;if(al<-1||al>R)continue;if(Math.abs(rx*d.z-rz*d.x)>2.5+al*.42+z.r)continue;
  const k=1-al/(R*1.15),m=z.type==='tank'?.45:1;z.v.x=d.x*(30*k+12)*m;z.v.z=d.z*(30*k+12)*m;z.kb=.55;z.sprint=0;if(m===1){z.vy=Math.max(z.vy,4.5);z.on=false}
  for(let j=0;j<2;j++)fx(z.p.x,z.p.y+z.s,z.p.z,d.x*rand(8,16),rand(0,2),d.z*rand(8,16),.4,.5,1,3);hurtZ(z,(45+5*L)*atkM()*(.5+k),null,false)}
 for(const pr of props){const rx=pr.p.x-px,rz=pr.p.z-pz,al=rx*d.x+rz*d.z;if(al<-1||al>R||Math.abs(rx*d.z-rz*d.x)>2.5+al*.42)continue;const k=1-al/(R*1.15);pr.v.x+=d.x*24*k;pr.v.z+=d.z*24*k;pr.v.y+=4*k}
 if(!wRingG)wRingG=new THREE.RingGeometry(.82,1,40);const o=new V3(px,P.pos.y+1.2,pz).addScaledVector(d,1.2);
 for(let i=0;i<4;i++){const m=new THREE.Mesh(wRingG,new THREE.MeshBasicMaterial({color:i%2?0xe8fff8:0x7ff0d0,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.copy(o);m.lookAt(o.clone().add(d));m.visible=false;scene.add(m);
  wfx.push({m,t:-i*.055,l:.55,v:d.clone().multiplyScalar(58),s0:.6+i*.15,s1:9+i*1.5})}
 for(let i=0;i<(TOUCH?16:34);i++){const sp=rand(30,58),sx=rand(-1,1),sy=rand(-.4,.6);fx(o.x-d.z*sx*rand(0,3),o.y+sy*2,o.z+d.x*sx*rand(0,3),d.x*sp,sy*4,d.z*sp,rand(.3,.55),rand(.5,.9),.15,3)}
 sfx.gust();kick=Math.max(kick,.4);shake=Math.max(shake,.25)}
/* skill 2: tornado */
function windTornado(){if(WIND.en<200){noEn();return}WIND.en-=200;
 const dir=new V3();camera.getWorldDirection(dir);ray.setFromCamera({x:0,y:0},camera);ray.far=60;const h=ray.intersectObjects(solids,false)[0];
 const dist=Math.min(34,h?Math.max(8,h.distance-1.5):24),p=camera.position.clone().addScaledVector(dir,dist);p.x=clamp(p.x,-A+5,A-5);p.z=clamp(p.z,-A+5,A-5);p.y=Math.max(groundAt(p.x,p.z,.3,p.y+1),0);ray.far=Infinity;
 if(!torGeo){torGeo=[];for(let i=0;i<10;i++)torGeo.push(new THREE.CylinderGeometry(1+(i+1)*.95,1+i*.95,2.4,28,1,true))}
 const mat=new THREE.MeshBasicMaterial({map:twT,color:0xffffff,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}),g=new THREE.Group(),layers=[];
 torGeo.forEach((geo,i)=>{const m=new THREE.Mesh(geo,mat);m.position.y=i*2.4+1.2;g.add(m);layers.push(m)});g.position.copy(p);g.scale.setScalar(.05);scene.add(g);
 const gl=new THREE.Mesh(decalG,new THREE.MeshBasicMaterial({map:flashT,color:0x9ff8e8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.5}));gl.rotation.x=-Math.PI/2;gl.position.set(p.x,p.y+.06,p.z);gl.scale.setScalar(2);scene.add(gl);
 tors.push({p,g,mat,gl,layers,t:0,fx:0,dm:0,sn:0});glow(p.clone().setY(p.y+1.5),12,.4,0xbffff0);ffRing(p,10,0x9ff0e0);sfx.torOpen();shake=Math.max(shake,.5);windFlash(.2);
 msg('TORNADO','Sucks in everything, then bursts',2)}
function torPull(t,dt){const c=t.p,grow=Math.min(1,t.t/.7),R=TORR*(.4+.6*grow),L=eleLv('wind');t.dm-=dt;const pulse=t.dm<=0;if(pulse)t.dm=.5;const dps=(14+.4*L)*atkM()*.5;
 for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const dx=c.x-z.p.x,dz=c.z-z.p.z,dh=Math.hypot(dx,dz)||.01;if(dh>R)continue;const k=1-dh/R,m=z.type==='tank'?.5:1,ux=dx/dh,uz=dz/dh;
  z.sprint=0;z.kb=.25;z.v.x+=(ux*26*(.4+k)-uz*20*(.3+k))*m*dt*grow;z.v.z+=(uz*26*(.4+k)+ux*20*(.3+k))*m*dt*grow;const vl=Math.hypot(z.v.x,z.v.z);if(vl>15){z.v.x*=15/vl;z.v.z*=15/vl}
  const tg=(2+10*Math.min(1,k*1.7))*m;z.vy+=(22+(tg-z.p.y)*5-z.vy*1.4)*dt*grow;if(pulse)hurtZ(z,dps*(.3+k),null,false)}
 for(const q of corpses){if(q.sink>0)continue;const dx=c.x-q.p.x,dz=c.z-q.p.z,dh=Math.hypot(dx,dz)||.01;if(dh>R)continue;const k=1-dh/R,ux=dx/dh,uz=dz/dh;
  q.v.x+=(ux*26-uz*18)*k*dt;q.v.z+=(uz*26+ux*18)*k*dt;q.vy+=(22+(3+6*k-q.p.y)*5-q.vy*1.2)*dt;q.w=q.w||rand(3,7);q.t=0}
 for(const pr of props){const dx=c.x-pr.p.x,dz=c.z-pr.p.z,dh=Math.hypot(dx,dz)||.01;if(dh>R)continue;const k=1-dh/R,ux=dx/dh,uz=dz/dh;
  pr.v.x+=(ux*28-uz*20)*k*dt*grow;pr.v.z+=(uz*28+ux*20)*k*dt*grow;pr.v.y+=(20+(4+7*k-pr.p.y)*4-pr.v.y*1.2)*dt*grow}}
function torBoom(t,i){tors.splice(i,1);scene.remove(t.g,t.gl);t.mat.dispose();t.gl.material.dispose();const c=t.p,R=TORR*1.2,L=eleLv('wind'),dmg=(260+22*L)*atkM();
 for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const dx=z.p.x-c.x,dz=z.p.z-c.z,dh=Math.hypot(dx,dz)||.01;if(dh>R)continue;const k=1-dh/R,m=z.type==='tank'?.5:1,ux=dh<.5?Math.cos(rand(0,6.28)):dx/dh,uz=dh<.5?Math.sin(rand(0,6.28)):dz/dh;
  z.v.x=ux*(14+10*k)*m;z.v.z=uz*(14+10*k)*m;z.vy=(17+rand(0,6))*m;z.kb=1.5;z.on=false;z.wlT=.4;wl.push(z);hurtZ(z,dmg*(.5+.5*k),null,false)}
 for(const q of corpses){const dx=q.p.x-c.x,dz=q.p.z-c.z,dh=Math.hypot(dx,dz)||.01;if(dh>R)continue;q.v.x=dx/dh*14;q.v.z=dz/dh*14;q.vy=16}
 for(const pr of props){const dx=pr.p.x-c.x,dz=pr.p.z-c.z,dh=Math.hypot(dx,dz)||.01;if(dh>R)continue;pr.v.x=dx/dh*16;pr.v.z=dz/dh*16;pr.v.y=14+rand(0,8)}
 const cc=new V3(c.x,c.y+6,c.z);glow(cc,46,.9,0xeafff8);glow(cc,30,1.3,0x7ff0d0);ffRing(c,R,0x9ff0e0);ffRing(c,R*.6,0xffffff);windFlash(.85);
 for(let i=0;i<(TOUCH?36:80);i++){const a=rand(0,6.28),sp=rand(10,28),h=rand(0,14);fx(c.x+Math.cos(a)*rand(0,4),c.y+h,c.z+Math.sin(a)*rand(0,4),Math.cos(a)*sp,rand(2,10),Math.sin(a)*sp,rand(.7,1.3),rand(.8,1.6),.3,3)}
 sfx.torBoom();shake=Math.max(shake,1.4)}
/* skill 3: wind pressure */
function windUlt(){if(WIND.ult){WIND.ult=false;sfx.windOff();msg('Wind Pressure off','',.9);return}if(WIND.en<80){noEn();return}WIND.ult=true;sfx.windOn();ffRing(P.pos,12,0xc8fff0);ffRing(P.pos,7,0xffffff);windFlash(.3);shake=Math.max(shake,.4);
 for(let i=0;i<(TOUCH?20:40);i++){const a=i/(TOUCH?20:40)*6.283;fx(P.pos.x,P.pos.y+.8,P.pos.z,Math.cos(a)*16,rand(-.5,1),Math.sin(a)*16,.5,.5,.2,3)}
 msg('WIND PRESSURE','Zombies slowed 80% · 80 energy/s',2.2)}
function windTick(dt){WIND.fcd=Math.max(0,WIND.fcd-dt);
 for(let i=tors.length-1;i>=0;i--){const t=tors[i];t.t+=dt;torPull(t,dt);if(t.t>=TORD)torBoom(t,i)}
 for(let i=wl.length-1;i>=0;i--){const z=wl[i];if(z.dead||zombies.indexOf(z)<0){wl.splice(i,1);continue}z.wlT-=dt;
  if(z.wlT<=0&&z.on){wl.splice(i,1);for(let j=0;j<4;j++)fx(z.p.x,z.p.y+.2,z.p.z,rand(-4,4),rand(.5,2),rand(-4,4),.4,.5,1.4,3);hurtZ(z,(150+10*eleLv('wind'))*atkM(),null,false)}else if(z.wlT<-4)wl.splice(i,1)}
 if(!windOn()){WIND.ult=false;return}
 const mx=windMax();WIND.max=mx;if(WIND.ult){WIND.en-=80*dt;if(WIND.en<=0){WIND.en=0;WIND.ult=false;sfx.windOff();msg('Out of energy','Wind pressure faded',1.4)}}
 WIND.en=Math.min(mx,WIND.en+windRegen()*dt);
 if(WIND.ult){WIND.ang+=dt*5;WIND.fx-=dt;if(WIND.fx<=0){WIND.fx=TOUCH?.07:.035;
   for(let j=0;j<2;j++){const a=WIND.ang+j*3.14,y=P.pos.y+.3+((WIND.ang*.4+j*.5)%1)*1.8;fx(P.pos.x+Math.cos(a)*1.5,y,P.pos.z+Math.sin(a)*1.5,-Math.sin(a)*6,.3,Math.cos(a)*6,.35,.4,.1,3)}
   for(let j=0;j<(TOUCH?1:3);j++)fx(P.pos.x+rand(-25,25),P.pos.y+rand(.3,6),P.pos.z+rand(-25,25),28,0,8,rand(.4,.7),.5,.15,3)}
  WIND.hum-=dt;if(WIND.hum<=0){WIND.hum=.4;sfx.windLoop()}}}
function windFxTick(dt){
 for(let i=wfx.length-1;i>=0;i--){const w=wfx[i];w.t+=dt;if(w.t<0)continue;w.m.visible=true;const k=w.t/w.l;if(k>=1){scene.remove(w.m);w.m.material.dispose();wfx.splice(i,1);continue}
  w.m.position.addScaledVector(w.v,dt);w.m.scale.setScalar(w.s0+(w.s1-w.s0)*k);w.m.material.opacity=.75*(1-k)}
 for(const t of tors){const grow=Math.min(1,t.t/.7),c=t.p;t.g.scale.setScalar(.05+.95*grow);t.layers.forEach((m,i)=>{m.rotation.y+=dt*(7-i*.45)});t.gl.scale.setScalar(2+9*grow);t.mat.opacity=.75+Math.sin(T*9)*.06;
  t.fx-=dt;let n=0;while(t.fx<=0&&n++<6){t.fx+=TOUCH?.05:.025;const a=rand(0,6.28),h=rand(.5,22)*grow,r=(1+.4*h)*(.6+.5*Math.random())*grow+.5;fx(c.x+Math.cos(a)*r,c.y+h,c.z+Math.sin(a)*r,-Math.sin(a)*13,rand(1,4),Math.cos(a)*13,rand(.35,.6),rand(.5,1),.25,3);
   if(Math.random()<.4){const b=rand(0,6.28),q=rand(2,9)*grow;fx(c.x+Math.cos(b)*q,c.y+.4,c.z+Math.sin(b)*q,Math.cos(b+1.5)*7,1.5,Math.sin(b+1.5)*7,.8,1.2,3,3)}}
  t.sn-=dt;if(t.sn<=0){t.sn=.45;sfx.torLoop(Math.max(.2,grow))}}}
let wskKey='';
function windHud(){const w=windOn()&&state==='play',m=$('mana');
 if(w){m.classList.add('on','wind');m.classList.toggle('full',WIND.en>=WIND.max-.5);m.classList.remove('burn');const tx='EN '+Math.floor(WIND.en)+' / '+WIND.max,mn=$('mNum'),wd=(WIND.max?WIND.en/WIND.max*100:0).toFixed(1)+'%',mf=$('mFill');if(mn.textContent!==tx)mn.textContent=tx;if(mf.style.width!==wd)mf.style.width=wd}
 else if(m.classList.contains('wind'))m.classList.remove('wind');
 const ov=$('windOv');if(ov.classList.contains('on')!==(w&&WIND.ult))ov.classList.toggle('on',w&&WIND.ult);
 const k=w+'|'+Math.floor(WIND.en/3)+'|'+WIND.ult+'|'+windOn();if(k===wskKey)return;wskKey=k;
 WSK.forEach((f,i)=>{for(const o of wskEls[i]){const act=i===2&&WIND.ult,need=[30,200,80][i];o.e.classList.toggle('hide',!windOn());o.e.classList.toggle('on',act);o.e.classList.toggle('lowm',!act&&WIND.en<need);o.e.classList.toggle('rdy',!act&&WIND.en>=need)}})}
Object.assign(sfx,{
 gust(){nz(.5,1500,.7,.3);nz(.5,700,.6,.28,'lowpass',.05);nz(.5,2600,.9,.18,'highpass',.03);tone(520,150,.4,.06,'sawtooth',0,700)},
 torOpen(){tone(60,150,1.2,.3,'sawtooth',0,500);nz(1,500,.5,.4,'lowpass');nz(.9,1800,.8,.15,'bandpass',.2)},
 torLoop(v=1){nz(.5,300,.5,.2*v,'lowpass');nz(.5,1100,1.2,.1*v,'bandpass')},
 torBoom(){nz(.6,200,.5,1,'lowpass');tone(80,25,1.8,.55,'sine');nz(.6,3000,.5,.2,'highpass',.03);nz(.5,900,.7,.35,'bandpass',.1);nz(.5,1800,.7,.2,'bandpass',.25)},
 windOn(){tone(120,420,.6,.2,'sawtooth',0,800);nz(.7,1500,.8,.25)},
 windOff(){nz(.4,600,.6,.15,'lowpass');tone(400,120,.35,.08,'triangle')},
 windLoop(){nz(.45,1800,1.3,.07);nz(.45,500,.6,.07,'lowpass')}});
