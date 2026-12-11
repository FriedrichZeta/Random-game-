/* class weapons */
function heavyFx(d,fx,fz){if(cur==='void'){for(const a of[-.24,0,.24]){const c=Math.cos(a),n=Math.sin(a);voidWave(fx*c-fz*n,fx*n+fz*c,d.dmg*swMult*1.5,1.3,1.1,a!==0)}}else if(cur==='great')greatSlam(fx,fz,d.dmg*swMult*1.1);
 else if(cur==='twin'){P.vel.x+=fx*18;P.vel.z+=fz*18;invT=Math.max(invT,.45);let kd=0;
  for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,t=dx*fx+dz*fz,sd=Math.abs(dx*fz-dz*fx);if(t<-.5||t>8||sd>1.5+z.r||Math.abs(z.p.y-P.pos.y)>2.5)continue;
   if(hurtZ(z,d.dmg*swMult*2,_m1.set(fx,0,fz),false))kd++;burst(_c2.set(z.p.x,z.p.y+z.s,z.p.z),0xb07bff,10,6,.45)}if(kd)P.hp=Math.min(P.mhp,P.hp+6*kd*P.hk);
  for(let i=0;i<6;i++)burst(_c2.set(P.pos.x-fx*.6+rand(-.4,.4),P.pos.y+rand(.2,1.4),P.pos.z-fz*.6+rand(-.4,.4)),0xb07bff,2,3,.4)}}
function greatSlam(fx,fz,dmg){const c=new V3(P.pos.x+fx*2.8,P.pos.y+.1,P.pos.z+fz*2.8),R=6.5;sfx.shock&&sfx.shock();shake=Math.max(shake,.6);hitStop=Math.max(hitStop,.1);
 const rm=new THREE.Mesh(new THREE.RingGeometry(.8,1,48),rAdd(0xffb040));rm.rotation.x=-Math.PI/2;rm.position.set(c.x,c.y+.1,c.z);scene.add(rm);rings.push({m:rm,t:0,R});
 debris(c,0x5a5048,TOUCH?6:12,7);burst(c,0xffa030,16,8,.6);glow(_c2.set(c.x,c.y+.6,c.z),12,.4,0xffa030);scorch(c,2.2);
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-c.x,dz=z.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R+z.r||Math.abs(z.p.y-P.pos.y)>3)continue;const k=1-.5*d/(R+z.r);
  if(!hurtZ(z,dmg*k,null,false)){const f=(z.type==='tank'?4:13)*k;z.v.x+=dx/d*f;z.v.z+=dz/d*f;if(z.type!=='tank'){z.vy=6*k;z.on=false}}}
 for(const pr of props){const dx=pr.p.x-c.x,dz=pr.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R)continue;pImpulse(pr,null,_c3.set(dx/d*8,6,dz/d*8).multiplyScalar(Math.sqrt(pr.m)))}}

function updClass(dt){drnTick(dt);if(clT>0){clT-=dt;if(clT<=0){clT=0;if(pCls==='fighter')recalcMhp();msg(CL[pCls].sk[0].n+' ended','',1.2)}}updOrb(dt);updAllies(dt)}
