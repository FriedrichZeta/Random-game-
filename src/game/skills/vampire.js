/* vampire: blood orb */
let orbG=null,orbL=null;
function startOrb(){orbT=30;const g=new THREE.Group(),ad=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false});
 g.add(new THREE.Mesh(new THREE.SphereGeometry(.42,20,16),new THREE.MeshBasicMaterial({color:0x8a0014})));g.add(new THREE.Mesh(new THREE.SphereGeometry(.58,20,16),ad(0xff2040,.45)));
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.03,8,40),ad(0xff7088,.85)),ring2=new THREE.Mesh(new THREE.TorusGeometry(.95,.02,8,40),ad(0xff2040,.7));g.add(ring,ring2);g.userData.r=[ring,ring2];
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xff2040,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8}));halo.scale.set(4.4,4.4,1);g.add(halo);
 g.position.set(P.pos.x,P.pos.y+1.15,P.pos.z);scene.add(g);orbG=g;
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6*2*3),3));lg.setDrawRange(0,0);
 orbL=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xff4060,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));orbL.frustumCulled=false;scene.add(orbL);
 sfx.riftSlash();classFx(0xff2040,9);msg('BLOOD ORB','Untouchable · draining nearby zombies · 30s',2)}
function endOrb(silent){if(!orbG)return;orbT=0;burst(orbG.position,0xff2040,18,7,.7);glow(orbG.position,8,.5,0xff2040);
 orbG.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});scene.remove(orbG);orbG=null;
 orbL.geometry.dispose();orbL.material.dispose();scene.remove(orbL);orbL=null;if(!silent)msg('Back to flesh','The blood orb dissolves',1.5)}
function updOrb(dt){if(orbT<=0)return;orbT-=dt;if(orbT<=0||!orbG){endOrb();return}
 const c=orbG.position.set(P.pos.x,P.pos.y+1.15+Math.sin(T*4)*.1,P.pos.z);orbG.userData.r[0].rotation.set(T*2.2,T*1.3,0);orbG.userData.r[1].rotation.set(T*-1.4,T*1.9,1);orbG.scale.setScalar(1+Math.sin(T*9)*.06);
 if(Math.random()<.35)burst(_c2.set(c.x+rand(-1,1),c.y+rand(-1,1),c.z+rand(-1,1)),0xff2040,1,1.5,.5);
 const cand=[];for(const z of zombies){if(z.rise>0)continue;const d=Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z);if(d<14+z.r)cand.push([d,z])}
 cand.sort((a,b)=>a[0]-b[0]);const pos=orbL.geometry.attributes.position.array;let n=0;
 for(let k=0;k<cand.length&&k<6;k++){const z=cand[k][1],dmg=34*sc_()*dt,dealt=Math.min(Math.max(z.hp,0),dmg),o=n*6;
  pos[o]=c.x;pos[o+1]=c.y;pos[o+2]=c.z;pos[o+3]=z.p.x+rand(-.12,.12);pos[o+4]=z.p.y+z.s*1.1;pos[o+5]=z.p.z+rand(-.12,.12);n++;
  P.hp=Math.min(P.mhp,P.hp+dealt);z.sprint=0;z.v.x+=(P.pos.x-z.p.x)*dt*1.2;z.v.z+=(P.pos.z-z.p.z)*dt*1.2;
  z.drn=(z.drn||0)-dt;if(z.drn<=0){z.drn=.09;burst(_c2.set(z.p.x+rand(-.2,.2),z.p.y+z.s*rand(.6,1.4),z.p.z+rand(-.2,.2)),0xff2040,1,1.5,.4)}
  hurtZ(z,dmg,null,false)}
 orbL.geometry.setDrawRange(0,n*2);orbL.geometry.attributes.position.needsUpdate=true}
function orbCam(){const cp=Math.cos(P.pitch),dx=-Math.sin(P.yaw)*cp,dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*cp,e=camera.position;let d=4.6,ok=false;
 for(;d>1;d-=.5){_c3.set(e.x-dx*d,Math.max(.5,e.y-dy*d+.5),e.z-dz*d);if(!solidAt(_c3)){ok=true;break}}
 if(ok)camera.position.copy(_c3);else camera.position.y+=.4}
