/* ---------- dragon fire ---------- */
const _bf=new V3();
function ignite(z,dps,dur){if(z.dead)return;z.burn=Math.max(z.burn||0,dur);z.bdps=Math.max(z.bdps||0,dps);
 if(!z.fl){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xff7a20,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.y=1;z.g.add(s);z.fl=s}}
function igniteArea(p,R,dps){for(const z of zombies){if(z.rise>0)continue;if(Math.hypot(z.p.x-p.x,z.p.y+z.s-p.y,z.p.z-p.z)<R+z.r)ignite(z,dps,4)}}
function dragonBreath(mz,dir,mult){const m=new THREE.Group(),sm=c=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));GLOW.c(q.material.color);return q},a=sm(0xff5a1a),b=sm(0xffe08a);
 a.scale.setScalar(1.3);b.scale.setScalar(.6);m.add(a,b);m.position.copy(mz);scene.add(m);rockets.push({m,v:dir.multiplyScalar(34),l:2.5,dmg:130*mult,R:3.6,fire:1,burn:28*mult,fa:a});sfx.roar();shake=Math.max(shake,.2)}
function updBurn(dt){for(const z of zombies.slice()){if(!(z.burn>0))continue;z.burn-=dt;
 if(z.fl){const k=.8+Math.random()*.45;z.fl.scale.set(1.1*k,1.7*k,1);z.fl.material.opacity=Math.min(1,z.burn*2)}
 z.bfx=(z.bfx||0)-dt;if(z.bfx<=0){z.bfx=TOUCH?.12:.06;if(fxBud>0){fxBud--;fx(z.p.x+rand(-.25,.25)*z.s,z.p.y+rand(.4,1.5)*z.s,z.p.z+rand(-.25,.25)*z.s,z.v.x*.5+rand(-.3,.3),rand(.8,1.8),z.v.z*.5+rand(-.3,.3),rand(.35,.55),.55*z.s,.12,0)}else burst(_bf.set(z.p.x+rand(-.25,.25)*z.s,z.p.y+rand(.4,1.7)*z.s,z.p.z+rand(-.25,.25)*z.s),Math.random()<.5?0xff7a20:0xffc040,1,1.4,.4)}
 z.bsp=(z.bsp||0)-dt;if(z.bsp<=0){z.bsp=.5;for(const q of zombies)if(q!==z&&!(q.burn>0)&&Math.hypot(q.p.x-z.p.x,q.p.z-z.p.z)<1.4&&Math.random()<.35)ignite(q,z.bdps*.7,2)}
 eleSkip=true;hurtZ(z,z.bdps*dt,null,false);eleSkip=false;
 if(z.dead||z.burn<=0){if(z.dead)for(const m of z.mats)m.color&&m.color.multiplyScalar(.35);z.burn=0;if(z.fl){z.g.remove(z.fl);z.fl.material.dispose();z.fl=null}}}}

