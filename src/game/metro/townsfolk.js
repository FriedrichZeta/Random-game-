/* ---------- flow ---------- */
/* ---------- Metro City townsfolk: walk the sidewalks, wave, chat (E) and run from gunfire ---------- */
const npcs=[],npcG=Object.assign(new THREE.Group(),{name:'townsfolk'}),NPC_BC=[-80,-48,-16,16,48,80],NPC_O=8.3,NPC_CR=[[1,1],[-1,1],[-1,-1],[1,-1]],npcTmp={x:0,z:0};let nearNpc=null;
/* Phase 10e: townsfolk are smooth skinned humanoids (enemies/bodies.js), all of them in one instanced mesh that the vertex shader bends
   (two on computers: full detail within 24 m, low-poly beyond). Each person keeps a light pose object per limb (legL, legR, armL, armR,
   head); npcInstFill copies the poses, colours and root transforms into the instance attributes each frame. One draw call for the crowd
   (two with the far level), plus its shadow. */
const npcWhite=new THREE.MeshLambertMaterial({color:0xffffff});npcWhite.onBeforeCompile=npcObc;npcWhite.customProgramCacheKey=()=>'npcSkin';npcWhite.userData.obc=1;
const npcIM=[],npcDM=npcDepthMat(),NPC_LOD=24;let npcN=0;
function npcInstClear(){for(const im of npcIM){npcG.remove(im);im.geometry.dispose();im.dispatchEvent({type:'dispose'})}npcIM.length=0}
/* room for a few more people than are out (refill walkers spawn before the bodies go); npcInstFill rebuilds if the crowd outgrows it */
function npcInstBuild(){npcInstClear();const n=Math.max(1,npcs.length)+(TOUCH?6:10);for(const lo of TOUCH?[1]:[0,2]){const im=npcIMake(lo,n,npcWhite,npcDM);im.userData.lo=lo;npcG.add(im);npcIM.push(im)}npcInstFill()}
function npcInstFill(){if(!npcIM.length)return;if(npcs.length>npcIM[0].instanceMatrix.count){npcInstBuild();return}for(const im of npcIM)im.count=0;const near=npcIM[0],far=npcIM[npcIM.length-1];
 for(const n of npcs){if(!n.g.visible||n.g.parent!==npcG)continue;const im=npcIM.length>1&&Math.abs(n.x-P.pos.x)+Math.abs(n.z-P.pos.z)<NPC_LOD?near:far,i=im.count++,A=im.geometry.attributes;
  n.g.updateMatrix();im.setMatrixAt(i,n.g.matrix);
  A.iP0.setXYZW(i,n.legL.rotation.x,n.legR.rotation.x,n.armL.rotation.x,n.armR.rotation.x);A.iP1.setXYZW(i,n.armL.rotation.z,n.armR.rotation.z,n.head.rotation.y,0);
  const c=n.col;for(let k=0;k<5;k++)A['iC'+k].setXYZW(i,c[k*4],c[k*4+1],c[k*4+2],c[k*4+3])}
 for(const im of npcIM){im.instanceMatrix.needsUpdate=true;const A=im.geometry.attributes;for(const k of['iP0','iP1','iC0','iC1','iC2','iC3','iC4'])A[k].needsUpdate=true}}
const NPC_SKIN=[0xf1c8a0,0xe0ac80,0xc68b5e,0x9a6a44,0x6b4429,0xfadcbc],NPC_SHIRT=[0xc84a4a,0x3b6fb5,0x3f9a5a,0xe0b030,0x8a5aa8,0xe8e8e8,0x2a2a30,0xd8782a,0x2fa3a3,0xcc6a9a,0x5a7a3a],NPC_PANTS=[0x2a3550,0x3a3a3e,0x5a4a3a,0x1e2a44,0x6a6a70,0x7a6a50],NPC_HAIR=[0x201810,0x4a3020,0x8a6a3a,0xc8a050,0x666666,0xb04a2a,0x111111];
const NPC_HI=['Hello there!','Nice weather today!','Welcome to Metro City!','Lovely day for a walk.','Good to see a friendly face.','No weapons here, just peace.','Morning!','Stay safe out there!','Have a great day!','Hi! Enjoying the city?'];
const NPC_TALK=['The fountain park is lovely.','The fountain on the roundabout is lovely.','I love this city. So quiet.','Traffic lights never change here.','Have you seen Metro Arms? Huge gun store.','There are no zombies in town. Thank goodness.','The skyline looks great at dusk.','Best coffee is by the plaza.','Watch out for the parked cars.','I just moved here last week.','Ever been to the docks? Scary place.','Nice outfit. Very tactical.'];
const NPC_SUIT=[0x23262e,0x2c3446,0x3a3330],NPC_DIE=['Argh!','Ugh...','No...','Aaagh!','Why...','Oof!'];
const NPC_FEAR=['Aaah!','Run!','Gun!','Help!','Get down!','Not again!','Somebody call the police!','Run for cover!'];
const npcBubT={},npcHitG=new THREE.BoxGeometry(.6,1.8,.5),npcHitM=new THREE.MeshBasicMaterial({visible:false});
function npcBub(txt){if(npcBubT[txt])return npcBubT[txt];const c=document.createElement('canvas'),x=c.getContext('2d'),f='bold 28px system-ui,Arial,sans-serif';x.font=f;const w=Math.ceil(x.measureText(txt).width)+36,h=54;c.width=w;c.height=h;x.font=f;
 x.fillStyle='rgba(255,255,255,.96)';x.strokeStyle='#222';x.lineWidth=3;x.beginPath();(x.roundRect||x.rect).call(x,3,3,w-6,h-6,14);x.fill();x.stroke();x.fillStyle='#1a1a1a';x.textBaseline='middle';x.textAlign='center';x.fillText(txt,w/2,h/2+1);
 const t=new THREE.CanvasTexture(c);return npcBubT[txt]={t,a:w/h}}
function npcSay(n,txt,dur){const b=npcBub(txt);if(!n.sp){n.sp=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false}));n.sp.position.y=2.15;n.g.add(n.sp)}
 n.sp.material.map=b.t;n.sp.material.needsUpdate=true;n.sp.scale.set(.34*b.a,.34,1);n.sp.visible=true;n.bt=dur;npcVox(n,txt);
 if(ST.sub&&state==='play'&&Math.hypot(n.x-P.pos.x,n.z-P.pos.z)<9)subShow(n.shop&&MSHOPS[n.shop]?MSHOPS[n.shop].n:'Local',txt,Math.min(5,Math.max(2,dur||3)))}
function npcMake(){const g=new THREE.Group(),sk=pick(NPC_SKIN),sh=pick(NPC_SHIRT),pa=pick(NPC_PANTS),hc=pick(NPC_HAIR),sc=rand(.94,1.06),dress=Math.random()<.22,
  R=()=>({rotation:new THREE.Euler()}),legL=R(),legR=R(),armL=R(),armR=R(),head=R(),st=Math.random(),cap=st<.28,hair=st>=.28&&st<.88,arms0=Math.random(),rich=Math.random()<BALANCE.metro.crime.richP,pack=rich&&Math.random()<.5,suit=rich&&!pack&&!dress,arms=suit?1:arms0;
 const fl=(dress?1:0)|(cap?2:0)|(hair?4:0)|(hair&&(st>.6||dress)?8:0)|(pack?16:0)|(arms<.35?96:arms<.6?64:0),C=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},pk=C(pick(NPC_PANTS));
 const sui=suit?pick(NPC_SUIT):0,col=new Float32Array([...C(sk),fl,...C(suit?sui:sh),pk[0],...C(suit?sui:pa),pk[1],...C(hc),pk[2],...C(pick(NPC_SHIRT)),0]);
 g.scale.set(sc*rand(.92,1.08),sc,sc);g.rotation.order='YXZ';npcG.add(g);
 const hm=new THREE.Mesh(npcHitG,npcHitM);hm.position.y=.9;g.add(hm);
 const n={g,hm,legL,legR,armL,armR,head,col,x:0,z:0,y:0,yaw:rand(0,6.28),sp:null,bt:0,bi:0,bj:0,ci:0,dir:1,tx:0,tz:0,st:'walk',t:0,ph:rand(0,6.28),amp:.7,spd:rand(1.15,1.6),cool:rand(2,10),stuck:0,lx:0,lz:0,sx:0,sz:0,hp:BALANCE.metro.crime.hp,rich,dead:false,dt:0};hm.userData.npc=n;return n}
function npcCorner(n){n.tx=NPC_BC[n.bi]+NPC_CR[n.ci][0]*NPC_O;n.tz=NPC_BC[n.bj]+NPC_CR[n.ci][1]*NPC_O}
function npcSnap(n){n.bi=clamp(Math.round((n.x+80)/32),0,5);n.bj=clamp(Math.round((n.z+80)/32),0,5);let best=9e9;for(let c=0;c<4;c++){const d=Math.hypot(n.x-NPC_BC[n.bi]-NPC_CR[c][0]*NPC_O,n.z-NPC_BC[n.bj]-NPC_CR[c][1]*NPC_O);if(d<best){best=d;n.ci=c}}npcCorner(n)}
function npcNext(n){if(Math.random()<.32&&!trBusy(n.x,n.z)){const[sx,sz]=NPC_CR[n.ci],o=[];if(n.bi+sx>=0&&n.bi+sx<=5)o.push(0);if(n.bj+sz>=0&&n.bj+sz<=5)o.push(1);
  if(o.length){const k=pick(o);if(k===0){n.bi+=sx;n.ci=NPC_CR.findIndex(c=>c[0]===-sx&&c[1]===sz)}else{n.bj+=sz;n.ci=NPC_CR.findIndex(c=>c[0]===sx&&c[1]===-sz)}npcCorner(n);return}}
 n.ci=(n.ci+n.dir+4)%4;npcCorner(n)}
function npcClear(){npcInstClear();for(const n of npcs){npcG.remove(n.g);if(n.sp)n.sp.material.dispose()}npcs.length=0;nearNpc=null;if(npcG.parent)npcG.parent.remove(npcG)}
/* put a new walker somewhere on the pavement loop, at least minD from the player (and out of sight with hide); false if that spot failed */
function npcPlace(n,minD,hide){n.bi=Math.random()*6|0;n.bj=Math.random()*6|0;n.ci=Math.random()*4|0;n.dir=Math.random()<.5?-1:1;
 const c2=(n.ci+n.dir+4)%4,f=Math.random(),ax=NPC_BC[n.bi]+NPC_CR[n.ci][0]*NPC_O,az=NPC_BC[n.bj]+NPC_CR[n.ci][1]*NPC_O,bx=NPC_BC[n.bi]+NPC_CR[c2][0]*NPC_O,bz=NPC_BC[n.bj]+NPC_CR[c2][1]*NPC_O;
 n.x=ax+(bx-ax)*f;n.z=az+(bz-az)*f;if(Math.hypot(n.x-P.pos.x,n.z-P.pos.z)<minD)return false;if(hide&&onScreen(n.x,1,n.z,1.3)&&polLOS(P.pos.x,P.pos.z,n.x,n.z))return false;
 n.ci=c2;npcCorner(n);n.yaw=Math.atan2(n.tx-n.x,n.tz-n.z);n.g.position.set(n.x,0,n.z);n.g.rotation.y=n.yaw;n.lx=n.x;n.lz=n.z;return true}
function npcSpawn(){npcClear();scene.add(npcG);const N=Math.round((TOUCH?22:38)*QCROWD());let guard=0;
 while(npcs.length<N&&guard++<400){const n=npcMake();if(!npcPlace(n,10,false)){npcG.remove(n.g);continue}npcs.push(n)}
 npcN=npcs.length;
 for(const o of INT){const n=npcMake();n.stay=true;n.x=n.lx=o.x;n.z=n.lz=o.z;n.y=o.y!=null?o.y:.15;n.yaw=o.yaw;n.st='idle';n.t=1e9;n.lines=o.lines;n.hi=o.hi;n.shop=MSHOPS[o.kind]?o.kind:null;n.g.position.set(o.x,n.y,o.z);n.g.rotation.y=o.yaw;npcs.push(n)}
 npcInstBuild()}
function npcScare(x,z,R,see){if(!PEACE())return;for(const n of npcs){if(n.dead)continue;const d=Math.hypot(n.x-x,n.z-z);if(d>R||see&&!see(n))continue;if(n.stay){if(n.bt<=0)npcSay(n,pick(['Eek!','Hey! Not in here!','Please, no shooting!']),2.2);continue}const was=n.st==='flee';n.st='flee';n.t=5+Math.random()*3;n.stuck=0;n.lx=n.x;n.lz=n.z;n.sx=n.x-x;n.sz=n.z-z;const l=Math.hypot(n.sx,n.sz)||1;n.sx/=l;n.sz/=l;if(!was&&(n.bt<=0||Math.random()<.5))npcSay(n,pick(NPC_FEAR),2.2)}}
function npcHit(n,pt){if(!ZN.on)polHeat(14,'You shot at a person',1);if(n.stay){npcSay(n,pick(['Hey! Watch it!','Ow! Why?!']),2.2);return}npcScare(pt.x,pt.z,14);n.st='flee';n.t=7;npcSay(n,pick(['Ow!','I am hit!','Why?!','Stop shooting!']),2.4)}
/* street crime: damage a person; true if they died. Shopkeepers and indoor staff (n.stay), the dead, and anyone outside Metro City's
   peace or during Zombie Night only get the old reaction (npcHit). */
function npcDamage(n,dmg,pt,head){if(!n||n.dead)return false;if(n.stay||!PEACE()||ZN.on){npcHit(n,pt);return false}
 n.hp-=dmg;if(n.hp>0){npcHit(n,pt);return false}n.hp=0;npcKill(n,pt);return true}
function npcKill(n,pt){if(n.dead)return;n.dead=true;n.st='dead';n.dt=0;n.hp=0;npcSay(n,pick(NPC_DIE),1.4);if(n.sp)n.sp.visible=false;if(nearNpc===n)nearNpc=null;crKilled(n,pt||{x:P.pos.x,z:P.pos.z})}
function npcTalk(){const n=nearNpc;if(!n||n.st==='flee')return;if(n.shop){shopOpen(n.shop,n);return}n.st='talk';n.t=3.4;n.cool=30;npcSay(n,pick(n.lines||NPC_TALK),3.4)}
const npcAng=a=>{a%=6.2832;return a>3.1416?a-6.2832:a<-3.1416?a+6.2832:a};
function npcTick(dt0){if(inVoid||!npcs.length)return;let near=null,nd=3.2;
 for(let i=0;i<npcs.length;i++){const n=npcs[i],px=P.pos.x-n.x,pz=P.pos.z-n.z,pd=Math.hypot(px,pz)+(Math.abs(P.pos.y-n.y)>1.6?40:0);
  if(pd>170){n.g.visible=false;continue}n.g.visible=true;if(n.dead)continue;
  n.lod=(n.lod||0)+dt0;if(pd>LOD.near&&n.st!=='flee'&&(LOD.f+i)%LOD.k)continue;const dt=Math.min(n.lod,.25);n.lod=0;
  n.cool-=dt;
  if(n.bt>0){n.bt-=dt;if(n.bt<=0&&n.sp)n.sp.visible=false}
  let mv=0,face=null;
  if(n.st==='walk'||n.st==='idle'){
   if(n.cool<=0&&pd<6.5&&n.st!=='flee'){n.cool=22+Math.random()*20;if(Math.random()<.65){n.st='wave';n.t=2.6;npcSay(n,pick(n.hi||NPC_HI),2.6)}}
  }
  if(n.st==='walk'){const dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz);
   if(d<.7){if(Math.random()<.3){n.st='idle';n.t=1.5+Math.random()*3.5}else npcNext(n)}
   else{mv=n.spd;face=Math.atan2(dx,dz);n.sx=dx/d;n.sz=dz/d}}
  else if(n.st==='idle'){n.t-=dt;if(pd<9)face=Math.atan2(px,pz);if(n.t<=0){n.st='walk';npcNext(n)}}
  else if(n.st==='wave'||n.st==='talk'){n.t-=dt;face=Math.atan2(px,pz);if(n.t<=0){if(n.stay){n.st='idle';n.t=1e9}else{n.st='walk';npcSnap(n)}}}
  else if(n.st==='flee'){n.t-=dt;mv=4.6;n.stuck+=dt;if(n.stuck>.5){if(Math.hypot(n.x-n.lx,n.z-n.lz)<1){const a=(Math.random()<.5?-1:1)*rand(1.2,2),c=Math.cos(a),s2=Math.sin(a),fx=n.sx*c-n.sz*s2;n.sz=n.sx*s2+n.sz*c;n.sx=fx}n.stuck=0;n.lx=n.x;n.lz=n.z}if(n.t<=0){n.st='walk';npcSnap(n)}}
  if(mv>0){let dx=n.sx,dz=n.sz;if(n.st==='flee'){const w=Math.sin(T*2.5+i*1.7)*.35,c=Math.cos(w),s2=Math.sin(w);dx=n.sx*c-n.sz*s2;dz=n.sx*s2+n.sz*c;face=Math.atan2(dx,dz)}n.x+=dx*mv*dt;n.z+=dz*mv*dt}
  /* keep apart from the player and other townsfolk */
  if(pd<1){const k=(1-pd)/(pd||1)*.5;n.x-=px*k;n.z-=pz*k}
  for(let j=i+1;j<npcs.length;j++){const m=npcs[j];if(m.dead)continue;const dx=n.x-m.x,dz=n.z-m.z,d2=dx*dx+dz*dz;if(d2<.45&&d2>1e-6){const d=Math.sqrt(d2),k=(.67-d)*.5/d;n.x+=dx*k;n.z+=dz*k;m.x-=dx*k;m.z-=dz*k}}
  npcTmp.x=n.x;npcTmp.z=n.z;collide(npcTmp,.32,n.y,.2);n.x=npcTmp.x;n.z=npcTmp.z;
  n.y+=(groundAt(n.x,n.z,.25,n.stay?n.y:0)-n.y)*Math.min(1,dt*14);
  /* stuck? pick another way */
  if(n.st==='flee'){}else if(mv>0&&n.st==='walk'){n.stuck+=dt;if(n.stuck>1.6){if(Math.hypot(n.x-n.lx,n.z-n.lz)<.5){n.dir=-n.dir;npcSnap(n);n.ci=(n.ci+n.dir+4)%4;npcCorner(n)}n.stuck=0;n.lx=n.x;n.lz=n.z}}else{n.stuck=0;n.lx=n.x;n.lz=n.z}
  if(face!=null)n.yaw+=npcAng(face-n.yaw)*Math.min(1,dt*(n.st==='flee'?12:7));
  /* animation (skipped while off screen) */
  if(pd<12||onScreen(n.x,n.y+1,n.z,1.3)){const run=n.st==='flee',want=mv>0?(run?1.15:.62):0;n.amp+=(want-n.amp)*Math.min(1,dt*9);n.ph+=dt*(mv>0?(run?11:mv*5.2):0);
  const sw=Math.sin(n.ph)*n.amp;n.legL.rotation.x=sw;n.legR.rotation.x=-sw;n.armL.rotation.x=-sw*.9;n.armR.rotation.x=sw*.9;n.armL.rotation.z=n.armR.rotation.z=0;
  if(run){n.armL.rotation.x=-sw*1.1-.5;n.armR.rotation.x=sw*1.1-.5}
  else if(n.st==='wave'){n.armR.rotation.x=-2.7;n.armR.rotation.z=-.25+Math.sin(T*11)*.35}
  else if(n.st==='talk'){n.armR.rotation.x=-.9+Math.sin(T*6)*.25;n.armL.rotation.x=-.4}
  else if(n.st==='idle')n.armL.rotation.x=n.armR.rotation.x=Math.sin(T*1.3+i)*.04;
  let hy=0;if(pd<8&&n.st!=='flee')hy=clamp(npcAng(Math.atan2(px,pz)-n.yaw),-.9,.9);n.head.rotation.y+=(hy-n.head.rotation.y)*Math.min(1,dt*6)}
  n.g.position.set(n.x,n.y+Math.abs(Math.sin(n.ph))*.04*n.amp,n.z);n.g.rotation.y=n.yaw;
  if(n.st!=='flee'&&pd<nd){nd=pd;near=n}}
 npcInstFill();nearNpc=nearChest||nearBrew>=0||nearGen>=0?null:near}
