/* ---------- water element skills (mana, clones, ocean domain) ---------- */
var WAT={mana:0,max:300,dom:false,fcd:0,nm:0,fx:0,rp:0,cn:0};
const watOn=()=>ELS.eq==='water'&&eleLv('water')>0,watMax=()=>300+8*(Math.max(1,eleLv('water'))-1),watRegen=()=>8+.12*eleLv('water'),WCMAX=4,WDOMR=24,WBLUE=new THREE.Color(0x4aa8ff);
const WTSK=[
 {id:'ball',n:'Water Ball',k:'K',c:'#4aa8ff',cost:'30',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C9 7 5.5 10.600 5.500 14.600a6.500 6.500 0 0 0 13 0C18.500 10.600 15 7 12 2.500z"/><path d="M9 14.500a3 3 0 0 0 3 3" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".7"/></svg>'},
 {id:'clone',n:'Water Clone',k:'L',c:'#7fd0ff',cost:'5/s',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="6" r="2.600"/><path d="M3 20v-5a5 5 0 0 1 10 0v5z"/><circle cx="17" cy="8" r="2.100" opacity=".6"/><path d="M13.500 20v-4.500a4 4 0 0 1 7.500 0V20z" opacity=".6"/></svg>'},
 {id:'dom',n:'Ocean Domain',k:'O',c:'#2a78ff',cost:'25/s',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M2 9c3-3 5 3 8 0s5 3 8 0 3 1 4 0M2 14c3-3 5 3 8 0s5 3 8 0 3 1 4 0M2 19c3-3 5 3 8 0s5 3 8 0 3 1 4 0"/></svg>'}];
const wtskEls=WTSK.map(()=>[]);
{const mk=(par,touch)=>WTSK.forEach((k,i)=>{const e=document.createElement('div');e.className=(touch?'tb ':'')+'sk fe wtk hide';e.dataset.fe=i;e.style.setProperty('--c',k.c);e.title=k.n+' ('+k.cost+' mana)';
  e.innerHTML=k.svg+'<em class="cd"></em><s></s><i class="fmc">'+k.cost.replace('/s','')+'</i><kbd>'+k.k+'</kbd>';par.appendChild(e);wtskEls[i].push({e})});
 mk($('csk'),false);mk($('tfe'),true)}
{const o=$('waterOv');for(let i=0;i<14;i++){const e=document.createElement('i');e.style.left=rand(2,98)+'%';e.style.width=e.style.height=rand(5,16)+'px';e.style.animationDuration=rand(3,6)+'s';e.style.animationDelay=-rand(0,6)+'s';o.appendChild(e)}}
const wSp=(c,s,op=1)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));GLOW.c(q.material.color);q.scale.setScalar(s);return q};
const wballs=[];let wDom=null;
const wDiskT=tex(256,(g,s)=>{const r=g.createRadialGradient(128,128,10,128,128,128);r.addColorStop(0,'rgba(30,110,255,.28)');r.addColorStop(.85,'rgba(40,140,255,.5)');r.addColorStop(1,'rgba(120,200,255,.8)');g.fillStyle=r;g.fillRect(0,0,s,s);
 g.strokeStyle='rgba(200,235,255,.35)';g.lineWidth=2;for(let i=1;i<7;i++){g.beginPath();g.arc(128,128,i*17+rand(-3,3),0,7);g.stroke()}for(let i=0;i<40;i++){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(rand(0,s),rand(0,s),rand(2,12),1.5)}});wDiskT.wrapS=wDiskT.wrapT=THREE.ClampToEdgeWrapping;
const wWallT=tex(64,(g,s)=>{const r=g.createLinearGradient(0,s,0,0);r.addColorStop(0,'rgba(80,170,255,.75)');r.addColorStop(.5,'rgba(60,150,255,.25)');r.addColorStop(1,'rgba(60,150,255,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});wWallT.wrapS=wWallT.wrapT=THREE.ClampToEdgeWrapping;
const wCl=free=>allies.filter(a=>a.kind==='wclone'&&!!a.free===free);
function wNoMana(){if(T-WAT.nm<.8)return;WAT.nm=T;msg('Not enough mana','',.9);sfx.empty();for(const o of wtskEls.flat()){o.e.classList.remove('nom');void o.e.offsetWidth;o.e.classList.add('nom')}const m=$('mana');m.classList.remove('nom');void m.offsetWidth;m.classList.add('nom')}
function waterReset(){WAT.max=watMax();WAT.mana=watOn()?WAT.max:0;WAT.dom=false;WAT.fcd=0;WAT.rp=0;
 for(const a of allies.slice())if(a.kind==='wclone')killAlly(a,false,true);for(const b of wballs){scene.remove(b.g);b.core.material.dispose();b.hot.material.dispose()}wballs.length=0;
 if(wDom)wDom.g.visible=false;for(const z of zombies)if(z.wet){z.wet=0;z.dmg=z.dm0}$('waterOv').classList.remove('on');wtskKey=''}
function waterUse(i){if(state!=='play'||!watOn())return;[waterBall,waterClone,waterDomain][i]&&[waterBall,waterClone,waterDomain][i]()}
/* skill 1: water ball */
function waterBall(){if(WAT.fcd>0)return;if(WAT.mana<30){wNoMana();return}WAT.mana-=30;WAT.fcd=.3;
 const d=new V3();camera.getWorldDirection(d);const o=camera.position.clone().addScaledVector(d,.9);o.y-=.2;wBallSpawn(o,d.multiplyScalar(42),1,true);
 for(let i=0;i<(TOUCH?5:10);i++){const q=fx(o.x,o.y,o.z,d.x*rand(4,12)+rand(-2,2),rand(-1,3),d.z*rand(4,12)+rand(-2,2),rand(.3,.5),.35,.9,3);q.col=WBLUE}
 glow(o,4,.2,0x6ab8ff);sfx.waterCast();kick=Math.max(kick,.35);shake=Math.max(shake,.12)}
function wBallSpawn(pos,v,mult,mine){const g=new THREE.Group(),core=wSp(0x3a96ff,2.1),hot=wSp(0xe8f8ff,.9);g.add(core,hot);g.position.copy(pos);scene.add(g);wballs.push({g,core,hot,v,l:3,mult,mine})}
function wBallBoom(p,b){const L=eleLv('water'),R=b.mine?5.2:4.2,dmg=(70+7*L)*atkM()*b.mult,c=_c2.set(p.x,p.y,p.z);
 if(!b.mine)allyKill=true;
 for(const z of zombies.slice()){if(z.rise>0||z.dead)continue;const dx=z.p.x-p.x,dz=z.p.z-p.z,d=Math.hypot(dx,dz),dy=Math.abs(z.p.y+z.s*.8-p.y);if(d>R+z.r||dy>R)continue;const k=1-.55*d/(R+z.r),u=d||1;
  hurtZ(z,dmg*k,null,false);if(!z.dead){const f=(z.type==='tank'||z.t.boss?3:10)*k;z.v.x+=dx/u*f;z.v.z+=dz/u*f}}
 allyKill=false;
 for(const pr of props){const dx=pr.p.x-p.x,dz=pr.p.z-p.z,d=Math.hypot(dx,dz)||.01;if(d>R)continue;pr.v.x+=dx/d*8;pr.v.z+=dz/d*8;pr.v.y+=5}
 for(let i=0;i<(TOUCH?14:30);i++){const a=rand(0,6.28),s=rand(3,11);const q=fx(c.x,c.y+.2,c.z,Math.cos(a)*s,rand(3,10),Math.sin(a)*s,rand(.5,.9),rand(.4,.8),.2,3);q.col=WBLUE}
 burst(c,0x4aa8ff,TOUCH?10:20,9,.7);burst(c,0xe8f8ff,8,6,.5);ffRing(p,R*1.1,0x4aa8ff);glow(c,R*2.4,.3,0x7ac0ff);sfx.waterHit();shake=Math.max(shake,b.mine?.3:.12)}
function wBallTick(b,dt,i){const p=b.g.position;p.addScaledVector(b.v,dt);b.l-=dt;b.core.scale.setScalar(2.1+Math.sin(T*30)*.15);
 const n=Math.ceil(dt/(TOUCH?.035:.017));for(let j=0;j<n;j++){const q=fx(p.x+rand(-.15,.15)-b.v.x*dt*j/n,p.y+rand(-.15,.15)-b.v.y*dt*j/n,p.z+rand(-.15,.15)-b.v.z*dt*j/n,rand(-.5,.5),rand(-.5,.6),rand(-.5,.5),rand(.25,.45),.55,.12,3);q.col=WBLUE}
 let hit=b.l<=0;
 if(!hit)for(const z of zombies){if(z.rise>0||z.dead)continue;if(Math.hypot(z.p.x-p.x,z.p.z-p.z)<z.r+.8&&p.y>z.p.y-.4&&p.y<z.p.y+z.s*2.2){hit=true;break}}
 if(!hit&&(p.y<Math.max(groundAt(p.x,p.z,.1,p.y+.5),0)+.12||solidAt(p)||Math.abs(p.x)>A+2||Math.abs(p.z)>A+2))hit=true;
 if(hit){wballs.splice(i,1);scene.remove(b.g);b.core.material.dispose();b.hot.material.dispose();wBallBoom(p,b)}}
/* skill 2: clones */
function wSpawnClone(free){const a0=rand(0,6.28),x=P.pos.x+Math.cos(a0)*2.4,z=P.pos.z+Math.sin(a0)*2.4,q=grabZ('walker',x,z);q.elite=false;
 tint(q,0x2a78ff,[.04,.16,.44],.85);const gy=ground(x,z);q.g.position.set(x,gy,z);q.p.set(x,gy,z);
 q.g.add(wSp(0x4aa8ff,2.6,.55));q.g.children[q.g.children.length-1].position.y=1;
 const bg=new THREE.Sprite(new THREE.SpriteMaterial({color:0x06101e,transparent:true,opacity:.7,depthTest:false})),br=new THREE.Sprite(new THREE.SpriteMaterial({color:free?0x9fe0ff:0x4aa8ff,transparent:true,depthTest:false}));
 for(const s of[bg,br]){s.center.set(0,.5);s.position.set(-.6,2.7,0);s.renderOrder=9;q.g.add(s)}bg.scale.set(1.2,.14,1);br.scale.set(1.2,.1,1);
 const hp=cloneHP();addAlly(q,{kind:'wclone',free,max:hp,hp:hp,dmg:cloneDmg()*.5,spd:6.8,rate:.45,reach:.75,life:null,em:[.04,.16,.44],extra:[],runL:1,mp:100,wcd:rand(0,.6),bar:br,fxT:0,dmgT:0});q.runB=1;
 burst(_c2.set(x,q.p.y+1,z),0x4aa8ff,14,5,.6);glow(_c2,5,.5,0x4aa8ff);ffRing(q.p,2.5,0x7fd0ff);return q}
function waterClone(){const paid=wCl(false).length;
 if(paid>=WCMAX){for(const a of wCl(false))killAlly(a,false,true);sfx.waterOff();msg('Water clones dismissed','',1.2);return}
 if(WAT.mana<20){wNoMana();return}wSpawnClone(false);sfx.waterClone();msg('WATER CLONE '+(paid+1)+' / '+WCMAX,'5 mana/s each · press L again at 4 to dismiss them',2)}
function wCloneTick(a,dt){a.dmgT-=dt;if(a.dmgT<=0){a.dmgT=1;a.dmg=cloneDmg()*.5;const m=cloneHP();if(m>a.max){a.hp+=m-a.max;a.max=m}}a.hp=Math.min(a.max,a.hp+a.max*.015*dt);
 a.mp=Math.min(100,a.mp+4*(WAT.dom?1.5:1)*dt);a.bar.scale.x=1.2*Math.max(.001,a.mp/100);
 a.fxT-=dt;if(a.fxT<=0){a.fxT=TOUCH?.14:.07;const q=fx(a.p.x+rand(-.4,.4),a.p.y+rand(.2,1.8),a.p.z+rand(-.4,.4),rand(-.3,.3),rand(.5,1.5),rand(-.3,.3),rand(.4,.6),.35,.1,3);q.col=WBLUE}
 a.wcd-=dt;const tg=a.tg;if(tg&&!tg.dead&&a.wcd<=0&&a.mp>=30){const dx=tg.p.x-a.p.x,dz=tg.p.z-a.p.z,d=Math.hypot(dx,dz);
  if(d>3.2&&d<34){a.mp-=30;a.wcd=1.15;a.swing=.35;const o=new V3(a.p.x,a.p.y+1.5,a.p.z),v=new V3(dx,tg.p.y+tg.s*.9-o.y,dz).normalize().multiplyScalar(36);wBallSpawn(o,v,.8,false);sfx.waterCast&&sfx.waterCast(.5)}}}
/* skill 3: ocean domain */
function waterDomain(){if(WAT.dom){wDomOff();return}if(WAT.mana<25){wNoMana();return}WAT.dom=true;
 if(!wDom){const g=new THREE.Group(),disc=new THREE.Mesh(new THREE.CircleGeometry(1,56),new THREE.MeshBasicMaterial({map:wDiskT,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending})),
  wall=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,56,1,true),new THREE.MeshBasicMaterial({map:wWallT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})),
  edge=new THREE.Mesh(new THREE.RingGeometry(.97,1,56),new THREE.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  disc.rotation.x=edge.rotation.x=-Math.PI/2;disc.position.y=.08;edge.position.y=.1;wall.position.y=3.5;wall.scale.set(1,7,1);g.add(disc,wall,edge);g.scale.set(WDOMR,1,WDOMR);wDom={g,disc,wall,edge};scene.add(g)}
 wDom.g.visible=true;wDom.g.position.set(P.pos.x,Math.max(ground(P.pos.x,P.pos.z),0),P.pos.z);
 while(wCl(true).length<2)wSpawnClone(true);
 $('waterOv').classList.add('on');ffRing(P.pos,WDOMR,0x4aa8ff);ffRing(P.pos,WDOMR*.6,0x9fd8ff);ffRing(P.pos,WDOMR*.3,0xffffff);glow(_c2.set(P.pos.x,P.pos.y+1,P.pos.z),18,.7,0x4aa8ff);
 for(let i=0;i<(TOUCH?24:60);i++){const a=rand(0,6.28),s=rand(8,22);const q=fx(P.pos.x,P.pos.y+.4,P.pos.z,Math.cos(a)*s,rand(1,6),Math.sin(a)*s,rand(.6,1.1),.6,1.2,3);q.col=WBLUE}
 sfx.waterDom();shake=Math.max(shake,.6);fireFlash&&0;
 msg('OCEAN DOMAIN','Enemies inside: defense −20% · attack −10% · speed −20%  |  You: mana ×1.5 · HP regen ×2 · +2 free clones · 25 mana/s',3.4)}
function wDomOff(){WAT.dom=false;if(wDom)wDom.g.visible=false;for(const a of wCl(true))killAlly(a,false,true);for(const z of zombies)if(z.wet){z.wet=0;z.dmg=z.dm0}
 $('waterOv').classList.remove('on');sfx.waterOff();msg('Ocean Domain faded','',1.2)}
function waterTick(dt){WAT.fcd=Math.max(0,WAT.fcd-dt);
 for(let i=wballs.length-1;i>=0;i--)wBallTick(wballs[i],dt,i);
 if(!watOn()){if(WAT.dom)wDomOff();for(const a of wCl(false).concat(wCl(true)))killAlly(a,false,true);return}
 const mx=watMax();WAT.max=mx;const paid=wCl(false).length,use=paid*5+(WAT.dom?25:0),reg=watRegen()*(WAT.dom?1.5:1);
 WAT.mana=Math.min(mx,WAT.mana+(reg-use)*dt);
 if(use>0&&WAT.mana<=0){WAT.mana=0;if(WAT.dom)wDomOff();for(const a of wCl(false))killAlly(a,false,true);msg('Out of mana','Water faded',1.6);sfx.waterOff()}
 if(WAT.dom){const R2=WDOMR*WDOMR;for(const z of zombies){const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,inn=dx*dx+dz*dz<R2;if(inn&&!z.wet){z.wet=1;z.dm0=z.dmg;z.dmg=z.dm0*.9}else if(!inn&&z.wet){z.wet=0;z.dmg=z.dm0}}
  if(P.hp>0&&P.hp<P.mhp)P.hp=Math.min(P.mhp,P.hp+P.mhp*.012*dt)}}
function waterFxTick(dt){if(!wDom||!WAT.dom||!wDom.g.visible)return;const g=wDom.g;g.position.set(P.pos.x,Math.max(ground(P.pos.x,P.pos.z),0),P.pos.z);wDom.disc.rotation.z+=dt*.25;wDom.disc.material.opacity=.5+Math.sin(T*2.2)*.08;wDom.wall.rotation.y+=dt*.15;
 WAT.rp-=dt;if(WAT.rp<=0){WAT.rp=1.1;ffRing(P.pos,WDOMR*.9,0x6ab8ff)}
 WAT.fx-=dt;let n=0;while(WAT.fx<=0&&n++<3){WAT.fx+=TOUCH?.07:.03;const a=rand(0,6.28),r=Math.sqrt(Math.random())*WDOMR,x=P.pos.x+Math.cos(a)*r,z=P.pos.z+Math.sin(a)*r;const q=fx(x,Math.max(ground(x,z),0)+.2,z,rand(-.3,.3),rand(1.5,4.5),rand(-.3,.3),rand(.7,1.2),rand(.25,.5),.1,3);q.col=WBLUE}}
let wtskKey='';
function waterHud(){const w=watOn()&&state==='play',m=$('mana');
 if(w){m.classList.add('on','water');m.classList.remove('wind','burn');m.classList.toggle('full',WAT.mana>=WAT.max-.5);const pc=wCl(false).length,fc=wCl(true).length,tx='MP '+Math.floor(WAT.mana)+' / '+WAT.max+(pc+fc?' · '+pc+(fc?'+'+fc:'')+' clones':''),mn=$('mNum'),wd=(WAT.max?WAT.mana/WAT.max*100:0).toFixed(1)+'%',mf=$('mFill');if(mn.textContent!==tx)mn.textContent=tx;if(mf.style.width!==wd)mf.style.width=wd}
 else if(m.classList.contains('water'))m.classList.remove('water');
 const k=w+'|'+Math.floor(WAT.mana/3)+'|'+WAT.dom+'|'+wCl(false).length+'|'+watOn();if(k===wtskKey)return;wtskKey=k;const pc=wCl(false).length;
 WTSK.forEach((f,i)=>{for(const o of wtskEls[i]){const act=(i===1&&pc>0)||(i===2&&WAT.dom),need=[30,20,25][i];o.e.classList.toggle('hide',!watOn());o.e.classList.toggle('on',act);o.e.classList.toggle('lowm',!act&&WAT.mana<need);o.e.classList.toggle('rdy',!act&&WAT.mana>=need)}})}
Object.assign(sfx,{
 waterCast(v=1){tone(260,820,.2,.12*v,'sine',0,1400);nz(.22,1300,1.4,.14*v);tone(700,300,.18,.05*v,'triangle',.05)},
 waterHit(){nz(.4,800,.7,.36,'lowpass');nz(.3,2600,.9,.14,'highpass',.02);tone(240,60,.35,.22,'sine')},
 waterClone(){tone(420,900,.3,.12,'sine');nz(.3,1500,1,.12);tone(900,500,.25,.06,'triangle',.1)},
 waterDom(){tone(80,280,1.3,.28,'sine');nz(1.3,600,.6,.32,'lowpass');nz(1.1,2200,1,.12,'bandpass',.2);tone(300,700,.9,.08,'triangle',.2)},
 waterOff(){tone(320,90,.45,.1,'sine');nz(.45,600,.6,.12,'lowpass')}});
