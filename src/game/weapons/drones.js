/* ---------- combat drones ---------- */
const DRN={lv:1,list:[]},DRNMAX=3,drnCost=()=>[350,550,800][DRN.list.length],drnPow=()=>300*DRN.lv;
let drnM=null;
function drnMake(){if(!drnM)drnM={b:std(0x2a2e36,.7,.35),a:std(0x5a606a,.8,.3),e:new THREE.MeshBasicMaterial({color:0x5ff0ff}),r:new THREE.MeshBasicMaterial({color:0xd8e6f0,transparent:true,opacity:.28,depthWrite:false})};
 const g=new THREE.Group(),M=drnM,ad=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
 ad(new THREE.BoxGeometry(.24,.08,.24),M.b,0,0,0);ad(new THREE.SphereGeometry(.07,12,8),M.e,0,.03,.08).scale.set(1,.6,.7);ad(new THREE.CylinderGeometry(.02,.02,.16,8),M.a,0,-.06,.08).rotation.x=Math.PI/2;
 const rot=[];for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const arm=ad(new THREE.BoxGeometry(.22,.025,.04),M.a,x*.13,.02,z*.13);arm.rotation.y=Math.atan2(-z,x);ad(new THREE.CylinderGeometry(.025,.025,.05,8),M.b,x*.2,.04,z*.2);
  const r=ad(new THREE.CylinderGeometry(.11,.11,.006,16),M.r,x*.2,.07,z*.2);rot.push(r);ad(new THREE.BoxGeometry(.2,.004,.02),M.a,x*.2,.072,z*.2)}
 for(const s of[-1,1])ad(new THREE.BoxGeometry(.012,.012,.012),M.e,s*.12,-.02,-.12);
 g.scale.setScalar(.85);g.position.copy(camera.position);scene.add(g);return{g,rot,cd:rand(0,.4),tg:null,rt:0,ph:rand(0,6)}}
function drnClear(){for(const d of DRN.list)scene.remove(d.g);DRN.list.length=0;DRN.lv=1}
function drnHide(){for(const d of DRN.list)scene.remove(d.g)}
function drnShow(){for(const d of DRN.list)if(!d.g.parent)scene.add(d.g)}
function drnRow(){const n=DRN.list.length,c=drnCost(),pc=drnPow();
 return `<div class="ur"><div class="ui" style="font:700 22px 'Russo One',sans-serif;color:#5ff0ff;text-align:center">✈</div><div class="un"><b style="color:#5ff0ff">Combat Drones · ${n}/${DRNMAX}</b><small>Fly with you and shoot the nearest zombie · power Lv ${DRN.lv}</small></div><div class="ub">`+
  `<button class="upb" type="button" data-d="buy" ${n>=DRNMAX||coins<c?'disabled':''}><span>Buy drone</span><i>${'■'.repeat(n)}${'□'.repeat(DRNMAX-n)}</i><em>${n>=DRNMAX?'MAX':c+' coins'}</em></button>`+
  `<button class="upb" type="button" data-d="pow" ${!n||DRN.lv>=4||coins<pc?'disabled':''}><span>Drone power +40%</span><i>${'■'.repeat(DRN.lv-1)}${'□'.repeat(4-DRN.lv)}</i><em>${DRN.lv>=4?'MAX':!n?'Need a drone':pc+' coins'}</em></button></div></div>`}
function drnBuy(k){if(k==='buy'){const c=drnCost();if(DRN.list.length>=DRNMAX||coins<c)return;coins-=c;DRN.list.push(drnMake());msg('Drone online',`${DRN.list.length}/${DRNMAX} drones`,1.4)}
 else{const c=drnPow();if(!DRN.list.length||DRN.lv>=4||coins<c)return;coins-=c;DRN.lv++}sfx.coin();lastHud='';renderUpg()}
const _dv=new V3(),_dt=new V3();
function drnTick(dt){const L=DRN.list;if(!L.length)return;drnShow();const n=L.length;
 const SL=[1.0,-1.0,Math.PI];for(let i=0;i<n;i++){const d=L[i],g=d.g,a=P.yaw+SL[i]+Math.sin(T*.7+d.ph)*.25;
  _dv.set(camera.position.x-Math.sin(a)*2.3,camera.position.y+1.15+Math.sin(T*2.2+d.ph)*.12,camera.position.z-Math.cos(a)*2.3);g.position.lerp(_dv,1-Math.exp(-dt*4));
  for(const r of d.rot)r.rotation.y+=dt*60;
  d.rt-=dt;if(d.rt<=0||!d.tg||d.tg.dead){d.rt=.25;d.tg=null;let best=26*26;for(const z of zombies){if(z.dead||z.ally||z.rise>0)continue;const dx=z.p.x-g.position.x,dz=z.p.z-g.position.z,q=dx*dx+dz*dz;if(q<best){_dt.set(z.p.x,z.p.y+z.s*1.1,z.p.z);if(los(g.position,_dt)){best=q;d.tg=z}}}}
  const tg=d.tg;let yaw=Math.atan2(camera.position.x-g.position.x,camera.position.z-g.position.z)+Math.PI;
  if(tg){yaw=Math.atan2(tg.p.x-g.position.x,tg.p.z-g.position.z)}g.rotation.y+=(((yaw-g.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*8);g.rotation.z=Math.sin(T*1.7+d.ph)*.06;g.rotation.x=tg?.12:0;
  d.cd-=dt;if(tg&&d.cd<=0){d.cd=.45;const to=_dt.set(tg.p.x+rand(-.15,.15),tg.p.y+tg.s*rand(.9,1.3),tg.p.z+rand(-.15,.15)).clone(),fr=g.position.clone();fr.y-=.06;
   tracer(fr,to,0x5ff0ff);glow(fr,.5,.07,0x5ff0ff);s3(fr,()=>sfx.gun.droneShot(),{ref:4,dur:.4});const dir=to.clone().sub(fr).normalize();hurtZ(tg,18*(1+.06*wave)*(1+.4*(DRN.lv-1)),dir,false)}}}
