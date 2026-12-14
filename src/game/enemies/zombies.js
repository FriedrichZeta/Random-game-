/* ---------- zombies ---------- */
const ZT={
 walker:{s:1,lean:.28,skin:[0x86a85e,0x7c9a5a,0x93a868,0x8aa070],shirt:[0x56708f,0x6b4a3a,0x8a8a7a,0x3f5a40,0x8f3f3f],pants:[0x3c4a66,0x4a3b2e,0x55524a],eye:0xffe35a,hp:60,spd:2.6,dmg:12,coin:5,sc:100},
 runner:{s:.94,lean:.5,thin:.85,hood:1,skin:[0xa3c46e,0x98b868],shirt:[0xa64a38,0x3a3f5a,0x4a6a3a,0x2f2f33],pants:[0x2f2f3a,0x3c4a66],eye:0xff7a2a,hp:40,spd:5.3,dmg:9,coin:8,sc:150},
 spitter:{s:1,lean:.18,skin:[0x6cc27c,0x78b878],shirt:[0x6e4f8a,0x5a5070],pants:[0x3b3a2a,0x4a3b2e],eye:0x9cff5a,hp:70,spd:2.2,dmg:10,coin:12,sc:175,ranged:1},
 bloater:{s:1.28,lean:.3,bulk:1,skin:[0xb9b85c,0xa8b060],pants:[0x4a4a2a,0x3a3a2a],eye:0xffe84a,hp:150,spd:1.9,dmg:30,coin:18,sc:260,boom:1},
 medic:{s:1,lean:.22,skin:[0xcfe0c8,0xbfd8c4],shirt:[0xf0f4f0,0xdfe8e0],pants:[0xdfe8e0,0x9fb8a8],eye:0x7affd8,hp:95,spd:2.5,dmg:8,coin:20,sc:250,heal:1,kite:1},
 gunner:{s:1,lean:.12,skin:[0x8aa070,0x93a868],shirt:[0x3a4a30,0x2f3a2a],pants:[0x2a2f2a,0x33382f],eye:0xffa030,hp:60,spd:2.4,dmg:7,coin:16,sc:220,ranged:1,pc:0xffa030,pspd:24,burst:3,cdr:[1.8,2.8]},
 leaper:{s:.95,lean:.55,thin:.88,hood:1,skin:[0xc98a6a,0xb87a5a],shirt:[0x6a2a2a,0x3a2a2a],pants:[0x2f2f3a],eye:0xff3a3a,hp:55,spd:3.4,dmg:15,coin:14,sc:200,leap:1},
 boss:{s:2.7,lean:.36,bulk:1,skin:[0x6a4a5a],pants:[0x2a1a2a],eye:0xff2020,hp:1200,spd:2.2,dmg:42,coin:0,sc:2500,boss:1},
 tank:{s:1.55,lean:.36,bulk:1,skin:[0x5f8a4a,0x6a8a50],pants:[0x2f4a6a,0x4a3a2a],eye:0xff3a2a,hp:320,spd:1.9,dmg:26,coin:30,sc:400}};
for(const k in ZT)if(ZT[k].ranged)ZT[k].kite=1;
const pick=a=>a[Math.random()*a.length|0];
const cs=(h,f=1)=>{const c=new THREE.Color(h);c.r=Math.min(1,c.r*f);c.g=Math.min(1,c.g*f);c.b=Math.min(1,c.b*f);return'#'+c.getHexString()};
/* each zombie's colours drift a little from its type's palette (hue, lightness), so a crowd never looks cloned */
const zjit=(h,l=.08,hu=.025)=>{const c=new THREE.Color(h),o={};c.getHSL(o);c.setHSL((o.h+rand(-hu,hu)+1)%1,clamp(o.s*rand(.85,1.15),0,1),clamp(o.l*(1+rand(-l,l)),0,1));return c.getHex()};
const eyeMs={},darkM=lam(0x1d1a1c);
const sacM=new THREE.MeshLambertMaterial({color:0x9be05a,emissive:0x2a6a10,transparent:true,opacity:.92});
const hitMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
const acidGeo=new THREE.SphereGeometry(.16,8,6),acidMat=new THREE.MeshBasicMaterial({color:0x8cff4a});
function spawnPoint(){const sp=spawnPick();AI.st.spawn++;const d=Math.hypot(sp[0]-P.pos.x,sp[1]-P.pos.z);if(d<AI.st.minD)AI.st.minD=d;if(d<12)AI.st.near++;if(seenAt(sp[0],sp[1]))AI.st.seen++;return sp}
function spawnPick(){let bx=null,bz=0,bd=-1;const far=(x,z,d)=>{if(d>bd){bd=d;bx=x;bz=z}};
 if(mapId==='colosseum'){const b=Math.atan2(-P.pos.z,-P.pos.x);for(let i=0;i<60;i++){const an=b+rand(-1.1,1.1)*(i/60+.3),r=rand(24,32),x=Math.cos(an)*r,z=Math.sin(an)*r,c=gi(x,z),d=Math.hypot(x-P.pos.x,z-P.pos.z);if(c<0||grid[c]||boxes.some(q=>q.top>.5&&x>q.x0-1.5&&x<q.x1+1.5&&z>q.z0-1.5&&z<q.z1+1.5))continue;far(x,z,d);if(d<16||(i<40&&!AI.classic&&flow[c]<0)||(i<30&&seenAt(x,z)))continue;return[x,z]}return bx==null?[Math.cos(b)*28,Math.sin(b)*28]:[bx,bz]}
 if(A>40){const pe=new V3(P.pos.x,P.pos.y+1.6,P.pos.z),tg=new V3();for(let i=0;i<140;i++){const a=Math.random()*6.283,r=i<70?rand(26,52):rand(20,62),x=clamp(P.pos.x+Math.cos(a)*r,-A+4,A-4),z=clamp(P.pos.z+Math.sin(a)*r,-A+6,A-4),d=Math.hypot(x-P.pos.x,z-P.pos.z);const c=gi(x,z);if(c<0||grid[c]||boxes.some(b=>b.top>.5&&x>b.x0-1&&x<b.x1+1&&z>b.z0-1&&z<b.z1+1))continue;far(x,z,d);if(d<18)continue;if(i<80&&flow[c]<0)continue;if(i<70&&los(pe,tg.set(x,1.2,z)))continue;if(i<110&&seenAt(x,z))continue;return[x,z]}return bx==null?[0,A-6]:[bx,bz]}
 for(let i=0;i<80;i++){const s=Math.random()*4|0,t=rand(-1,1)*(A-4),d=A-rand(2,3.2),x=s<2?t:(s==2?d:-d),z=s<2?(s==0?d:-d):t,pd=Math.hypot(x-P.pos.x,z-P.pos.z);
 const c=gi(x,z);if(c<0||grid[c]||boxes.some(b=>b.top>.5&&x>b.x0-1&&x<b.x1+1&&z>b.z0-1&&z<b.z1+1))continue;far(x,z,pd);if(pd<18||(i<60&&!AI.classic&&flow[c]<0)||(i<50&&seenAt(x,z)))continue;return[x,z]}return bx==null?[0,A-3]:[bx,bz]}
/* Phase 10e: one smooth skinned body per zombie (see enemies/bodies.js). The bones keep the names of the old groups (body, spine, headP, jawP,
   L/R hip and knee, aL/aR shoulder and elbow), so the walk, run, attack, flinch and boss poses drive it as before. One texture per zombie */
function spawnZombie(type,px,pz){const t=ZT[type],[x,z]=px!=null?[px,pz]:spawnPoint(),g=new THREE.Group();g.rotation.order='YXZ';
 const big=t.boss||type==='tank',sv=big?1:rand(.92,1.08),wv=big?1:rand(.9,1.12),sk=zjit(pick(t.skin)),pat=t.shirt&&!t.heal?pick([0,0,0,1,2,3,4,5]):0,sh=t.shirt?(pat===3?pick([0xe0a020,0xc8d630,0xe06a20]):zjit(pick(t.shirt),.14,.04)):null,pa=zjit(pick(t.pants),.12),hair=t.hood||t.bulk?null:pick([0x2a1f1a,0x4a3020,0x6a6a6a,0x8a6a3a,null,null]),th=t.thin||1;
 const lvl=wave-1,wc=BALANCE.curve(DF,wave),elite=wave>=DF.elite&&type!=='tank'&&!t.boss&&Math.random()<wc.elite,ec=elite?0xff2a10:t.eye,eyeM=eyeMs[ec]||(eyeMs[ec]=new THREE.MeshBasicMaterial({color:ec}));
 const tw=t.bulk?.68:.54*th,band=!t.hood&&!t.bulk&&Math.random()<.25?pick(['#d8d0c0','#8a3030','#2a3a5a']):null,atlas=zAtlas(sk,hair,t.eye,sh,pat,pa,t.hood,t.bulk,elite,band);
 const zb={type,t,g},mat=zBuild(zb,t,{th,tw,bulk:t.bulk,hood:t.hood,hair:hair!=null,atlas,eyeM}),{body,spine,headP,jawP,aL,aR}=zb,mats=[mat],texs=[atlas];
 const sm=(geo,m,p,x,y,z,s)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(s)o.scale.set(s[0],s[1],s[2]);p.add(o);return o};
 if(t.ranged&&!t.pc){const sg=zShared('sacG',()=>new THREE.SphereGeometry(1,12,9));sm(sg,sacM,spine,0,.16,.19,[.22,.2,.16]);
  for(const[a,b,c]of[[-.22,.55,-.08],[.24,.5,-.1],[.05,.4,-.17],[-.1,.25,-.16]]){const r=rand(.05,.08);sm(sg,sacM,spine,a,b,c,[r,r,r])}
  sm(zShared('dropG',()=>new THREE.BoxGeometry(.03,.14,.03)),sacM,jawP,0,-.02,.3)}
 if(elite){const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xff3010,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));gs.position.set(0,.195,.25);gs.scale.set(.55,.3,1);headP.add(gs);
  const cg=zShared('spikeG',()=>new THREE.ConeGeometry(.05,.2,6));for(const a of[aL,aR])for(let i=0;i<2;i++)sm(cg,darkM,a.s,(i-.5)*.08,.1,0)}
 g.scale.setScalar(t.s*sv*(elite?1.1:1));body.scale.x=wv;
 if(t.heal||t.boom||t.boss||t.pc){const gc=t.heal?0x7affc0:t.boom?0xd8f040:t.boss?0xff2a10:0xffa030,gs=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:gc,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:t.boss?.75:.6}));gs.position.set(0,t.boss?1.6:1.3,.2);gs.scale.setScalar(t.boss?1.9:t.boom?1.3:.9);body.add(gs)}
 if(t.boss){const hg=zShared('hornG',()=>new THREE.ConeGeometry(.09,.5,6));for(const sx of[-1,1]){const hn=sm(hg,darkM,headP,sx*.13,.34,.02);hn.rotation.z=-sx*.5}}
 if(t.pc)sm(zShared('gunG',()=>new THREE.BoxGeometry(.08,.1,.46)),darkM,aR.e,0,-.3,.22);
 const k=TOUCH?1.35:1,hit=new THREE.Mesh(new THREE.BoxGeometry(.78*k,2.15,.62*k),hitMat);hit.position.y=1.07;g.add(hit);
 Object.assign(zb,{hit,mats,texs,s:t.s*sv,r:.32*t.s*sv,wn:0,mv:0,aw:0,hp:t.hp*DF.hp*wc.hp*(elite?1.8:1),dmg:t.dmg*DF.dmg*wc.dmg*(elite?1.3:1),elite,coin:Math.max(1,Math.round(t.coin*DF.coin*wc.coin))*(elite?2:1),sc:Math.round(t.sc*DF.sc)*(elite?2:1),canSprint:(type==='walker'&&Math.random()<Math.min(.95,(.25+lvl*.1)*DF.sprint))||(type==='tank'&&wave>=DF.ts),sprint:0,scd:rand(1,4),runB:type==='runner'?1:0,p:new V3(x,0,z),v:new V3(),vy:0,on:true,yaw:0,ph:rand(0,6),ph0:rand(0,6),limp:type==='walker'?rand(.45,1):1,tilt:rand(-.25,.25),
  acd:0,cd:rand(1.5,3),swing:0,rise:1.1,stuck:0,detour:0,dsign:1,gr:rand(1,5),flash:0,strafe:Math.random()<.5?1:-1,spd:t.spd*DF.spd*(1+Math.min(lvl,BALANCE.wave.spdWaves)*BALANCE.wave.spd)*rand(.9,1.1)*(elite?1.12:1),dead:false});
 hit.userData.z=zb;g.position.set(x,-2*t.s,z);scene.add(g);zombies.push(zb);zb.hp0=zb.hp;RL.zInit(zb);burst(new V3(x,.1,z),0x9a6a40,14,4,.8);return zb}
function disposeZ(z){z.g.traverse(o=>{if(o.isSprite)o.material.dispose();if(o.geometry&&o.geometry!==acidGeo&&!o.geometry.isSphereShared)o.geometry.dispose()});z.mats.forEach(m=>m.dispose());z.texs.forEach(t=>t.dispose());if(z.skel){z.skel.dispose();z.skel=null}}
/* walk and attack blend: legs ease to a stand when the zombie stops, arms reach out as it closes in, and the swing lunges the body */
function animZ(z,dt,moved){const rb=z.runB,lean=z.t.lean+rb*.22,sw=Math.sin(z.ph),cw=Math.cos(z.ph),k=Math.min(1,dt*6),
 sp=dt>0?moved/dt:0;z.mv=(z.mv||0)+(Math.min(1,sp/1.2)-(z.mv||0))*k;z.aw=(z.aw||0)+(((z.swing>0||z.nr)?1:0)-(z.aw||0))*Math.min(1,dt*7);const mvw=.18+.82*z.mv,aw=z.aw,amp=(.55+rb*.45)*mvw;
 z.L.hip.rotation.x=-sw*amp;z.R.hip.rotation.x=sw*amp*z.limp;z.L.knee.rotation.x=Math.max(0,sw)*amp*1.5+.08;z.R.knee.rotation.x=Math.max(0,-sw)*amp*1.5*z.limp+.08;
 const sa0=z.swing>0?Math.sin(z.swing/.35*Math.PI):0;z.body.position.y=Math.abs(cw)*.05*mvw;z.spine.rotation.set(lean+Math.abs(cw)*.06*mvw+sa0*.28+aw*.06,Math.sin(z.ph*.5)*.08*mvw+sa0*.18,sw*.07*mvw);
 z.headP.rotation.set(-lean*.65+Math.sin(T*1.3+z.ph0)*.06,Math.sin(T*.7+z.ph0)*.15,z.tilt+Math.sin(z.ph*.5)*.12);
 z.jawP.rotation.x=z.swing>0?.55:.1+Math.max(0,Math.sin(T*4+z.ph0))*.25;
 const sa=sa0*.9,base=-1.45-lean-aw*.3,run=(z.type==='runner'?.35:.15)*mvw;
 const mx=(a,b)=>a+(b-a)*rb;z.aL.s.rotation.set(mx(base+Math.sin(z.ph*.5)*run-sa,-.25+sw*1.1-lean),0,-.08-rb*.1);z.aR.s.rotation.set(mx(base-Math.sin(z.ph*.5)*run-sa,-.25-sw*1.1-lean),0,.08+rb*.1);
 z.aL.e.rotation.x=mx(-.25-aw*.35+Math.sin(z.ph*.5+1)*.12+sa*.5,-1.5);z.aR.e.rotation.x=mx(-.3-aw*.35-Math.sin(z.ph*.5+1)*.12+sa*.5,-1.5)}
function hurtZ(z,dmg,dir,head){if(z.dead||z.ally)return false;if(z.wet&&dmg<1e8)dmg*=1.2;if(!eleSkip&&!allyKill&&dmg<1e8&&ELS.eq==='fire'&&(FIRE.armor||FIRE.asc||Math.random()<.05+eleB('fire',.0025))&&state==='play')ignite(z,Math.max(8,dmg*.3,(FIRE.armor||FIRE.asc)?fireBurn():0),3);if(dmg<1e8&&state==='play')dnum(z,dmg,head);z.hp-=dmg;z.flash=1;if(dmg<1e8&&(head||dir||dmg>(z.hp0||1)*.12))zWound(z,head,dmg>(z.hp0||1)*.3);if(dmg<1e8&&z.hp>0&&(dir||dmg>(z.hp0||1)*.08))RL.flinch(z,dmg,head);if(dir){const kb=z.t.boss?.08:z.type==='tank'?.3:1.4;z.v.x+=dir.x*kb;z.v.z+=dir.z*kb}if(z.hp<=0){if(dir){const f=z.t.boss?0:Math.min(3.5,1+dmg/Math.max(20,z.hp0||100)*4);z.v.x+=dir.x*f;z.v.z+=dir.z*f}killZ(z,head);return true}return false}
function killZ(z,head){z.dead=true;if(z.blob)z.blob.visible=false;zombies.splice(zombies.indexOf(z),1);z.g.remove(z.hit);corpses.push({g:z.g,t:0,z,p:z.p.clone(),v:new V3(z.v.x,0,z.v.z),vy:z.vy||0,w:(z.vy||0)>3?rand(4,9)*(Math.random()<.5?-1:1):0,rx:0,sink:0});
 const c=z.p.clone();c.y+=z.s;burst(c,0x6f9a4a,16,6,.8);burst(c,0x3a2a22,8,5,.9);score+=z.sc+(head?25:0);kills++;dropCoins(c,z.coin+(head?2:0));s3(c,()=>sfx.die(z.s),{ref:7,roll:.8});
 if(Math.random()<(z.type==='tank'?.5:.1)*DF.heal)dropHealth(c);if(Math.random()<(z.type==='tank'?.7:z.elite?.45:.16)*DF.ammo)dropAmmo(c);if(!PEACE()&&Math.random()<.01)dropBH(c);if(z.t.boom)bloatBoom(z);if(z.t.boss)bossDown(z);if(z.b&&z.b.ring)rmRing(z.b);if(PRK.leech&&!allyKill)P.hp=Math.min(P.mhp,P.hp+P.mhp*BALANCE.perks.leech*PRK.leech);rkill(z,head);onKill(z)}
const coinGeo=new THREE.CylinderGeometry(.16,.16,.045,14),coinMat=new THREE.MeshPhongMaterial({color:0xf0b830,specular:0xfff0b0,shininess:70,emissive:0x4a3000});
function dropCoins(pos,amt){amt=Math.max(1,Math.round(amt*(1+BALANCE.perks.luck*(PRK.luck||0))));const n=Math.min(6,Math.max(2,Math.round(amt/5)));let left=amt;for(let i=0;i<n;i++){const v=i===n-1?left:Math.floor(amt/n);left-=v;const m=new THREE.Mesh(coinGeo,coinMat);m.position.copy(pos);scene.add(m);coinFx.push({m,v,vel:new V3(rand(-2.5,2.5),rand(4,7),rand(-2.5,2.5)),t:0,sp:rand(0,6)})}}
function dropHealth(p){const g=new THREE.Group(),w=lam(0xf5efe6),gr=new THREE.MeshBasicMaterial({color:0x45d66b});
 g.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.5,.5),w));g.add(new THREE.Mesh(new THREE.BoxGeometry(.15,.52,.54),gr));g.add(new THREE.Mesh(new THREE.BoxGeometry(.52,.15,.54),gr));
 g.position.set(p.x,.6,p.z);scene.add(g);pickups.push({g,l:20})}
function dropAmmo(p){const g=new THREE.Group(),ol=lam(0x4b5638),br=new THREE.MeshBasicMaterial({color:0xf2c94c});
 g.add(new THREE.Mesh(new THREE.BoxGeometry(.56,.34,.38),ol));const bd=new THREE.Mesh(new THREE.BoxGeometry(.12,.36,.4),br);g.add(bd);
 for(let i=-1;i<=1;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.16,6),br);c.position.set(i*.16,.25,0);g.add(c)}
 g.position.set(p.x+rand(-.6,.6),.6,p.z+rand(-.6,.6));scene.add(g);pickups.push({g,l:25,ammo:1})}
/* where a hit came from: a red arc around the crosshair that points at the attacker and fades in about a second */
const DD={s:[],i:0,add(src){const e=this.s[this.i]||(this.s[this.i]={el:$('dmgDir').children[this.i]});this.i=(this.i+1)%4;e.x=src.x;e.z=src.z;e.t0=T},
 tick(){for(const e of this.s){if(e.t0==null)continue;const a=T-e.t0,dx=e.x-P.pos.x,dz=e.z-P.pos.z;if(a>1.2||a<0||Math.hypot(dx,dz)<.4){e.el.style.opacity=0;e.t0=null;continue}
  const c=Math.cos(P.yaw),sn=Math.sin(P.yaw),lx=dx*c-dz*sn,lf=-dx*sn-dz*c;e.el.style.transform='rotate('+Math.atan2(lx,lf).toFixed(3)+'rad)';e.el.style.opacity=(1-a/1.2).toFixed(2)}}};
/* touch aim assist: looking slows down (up to 60% at 100%) while the crosshair is over or next to a zombie */
const AA={k:1,f:new V3(),v:new V3(),tick(){this.k=1;const s=ST.aa==null?50:ST.aa;if(!TOUCH||s<=0||!zombies.length)return;camera.getWorldDirection(this.f);const e=camera.position;let near=0;
 for(const z of zombies){if(z.dead||z.ally||z.rise>0)continue;const v=this.v.set(z.p.x-e.x,z.p.y+z.s-e.y,z.p.z-e.z),d=v.length();if(d>60||d<.5)continue;
  const ang=Math.acos(Math.min(1,v.dot(this.f)/d)),r=Math.atan((z.r||.5)*1.6*(z.s||1)/d)+.02;if(ang<r*2)near=Math.max(near,1-ang/(r*2))}
 this.k=1-s/100*.6*near}};
function damage(d,src){if(state!=='play')return;if(orbT>0||invT>0)return;if(pCls==='assassin'&&clT>0&&Math.random()<.8){dodgeFx();return}hitW=true;if(src)DD.add(src);DIR.hurt(d*dmgM());if(FIRE.armor||FIRE.asc)fireRetaliate();if(TR.on&&TR.god){hurtV=Math.min(1,hurtV+.12);return}d*=dmgM();P.hp=Math.max(0,P.hp-d);hurtV=Math.min(1,hurtV+d/25+.25);sfx.hurt();if(P.hp<=0){if(BRW.rev>0){BRW.rev--;brewRevive();return}if(PRK.wind&&!windUsed){windUsed=true;RUN.wind=true;P.hp=P.mhp*.5;invT=2.5;msg('SECOND WIND','Revived with half health',2.2);sfx.rare();return}if(ZN.on&&mapId==='metro'){znKO();return}gameOver()}}
function explode(pos,dmg,R,o={}){if(PEACE())npcScare(pos.x,pos.z,R*2+14);glow(pos,R*4,.5,0xff9040);burst(pos,0xff7a2f,TOUCH?18:30,10,.8);burst(pos,0xffe08a,12,14,.4);debris(pos,mapId==='city'?0x4a4240:0x6a4a3a,TOUCH?6:12,9);puffs(pos,R);scorch(pos,R);s3(pos,()=>sfx.boom(pos),{roll:0,dur:3.2});
 const pc=_ex.set(P.pos.x,P.pos.y+.9,P.pos.z),pd=pc.distanceTo(pos);shake=Math.max(shake,Math.min(1,1.1*(1-pd/30)));let any=false;
 for(const z of zombies.slice()){if(z.rise>0)continue;_ex2.set(z.p.x,z.p.y+z.s,z.p.z);const d=_ex2.distanceTo(pos);if(d>=R+z.r)continue;any=true;const k=1-d/(R+z.r),tank=z.type==='tank';_ex2.sub(pos).normalize();
  z.v.x+=_ex2.x*(tank?3:12)*k;z.v.z+=_ex2.z*(tank?3:12)*k;if(!tank){z.vy=Math.max(z.vy,3+6*k);z.on=false}hurtZ(z,dmg*(1-.6*d/R),null,false)}
 if(PEACE()&&!ZN.on)for(const n of npcs.slice()){if(n.stay||n.dead)continue;const d=Math.hypot(n.x-pos.x,n.y+.9-pos.y,n.z-pos.z);if(d<R+.4)npcDamage(n,dmg*(1-.6*Math.min(1,d/R)),pos,false)}
 for(const c of corpses){if(c.sink>0)continue;const d=Math.hypot(c.p.x-pos.x,c.p.y+.5-pos.y,c.p.z-pos.z);if(d>R*1.3)continue;const k=1-d/(R*1.3),dx=(c.p.x-pos.x)/(d||1),dz=(c.p.z-pos.z)/(d||1);
  c.v.x+=dx*10*k;c.v.z+=dz*10*k;c.vy=Math.max(c.vy,4+6*k);c.w=rand(5,11)*k*(Math.random()<.5?-1:1);c.t=0}
 for(const pr of props){const d=pr.p.distanceTo(pos);if(d>R*1.7)continue;const k=1-d/(R*1.7);_ex2.subVectors(pr.p,pos).normalize();_ex2.y=Math.max(_ex2.y,.25)+.35;_ex2.normalize();
  pImpulse(pr,null,_ex2.multiplyScalar(Math.sqrt(pr.m)*(4+18*k)));pr.w.set(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(14*k);if(pr.ex&&!pr.fuse){pr.hp-=dmg*k;if(pr.hp<=0)pr.fuse=rand(.12,.3)}}
 if(pd<R*1.5){const k=1-pd/(R*1.5);_ex2.subVectors(pc,pos).normalize();P.vel.x+=_ex2.x*14*k;P.vel.z+=_ex2.z*14*k;P.vy+=Math.max(.25,_ex2.y)*12*k;if(P.vy>.5)P.onGround=false;if(o.hurt)damage(Math.round(o.hurt*k),pos)}
 if(any){hitT=.18;$('hit').className=''}}

function msg(t,s='',dur=2.2){const m=$('msg');m.innerHTML='';const b=document.createElement('b');b.textContent=t;m.appendChild(b);if(s){const sm=document.createElement('small');sm.textContent=s;m.appendChild(sm)}m.classList.remove('show');void m.offsetWidth;m.classList.add('show');clearTimeout(msg.t);msg.t=setTimeout(()=>m.innerHTML='',dur*1000)}
function startWave(){wave++;hitW=false;if(typeof cloneGrow==='function')cloneGrow();if(MD()==='horde')hordeT=26;const wl=rollWeather();if(MD()==='horde'&&wave>1)hordeStage();if(wave>1){addAmmo(.15*DF.ammo);if(inv.every(id=>!(ammoOf[id]>0||resOf[id]>0))){ammoOf.pistol=12;resOf.pistol=12}}const lv=wave-1,n=Math.max(3,Math.round(Math.min(BALANCE.wave.cntMax,BALANCE.wave.cntBase+wave*BALANCE.wave.cntPer)*DF.cnt*(WX.type==='night'?1.25:1)*(MD()==='horde'?.85:1))),l=[],pr=Math.min(.45,.2+lv*.05);for(let i=0;i<n;i++){const r=Math.random();let ty=wave>=3&&r<.18?'spitter':r<.18+pr?'runner':'walker';if(wave>=4&&Math.random()<Math.min(.34,.06+(wave-4)*.035)){const av=['leaper','bloater'];if(wave>=5)av.push('gunner');if(wave>=6)av.push('medic');ty=pick(av)}l.push(ty)}const wcs=BALANCE.curve(DF,wave),tk=wcs.tanks;for(let i=0;i<tk;i++)l.push('tank');
 const bw=bossWave();if(MD()==='elem')l.length=0;else if(bw)l.length=Math.ceil(l.length*(MD()==='bossrush'?.3:.5));
 const nl=l.sort(()=>Math.random()-.5);toSpawn=MD()==='horde'?toSpawn.concat(nl):nl;spawnT=.3;if(bw)spawnBoss();msg((MD()==='horde'?'Stage ':'Wave ')+wave+(bw?' · BOSS':'')+(wl?' · '+wl:''),lv?`${l.length} zombies · health +${Math.round((BALANCE.curve(DF,wave).hp-1)*100)}% · damage +${Math.round((BALANCE.curve(DF,wave).dmg-1)*100)}%${wave>=DF.elite?' · elite zombies':''} · +ammo`:`${l.length} zombies rise`,3);if(MD()==='elem')msg(EBD[EB].n,'Defeat it to claim the '+ELE[EB].n+' element',3.2);sfx.wave();drLevelUp()}
function reload(){const d=W[cur];if(!ARM()||d.melee||DRK.t>0)return;if(reloading>0||ammoOf[cur]>=d.mag||state!=='play')return;if((resOf[cur]||0)<=0){if(ammoOf[cur]<=0)outOfAmmo();return}if(RLC[cur]&&RLC[cur].s==='shell'){rlKs=Math.pow(1-BALANCE.perks.hands,PRK.hands||0);rlN=Math.min(d.mag-ammoOf[cur],resOf[cur]);rlAdd=0;rlPump=ammoOf[cur]<=0;rlPS=false;RL.ch=false;reloading=rlDur=(.3+rlN*.34+(rlPump?.42:.18))*rlKs;return}
 const cb=RL.chb(cur);RL.ch=cb&&ammoOf[cur]>0;reloading=d.rt*Math.pow(1-BALANCE.perks.hands,PRK.hands||0)*(cb&&ammoOf[cur]<=0?1.2:1);rlDur=reloading;sfx.reload(reloading)}
function outOfAmmo(){sfx.empty();if(T-noAmmoT<1.2)return;noAmmoT=T;const o=inv.find(id=>id!==cur&&(ammoOf[id]>0||resOf[id]>0));
 if(o){msg('Out of ammo',`Switching to ${W[o].n}`,1.4);equip(o)}else msg('All ammo gone!','Grab ammo boxes dropped by zombies',2.2)}
function addAmmo(frac,ids){let any=false;for(const id of ids||inv){const m=W[id].mx,add=Math.min(m-(resOf[id]||0),Math.ceil(m*frac));if(add>0){resOf[id]=(resOf[id]||0)+add;any=true}}return any}

/* the damage multiplier of weapon id: duplicates, upgrades, rage and attack bonus (capped by BALANCE atkCap), then the Arcane Forge level on top of the cap; shared by fire() and the Eye of the Storm */
const wMult=id=>dupM(lv[id])*(rageT>0?1.5:1)*atkM()*upDmg(id)*fgM(id);
function fire(){const d=W[cur];if(!ARM()||CAR.on||orbT>0||DRK.t>0)return;if(d.melee){if(fireCD>0||swapT>0||swT>0||ultT>0)return;meleeSwing(d,wMult(cur));return}if(reloading>0&&G&&G.rl&&G.rl.s==='shell'&&ammoOf[cur]>0&&rlDur-reloading>.15)reloading=0;if(reloading>0||fireCD>0||swapT>0)return;if(ammoOf[cur]<=0){fireCD=.25;if((resOf[cur]||0)>0)reload();else outOfAmmo();return}
 if(!(TR.on&&TR.ammo)&&ARM()&&!(STE.t>0&&cur==='storm'))ammoOf[cur]--;if(PEACE())npcScare(P.pos.x,P.pos.z,ATT[cur]&&ATT[cur].sil?5:11);const thr=cur==='revolver'&&(ammoOf[cur]===0||!!FG.lv.revolver);fireCD=d.rate*(rageT>0?.7:1)*rateM();const mult=wMult(cur),mv=Math.hypot(P.vel.x,P.vel.z)>1;
 const sp=attSp(cur)*(d.spr*(1+heat*2.2)+(mv?.01:0)+(P.onGround?0:.03))*(1-adsB*.7)+(d.scope===1&&adsB<.6?.035:0);heat=Math.min(1,heat+.3);
 const mz=muzzleWorld(new V3());let hitAny=false,killAny=false;
 for(let p=0;p<(d.pel||1);p++){ray.setFromCamera({x:rand(-sp,sp),y:rand(-sp,sp)*camera.aspect},camera);const dir=ray.ray.direction.clone();
  if(d.zap){stormFire(d,mult,dir);break}
  if(d.boom){const m=new THREE.Group(),body=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.42,8),lam(0x4a5a3a)),tip=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,8),new THREE.MeshBasicMaterial({color:0xff4a2a}));tip.position.y=.29;m.add(body,tip);
   const sp2=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffa040,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp2.position.y=-.3;sp2.scale.setScalar(.8);m.add(sp2);
   m.position.copy(mz);m.quaternion.setFromUnitVectors(new V3(0,1,0),dir);scene.add(m);rockets.push({m,v:dir.multiplyScalar(42),l:3,dmg:d.dmg*mult,R:d.boom});break}
  if(shots.length>180)shots.shift();
  shots.push({p:camera.position.clone(),v:dir.multiplyScalar(d.bs||300),o:mz.clone().sub(camera.position),t:0,d:0,dmg:d.dmg*mult*(thr?2:1),pierce:(d.pierce||1)+(PRK.pierce||0)+(thr?2:0),hs:new Set(),pel:!!d.pel,hm:d.hs||2,ric:0,burn:d.burn?d.burn*mult:0,g:d.bg!=null?d.bg:9.8,c:new THREE.Color(thr?0x9fe8ff:d.tr||0xffe0a0),fo:RL.fo(cur,d)})}
 if(d.wyrm&&++STM.n%(STE.t>0&&cur==='storm'?3:d.wyrm)===0)launchWyrm(mult);if(d.breath&&++breathN%d.breath===0){const fd=new V3();camera.getWorldDirection(fd);dragonBreath(mz.clone(),fd,mult)}
 if(d.snd==='g')setTimeout(()=>state==='play'&&ejectShell('g'),380);else if(d.snd==='n')setTimeout(()=>state==='play'&&ejectShell('n'),550);else if(d.snd!=='l'&&d.snd!=='r'&&d.snd!=='k'&&d.snd!=='z'&&(d.snd!=='m'||ammoOf[cur]%2))ejectShell('b');
 if(ATT[cur]&&ATT[cur].sil)sfx.gun.sil();else sfx.gun[d.snd]();if(thr){sfx.gun.kT();shake=Math.max(shake,.25)}if(G.cyl)G.cylT+=Math.PI/3;kick=1;RC.vz+=d.kick*62*(1-adsB*.5);RC.vx+=d.kick*95*(1-adsB*.4);RC.vy+=rand(-1,1)*d.kick*30;flashT0=ATT[cur]&&ATT[cur].sil?0:.05;G.flash.rotation.z=rand(0,6);
 const rk=d.kick*rand(.8,1.2)*(1-adsB*.35);P.pitch=Math.min(1.45,P.pitch+rk);P.rec+=rk;P.yaw-=(rand(-.3,.3)+(d.rx||0))*d.kick;RL.kick(d);if(ammoOf[cur]===0){const rw=cur;setTimeout(()=>{if(cur===rw)reload()},180)}}

const RC={z:0,vz:0,x:0,vx:0,y:0,vy:0};
function rcTick(dt){dt=Math.min(dt,.033);for(const[k,v,m]of[['z','vz',.2],['x','vx',.38],['y','vy',.12]]){RC[v]+=(-190*RC[k]-19*RC[v])*dt;RC[k]=clamp(RC[k]+RC[v]*dt,-m,m)}}
