/* ---------- freeing GPU memory. disposeWorld() notes everything the scene uses before a map is rebuilt or a run is reset;
   one frame after the next draw, gcSweep() disposes whatever is no longer in the scene (so shaders shared with the
   new map stay compiled). Textures owned by render targets (reflections) are left alone. ---------- */
const GC={old:null,wait:0},gcSet=()=>({g:new Set(),m:new Set(),t:new Set(),im:new Set()});
function gcCollect(root,R){root.traverse(o=>{if(o.geometry)R.g.add(o.geometry);if(o.isInstancedMesh)R.im.add(o);
 const ms=Array.isArray(o.material)?o.material:o.material?[o.material]:[];for(const m of ms){if(!m)continue;R.m.add(m);for(const k in m){const v=m[k];if(v&&v.isTexture)R.t.add(v)}
  const u=m.uniforms;if(u)for(const k in u){const v=u[k]&&u[k].value;if(v&&v.isTexture)R.t.add(v)}}})}
const gcOwnImg=t=>{const im=t.image;if(!im||Array.isArray(im))return false;if(im.data)return true;
 return[window.HTMLCanvasElement,window.HTMLImageElement,window.ImageBitmap,window.OffscreenCanvas].some(C=>C&&im instanceof C)};
function disposeWorld(){const R=GC.old||gcSet();gcCollect(scene,R);GC.old=R;GC.wait=2}
function gcSweep(){const R=GC.old;GC.old=null;if(!R)return;const L=gcSet();gcCollect(scene,L);gcCollect(gunScene,L);
 for(const o of R.im)if(!L.im.has(o))o.dispatchEvent({type:'dispose'});
 for(const g of R.g)if(!L.g.has(g))g.dispose();
 for(const m of R.m)if(!L.m.has(m))m.dispose();
 for(const t of R.t)if(!L.t.has(t)&&gcOwnImg(t)&&t!==scene.background&&t!==scene.environment)t.dispose()}
function buildMap(id){if(!MAPS[id])id='desert';const M=MAPS[id];disposeWorld();GLOW.drop();LODD.clear();SURF.length=0;
 if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isSprite)o.material.dispose()})}
 smokes.forEach(s=>{scene.remove(s);s.material.dispose()});smokes.length=0;
 wxLight.visible=false;wxLight.intensity=0;world=new THREE.Group();scene.add(world);boxes.length=solids.length=mapFx.length=statics.length=0;cityDec.length=0;mapDamaged=false;if(typeof clearHoles==='function')clearHoles();mapId=id;A=M.A||40;GN=A*2;skyU.sun.value=M.sunDir||SUN;{const sc=sunL.shadow.camera,r=M.shR||58,f=M.shF||170;if(sc.right!==r||sc.far!==f){Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,far:f});sc.updateProjectionMatrix()}}if(!M.A){sunL.position.copy(SUN).multiplyScalar(60);sunL.target.position.set(0,0,0);sunL.target.updateMatrixWorld()}
 skyU.top.value.setHex(M.sky[0]);skyU.mid.value.setHex(M.sky[1]);skyU.bot.value.setHex(M.sky[2]);skyU.cl.value=M.clouds||0;renderer.toneMappingExposure=M.exposure||1.15;scene.fog.color.setHex(M.fog[0]);scene.fog.near=M.fog[1];scene.fog.far=M.fog[2];
 hemi.color.setHex(M.hemi[0]);hemi.groundColor.setHex(M.hemi[1]);hemi.intensity=M.hemi[2];sunL.color.setHex(M.sun[0]);sunL.intensity=M.sun[1];dnReset();
 if(M.pre)M.pre();const gr=new THREE.Mesh(new THREE.PlaneGeometry(400,400),M.ground);gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;world.add(gr);solids.push(gr);
 M.build();try{atmBuild(id)}catch(e){}
 CH.set(M.chest[0],0,M.chest[1]);chest.position.copy(CH);chest.visible=!M.peace;if(!M.peace){solids.push(chestBase);addCol(CH.x,CH.z,1.3,.8,.95)}
 brewPlace(M);buildGrid();spawnProps(id)}
/* water drops of the roundabout fountain: a centre jet rising from the spire and streams pouring off the upper bowl into the basin */
/* casino marquee: chasing bulbs in gold, red and white; roulette wheel turns; Wheel of Fortune eases to its result */
const CBUL=[new THREE.Color(0xffd24a),new THREE.Color(0xff3a5a),new THREE.Color(0xfff6e0)];
function casinoTick(f){const dt=Math.min(.1,T-(f.lt||T));f.lt=T;cpTick(dt);
 if(CAS.rw){CAS.rv+=(.35-CAS.rv)*Math.min(1,dt*.45);CAS.rw.rotation.z+=CAS.rv*dt}
 if(CAS.ww&&CAS.w3){const w=CAS.w3,k=Math.min(1,(performance.now()-w.t0)/w.d),e=1-Math.pow(1-k,3);CAS.ww.rotation.z=w.a0+(w.a1-w.a0)*e;const ti=Math.floor((CAS.ww.rotation.z+.1963)/.3927);if(ti!==w.ti){if(w.ti!=null&&k<.985&&CAS.fl===2)tone(1500,1250,.025,.05,'triangle');w.ti=ti}if(k>=1)CAS.w3=null}
 if(Math.hypot(P.pos.x-CAS.x,P.pos.z-CAS.z)>140)return;f.t+=dt;if(f.t<.13)return;f.t=0;f.step++;
 const b=f.bulbs;for(let i=0;i<f.n;i++){const m=(i+f.step)%4;b.setColorAt(i,m===3?f.dim:CBUL[(((i+f.step)/4|0)+(f.step>>4))%3])}b.instanceColor.needsUpdate=true}
function fountTick(f){const p=f.pos,N=f.dr.length;for(let i=0;i<N;i++){const d=f.dr[i],t=(T*(d.k?.7:.9)+d.ph)%1;let r,y;
  if(d.k){r=1+.9*t;y=2.15*(1-t)+.75*t+2*t*(1-t)}else{r=.55*t;y=2.9+6*t*(1-t)}
  p[i*3]=Math.cos(d.a)*r;p[i*3+1]=y;p[i*3+2]=Math.sin(d.a)*r}
 f.pts.geometry.attributes.position.needsUpdate=true;f.bw.material.opacity=.78+Math.sin(T*1.7)*.05}
