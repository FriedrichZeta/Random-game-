/* ---------- Eye of the Storm (key Y): the Storm Wyrm's ultimate ----------
   A dark storm cloud follows 14 m above you for 10 s. Every 0.3 s a sky bolt strikes the zombie nearest the crosshair
   within 40 m (else the nearest one) for 120 × mult and chains to 2 more at 70%. Bosses take +30% from the strikes.
   While it lasts, Storm Wyrm shots cost no ammo and every 3rd shot is a Thunder Wyrm (only with the Storm Wyrm in hand).
   It ends with Thunderfall: 400 × mult within 10 m (50% at the edge) and a 1.5 s stun on non-boss zombies.
   mult is wMult('storm'), the same multiplier fire() gives the gun, read once when Y is pressed.
   The cloud is a few sprites with the shared sprite geometry and six materials made once (registered with GLOW), so a cast
   allocates no geometry or texture; every sprite leaves the scene when it ends, on death and in stmClear() (map change). */
const STE={t:0,mult:1,st:0,fl:0,ru:0,g:null,sp:[],c:new V3()},STE_D=10,STE_R=40,STE_H=14;
let eyeMats=null;
function eyeMk(){if(eyeMats)return eyeMats;const sm=(c,o)=>new THREE.SpriteMaterial({map:smokeT,color:c,transparent:true,opacity:o,depthWrite:false,fog:false}),
  am=(c,o)=>GLOW.reg(new THREE.SpriteMaterial({map:flashT,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),2,false);
 return eyeMats={dark:[sm(0x10141c,.95),sm(0x1c2432,.85),sm(0x2a3346,.7)],glow:[am(0x7fe6ff,0),am(0x3a7cff,.25),am(0xc8f0ff,0)]}}
function eyeCast(){
 if(!inv.includes('storm'))return;
 if(STE.t>0){msg('The storm is already raging',`${Math.ceil(STE.t)}s left`,1.2);sfx.empty();return}
 if(cur!=='storm'){msg('Equip the Storm Wyrm','Only its wielder can call the storm',1.4);sfx.empty();return}
 if(inVoid){msg('No sky in the void','',1.2);sfx.empty();return}
 const M=eyeMk();STE.t=STE_D;STE.mult=wMult('storm');STE.st=.35;STE.fl=0;STE.ru=0;skCD[9]=SK[9].cd;
 const g=new THREE.Group(),n=TOUCH?5:9;g.position.set(P.pos.x,P.pos.y+STE_H,P.pos.z);STE.sp.length=0;
 for(let i=0;i<n;i++){const a=i/n*6.283,r=i?rand(2.5,6.5):0,s=new THREE.Sprite(M.dark[i%3]);s.position.set(Math.cos(a)*r,rand(-.6,.6),Math.sin(a)*r);s.scale.setScalar(i?rand(7,10):12);s.renderOrder=2;g.add(s);STE.sp.push({s,a,r,w:rand(.25,.5)*(i%2?1:-1)})}
 for(let i=0;i<(TOUCH?2:3);i++){const s=new THREE.Sprite(M.glow[i]);s.scale.setScalar(i===1?16:10);s.position.y=-.8;s.renderOrder=3;g.add(s);STE.sp.push({s,a:0,r:0,w:0,gl:i})}
 scene.add(g);STE.g=g;STE.c.copy(g.position);
 glow(g.position,20,.5,0x7fe6ff);shake=Math.max(shake,.4);sfx.thunder(.7);sfx.rumble();msg('STE OF THE STORM','Sky bolts for 10s · free Storm Wyrm ammo · Thunder Wyrm every 3rd shot',2.2)}
/* the zombie nearest the crosshair within 40 m (angle under ~25°), else the nearest within 40 m */
function eyePick(){const e=camera.position,d=_stB;camera.getWorldDirection(d);let best=null,ba=.9,near=null,nd=STE_R;
 for(const z of zombies){if(z.dead||z.rise>0)continue;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,dist=Math.hypot(dx,dz);if(dist>STE_R)continue;if(dist<nd){nd=dist;near=z}
  _stA.set(z.p.x-e.x,z.p.y+z.s-e.y,z.p.z-e.z);const l=_stA.length()||1,c=_stA.dot(d)/l;if(c>ba){ba=c;best=z}}return best||near}
function eyeStrike(){const z=eyePick();if(!z)return;const h0=zombies.map(q=>[q,Math.max(0,q.hp)]);const c=stmC(z),top=new V3(STE.c.x+rand(-3,3),STE.c.y-1,STE.c.z+rand(-3,3)),dm=120*STE.mult;
 stmBolt(top,c,{w:1.7,br:TOUCH?1:3,life:.2,jit:1.3,max:TOUCH?7:16});glow(c,7,.25,0x9fe8ff);STE.fl=1;
 stmHit(z,dm*(z.t.boss?1.3:1),null,false,c);if(!z.dead)z.shock=Math.max(z.shock||0,.9);stmChain(z,dm,2,.7,1.3);sfx.zap(1);STE.n=(STE.n||0)+1;for(const[q,h]of h0){const d=h-Math.max(0,q.hp);STE.dmg=(STE.dmg||0)+d;if(q.t.boss)STE.bd=(STE.bd||0)+d}}
function eyeEnd(fall){const g=STE.g;if(!g){STE.t=0;return}STE.t=0;STE.g=null;scene.remove(g);g.clear();STE.sp.length=0;if(fall)thunderfall(STE.c.clone(),STE.mult)}
/* Thunderfall: a huge strike under the cloud */
function thunderfall(p,mult){const gy=groundAt(p.x,p.z,.1,P.pos.y+1),q=new V3(p.x,gy+.05,p.z),R=10;
 stmBolt(new V3(p.x,p.y,p.z),q,{w:3.4,br:TOUCH?3:7,life:.45,jit:2,max:TOUCH?8:16});if(!TOUCH)stmBolt(new V3(p.x+rand(-3,3),p.y,p.z+rand(-3,3)),q,{w:2,br:3,life:.35,jit:2.4});
 glow(q,46,.9,0xc8f0ff);glow(q,24,.6,0x7fe6ff);burst(q,0x9fe8ff,TOUCH?16:34,12,.7);shake=Math.max(shake,.9);sfx.thunder(1.3);STE.tf=0;
 for(const z of zombies.slice()){if(z.dead||z.rise>0)continue;const d=Math.hypot(z.p.x-q.x,z.p.z-q.z);if(d>R+z.r)continue;const k=1-.5*Math.min(1,d/R),c=stmC(z);
  STE.tf+=Math.min(z.hp,400*mult*k);if(!stmHit(z,400*mult*k,null,false,c)&&!z.t.boss){z.stn=1.5;z.shock=Math.max(z.shock||0,1.5)}}
 subShow('📢 Announcer','Thunderfall!',2.4);msg('THUNDERFALL','',1.4)}
function eyeTick(dt){if(!STE.g)return;if(PEACE()){eyeEnd(false);return}
 STE.t-=dt;const g=STE.g;g.position.x+=(P.pos.x-g.position.x)*Math.min(1,dt*3);g.position.z+=(P.pos.z-g.position.z)*Math.min(1,dt*3);g.position.y+=(P.pos.y+STE_H-g.position.y)*Math.min(1,dt*2);STE.c.copy(g.position);
 const life=Math.min(1,(STE_D-STE.t)/.6,STE.t/.4+.2);STE.fl=Math.max(0,STE.fl-dt*5);
 for(const o of STE.sp){if(o.gl!=null){o.s.material.opacity=o.gl===1?.25*life:Math.max(0,STE.fl-(o.gl?.3:0))*life;continue}o.a+=o.w*dt;o.s.position.x=Math.cos(o.a)*o.r;o.s.position.z=Math.sin(o.a)*o.r;o.s.material.rotation+=dt*.05;o.s.scale.setScalar((o.r?8.5:12)*(.6+.4*life))}
 if((STE.ru-=dt)<=0){STE.ru=rand(1.6,2.6);sfx.rumble()}
 if(Math.random()<dt*1.5&&!TOUCH){const a=_stA.set(STE.c.x+rand(-5,5),STE.c.y+rand(-.5,.5),STE.c.z+rand(-5,5)).clone(),b=a.clone().add(_stB.set(rand(-3,3),rand(-1.5,.3),rand(-3,3)));stmBolt(a,b,{w:.9,br:1,life:.12,jit:.8});STE.fl=Math.max(STE.fl,.6)}
 if((STE.st-=dt)<=0){STE.st+=.3;eyeStrike()}
 if(STE.t<=0)eyeEnd(true)}
function eyeZ(dt){for(const z of zombies)if(z.stn>0){z.stn-=dt;z.acd=Math.max(z.acd,.2);z.cd=Math.max(z.cd||0,.2)}}
function hudEye(i){const own=inv.includes('storm'),cd=skCD[i],act=STE.t>0,k=own+'|'+act+'|'+Math.ceil(cd)+'|'+Math.round(cd/SK[i].cd*40)+'|'+(cur==='storm');if(k===skKey[i])return;skKey[i]=k;
 for(const o of skEls[i]){o.e.classList.toggle('hide',!own);o.cd.style.height=(cd/SK[i].cd*100)+'%';o.s.textContent=cd>0?Math.ceil(cd):'';o.e.classList.toggle('on',act);o.e.classList.toggle('rdy',cd<=0&&!act);o.e.classList.toggle('dim',cur!=='storm'&&!act)}}
Object.assign(sfx,{rumble(){gs(.5,()=>{nzs(1.6,420,60,.7,.32,'lowpass');tone(48,30,1.4,.3,'sine')})}});
{const o=stmClear;stmClear=function(){eyeEnd(false);for(const z of zombies)z.stn=0;return o.apply(this,arguments)}}
{const o=gameOver;gameOver=function(){eyeEnd(false);return o.apply(this,arguments)}}
{const o=launchWyrm;launchWyrm=function(){if(STE.t>0)STE.wy=(STE.wy||0)+1;return o.apply(this,arguments)}}
{const o=stmTick;stmTick=function(dt){const r=o.apply(this,arguments);eyeTick(dt);eyeZ(dt);return r}}

/* for developers: cast the storm with the Storm Wyrm owned and equipped, and read its state */
window.__duskEye={cast:()=>{__duskStorm.equip();skCD[9]=0;useSkill(9);return STE.t},
 state:()=>({t:+STE.t.toFixed(2),on:!!STE.g,mult:+STE.mult.toFixed(3),strikes:STE.n||0,dmg:Math.round(STE.dmg||0),boss:Math.round(STE.bd||0),tf:Math.round(STE.tf||0),cd:+skCD[9].toFixed(1),wy:STE.wy||0,stn:zombies.filter(z=>z.stn>0).length,hidden:skEls[9][0].e.classList.contains('hide'),cd7:+skCD[7].toFixed(1),cd8:+skCD[8].toFixed(1),ammo:ammoOf.storm,res:resOf.storm,cur,wyrms:STM.wyrms.length,shots:STM.n,scene:scene.children.length}),
 cls:id=>{setClass(id);return pCls},reset:()=>{STE.n=STE.dmg=STE.bd=STE.tf=STE.wy=0;return 0},
 /* no more spawns and every zombie on a million health: nothing dies or spawns, so the leak check sees only the storm */
 freeze:()=>{toSpawn.length=0;for(const z of zombies){z.hp=z.hp0=1e6}return zombies.length},near:r=>{zombies.forEach((z,i)=>{const a=i/zombies.length*6.283;z.p.x=P.pos.x+Math.cos(a)*r;z.p.z=P.pos.z+Math.sin(a)*r});return zombies.length},
 geos:()=>{const m={};scene.traverse(o=>{if(o.geometry){const k=o.type+':'+o.geometry.type+':'+(o.parent&&o.parent.type);m[o.geometry.uuid]=k}});return m},
 /* aim at the boss (else the nearest zombie) every 50 ms and keep health full, without firing */
 aim:(on,up)=>{clearInterval(STE.aim);if(on)STE.aim=setInterval(()=>{P.hp=P.mhp;const b=zombies.find(z=>z.t.boss&&!z.dead)||zombies.find(z=>!z.dead);if(b){const e=camera.position,dx=b.p.x-e.x,dz=b.p.z-e.z,dy=b.p.y+b.s-e.y;P.yaw=Math.atan2(-dx,-dz);P.pitch=up!=null?up:Math.atan2(dy,Math.hypot(dx,dz))}},50);return!!on},
 cd:(i,v)=>{skCD[i]=v;return v},clear:()=>{clearWorld();return STE.t},end:()=>{STE.t=.001;return STE.t},mem:()=>({g:renderer.info.memory.geometries,t:renderer.info.memory.textures})};
