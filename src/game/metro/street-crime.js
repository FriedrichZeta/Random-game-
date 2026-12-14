/* ---------- Street crime (Metro City): killing townsfolk, bodies and crowd refill ----------
   A dead walker stays in the instanced crowd: the fall and the lying pose are a root pitch of n.g (rotation order YXZ, set in
   npcMake) plus fixed limb offsets, so a body costs no draw call. It falls for fallT s, lies, sinks into the pavement over the last
   sinkT s of bodyT and is then removed from npcs. Each death queues a refill walker that spawns out of sight, refillMin m or more away. */
const CR={ref:[]},
 /* the lying pose (look notes 1.1): legL, legR, armL swing, armR swing, armL spread, armR spread; lift is the chest half-depth */
 CR_POSE={leg:[.2,-.15],arm:[-.25,.3],spread:[-.55,.75],lift:.13,over:1.04,overK:.85,sink:.6};
const crB=()=>BALANCE.metro.crime;
/* the coin pile a dead person drops (Task 4) */
function crDrop(x,z,amt){}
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
 const L=n.rich?C.rich:C.loot;crDrop(n.x,n.z,Math.round(rand(L[0],L[1])))}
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
 for(let i=CR.ref.length-1;i>=0;i--)if((CR.ref[i]-=dt)<=0){if(crRefill())CR.ref.splice(i,1);else CR.ref[i]=.5}}
function crFree(n){npcG.remove(n.g);if(n.sp){n.sp.material.dispose();n.sp=null}if(nearNpc===n)nearNpc=null}
/* bodies and pending refills go (clearWorld, Zombie Night) */
function crClear(){for(let i=npcs.length-1;i>=0;i--)if(npcs[i].dead){crFree(npcs[i]);npcs.splice(i,1)}CR.ref.length=0;if(npcIM.length)npcInstFill()}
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
 /* move body and refill clocks s seconds on (the desktop test browser runs at a few frames a second) */
 skip:s=>{for(const n of npcs)if(n.dead)n.dt+=s;for(let i=0;i<CR.ref.length;i++)CR.ref[i]-=s;return s},
 refillNow:()=>{let k=0;for(let i=CR.ref.length-1;i>=0;i--)if(crRefill()){CR.ref.splice(i,1);k++}return k},
 draws:()=>renderer.info.render.calls};
