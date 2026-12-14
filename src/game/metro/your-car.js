/* ---------- Your car (Metro City): parked on the road by the start. E to get in, W/S to drive, A/D to steer, E to get out ---------- */
const CAR={g:null,x:0,z:0,yaw:0,v:0,on:false,box:null,ix:0,iz:0,cam:0,hit:0,light:null,hx:0,hz:0,hy:0,hs:0};
function carBuild(x,z,yaw){CAR.on=false;CAR.v=0;CAR.x=x;CAR.z=z;CAR.yaw=yaw;CAR.cam=yaw;const g=carMesh(0xb3261e,{rough:.26,metal:.6}).g;
 const hl=new THREE.PointLight(0xffe6b0,0,20,1.4);hl.position.set(0,.9,-3.2);g.add(hl);CAR.light=hl;
 g.position.set(x,.15,z);g.rotation.y=yaw;world.add(g);CAR.g=g;CAR.box={x0:0,x1:0,z0:0,z1:0,y0:0,top:1.5,sf:'metal'};carBox();boxes.push(CAR.box)}
function carBox(){const b=CAR.box,s=Math.abs(Math.sin(CAR.yaw)),c=Math.abs(Math.cos(CAR.yaw)),hx=s*2.15+c*.95,hz=c*2.15+s*.95;b.x0=CAR.x-hx;b.x1=CAR.x+hx;b.z0=CAR.z-hz;b.z1=CAR.z+hz;b.top=1.5}
function carNear(){return CAR.g&&!CAR.on&&P.pos.y<2&&Math.hypot(P.pos.x-CAR.x,P.pos.z-CAR.z)<3.4}
function carEnter(){if(!CAR.g||CAR.on)return;CAR.on=true;CAR.v=0;CAR.box.x0=CAR.box.x1=CAR.box.z0=CAR.box.z1=-9999;CAR.cam=CAR.yaw;P.vel.set(0,0,0);msg('You are driving','W / S accelerate and brake · A / D steer · E to get out',3)}
function carExit(){if(!CAR.on)return;CAR.on=false;CAR.v=0;const sy=Math.sin(CAR.yaw),cy=Math.cos(CAR.yaw);carBox();P.pos.x=CAR.x-cy*2.4;P.pos.z=CAR.z+sy*2.4;collide(P.pos,.4,.15,.45);P.pos.y=.15;P.vel.set(0,0,0);P.vy=0;P.onGround=true;P.yaw=CAR.yaw;CAR.box.x0=1e9}
function carFix(){carBox()}
function carStep(dt){const f=CAR.iz,s=CAR.ix,sp=CAR.v;
 let acc=0;if(f>.05)acc=sp<-.5?34:15*Math.min(1,f*1.3);else if(f<-.05)acc=sp>.5?-34:-9;
 CAR.v+=acc*dt;if(Math.abs(f)<.05)CAR.v-=Math.sign(CAR.v)*Math.min(Math.abs(CAR.v),(2.6+Math.abs(CAR.v)*.12)*dt);
 CAR.v=Math.max(-8,Math.min(CAR.v,mSpd.t>0?27:24));
 const turn=-s*1.75*Math.min(1,Math.abs(CAR.v)/4)/(1+Math.abs(CAR.v)/17)*Math.sign(CAR.v||1);CAR.yaw+=turn*dt;
 const sy=Math.sin(CAR.yaw),cy=Math.cos(CAR.yaw),fx=-sy,fz=-cy;let nx=CAR.x+fx*CAR.v*dt,nz=CAR.z+fz*CAR.v*dt,hit=0;
 for(const off of[-1.45,0,1.45]){const q={x:nx+fx*off,z:nz+fz*off,y:.15},ox=q.x,oz=q.z;collide(q,.95,.15,.32);{const ax=q.x,az=q.z;trSolid(q,.95,false);if(Math.abs(CAR.v)>3&&Math.hypot(q.x-ax,q.z-az)>.02)polHeat(10,'You crashed into a car',1.4)}polCarPush(q);const dx=q.x-ox,dz=q.z-oz;if(dx*dx+dz*dz>1e-6){nx+=dx;nz+=dz;hit+=Math.hypot(dx,dz)}}
 CAR.x=nx;CAR.z=nz;
 if(hit>.02*Math.max(1,Math.abs(CAR.v)*dt*8)&&Math.abs(CAR.v)>2.5){CAR.hit+=dt;if(T-CAR.hs>.35){CAR.hs=T;tone(110,45,.16,.14,'sawtooth');shake=Math.max(shake,Math.min(.6,Math.abs(CAR.v)*.025))}CAR.v*=Math.max(0,1-dt*5)}
 if(Math.abs(CAR.v)>3)for(const n of npcs){if(n.stay||n.dead)continue;const dx=n.x-CAR.x,dz=n.z-CAR.z,d=Math.hypot(dx,dz);if(d<1.7+Math.abs(CAR.v)*.04){if(Math.abs(CAR.v)>BALANCE.metro.crime.carKill&&d<2.1&&!ZN.on){npcDamage(n,1e9,{x:CAR.x,z:CAR.z},false);shake=Math.max(shake,.3);continue}if(Math.abs(CAR.v)>5&&d<2.1&&T-(n.hitT||0)>2.5){n.hitT=T;npcHit(n,{x:CAR.x,z:CAR.z});polHeat(22,'You hit a pedestrian',.5)}const k=(2.1-d)/(d||1);n.x+=dx*k*.8;n.z+=dz*k*.8;if(T-(n.hornT||0)>4){n.hornT=T;npcSay(n,pick(['Hey! Watch it!','Slow down!','Whoa!']),1.8)}}}
 if(ZN.on)znCarHit();CAR.g.position.set(CAR.x,.15,CAR.z);CAR.g.rotation.y=CAR.yaw;CAR.g.rotation.z=-turn*Math.min(1,Math.abs(CAR.v)/20)*.12;
 polLight();CAR.light.intensity=DN.nt*1.6;
 P.pos.set(CAR.x,.15,CAR.z);P.yaw=CAR.yaw;P.vel.set(0,0,0);P.vy=0;P.onGround=true}
function carCam(dt){const yawT=CAR.yaw;let d=((yawT-CAR.cam+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;CAR.cam+=d*Math.min(1,dt*4.5);
 const fx=-Math.sin(CAR.cam),fz=-Math.cos(CAR.cam);let dist=6.4;const hgt=2.7;
 for(;dist>1.6;dist-=.8){const px=CAR.x-fx*dist,pz=CAR.z-fz*dist;let ok=true;for(const b of boxes)if(b!==CAR.box&&b.top>hgt-.2&&b.y0<hgt+.3&&px>b.x0-.3&&px<b.x1+.3&&pz>b.z0-.3&&pz<b.z1+.3){ok=false;break}if(ok)break}
 camera.position.set(CAR.x-fx*dist,hgt+.15,CAR.z-fz*dist);camera.lookAt(CAR.x+fx*3,1.1,CAR.z+fz*3)}
