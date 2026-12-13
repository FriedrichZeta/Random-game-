/* ---------- update ---------- */
function update(dt){
 const d=W[cur];let mx=0,mz=0;if(keys[KB.fwd]||keys.ArrowUp)mz++;if(keys[KB.back]||keys.ArrowDown)mz--;if(keys[KB.right]||keys.ArrowRight)mx++;if(keys[KB.left]||keys.ArrowLeft)mx--;
 mx+=joy.x;mz-=joy.y;const len=Math.hypot(mx,mz);if(len>1){mx/=len;mz/=len}if(CAR.on){CAR.ix=mx;CAR.iz=mz;mx=mz=0}mvX=mx;mvZ=mz;
 const firing=mouseDown||touchFire,ads=(adsHeld||adsTog)&&reloading<=0&&swapT<=0&&!d.melee&&ARM()&&!CAR.on;motorTick(firing&&d.snd==='m'&&ammoOf[cur]>0&&reloading<=0);
 if(sprintTog){if(mz<.3){sprintIdle+=dt;if(sprintIdle>.45)sprintTog=false}else sprintIdle=0}
 const sprint=(keys[KB.sprint]||keys.ShiftRight||sprintTog||(joy.id!==null&&Math.hypot(joy.x,joy.y)>.95))&&mz>.3&&!firing&&!ads&&slideT<=0&&!RL.ob;
 const spd=(sprint?10.5:6.5)*(rageT>0?1.15:1)*(mSpd.t>0?mSpd.k:1)*spdM()*(ads?(d.scope===1?.4:.55):1)*(firing&&d.slow?d.slow:1),sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
 const vx=(mx*cy-mz*sy)*spd,vz=(-mx*sy-mz*cy)*spd,acc=Math.min(1,dt*(P.onGround?12:3));
 slideCD=Math.max(0,slideCD-dt);const hs=Math.hypot(P.vel.x,P.vel.z);
 if(slideQ){slideQ=false;if(P.onGround&&slideT<=0&&slideCD<=0&&hs>4){slideDx=P.vel.x/hs;slideDz=P.vel.z/hs;slideV0=Math.max(12,hs*1.25);slideT=SLIDE_T;sfx.slide();sprintTog=false}}
 if(slideT>0){slideT-=dt;if(!P.onGround||slideT<=0){slideT=0;slideCD=.5}else{const k=slideT/SLIDE_T,v=3+(slideV0-3)*k*k;P.vel.x=slideDx*v;P.vel.z=slideDz*v;
   slideDust-=dt;if(slideDust<=0){slideDust=TOUCH?.12:.05;burst(new V3(P.pos.x-slideDx*.4,P.pos.y+.1,P.pos.z-slideDz*.4),0xc8b090,2,2.5,.5)}}}
 else if(P.onGround){P.vel.x+=(vx-P.vel.x)*acc;P.vel.z+=(vz-P.vel.z)*acc}
 else{const dr=Math.max(0,1-dt*.25);P.vel.x*=dr;P.vel.z*=dr;const il=Math.hypot(mx,mz);if(il>.05&&spd>0){const ux=vx/(spd*il),uz=vz/(spd*il),add=spd*Math.min(1,il)-(P.vel.x*ux+P.vel.z*uz);if(add>0){const a_=Math.min(add,spd*2.5*dt);P.vel.x+=ux*a_;P.vel.z+=uz*a_}}}
 if(CAR.on){P.vel.set(0,0,0);jumpQ=false}P.pos.x+=P.vel.x*dt;P.pos.z+=P.vel.z*dt;collide(P.pos,.4,P.pos.y,.45);
 const gh=Math.max(groundAt(P.pos.x,P.pos.z,.4,P.pos.y),propTop(P.pos.x,P.pos.z,.4,P.pos.y));if((jumpQ||keys[KB.jump])&&P.onGround){P.vy=7.4;P.onGround=false}jumpQ=false;
 P.vy-=22*dt;P.pos.y+=P.vy*dt;if(P.pos.y<=gh){if(!P.onGround&&P.vy<-3)land(-P.vy);P.pos.y=gh;P.vy=0;P.onGround=true}else P.onGround=false;
 if(CAR.on)carStep(dt);const moving=Math.hypot(P.vel.x,P.vel.z)>.8&&P.onGround;bobT+=dt*(moving&&slideT<=0?(sprint?13:9):0);shake=Math.max(0,shake-dt*1.5);
 eyeH+=((slideT>0?.8:EYE)-eyeH)*Math.min(1,dt*14);slideB+=((slideT>0?1:0)-slideB)*Math.min(1,dt*10);
 adsB+=((ads?1:0)-adsB)*Math.min(1,dt*(d.adsS||(d.scope?8:12)));spB+=((sprint?1:0)-spB)*Math.min(1,dt*9);
 {const zf=d.scope?(d.scope===2?SZA:SZ)[Math.min(zlIdx,1)]:(d.zoom||1.4),fa=ST.fov+spB*7+slideB*4,fv=2*Math.atan(Math.tan(fa*Math.PI/360)/(1+(zf-1)*adsB))*180/Math.PI;
  if(Math.abs(fv-camera.fov)>.02){camera.fov=fv;camera.updateProjectionMatrix()}senK=fv/ST.fov}
 {const lat=P.vel.x*cy-P.vel.z*sy;leanR+=((P.onGround?-lat*.0045:0)-leanR)*Math.min(1,dt*8);landD+=(0-landD)*Math.min(1,dt*7);
  const dYw=P.yaw-lastYaw,dPt=P.pitch-lastPitch,ik=1/Math.max(dt,.008);lastYaw=P.yaw;lastPitch=P.pitch;{const dk=Math.exp(-dt*6);slX=slX*dk-dYw;slY=slY*dk+dPt}
  swX+=(clamp(dYw*ik*.006,-.045,.045)-swX)*Math.min(1,dt*9);swY+=(clamp(-dPt*ik*.006,-.035,.035)-swY)*Math.min(1,dt*9)}
 camera.position.set(P.pos.x,P.pos.y+eyeH-landD+(moving&&slideT<=0?Math.sin(bobT*2)*(.035+spB*.02)*(1-adsB):0),P.pos.z);RL.tick(dt,d,ads,sprint,moving);{const sk=shake*.03*(ST.shk==null?1:ST.shk/100);camera.rotation.set(P.pitch+rand(-1,1)*sk+swCX+RL.ax,P.yaw+rand(-1,1)*sk+RL.ay,slideB*.07+leanR+swCZ+RL.roll)}if(orbT>0)orbCam();if(CAR.on)carCam(dt);
 {const r=Math.min(P.rec,dt*(firing?.05:.9));P.pitch-=r;P.rec-=r}
 updSkills(dt);fireCD-=dt;swapT=Math.max(0,swapT-dt);heat=Math.max(0,heat-dt*1.6);if(firing)fire();updShots(dt);stmTick(dt);updPhysics(dt);
 if(reloading>0){reloading-=dt;if(G&&G.rl&&G.rl.s==='shell'){const el=rlDur-Math.max(0,reloading),tE=(.3+rlN*.34)*rlKs,dn=Math.min(rlN,Math.max(0,Math.floor((el-.3*rlKs)/(.34*rlKs)+.5)));
  while(rlAdd<dn&&(resOf[cur]||0)>0&&ammoOf[cur]<d.mag){ammoOf[cur]++;resOf[cur]--;rlAdd++;nz(.03,1600,1.2,.2,'bandpass');tone(340,260,.03,.11,'square',.01)}
  if(rlPump&&!rlPS&&el>tE+.08*rlKs){rlPS=true;nz(.03,2200,1.4,.2,'bandpass');tone(520,380,.03,.1,'square');nz(.04,1400,1.2,.2,'bandpass',.14);tone(300,220,.04,.11,'square',.14)}}
  if(reloading<=0){reloading=0;const tk=Math.min(d.mag+(RL.ch?1:0)-ammoOf[cur],resOf[cur]||0);ammoOf[cur]+=tk;resOf[cur]-=tk}}
 kick=Math.max(0,kick-dt*10);rcTick(dt);drkTick(dt);if(ultT>0){ultT=Math.max(0,ultT-dt);if(!ultHit&&1-ultT/RIFT_D>=.5){ultHit=true;riftStrike()}}if(swT>0){swT=Math.max(0,swT-dt);if(!swHit&&1-swT/swDur>=swHitP){swHit=true;meleeHit(W[cur])}}rlAnim(dt);const rl=reloading>0&&!G.rl?Math.sin((1-reloading/d.rt)*Math.PI):0,bm=moving&&slideT<=0?1:0,o=d.off||[0,0,0],ao=d.ads||[0,-.012,.03],a=adsB,sp_=spB,sl=slideB,bw=(1-a)*(1+sp_*1.2);
 const sw=1-a*.8;G.g.position.set(GP.x+o[0]+swX*sw+(-GP.x-o[0]+ao[0])*a-.1*sp_+Math.sin(bobT)*.012*bm*bw+sl*.03,GP.y+o[1]+swY*sw-landD*.25+ao[1]*a-.07*sp_-.05*sl-Math.abs(Math.cos(bobT))*.012*bm*bw-rl*.12+RA.y-swapT-DRK.low,GP.z+o[2]+ao[2]*a+kick*.06*(1-a*.5)+RC.z+RA.z);G.g.position.x+=RA.x;
 G.g.rotation.set(RC.x+kick*.08*(1-a*.4)-rl*.9+RA.rx-.4*sp_-.1*sl-swY*sw,RC.y+RA.ry+.65*sp_+.15*sl+swX*1.4*sw,rl*.3+RA.rz-.12*sp_+.3*sl+swX*.8*sw);G.g.visible=!(d.scope&&a>.55)&&orbT<=0&&DRK.low<.3&&ARM()&&!CAR.on;if(d.melee)swordPose(dt);else{ribR.visible=ribL.visible=false}
 if(G.cyl)G.cyl.rotation.z+=(G.cylT-G.cyl.rotation.z)*Math.min(1,dt*28);
 if(G.spin){spinV=firing?Math.min(spinV+dt*60,40):Math.max(0,spinV-dt*25);G.spin.rotation.z+=spinV*dt}
 for(const q of G.pulse)q.m.color.copy(q.c).multiplyScalar(.65+.35*Math.sin(T*7));flashT0-=dt;G.flash.visible=flashT0>0;gunFlashL.intensity=camFlash.intensity=flashT0>0?2.5:0;
 const eyeP=camera.position,dtZ=dt;
 for(const z of zombies){zLod(z,eyeP);
  z.lod=(z.lod||0)+dtZ;if(!(z.rise>0)&&!z.t.boss&&!DR.g&&!allies.length&&(LOD.f+(z.lid||(z.lid=1+(Math.random()*7|0))))%LOD.k&&Math.abs(P.pos.x-z.p.x)+Math.abs(P.pos.z-z.p.z)>LOD.zfar)continue;const dt=Math.min(z.lod,.2);z.lod=0;
  let ax=P.pos.x,az=P.pos.z,toD=false;if(DR.g&&!DR.dead&&!z.t.ranged&&!(z.rise>0)){const dd=Math.hypot(DR.p.x-z.p.x,DR.p.z-z.p.z);if(dd<6||dd<Math.hypot(P.pos.x-z.p.x,P.pos.z-z.p.z)*.8){ax=DR.p.x;az=DR.p.z;toD=true}}
  let zA=null;if(!toD&&!inVoid&&allies.length&&!z.t.ranged&&!(z.rise>0)){let bd=1e9;for(const a of allies){if(a.rise>0||a.hid)continue;const dd=Math.hypot(a.p.x-z.p.x,a.p.z-z.p.z);if(dd<bd){bd=dd;zA=a}}if(zA&&!(bd<6||bd<Math.hypot(P.pos.x-z.p.x,P.pos.z-z.p.z)*.8))zA=null;if(zA){ax=zA.p.x;az=zA.p.z}}
  const dx=ax-z.p.x,dz=az-z.p.z,dist=Math.hypot(dx,dz)||.001,tx=dx/dist,tz=dz/dist;
  z.flash=Math.max(0,z.flash-dt*6);if(z.flash>0||z.wasF){const f=z.flash;for(const m of z.mats)m.emissive.setRGB(f*.8,f*.5,f*.3);z.wasF=f>0}
  if(z.rise>0){z.rise-=dt;z.p.y=-2*z.s*Math.max(0,z.rise/1.1);z.g.position.copy(z.p);z.yaw=Math.atan2(dx,dz);z.g.rotation.y=z.yaw;animZ(z,dt,0);z.aL.s.rotation.x=z.aR.s.rotation.x=-2.9-z.t.lean+Math.min(1,1-z.rise/1.1)*1.45;continue}
  let wx=tx,wz=tz;if(!toD&&!zA&&dist>4.5&&!(z.t.kite&&dist<17)){if(AI.classic){if(flowDir(z.p,tx,tz)){wx=fdir.x;wz=fdir.z}}else{z.ft=(z.ft||0)-dt;if(z.ft<=0){z.ft=.12;z.fx=tx;z.fz=tz;if(!(dist<48&&gLine(z.p.x,z.p.z,ax,az))&&flowLook(z.p,tx,tz)){z.fx=fdir.x;z.fz=fdir.z}}wx=z.fx;wz=z.fz}}
  if(z.canSprint){z.scd-=dt;if(z.sprint>0)z.sprint-=dt;else if(z.scd<=0&&dist<17&&dist>3){z.sprint=rand(2,3.5);z.scd=rand(5,9);s3(z.p,()=>sfx.scream(clamp(1-dist/30,.1,1),z.s),{roll:0,dy:1.4})}}
  z.runB+=((z.type==='runner'||z.sprint>0?1:0)-z.runB)*Math.min(1,dt*5);if(z.t.kite){const sx=-tz*z.strafe,sz=tx*z.strafe;if(dist<9){wx=-tx+sx;wz=-tz+sz}else if(dist<17){wx=sx;wz=sz}}
  z.hold=false;if(!toD&&!zA&&!AI.classic&&(z.t.heal||z.t.boom||z.type==='gunner')){const w=zRole(z,dt,dist,tx,tz);if(w){wx=w.x;wz=w.z}}
  if(z.detour>0){z.detour-=dt;const c=z.dsign;[wx,wz]=[-wz*c,wx*c]}else if(!toD&&!zA){const w=RL.wv(z,dist);wx+=-tz*w;wz+=tx*w}
  for(const q of zombies){if(q===z)continue;const ex=z.p.x-q.p.x,ez=z.p.z-q.p.z,e=Math.hypot(ex,ez),rr=z.r+q.r+.25;if(e<rr&&e>0){wx+=ex/e*(rr-e)*2;wz+=ez/e*(rr-e)*2}}
  if(TRO.nv){_zw.x=wx;_zw.z=wz;zCars(z,_zw);wx=_zw.x;wz=_zw.z}
  const wl=Math.hypot(wx,wz)||1,close=!z.t.ranged&&dist<z.r+(toD?DR.r+.35:zA?zA.r+.35:.55),sp=close?0:z.spd*(WIND.ult?.2:1)*(z.qs>0?.25:1)*(z.wet?.8:1)*(z.sprint>0?(z.type==='tank'?2.2:1.9):1)*(z.swing>0?.4:1)*(z.lw>0?.05:1)*(z.hold||z.stn>0?0:1)*RL.zSpd(z),ka=z.kb>0?Math.min(1,dt*.7):z.leaping>0&&!z.on?0:Math.min(1,dt*(z.on?5:1));
  z.v.x+=(wx/wl*sp-z.v.x)*ka;z.v.z+=(wz/wl*sp-z.v.z)*ka;const ox=z.p.x,oz=z.p.z;z.p.x+=z.v.x*dt;z.p.z+=z.v.z*dt;collide(z.p,z.r,z.p.y,.45);if(TRO.nv)zCars(z,null);
  const zg=groundAt(z.p.x,z.p.z,z.r,z.p.y);z.vy-=22*dt;z.p.y+=z.vy*dt;if(z.p.y<=zg){z.p.y=zg;z.vy=0;z.on=true}else z.on=false;
  const moved=Math.hypot(z.p.x-ox,z.p.z-oz);
  if(sp>0&&!(z.lw>0)&&moved<sp*dt*.3){z.stuck+=dt;if(z.stuck>.45){z.stuck=0;z.ft=0;if(dist>6)AI.st.stuck++;if(z.on&&z.type!=='tank'&&Math.random()<.6)z.vy=8.6;else{z.detour=rand(.8,1.4);z.dsign=Math.random()<.5?1:-1;if(!AI.classic){const l=gi(z.p.x-tz*1.5,z.p.z+tx*1.5),r=gi(z.p.x+tz*1.5,z.p.z-tx*1.5),lf=l>=0&&!grid[l],rf=r>=0&&!grid[r];if(lf!==rf)z.dsign=lf?1:-1}}}}else z.stuck=Math.max(0,z.stuck-dt);
  let dy=Math.atan2(dx,dz)-z.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));z.yaw+=dy*Math.min(1,dt*6);z.g.position.copy(z.p);z.g.rotation.y=z.yaw;
  z.ph+=moved*2.6/z.s;
  z.swing=Math.max(0,z.swing-dt);if(z.kb>0)z.kb-=dt;if(z.qs>0)z.qs-=dt;if(dist<10||onScreen(z.p.x,z.p.y+z.s,z.p.z,1.6*z.s)){z.nr=dist<z.r+2.2;animZ(z,dt*(WIND.ult?.25:1),moved);RL.zPose(z,dt)}
  const wzk=WIND.ult?.2:1;z.acd-=dt*wzk;z.cd-=dt*wzk;z.gr-=dt;if(z.gr<0){z.gr=rand(4,9);{const gd=Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z);if(gd<40)s3(z.p,()=>sfx.groan(gd<22?1-gd/26:.16*(40-gd)/18+.02,z.s),{roll:0,dy:1.4,dur:1.2})}}
  if(toD){if(dist<z.r+DR.r+.7&&z.acd<=0){z.acd=1.1;z.swing=.35;z.sprint=0;hurtDragon(z.dmg)}}
  else if(zA){if(dist<z.r+zA.r+.7&&z.acd<=0){z.acd=1.1;z.swing=.35;z.sprint=0;hurtAlly(zA,z.dmg)}}
  else if(!z.t.ranged&&dist<z.r+.85&&Math.abs(z.p.y-P.pos.y)<1.4&&z.acd<=0){z.acd=1.1;z.swing=.35;damage(z.dmg,z.p);z.sprint=0;P.vel.x+=tx*(z.type==='tank'?11:5);P.vel.z+=tz*(z.type==='tank'?11:5)}
  if(z.t.ranged&&z.cd<=0&&dist<28){z.head.getWorldPosition(tv);if(los(tv,eyeP)){fireOrb(tv,z.dmg,z.t.pc||0x7aff3a,z.t.pspd||13,.6);s3(tv,()=>sfx.orb(clamp(1-dist/35,0,1)),{roll:0,dur:.5});z.swing=.35;if(z.t.burst&&(z.bl=(z.bl==null?z.t.burst:z.bl)-1)>0)z.cd=.14;else{z.bl=null;z.pk=0;z.cd=(z.t.cdr?rand(z.t.cdr[0],z.t.cdr[1]):rand(2,3.2))/Math.min(1.6,1+wave*.05)}}else{z.cd=.4;if(z.cv&&z.hold&&!(z.pk>0)){z.pk=1.1;z.strafe=-z.strafe;const c=gi(z.p.x-tz*z.strafe*1.5,z.p.z+tx*z.strafe*1.5);if(c<0||grid[c])z.strafe=-z.strafe}}}
  if(z.t.leap||z.t.boom||z.t.heal||z.t.boss)zSpecial(z,dt,dist,tx,tz);
  if(!toD&&!zA&&dist<z.r+.4&&Math.abs(z.p.y-P.pos.y)<1.5){const pu=z.r+.4-dist;P.pos.x+=tx*pu;P.pos.z+=tz*pu}}
 for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];o.position.addScaledVector(o.userData.v,dt);o.userData.l-=dt;
  if(o.position.distanceTo(eyeP)<(o.userData.r||.6)){damage(o.userData.d||10,{x:o.position.x-o.userData.v.x,z:o.position.z-o.userData.v.z});burst(o.position,o.userData.c||0x8cff4a,6,3,.4);scene.remove(o);orbs.splice(i,1);continue}
  if(o.userData.l<0||o.position.y<0||solidAt(o.position)){burst(o.position,o.userData.c||0x8cff4a,5,3,.4);scene.remove(o);orbs.splice(i,1)}}
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.m.position.addScaledVector(r.v,dt);r.l-=dt;if(r.fb)fbTick(r,dt);else if(r.fire){burst(r.m.position,Math.random()<.5?0xff6a1a:0xffc040,TOUCH?1:2,1.5,.35);r.fa.scale.setScalar((r.fs||1)*(1.1+Math.random()*.5))}else{const q=r.m.position;r.st=(r.st||0)-dt;while(r.st<=0){r.st+=TOUCH?.05:.022;fx(q.x+rand(-.1,.1),q.y+rand(-.1,.1),q.z+rand(-.1,.1),-r.v.x*.03+rand(-.4,.4),rand(.3,1),-r.v.z*.03+rand(-.4,.4),rand(1,1.6),rand(.25,.4),rand(1.2,1.9),2);if(Math.random()<.6)fx(q.x,q.y,q.z,-r.v.x*.05+rand(-1,1),rand(-.5,.5),-r.v.z*.05+rand(-1,1),rand(.1,.18),rand(.35,.55),.1,0)}}
  const p=r.m.position;let hit=r.l<0||p.y<.1||solidAt(p)||!!propAt(p,.1);if(!hit)for(const z of zombies){tv.set(z.p.x,z.p.y+z.s,z.p.z);if(tv.distanceTo(p)<.75*z.s+.2){hit=true;break}}
  if(hit){explode(p.clone(),r.dmg,r.R);if(r.cl)fgCluster(p.clone(),r.dmg);if(r.fire){if(r.fb)fbImpact(p.clone(),r);igniteArea(p,r.R+1,r.burn);glow(p,16,.5,0xff5a1a);r.m.traverse(o=>{if(o.material)o.material.dispose()})}scene.remove(r.m);rockets.splice(i,1)}}
 for(let i=coinFx.length-1;i>=0;i--){const c=coinFx[i];c.t+=dt;c.m.rotation.set(Math.PI/2,0,c.sp+T*8);
  if(c.t<.55){c.vel.y-=18*dt;c.m.position.addScaledVector(c.vel,dt);if(c.m.position.y<.2){c.m.position.y=.2;c.vel.y*=-.4}}
  else{tv.set(eyeP.x,eyeP.y-.5,eyeP.z).sub(c.m.position);const dd=tv.length();if(dd<.6){coins+=c.v;coinTotal+=c.v;sfx.coin();const b=$('sCoin');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');scene.remove(c.m);coinFx.splice(i,1);continue}
   c.m.position.addScaledVector(tv.normalize(),Math.min(dd,(6+(c.t-.55)*40)*dt))}}
 for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];k.g.rotation.y+=dt*2;k.g.position.y=.6+Math.sin(T*3)*.12;k.l-=dt;
  if(k.l<0){scene.remove(k.g);pickups.splice(i,1);continue}
  if(Math.hypot(k.g.position.x-P.pos.x,k.g.position.z-P.pos.z)<1.3&&P.pos.y<1.5){
   if(k.bh){if(bhCharges<3){bhCharges++;sfx.rare();msg('BLACK HOLE acquired!',(TOUCH?'Tap the purple icon':'Press B')+' to throw · you have '+bhCharges,2.6);scene.remove(k.g);pickups.splice(i,1)}}
   else if(k.ammo){if(addAmmo(.25)){sfx.pick();msg('+Ammo','All weapons refilled by 25%',1);scene.remove(k.g);pickups.splice(i,1)}}
   else if(P.hp<P.mhp){P.hp=Math.min(P.mhp,P.hp+(25)*P.hk);sfx.pick();msg('+25 Health','',1);scene.remove(k.g);pickups.splice(i,1)}}}
 if(state==='play'&&!TR.on&&!AI.classic&&!AI.noDir&&(!PEACE()||ZN.on))DIR.tick(dt);
 if(!inVoid&&toSpawn.length&&!DIR.hold()&&(spawnT-=dt)<=0&&zombies.length<Math.max(6,Math.min(TOUCH?20:32,Math.round(Math.min(24,10+wave)*DF.cnt*(MD()==='horde'?1.3:1)*DIR.cap())))){spawnZombie(toSpawn.pop());spawnT=(MD()==='horde'?.5:.7)/Math.sqrt(DF.cnt)*DIR.rate()}
 if(inVoid||PEACE()){}else if(waveBreak>0){waveBreak-=dt;if(waveBreak<=0)startWave()}else if(MD()==='horde'){hordeT-=dt;if(hordeT<=0||(hordeT<22&&!toSpawn.length&&!zombies.length)){hordeT=26;startWave()}}else if(MD()==='elem'){}else if(!toSpawn.length&&!zombies.length){waveBreak=4;const b=wave*150,cb2=10+wave*5;score+=b;coins+=cb2;coinTotal+=cb2;P.hp=Math.min(P.mhp,P.hp+(25)*P.hk);annc('clear',2);msg(`Wave ${wave} cleared`,`+${cb2} coins · +25 health`,3);sfx.coin();if(wave%2===0&&MD()!=='bossrush')perkQ++;if(!hitW&&!TR.on){RUN.clean++;mAdd('clean',1)}endWeather()}
 flowT-=dt;if(flowT<=0&&(!PEACE()||ZN.on)){flowT=.3;computeFlow()}
 nearChest=!PEACE()&&Math.hypot(P.pos.x-CH.x,P.pos.z-CH.z)<2.6;
 nearGen=-1;if(mapId==='port'&&PT&&!nearChest){for(let i=0;i<PT.gens.length;i++){const g=PT.gens[i];if(!g.on&&Math.hypot(P.pos.x-g.x,P.pos.z-g.z)<3.4){nearGen=i;break}}if(nearGen<0&&PT.craneOn&&Math.hypot(P.pos.x-PT.panel.x,P.pos.z-PT.panel.z)<3)nearGen=10}
 nearBrew=nearChest||nearGen>=0?-1:brewNear();
 if(PEACE()){npcTick(dt);trTick(dt);polTick(dt);znTick(dt);rngTick(dt);tlTick();bldTick();jobTick(dt);decTick(dt);cinTick(dt)}else nearNpc=nearHome=null;
 hurtV=Math.max(0,hurtV-dt*1.4);hitT-=dt;
}
function effects(dt){mapEffects(dt);atmTick(dt);fireFxTick(dt);
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.v.y-=14*dt;p.m.position.addScaledVector(p.v,dt);if(p.w){p.m.rotation.x+=p.w*dt;p.m.rotation.z+=p.w*.6*dt}if(p.m.position.y<.04){p.m.position.y=.04;p.v.y*=-.3;p.v.x*=.6;p.v.z*=.6;if(p.w)p.w*=.5}p.l-=dt;if(p.l<=0){pDrop(p);parts.splice(i,1)}}
 for(let i=glows.length-1;i>=0;i--){const g=glows[i];g.l-=dt;const k=Math.max(0,g.l/g.m);g.s.material.opacity=k;g.s.scale.setScalar(g.size*(1.15-k*.8));if(g.l<=0){scene.remove(g.s);gFree.push(g);glows.splice(i,1)}}
 for(let i=tracers.length-1;i>=0;i--){const t=tracers[i];t.t-=dt;t.l.material.opacity=Math.max(0,t.t/.06);if(t.t<=0){scene.remove(t.l);trFree.push(t);tracers.splice(i,1)}}
 for(let i=corpses.length-1;i>=0;i--){const c=corpses[i],p=c.p;
  zDeath(c,dt);
  if(c.sink>0){c.sink+=dt*.9;c.g.position.set(p.x,p.y-c.sink,p.z);if(c.sink>1.6){scene.remove(c.g);disposeZ(c.z);corpses.splice(i,1)}continue}
  c.vy-=22*dt;p.x+=c.v.x*dt;p.z+=c.v.z*dt;collide(p,.35,p.y,.3);p.y+=c.vy*dt;const g=groundAt(p.x,p.z,.3,p.y);let on=false;
  if(p.y<=g){p.y=g;on=true;if(c.vy<-4){c.vy*=-.25;c.w*=.4;burst(p,0x8a7a6a,3,2,.4)}else c.vy=0}
  if(on&&c.vy===0){const f=Math.max(0,1-dt*6);c.v.x*=f;c.v.z*=f;const tg=-1.5+Math.round((c.rx+1.5)/(Math.PI*2))*Math.PI*2;c.rx+=(tg-c.rx)*Math.min(1,dt*7);c.t+=dt}else c.rx-=c.w*dt;
  c.g.rotation.x=c.rx;c.g.position.copy(p);if(c.t>1.6&&Math.hypot(c.v.x,c.v.z)<.3)c.sink=1e-4}
 lidA+=(lidT-lidA)*Math.min(1,dt*6);lid.rotation.x=-lidA*1.9;beam.material.opacity=.13+Math.sin(T*3)*.04+lidA*.3;chestGlow.material.opacity=.45+Math.sin(T*3)*.15+lidA*.4;
}
const rc=$('radar').getContext('2d');let lastHud='';
const COMPK=3.2;{const s=$('compS'),L={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'};let h='';for(let d=-180;d<=540;d+=15){const a=((d%360)+360)%360,t=L[a];h+=`<span class="${t?(a%90?'m':'c'):''}" style="left:${(d+180)*COMPK}px">${t||a}</span>`}s.innerHTML=h}
let compLast=-1;function compTick(){const hd=((-P.yaw*180/Math.PI)%360+360)%360,r=Math.round(hd*2)/2;if(r===compLast)return;compLast=r;$('compS').style.transform=`translateX(${-(hd+180)*COMPK}px)`;$('compDeg').textContent=String(Math.round(hd)%360).padStart(3,'0')}

function curGoal(){if(PEACE()){if(ZN.on)return'Survive Zombie Night until 05:00';const J=JOB.cur;if(J)return'Deliver to '+J.name+' · '+jobClock(J.t);if(ZN.pend)return'Get ready · zombies arrive at 22:00';
  gdLoad();const g=BALANCE.metro.goals.find(x=>!GDONE.has(x.id));return g?g.n+' · '+csF(Math.min(g.need,goalStat(g.k)))+' / '+csF(g.need):'Explore Metro City'}
 if(TR.on)return'Training · practise freely, waves restart as you like';const md=MD(),left=zombies.length+(inVoid?voidQ.length:toSpawn.length);
 if(md==='elem'||bossZ)return'Defeat '+(bossZ?bossZ.name:'the boss');if(md==='horde')return'Survive stage '+wave+' · a new stage every 26 seconds';
 if(md==='bossrush')return'Defeat the boss of wave '+wave;return left>0?'Clear wave '+wave+' · '+left+' zombie'+(left===1?'':'s')+' left':'Get ready for wave '+(wave+1)}
function hud(){
 brwHud();fireHud();shopHud();
 const d=W[cur],left=zombies.length+(inVoid?voidQ.length:toSpawn.length),a=ammoOf[cur],rs=resOf[cur]||0,key=[score,coins,wave,left,Math.ceil(P.hp),P.mhp,pCls,a,rs,inv.map(id=>(ammoOf[id]||0)+(resOf[id]||0)>0?1:0).join(''),cur,reloading>0,inv.length,lv[cur],nearChest,nearFg&&fgInfo().join('|'),nearGen,nearBrew,nearNpc?nearNpc.shop||1:0,nearHome,coins>=0&&brwKey,PT?PT.n+'|'+(PT.cd>0?1:0)+'|'+(PT.fin>0?Math.ceil(PT.fin):0):0,PEACE()&&!ZN.on?dnClock()+'|'+curGoal():ZN.on].join();
 if(key!==lastHud){lastHud=key;$('sScore').textContent=score;$('sCoin').textContent=coins;$('sWave').textContent=wave;$('sLeft').textContent=left;$('hpNum').textContent=Math.ceil(P.hp);$('hpMax').textContent=P.mhp!==100?'/ '+Math.ceil(P.mhp):'';
  const f=$('hpFill');{const q=P.hp/P.mhp;f.style.width=q*100+'%';{const h=PAL().hp;f.style.background=q>.5?h[0]:q>.25?h[1]:h[2]}$('hpBox').classList.toggle('low',q<=.25)}
  const wn=$('wName');wn.textContent=d.n+(lv[cur]>1?' · Lv '+lv[cur]:'');wn.style.color=RAR[d.r].c;
  $('ammo').firstChild.textContent=d.melee?'∞':a;$('ammo').lastChild.textContent=d.melee?' melee':' / '+rs;$('ammo').style.color=!d.melee&&a+rs<=0?'#ff5a3a':'';{const mf=$('magFill'),q=d.melee?1:Math.max(0,Math.min(1,a/(d.mag||1)));mf.style.width=q*100+'%';mf.parentNode.classList.toggle('low',!d.melee&&q<=.25)}$('rel').textContent=d.melee?(swN%3===2?(d.nh||''):''):reloading>0?'Reloading…':a+rs<=0?'Out of ammo':a<=Math.ceil(d.mag/4)&&rs>0?(TOUCH?'Tap RELOAD':'Press '+KN('reload')+' to reload'):a+rs<=Math.ceil(d.mag/2)?'Low ammo':'';
  $('inv').innerHTML=inv.map((id,i)=>`<span class="${id===cur?'on':''}${(ammoOf[id]||0)+(resOf[id]||0)<=0?' em':''}" style="--rc:${RAR[W[id].r].c}" title="${W[id].n}">${i+1}</span>`).join('');
  const pr=$('prompt'),bc=$('bChest');const gl=nearGen===10?(PT.cd>0?'Crane recharging':'Crane strike'):nearGen>=0?'Start generator':'';const bi=nearBrew>=0?brewInfo(nearBrew):null;
  /* one interaction prompt: [can act now, what it does, extra line]. Desktop shows "E — action", touch shows the same words on the one gold button */
  let ia=null;if(bi)ia=bi.full?[0,`${bi.b.n} · ${bi.b.id==='rev'?'all 3 revives bought':'already drunk'}`]:coins>=bi.p?[1,`Buy ${bi.b.n} · ${bi.p} coins`,bi.b.d]:[0,`${bi.b.n} · needs ${bi.p} coins (you have ${coins})`,bi.b.d];
  else if(nearGen>=0)ia=nearGen===10&&PT.cd>0?[0,gl]:[1,gl+(PT.fin>0?' · hold out '+Math.ceil(PT.fin)+'s':'')];
  else if(nearHome)ia=[1,HOME_TXT[nearHome]];else if(nearNpc)ia=[1,nearNpc.shop?`Shop at the ${MSHOPS[nearNpc.shop].n}`:'Talk to the local'];
  else if(nearFg)ia=fgInfo();
  else if(nearChest)ia=coins>=PRICE?[1,`Open weapon chest · ${PRICE} coins`]:[0,`Weapon chest · needs ${PRICE} coins (you have ${coins})`];
  pr.classList.toggle('on',!!ia&&!TOUCH);bc.classList.toggle('on',!!ia&&TOUCH);bc.classList.toggle('no',!!ia&&!ia[0]);
  if(ia){if(TOUCH)bc.innerHTML=(ia[0]?TAPI:'')+'<span>'+ia[1]+'</span>';else pr.innerHTML=(ia[0]?'<kbd>'+KN('use')+'</kbd> — ':'')+ia[1]+(ia[2]?'<br><small>'+ia[2]+'</small>':'')}
  {const calm=PEACE()&&!ZN.on;document.body.classList.toggle('calm',calm);if(calm){$('sClock').textContent=dnClock();$('sGoal').textContent=curGoal()}}}
 compTick();DD.tick();AA.tick();$('vig').style.opacity=Math.max(hurtV,P.hp<P.mhp*.3?.35+Math.sin(T*5)*.1:0);$('hit').style.opacity=hitT>0?1:0;
 const g=(8+heat*26*Math.min(1,d.spr*60)+(Math.hypot(P.vel.x,P.vel.z)>1?10:0)+(P.onGround?0:16)+(d.pel?22:0))*(1-adsB*.45),c=$('cross').children;
 $('cross').style.opacity=d.scope?(adsB>.3?0:1):1-adsB*.35;
 {const so=d.scope&&adsB>.85?1:0;if(so!==scopeOn){scopeOn=so;$('scope').classList.toggle('acog',d.scope===2);$('scope').style.opacity=so}}
 if(TOUCH){$('bSprint').classList.toggle('act',sprintTog||spB>.5);$('bScope').classList.toggle('act',adsTog)}
 c[0].style.top=-(g+10)+'px';c[1].style.top=g+'px';c[2].style.left=-(g+10)+'px';c[3].style.left=g+'px';
 const S=224,R=S/2,sc=R/40,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);rc.clearRect(0,0,S,S);const pl=PAL();
 rc.fillStyle='rgba(27,21,32,.55)';rc.beginPath();rc.arc(R,R,R-2,0,7);rc.fill();rc.strokeStyle='rgba(243,192,138,.5)';rc.lineWidth=3;rc.stroke();
 rc.strokeStyle='rgba(243,192,138,.2)';rc.beginPath();rc.arc(R,R,R/2,0,7);rc.stroke();
 const dot=(x,z,col,s,sq)=>{const dx=x-P.pos.x,dz=z-P.pos.z;let px=(dx*cy-dz*sy)*sc,py=(dx*sy+dz*cy)*sc;const d2=Math.hypot(px,py);if(d2>R-10){px*=(R-10)/d2;py*=(R-10)/d2}rc.fillStyle=col;rc.beginPath();if(sq===2){rc.moveTo(R+px,R+py-s*1.25);rc.lineTo(R+px+s,R+py-s*.2);rc.lineTo(R+px+s,R+py+s);rc.lineTo(R+px-s,R+py+s);rc.lineTo(R+px-s,R+py-s*.2);rc.closePath()}else if(sq)rc.rect(R+px-s,R+py-s,s*2,s*2);else rc.arc(R+px,R+py,s,0,7);rc.fill()};
 if(!PEACE())dot(CH.x,CH.z,'#ffc83a',8,1);if(fgLive())dot(FG.x,FG.z,'#b98bff',7,2);else{if(JOB.cur)dot(JOB.cur.x,JOB.cur.z,'#47e0ff',8,1);else if(JOBK.x!=null)dot(JOBK.x,JOBK.z,'#8fd0ff',5,1);if(HOME.x!=null)dot(HOME.x,HOME.z,'#5fe08a',7,2);for(const b of BLD)if(b.kind==='guns'||b.kind==='armory')dot(b.cx,b.cz,'#ff5a5a',b.kind==='armory'?7:5,1);if(CAS.x!=null)dot(CAS.x,CAS.z,'#ffd24a',6,1)}for(const k of pickups)dot(k.g.position.x,k.g.position.z,k.bh?'#c07bff':k.ammo?'#f2c94c':pl.heal,k.bh?7:5,!k.bh);
 hudSkills();
 for(const z of zombies)dot(z.p.x,z.p.z,z.elite?'#c06bff':z.type==='spitter'?pl.spit:pl.foe,z.type==='tank'||z.elite?9:6);
 for(const a of allies)if(!a.hid)dot(a.p.x,a.p.z,pl.ally,a.kind==='demon'?9:5);
 for(const n of npcs)dot(n.x,n.z,n.st==='flee'?'#ffd84a':'#8fd0ff',4);
 if(mapId==='metro'){rc.font='700 12px "Chakra Petch",sans-serif';rc.textAlign='center';rc.fillStyle='rgba(255,255,255,.85)';rc.fillText(dnClock(),R,2*R-9);rc.textAlign='start'}
 for(const c of veh)dot(c.x,c.z,'#ff9a3a',c.bus?6:4,1);for(const c of POL.cops)dot(c.x,c.z,POL.flash%.34<.17?'#ff3030':'#3a7aff',6,1);
 rc.fillStyle='#fff';rc.beginPath();rc.moveTo(R,R-12);rc.lineTo(R+8,R+8);rc.lineTo(R-8,R+8);rc.fill();
}
