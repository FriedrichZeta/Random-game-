/* ---------- Street crime (Metro City): killing townsfolk, bodies and crowd refill ----------
   A dead walker stays in the instanced crowd: the fall and the lying pose are a root pitch of n.g (rotation order YXZ, set in
   npcMake) plus fixed limb offsets, so a body costs no draw call. It falls for fallT s, lies, sinks into the pavement over the last
   sinkT s of bodyT and is then removed from npcs. Each death queues a refill walker that spawns out of sight, refillMin m or more away. */
const CR={ref:[]},
 /* the lying pose (look notes 1.1): legL, legR, armL swing, armR swing, armL spread, armR spread; lift is the chest half-depth */
 CR_POSE={leg:[.2,-.15],arm:[-.25,.3],spread:[-.55,.75],lift:.13,over:1.04,overK:.85,sink:.6};
const crB=()=>BALANCE.metro.crime;
/* ---------- coin piles (look notes 3): every pile shares two instanced meshes, so all piles cost 2 draw calls ----------
   coins: unlit gold discs (GLOW-registered, gold at dusk and midnight), per-coin colour; glow: a crossed pair of additive quads per pile.
   The geometries and materials are made once; crClear frees their GPU copies (they are uploaded again on the next drop). */
const crPiles=[],
 CRP={im:null,gl:null,cap:0,on:false,m4:new THREE.Matrix4(),q:new THREE.Quaternion(),e:new THREE.Euler(),v:new V3(),s:new V3(),c:new THREE.Color()},
 CRP_COL={gold:0xf2c94c,rich:0xffe27a,cop:0xdfe4ee},
 /* glow opacity: mean and pulse. Look notes 3.2 say .30 +/- .12; at 25 m that column was barely there (review round 1), so it is raised,
    more on phones, which have no bloom */
 CRP_GLOW=TOUCH?[.6,.16]:[.42,.14],
 /* layouts: [x, y, z, tilt about x, colour] offsets from the pile centre */
 CRP_LAY={small:[[.09,.011,0,0],[-.045,.011,.078,0],[-.045,.011,-.078,0],[0,.033,0,0],[.03,.055,.02,.3]],
  rich:[...[0,1,2,3,4,5].map(k=>[.16*Math.cos(k*Math.PI/3),.011,.16*Math.sin(k*Math.PI/3),0]),[.05,.033,0,0,'rich'],[-.05,.033,.03,0,'rich'],[0,.055,0,.25,'rich']],
  cop:[...[0,1,2,3,4].map(k=>[.13*Math.cos(k*Math.PI*.4),.011,.13*Math.sin(k*Math.PI*.4),0,k===1||k===3?'cop':0]),[.02,.033,0,0],[-.03,.033,.03,0]]},
 crpCoinG=new THREE.CylinderGeometry(.075,.075,.022,TOUCH?6:10),
 crpCoinM=GLOW.reg(new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),1.15,false),
 crpGlowG=(()=>{const a=new THREE.PlaneGeometry(.7,1.1).translate(0,.55,0),b=a.clone().rotateY(Math.PI/2),g=new THREE.BufferGeometry();
  for(const k of['position','normal','uv'])g.setAttribute(k,new THREE.Float32BufferAttribute([...a.attributes[k].array,...b.attributes[k].array],a.attributes[k].itemSize));
  const ia=[...a.index.array],n=a.attributes.position.count;g.setIndex([...ia,...ia.map(i=>i+n)]);a.dispose();b.dispose();return g})(),
 crpGlowM=GLOW.reg(new THREE.MeshBasicMaterial({map:flashT,color:0xffc040,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}),1.8,false);
const crpMax=()=>TOUCH?crB().pileMaxPhone:crB().pileMax;
function crpMake(){if(CRP.im)return;const n=crpMax();CRP.cap=n;
 CRP.im=new THREE.InstancedMesh(crpCoinG,crpCoinM,n*9);CRP.gl=new THREE.InstancedMesh(crpGlowG,crpGlowM,n);
 /* the colour buffer is sized from count, so it is made before count drops to 0 */
 CRP.im.setColorAt(0,CRP.c.setHex(CRP_COL.gold));
 for(const m of[CRP.im,CRP.gl]){m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)}
 CRP.gl.name='coin pile glow';CRP.im.name='coin piles'}
/* a pile of amt coins at (x, z); kind 'small', 'rich' or 'cop' picks the layout (default: rich if amt is in the rich range, else small).
   Foot cops (Task 5) pass 'cop'. Over the pile cap the oldest pile goes first. */
function crDrop(x,z,amt,kind){if(mapId!=='metro'||!(amt>0))return null;const C=crB();crpMake();
 if(!kind)kind=amt>=C.rich[0]?'rich':'small';
 while(crPiles.length>=CRP.cap)crPiles.shift();
 const y=groundAt(x,z,.3,.3)+.01,coins=(CRP_LAY[kind]||CRP_LAY.small).map(c=>({x:c[0],y:c[1],z:c[2],rx:c[3]+rand(-.08,.08),rz:rand(-.08,.08),ry:rand(0,6.28),col:CRP_COL[c[4]||'gold']})),
  p={x,z,y,amount:Math.round(amt),t:0,kind,coins};
 crPiles.push(p);if(!CRP.on){scene.add(CRP.im,CRP.gl);CRP.on=true}crpFill();return p}
/* the blink in the last 6 s and the shrink in the last 0.4 s */
function crpScale(p){const left=crB().pileT-p.t;if(left>6)return 1;const b=.4+.6*(.5+.5*Math.cos(p.t*Math.PI*8));return left<.4?b*Math.max(0,left/.4):b}
function crpFill(){if(!CRP.im)return;const{m4,q,e,v,s,c}=CRP,far=TOUCH?3600:1e12;let k=0,g=0;
 for(const p of crPiles){const sc=crpScale(p);if((p.x-P.pos.x)**2+(p.z-P.pos.z)**2>far||sc<=0)continue;s.set(sc,sc,sc);
  for(const o of p.coins){e.set(o.rx,o.ry,o.rz);q.setFromEuler(e);v.set(p.x+o.x,p.y+o.y,p.z+o.z);m4.compose(v,q,s);CRP.im.setMatrixAt(k,m4);CRP.im.setColorAt(k++,c.setHex(o.col))}
  q.identity();v.set(p.x,p.y-.01,p.z);s.set(1,sc>.99?1:.6+.4*sc,1);m4.compose(v,q,s);CRP.gl.setMatrixAt(g++,m4)}
 CRP.im.count=k;CRP.gl.count=g;CRP.im.instanceMatrix.needsUpdate=CRP.gl.instanceMatrix.needsUpdate=true;if(CRP.im.instanceColor)CRP.im.instanceColor.needsUpdate=true}
/* piles age, are picked up on foot within pickR, and go after pileT */
function crpTick(dt){if(!crPiles.length)return;const C=crB();
 for(let i=crPiles.length-1;i>=0;i--){const p=crPiles[i];p.t+=dt;if(p.t>=C.pileT){crPiles.splice(i,1);continue}
  if(!CAR.on&&state==='play'&&Math.abs(P.pos.y-p.y)<2.2&&(p.x-P.pos.x)**2+(p.z-P.pos.z)**2<C.pickR*C.pickR){crPiles.splice(i,1);crPick(p)}}
 crpGlowM.opacity=CRP_GLOW[0]+CRP_GLOW[1]*Math.sin(T*3);crpFill()}
function crPick(p){coins+=p.amount;LSput('duskMetroCoins',coins);glow(new V3(p.x,p.y+.4,p.z),1.2,.25,0xffd24a);sfx.coin();msg('+'+csF(p.amount)+' coins')}
/* all piles go (crClear, busted); the shared meshes leave the scene and their GPU copies are freed */
function crPilesClear(){crPiles.length=0;if(!CRP.im)return;scene.remove(CRP.im,CRP.gl);CRP.on=false;
 for(const m of[CRP.im,CRP.gl])m.dispatchEvent({type:'dispose'});crpCoinG.dispose();crpGlowG.dispose();crpCoinM.dispose();crpGlowM.dispose();CRP.im=CRP.gl=null}
function crKilled(n,pt){const C=crB(),sx=pt?pt.x:P.pos.x,sz=pt?pt.z:P.pos.z;
 /* fall away from the shot: on the back (70%) the body faces the shooter and tips backwards; face down it faces away and tips forward */
 const down=n.fd!=null?n.fd:Math.random()<.3;n.fd=null;let yaw=Math.atan2(sx-n.x,sz-n.z);if(!isFinite(yaw)||Math.hypot(sx-n.x,sz-n.z)<.05)yaw=n.yaw+rand(-.5,.5);if(down)yaw+=Math.PI;
 n.yaw=yaw;n.dp={pitch:down?Math.PI/2:-Math.PI/2,roll:rand(-.12,.12),y0:n.y,
  a:[n.legL.rotation.x,n.legR.rotation.x,n.armL.rotation.x,n.armR.rotation.x,n.armL.rotation.z,n.armR.rotation.z,n.head.rotation.y],
  b:[CR_POSE.leg[0],CR_POSE.leg[1],CR_POSE.arm[0],CR_POSE.arm[1],CR_POSE.spread[0],CR_POSE.spread[1],rand(-.5,.5)]};
 crPose(n);
 polHeat(C.heatKill,'You killed a person',0);
 /* witnesses: anyone within 25 m who can see it panics */
 npcScare(n.x,n.z,25,m=>m!==n&&(m.stay||polLOS(m.x,m.z,n.x,n.z)));
 CR.ref.push(C.refill);
 /* the pile lies beside the body: 0.55 m to its side, half way along it */
 const L=n.rich?C.rich:C.loot,sy=Math.sin(n.yaw),cy=Math.cos(n.yaw),sd=Math.random()<.5?-.55:.55,al=down?.7:-.7;
 crDrop(n.x+cy*sd+sy*al,n.z-sy*sd+cy*al,Math.min(L[1],Math.floor(rand(L[0],L[1]+1))),n.rich?'rich':'small')}
/* the body's root and limbs at its time since death n.dt */
function crPose(n){const C=crB(),d=n.dp,P0=CR_POSE,k=Math.min(1,n.dt/C.fallT),s=u=>u*u*(3-2*u),
  f=k<P0.overK?P0.over*s(k/P0.overK):P0.over-(P0.over-1)*(k-P0.overK)/(1-P0.overK),l=s(k),sc=n.g.scale.y;
 let y=d.y0+P0.lift*sc*k;const st=C.bodyT-C.sinkT;if(n.dt>st)y-=P0.sink*Math.min(1,(n.dt-st)/C.sinkT);
 n.g.rotation.set(d.pitch*f,n.yaw,d.roll*l);n.g.position.set(n.x,y,n.z);
 const a=d.a,b=d.b,L=[n.legL.rotation,'x',n.legR.rotation,'x',n.armL.rotation,'x',n.armR.rotation,'x',n.armL.rotation,'z',n.armR.rotation,'z',n.head.rotation,'y'];
 for(let i=0;i<7;i++)L[i*2][L[i*2+1]]=a[i]+(b[i]-a[i])*l}
/* a refill walker: out of sight and at least refillMin m from the player, only while the crowd is short */
function crRefill(){if(!npcN||!npcG.parent)return true;let alive=0;for(const n of npcs)if(!n.stay&&!n.dead)alive++;if(alive>=npcN)return true;
 const n=npcMake();for(let k=0;k<30;k++)if(npcPlace(n,crB().refillMin,true)){npcs.push(n);return true}
 npcG.remove(n.g);return false}
function crTick(dt){if(mapId!=='metro')return;const C=crB();
 for(let i=npcs.length-1;i>=0;i--){const n=npcs[i];if(!n.dead)continue;n.dt+=dt;
  if(n.dt>=C.bodyT){crFree(n);npcs.splice(i,1);continue}
  if(n.dt<C.fallT||!n.lay||n.dt>C.bodyT-C.sinkT){crPose(n);n.lay=n.dt>=C.fallT}}
 for(let i=CR.ref.length-1;i>=0;i--)if((CR.ref[i]-=dt)<=0){if(crRefill())CR.ref.splice(i,1);else CR.ref[i]=.5}
 crpTick(dt)}
function crFree(n){npcG.remove(n.g);if(n.sp){n.sp.material.dispose();n.sp=null}if(nearNpc===n)nearNpc=null}
/* bodies, coin piles and pending refills go (clearWorld, Zombie Night) */
function crClear(){crPilesClear();for(let i=npcs.length-1;i>=0;i--)if(npcs[i].dead){crFree(npcs[i]);npcs.splice(i,1)}CR.ref.length=0;if(npcIM.length)npcInstFill()}
window.__duskCrime={
 state:()=>{let alive=0,dead=0,crowd=0,old=0,young=1e9;for(const n of npcs){if(n.dead){dead++;old=Math.max(old,n.dt);young=Math.min(young,n.dt)}else{alive++;if(!n.stay)crowd++}}
  return{alive,dead,crowd,stars:POL.stars,heat:POL.heat,coins,t:+T.toFixed(1),game:state,n:npcs.length,cap:npcIM.length?npcIM[0].instanceMatrix.count:0,refills:CR.ref.length,bodyT:crB().bodyT,old:+old.toFixed(2),young:dead?+young.toFixed(2):0}},
 npcs:()=>npcs.map((n,i)=>({i,hp:n.hp,dead:!!n.dead,stay:!!n.stay,rich:!!n.rich,st:n.st,x:+n.x.toFixed(2),z:+n.z.toFixed(2)})),
 /* a bullet hit on person i: head doubles the damage as the bullet path does */
 hit:(i,dmg,head)=>{const n=npcs[i];if(!n)return null;return npcDamage(n,dmg*(head?crB().hsMul:1),{x:P.pos.x,y:n.y+(head?1.6:1),z:P.pos.z},!!head)},
 /* kill person i; pose 'back' or 'down' forces the way the body falls */
 kill:(i,pose)=>{const n=npcs[i];if(!n)return null;if(pose)n.fd=pose==='down';const r=npcDamage(n,1e9,{x:P.pos.x,z:P.pos.z},false);n.fd=null;return r},
 /* the player stands d m from person i along their pavement, looking at them; they stand still */
 near:(i,d)=>{const n=npcs[i];if(!n)return null;if(!n.dead){n.st='idle';n.t=1e9;n.cool=1e9}let ux=n.sx,uz=n.sz;const l=Math.hypot(ux,uz);if(l<.1){ux=0;uz=1}else{ux/=l;uz/=l}
  P.pos.set(n.x+ux*d,P.pos.y,n.z+uz*d);P.yaw=Math.atan2(ux,uz);P.pitch=-.3;P.vel.set(0,0,0);return[+P.pos.x.toFixed(2),+P.pos.z.toFixed(2)]},
 /* a row of k living walkers d m in front of the player, standing still and facing the player; returns their indices */
 row:(k,d)=>{const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),o=[];for(let i=0;i<npcs.length&&o.length<k;i++){const n=npcs[i];if(n.stay||n.dead)continue;const q=(o.length-(k-1)/2)*.9;
  n.x=n.lx=P.pos.x+fx*d+rx*q;n.z=n.lz=P.pos.z+fz*d+rz*q;n.st='idle';n.t=1e9;n.cool=1e9;n.yaw=Math.atan2(-fx,-fz);o.push(i)}return o},
 /* which way the front of person i points (y of the unit front: 1 face up, -1 face down) and the lying height */
 pose:i=>{const n=npcs[i];if(!n)return null;const f=new V3(0,0,1).applyEuler(n.g.rotation);return{up:+f.y.toFixed(3),y:+(n.g.position.y-(n.dp?n.dp.y0:n.y)).toFixed(3),spread:[+n.armL.rotation.z.toFixed(2),+n.armR.rotation.z.toFixed(2)]}},
 heat:v=>{if(v!=null){POL.heat=v;polStars()}return POL.heat},
 /* move body, refill and coin pile clocks s seconds on (the desktop test browser runs at a few frames a second) */
 skip:s=>{for(const n of npcs)if(n.dead)n.dt+=s;for(let i=0;i<CR.ref.length;i++)CR.ref[i]-=s;for(const p of crPiles)p.t+=s;return s},
 /* coin piles; pick(i) puts the player (on foot) on pile i, and the next crTick picks it up */
 piles:()=>crPiles.map(p=>({x:+p.x.toFixed(2),z:+p.z.toFixed(2),amount:p.amount,t:+p.t.toFixed(2),kind:p.kind})),
 pick:i=>{const p=crPiles[i];if(!p)return null;if(CAR.on)carExit();P.pos.set(p.x,Math.max(P.pos.y,p.y),p.z);P.vel.set(0,0,0);return p.amount},
 drop:(x,z,amt,kind)=>{const p=crDrop(x,z,amt,kind);return p?p.amount:null},
 /* i >= 0: park the car on pile i and get in; -1: get out, move the car 30 m away and put the player back where they stood */
 car:(()=>{let from=null;return i=>{if(i<0){carExit();CAR.x+=30;carBox();if(from)P.pos.set(from[0],P.pos.y,from[1]);return CAR.on}const p=crPiles[i];if(!p||!CAR.g)return false;from=[P.pos.x,P.pos.z];CAR.x=p.x;CAR.z=p.z;CAR.v=0;carEnter();P.pos.set(p.x,P.pos.y,p.z);return CAR.on}})(),
 mem:()=>({g:renderer.info.memory.geometries,t:renderer.info.memory.textures}),
 saved:()=>LSget('duskMetroCoins',null),
 /* speech bubble textures are cached per line (a bounded set), so memory checks count them apart */
 bubbles:()=>Object.keys(npcBubT).length,
 /* get, or set, the player's position on the ground plane */
 pos:(x,z)=>{if(x!=null){P.pos.set(x,P.pos.y,z);P.vel.set(0,0,0)}return[P.pos.x,P.pos.z]},
 refillNow:()=>{let k=0;for(let i=CR.ref.length-1;i>=0;i--)if(crRefill()){CR.ref.splice(i,1);k++}return k},
 draws:()=>renderer.info.render.calls,
 /* draw calls of one plain render of the scene now (shadow passes included), so two counts can be taken in the same world state */
 drawsNow:()=>{renderer.info.reset();renderer.render(scene,camera);return renderer.info.render.calls}};
