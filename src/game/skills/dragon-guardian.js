/* ---------- dragon guardian (bipedal) ---------- */
const DRCD=100,DR={g:null,hp:0,max:1000,lv:0,dm:1,ms:5.5,brCd:5.5,atkCd:.85,p:new V3(),v:new V3(),yaw:0,spd:0,ph:0,dead:0,flash:0,rise:0,atk:0,sw:0,side:0,slam:0,slamCd:4,slamHit:false,br:4,brT:0,tz:null,ct:0,stuck:0,det:0,ds:1,r:1.05,fl:[],parts:null};
const _d1=new V3(),_d2=new V3(),_d3=new V3();let DK=null;
function drStats(){const l=Math.max(0,wave-1);return{lv:l,max:Math.round(1000*(1+.15*l)),dm:1+.12*l,ms:5.5*(1+Math.min(l,15)*.025),brCd:Math.max(3,5.5-l*.12),atkCd:Math.max(.5,.85-l*.018)}}
function drApply(st){DR.lv=st.lv;DR.dm=st.dm;DR.ms=st.ms;DR.brCd=st.brCd;DR.atkCd=st.atkCd}
function drLevelUp(){if(!DR.g||DR.dead)return;const st=drStats();if(st.max<=DR.max)return;const gain=st.max-DR.max;DR.max=st.max;DR.hp=Math.min(DR.max,DR.hp+gain);drApply(st);
 burst(_d1.set(DR.p.x,DR.p.y+2.5,DR.p.z),0xffc040,16,5,.7);glow(_d1,10,.5,0xffa040);setTimeout(()=>state==='play'&&sfx.roar(),700);$('drBar').classList.add('hit')}
function drKit(){if(DK)return DK;const sm=c=>new THREE.SpriteMaterial({map:flashT,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
 DK={SPH:new THREE.SphereGeometry(1,16,12),BOX:new THREE.BoxGeometry(1,1,1),CON:new THREE.ConeGeometry(1,1,7),gold:std(0xd8a030,.95,.25),bone:std(0xf0e6c8,.05,.5),dark:std(0x2a0c0a,.4,.5),eye:new THREE.MeshBasicMaterial({color:0xffd23a}),f1:sm(0xff5a14),f2:sm(0xffc04a)};return DK}
function buildDragon(){const k=drKit(),g=new THREE.Group(),root=new THREE.Group();g.add(root);
 const body=new THREE.MeshPhongMaterial({map:dragonT,color:0xffffff,emissive:0x2a0602,shininess:45,specular:0x553322}),belly=new THREE.MeshPhongMaterial({color:0xd89a3a,emissive:0x2a1200,shininess:30});
 const mk=(geo,m,sx,sy,sz,x,y,z,p,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=!TOUCH;(p||root).add(o);return o};
 const S=(m,sx,sy,sz,x,y,z,p,rx,ry,rz)=>mk(k.SPH,m,sx,sy,sz,x,y,z,p,rx,ry,rz),Bx=(m,sx,sy,sz,x,y,z,p,rx,ry,rz)=>mk(k.BOX,m,sx,sy,sz,x,y,z,p,rx,ry,rz),Cn=(m,r,h,x,y,z,p,rx=0,rz=0)=>mk(k.CON,m,r,h,r,x,y,z,p,rx,0,rz);
 const G=(x,y,z,p,rx=0,ry=0,rz=0)=>{const o=new THREE.Group();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);(p||root).add(o);return o};
 // pelvis + legs (digitigrade)
 S(body,.72,.55,.58,0,1.63,0);
 const legs=[];for(const s of[-1,1]){const hip=G(s*.46,1.6,0,null,-.35);S(body,.34,.62,.4,0,-.42,0,hip);S(belly,.2,.4,.22,0,-.42,.22,hip);
  const knee=G(0,-.86,0,hip,.95);Bx(body,.25,.82,.28,0,-.38,0,knee);Cn(k.gold,.07,.3,0,0,-.18,knee,-1.9);
  const ft=G(0,-.8,0,knee,-.6);Bx(k.dark,.42,.16,.66,0,-.04,.18,ft);for(let c=-1;c<=1;c++)Cn(k.bone,.055,.24,c*.13,-.06,.58,ft,Math.PI/2);Cn(k.bone,.04,.16,0,-.04,-.18,ft,-Math.PI/2);
  legs.push({hip,knee,ft,o:s<0?0:Math.PI,hb:-.35,kb:.95,fb:-.6})}
 // torso
 const spine=G(0,1.83,0);S(body,.62,.58,.5,0,.22,0,spine);S(body,.86,.74,.62,0,.85,.04,spine);S(body,.5,.4,.45,0,1.25,.05,spine);
 for(let i=0;i<5;i++)Bx(belly,.62-i*.04,.18,.12,0,.05+i*.24,.5-Math.abs(i-2.5)*.03,spine,-.12);
 for(let i=0;i<7;i++)Cn(i%2?k.gold:k.dark,.12,.44-Math.abs(i-3)*.04,0,.1+i*.2,-.52-Math.sin(i/6*Math.PI)*.08,spine,-1.15);
 // arms
 const arms=[];for(const s of[-1,1]){const sh=G(s*.88,1.08,.05,spine,-.25,0,s*.12);S(body,.34,.32,.34,0,0,0,sh);Cn(k.gold,.1,.36,s*.12,.24,-.05,sh,0,-s*.5);
  S(body,.24,.5,.26,0,-.45,0,sh);const el=G(0,-.9,0,sh,-.7);Bx(body,.21,.66,.23,0,-.3,0,el);Bx(belly,.12,.5,.08,0,-.3,.12,el);
  const hd=G(0,-.66,0,el,-.2);Bx(k.dark,.28,.16,.32,0,-.04,.04,hd);for(let c=-1;c<=1;c++)Cn(k.bone,.045,.3,c*.09,-.18,.12,hd,Math.PI-.5);Cn(k.bone,.04,.22,-s*.15,-.08,.02,hd,Math.PI,-s*.6);
  arms.push({sh,el,hd,o:s<0?Math.PI:0,sb:-.25,eb:-.7,s})}
 // neck + head
 const neck=G(0,1.42,.18,spine,.35);S(body,.32,.42,.32,0,.18,0,neck);Cn(k.gold,.07,.28,0,.3,-.25,neck,-1.2);
 const head=G(0,.5,.12,neck,-.35);
 Bx(body,.74,.6,.82,0,0,0,head);Bx(body,.54,.38,.78,0,-.05,.68,head);Bx(k.dark,.78,.12,.32,0,.31,.22,head);
 const jaw=G(0,-.22,.15,head);Bx(body,.5,.17,.88,0,-.06,.47,jaw);Bx(belly,.42,.05,.78,0,.03,.47,jaw);
 for(let i=0;i<4;i++)for(const s of[-1,1]){Cn(k.bone,.035,.15,s*.21,-.26,.45+i*.15,head,Math.PI);Cn(k.bone,.03,.13,s*.19,.08,.3+i*.15,jaw)}
 for(const s of[-1,1]){Cn(k.gold,.1,.85,s*.26,.4,-.4,head,-1.1,-s*.3);Cn(k.gold,.06,.42,s*.4,.16,-.3,head,-1.3,-s*.8);Cn(k.gold,.04,.25,s*.32,-.1,-.25,head,-1.5,-s*1.1);
  const e=new THREE.Mesh(new THREE.SphereGeometry(.075,8,6),k.eye);e.position.set(s*.34,.14,.33);head.add(e);const n=new THREE.Mesh(new THREE.SphereGeometry(.04,6,5),k.eye);n.position.set(s*.13,.07,1.07);head.add(n)}
 // tail
 const tail=[];for(let i=0;i<10;i++){const r=.36*(1-i/11);tail.push(S(body,r,r*.9,r*1.3,0,1.5,-.6-i*.4))}
 const tip=mk(k.CON,k.gold,.12,.45,.12,0,.4,-4.6,null,-Math.PI/2);
 return{g,root,spine,neck,head,jaw,legs,arms,tail,tip,mats:[body,belly]}}
function killDragon(){if(DR.g){scene.remove(DR.g);for(const m of DR.parts.mats)m.dispose();DR.g=null}for(const f of DR.fl)scene.remove(f.s);DR.fl.length=0;DR.dead=0;$('drBar').classList.remove('on')}
function summonDragon(){killDragon();const P0=DR.parts=buildDragon();DR.g=P0.g;scene.add(DR.g);
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);DR.p.set(P.pos.x+fx*3.5-fz*4,0,P.pos.z+fz*3.5+fx*4);if(boxes.some(b=>DR.p.x>b.x0-1.2&&DR.p.x<b.x1+1.2&&DR.p.z>b.z0-1.2&&DR.p.z<b.z1+1.2&&b.top>.5))DR.p.set(P.pos.x,0,P.pos.z);
 const st=drStats();drApply(st);DR.max=st.max;DR.hp=DR.max;
 DR.p.y=Math.max(0,groundAt(DR.p.x,DR.p.z,1,1));DR.yaw=P.yaw+Math.PI;DR.dead=0;DR.rise=1;DR.atk=0;DR.sw=0;DR.slam=0;DR.slamCd=3;DR.br=2;DR.brT=0;DR.flash=0;DR.tz=null;DR.spd=0;DR.stuck=0;DR.det=0;
 const c=_d1.set(DR.p.x,DR.p.y+1,DR.p.z);glow(c,16,.6,0xff6a1a);burst(c,0xff7a20,26,8,.8);burst(c,0x8a6a4a,14,6,1);puffs(c,4);scorch(new V3(DR.p.x,DR.p.y,DR.p.z),4);sfx.roar();setTimeout(()=>state==='play'&&sfx.roar(),450);shake=Math.max(shake,.6);
 for(const z of zombies.slice()){if(z.rise>0)continue;const d=Math.hypot(z.p.x-DR.p.x,z.p.z-DR.p.z);if(d<6){const k=1-d/6;z.v.x+=(z.p.x-DR.p.x)/(d||1)*12*k;z.v.z+=(z.p.z-DR.p.z)/(d||1)*12*k;if(z.type!=='tank'){z.vy=5*k;z.on=false}hurtZ(z,60*DR.dm*k,null,false)}}
 msg('DRAGON SUMMONED',`A scaled guardian rises · Lv ${DR.lv+1} · ${DR.max} HP`,2.2)}
function hurtDragon(d){if(!DR.g||DR.dead)return;DR.hp-=d;DR.flash=1;if(DR.hp<=0){DR.hp=0;DR.dead=.0001;skCD[5]=DRCD;sfx.roar();msg('Your dragon has fallen',`It can be summoned again in ${DRCD}s`,2.4);burst(_d1.set(DR.p.x,DR.p.y+1.5,DR.p.z),0xff7a20,20,6,.8)}}
function drTarget(){let best=null,bs=1e9;for(const z of zombies){if(z.rise>0||z.dead)continue;const d=Math.hypot(z.p.x-DR.p.x,z.p.z-DR.p.z);if(d>45)continue;const sc=d+.5*Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z);if(sc<bs){bs=sc;best=z}}return best}
function drFlames(mouth,dir){for(let n=0;n<(TOUCH?2:4);n++){if(DR.fl.length>(TOUCH?60:120))break;const sp=new THREE.Sprite(Math.random()<.55?DK.f1:DK.f2);sp.position.copy(mouth);scene.add(sp);
 DR.fl.push({s:sp,v:dir.clone().multiplyScalar(rand(11,16)).add(new V3(rand(-2,2),rand(-1.2,1.2),rand(-2,2))),l:.65,m:.65})}}
function drHit(range,cone,dmg,kb,max){const fx=Math.sin(DR.yaw),fz=Math.cos(DR.yaw);let n=0;
 for(const q of zombies.slice()){if(q.rise>0)continue;const qx=q.p.x-DR.p.x,qz=q.p.z-DR.p.z,qd=Math.hypot(qx,qz);if(qd>DR.r+q.r+range||(cone>-1&&(qx*fx+qz*fz)/(qd||1)<cone))continue;
  const dx=cone>-1?fx:qx/(qd||1),dz=cone>-1?fz:qz/(qd||1);if(!hurtZ(q,dmg,_d1.set(dx,0,dz),false)){q.v.x+=dx*kb;q.v.z+=dz*kb;if(q.type!=='tank'&&q.on){q.vy=kb*.6;q.on=false}}burst(_d2.set(q.p.x,q.p.y+q.s,q.p.z),0x7fb050,6,4,.4);if(++n>=max)break}return n}
function updDragon(dt){
 for(let i=DR.fl.length-1;i>=0;i--){const f=DR.fl[i];f.l-=dt;f.s.position.addScaledVector(f.v,dt);f.v.multiplyScalar(1-dt*1.3);f.s.scale.setScalar(.5+(1-f.l/f.m)*2.8);if(f.l<=0){scene.remove(f.s);DR.fl.splice(i,1)}}
 if(!DR.g)return;const D=DR.parts,R=D.root;DR.flash=Math.max(0,DR.flash-dt*5);const fl=DR.flash;D.mats[0].emissive.setRGB(.16+fl*.8,.02+fl*.4,.01+fl*.2);D.mats[1].emissive.setRGB(.16+fl*.7,.07+fl*.4,fl*.2);
 if(DR.dead>0){DR.dead+=dt;R.rotation.x+=(-1.4-R.rotation.x)*Math.min(1,dt*2.6);R.position.y+=(-.6-R.position.y)*Math.min(1,dt*3);D.jaw.rotation.x=.5;for(const A of D.arms){A.sh.rotation.x+=(-2.4-A.sh.rotation.x)*Math.min(1,dt*3)}
  if(Math.random()<.4)burst(_d1.set(DR.p.x+rand(-1.5,1.5),DR.p.y+rand(.3,1.5),DR.p.z+rand(-1.5,1.5)),Math.random()<.5?0xff7a20:0x5a4a40,1,1.5,.6);
  if(DR.dead>2.6)DR.g.position.y=DR.p.y-(DR.dead-2.6)*1.4;if(DR.dead>4.2)killDragon();return}
 if(DR.rise>0){DR.rise=Math.max(0,DR.rise-dt*1.3);R.position.y=-4*DR.rise*DR.rise}
 DR.ct-=dt;if(DR.ct<=0){DR.ct=.3;DR.tz=drTarget()}const z=DR.tz&&!DR.tz.dead?DR.tz:null;
 let gx,gz,want=0,dist=0;
 if(z){gx=z.p.x;gz=z.p.z;dist=Math.hypot(gx-DR.p.x,gz-DR.p.z)}else{const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);gx=P.pos.x-fx*3+fz*3.5;gz=P.pos.z-fz*3-fx*3.5;dist=Math.hypot(gx-DR.p.x,gz-DR.p.z)}
 const ang=Math.atan2(gx-DR.p.x,gz-DR.p.z)+(DR.det>0?DR.ds*1.2:0);let diff=Math.atan2(Math.sin(ang-DR.yaw),Math.cos(ang-DR.yaw));DR.yaw+=clamp(diff,-3.4*dt,3.4*dt);
 DR.br-=dt;DR.slamCd-=dt;DR.det=Math.max(0,DR.det-dt);const melee=z&&dist<DR.r+z.r+1.6;
 if(DR.slam>0){const pv=DR.slam;DR.slam=Math.max(0,DR.slam-dt);if(pv>.25&&DR.slam<=.25){const n=drHit(4.2,-2,120*DR.dm,11,99);shake=Math.max(shake,.45);sfx.stomp();sfx.boom();const c=_d1.set(DR.p.x+Math.sin(DR.yaw)*1.6,DR.p.y+.2,DR.p.z+Math.cos(DR.yaw)*1.6);burst(c,0x8a7a6a,18,6,.9);puffs(c,4);scorch(c.clone(),3.4)}}
 if(DR.rise>0||DR.slam>0)want=0;
 else if(DR.brT>0){DR.brT-=dt;want=0}
 else if(z&&melee){want=0;let near=0;for(const q of zombies)if(!(q.rise>0)&&Math.hypot(q.p.x-DR.p.x,q.p.z-DR.p.z)<4.5)near++;
  if(near>=3&&DR.slamCd<=0){DR.slam=.65;DR.slamCd=7;sfx.roar()}
  else{DR.atk-=dt;if(DR.atk<=0&&Math.abs(diff)<.6){DR.atk=DR.atkCd;DR.sw=.35;DR.side^=1;sfx.bite();drHit(2.3,.3,95*DR.dm,6,3)}}}
 else if(z&&dist<13&&DR.br<=0&&Math.abs(diff)<.5){DR.brT=1.7;DR.br=DR.brCd;sfx.roar()}
 else if(z||dist>2.5)want=z?DR.ms:Math.min(DR.ms,dist*1.5);
 const sp=want*Math.max(0,Math.cos(diff));DR.spd+=(sp-DR.spd)*Math.min(1,dt*4);
 const fx=Math.sin(DR.yaw),fz=Math.cos(DR.yaw),ox=DR.p.x,oz=DR.p.z;DR.v.set(fx*DR.spd,0,fz*DR.spd);DR.p.x+=DR.v.x*dt;DR.p.z+=DR.v.z*dt;collide(DR.p,1,DR.p.y,.6);
 const gy=Math.max(0,groundAt(DR.p.x,DR.p.z,.8,DR.p.y));DR.p.y+=(gy-DR.p.y)*Math.min(1,dt*10);
 const mv=Math.hypot(DR.p.x-ox,DR.p.z-oz);if(DR.spd>1.5&&mv<DR.spd*dt*.3){DR.stuck+=dt;if(DR.stuck>.5){DR.stuck=0;DR.det=.9;DR.ds=Math.random()<.5?1:-1}}else DR.stuck=Math.max(0,DR.stuck-dt);
 bodyVsProps(DR.p,1.1,3.6,DR.v,60);
 for(const q of zombies){const ex=q.p.x-DR.p.x,ez=q.p.z-DR.p.z,e=Math.hypot(ex,ez),rr=DR.r+q.r;if(e<rr&&e>0){q.p.x+=ex/e*(rr-e);q.p.z+=ez/e*(rr-e)}}
 {const ex=P.pos.x-DR.p.x,ez=P.pos.z-DR.p.z,e=Math.hypot(ex,ez),rr=DR.r+.45;if(e<rr&&e>0&&P.pos.y<DR.p.y+3){P.pos.x+=ex/e*(rr-e);P.pos.z+=ez/e*(rr-e)}}
 // animation
 const amp=Math.min(1,DR.spd/4.5),pv=DR.ph;DR.ph+=mv*1.55;
 for(const L of D.legs){const a=DR.ph+L.o,sw=Math.sin(a)*.55*amp,lift=Math.max(0,Math.cos(a))*.75*amp;L.hip.rotation.x=L.hb-sw-lift*.35;L.knee.rotation.x=L.kb+lift;L.ft.rotation.x=L.fb+sw*.4-lift*.6}
 const bk=DR.sw>0?Math.sin((1-DR.sw/.35)*Math.PI):0,sl=DR.slam>0?(DR.slam>.25?Math.sin((1-(DR.slam-.25)/.4)*Math.PI/2):(DR.slam/.25)):0;DR.sw=Math.max(0,DR.sw-dt);
 for(const A of D.arms){const a=DR.ph+A.o,att=(A.s<0)===(DR.side===0)?bk:0;A.sh.rotation.x=A.sb+Math.sin(a)*.4*amp-att*1.9-sl*2.6;A.sh.rotation.z=A.s*(.12+att*.35+sl*.25);A.el.rotation.x=A.eb+att*.55-sl*.3}
 if(DR.rise<=0)R.position.y=Math.abs(Math.sin(DR.ph))*.1*amp+Math.sin(T*2)*.025;
 D.spine.rotation.z=Math.sin(DR.ph)*.06*amp;D.spine.rotation.x=.08*amp+sl*.35-(DR.slam>.25?.2:0)+(DR.brT>0?.15:0)+Math.sin(T*1.6)*.02;
 if(mv>.03&&Math.floor(pv/Math.PI)!==Math.floor(DR.ph/Math.PI)&&Math.hypot(P.pos.x-DR.p.x,P.pos.z-DR.p.z)<28){sfx.stomp();if(!TOUCH)burst(_d1.set(DR.p.x,DR.p.y+.05,DR.p.z),0xa08a70,3,2,.5)}
 D.tail.forEach((m,i)=>{m.position.set(Math.sin(T*2.2-i*.55)*(.05+i*.05)*(.6+amp),Math.max(.3,1.4-i*.15),-.6-i*.4)});const lt=D.tail[9].position;D.tip.position.set(lt.x*1.1,lt.y-.02,lt.z-.36);
 const breathing=DR.brT>0;D.neck.rotation.x=.35+(breathing?.35:0)+bk*.15;D.head.rotation.x=-.35+(breathing?.1:0);
 D.jaw.rotation.x+=((breathing?.6:DR.slam>0?.5:DR.sw>.15?.35:.1+Math.sin(T*1.6)*.04)-D.jaw.rotation.x)*Math.min(1,dt*14);
 if(z&&dist<20){const lx=Math.atan2(Math.sin(Math.atan2(z.p.x-DR.p.x,z.p.z-DR.p.z)-DR.yaw),Math.cos(Math.atan2(z.p.x-DR.p.x,z.p.z-DR.p.z)-DR.yaw));D.neck.rotation.y+=(clamp(lx,-.6,.6)-D.neck.rotation.y)*Math.min(1,dt*5)}else D.neck.rotation.y*=1-Math.min(1,dt*3);
 DR.g.position.copy(DR.p);DR.g.rotation.y=DR.yaw;
 if(breathing){DR.g.updateMatrixWorld(true);const mouth=D.head.localToWorld(_d1.set(0,-.1,1.15)),dir=_d2.copy(z?_d3.set(z.p.x,z.p.y+z.s*.8,z.p.z):_d3.copy(mouth).add(_d2.set(fx,-.3,fz))).sub(mouth).normalize();
  drFlames(mouth,dir);DR.bs=(DR.bs||0)-dt;if(DR.bs<=0){DR.bs=.18;nz(.3,700,.5,.22,'lowpass')}
  DR.sc=(DR.sc||0)-dt;if(DR.sc<=0){DR.sc=.35;const gp=_d3.copy(mouth).addScaledVector(dir,5);gp.y=Math.max(groundAt(gp.x,gp.z,.1,gp.y),0)+.3;scorch(gp,2)}
  for(const q of zombies.slice()){if(q.rise>0)continue;_d3.set(q.p.x,q.p.y+q.s,q.p.z).sub(mouth);const d=_d3.length();if(d>12||_d3.dot(dir)/(d||1)<.8)continue;ignite(q,30*DR.dm,3);hurtZ(q,70*DR.dm*dt,null,false)}
  for(const pr of props){_d3.subVectors(pr.p,mouth);const d=_d3.length();if(d>10||_d3.dot(dir)/(d||1)<.8)continue;pImpulse(pr,null,_d3.copy(dir).multiplyScalar(pr.m*5*dt));if(pr.ex&&!pr.fuse){pr.hp-=60*dt;if(pr.hp<=0)pr.fuse=rand(.1,.3)}}}}
function hudUlt(i){const own=inv.includes('dragon'),alive=!!DR.g&&!DR.dead,cd=skCD[i],k=own+'|'+alive+'|'+(alive?Math.ceil(DR.hp/DR.max*100):0)+'|'+Math.ceil(cd)+'|'+(cur==='dragon')+'|'+!!DR.g;if(k===skKey[i])return;skKey[i]=k;
 for(const o of skEls[i]){o.e.classList.toggle('hide',!own);o.cd.style.height=alive?'0%':(Math.min(1,cd/DRCD)*100)+'%';o.s.textContent=alive?Math.ceil(DR.hp/DR.max*100)+'%':cd>0?Math.ceil(cd):'';
  o.s.style.fontSize=alive||cd>=99.5?'13px':'';o.e.classList.toggle('on',alive);o.e.classList.toggle('rdy',!DR.g&&cd<=0);o.e.classList.toggle('dim',cur!=='dragon'&&!alive)}}

