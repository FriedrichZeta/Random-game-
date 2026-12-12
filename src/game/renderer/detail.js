/* ---------- Phase 10d: world detail. Desktop at High and High- (Auto's first step), unless noted:
   1. puddles on wet Metro City nights that reflect the lamps, lit windows and buildings: one shared screen-space reflection at half width and
      half height (a quarter of the pixels), placed by a world-space puddle pattern on the road;
   2. instanced grass on the Metro City lawns and around the Desert oasis, and wind that sways trees and palms in the vertex shader
      (the sway runs on phones too, the grass does not);
   3. soft particles (smoke, dust and fire fade where they touch the ground and walls instead of cutting into them), and decals for blood,
      scorch marks and tyre skids, a few draw calls for all of them and a cap on how many stay;
   4. depth of field while you look through a scope and a light motion blur while you sprint or drive fast, each with a Settings switch.
   Everything that needs the scene's depth reads the 24-bit depth texture that Phase 10c's ambient occlusion already resolves from the
   multisampled scene target (renderer/post.js keeps it while either of them needs it). Medium, Low and phones draw exactly as before,
   apart from the tree and palm sway. ---------- */
const WND={value:0};
/* shared GLSL: a displacement given in world space, turned into the object's own space (the model matrix is a rotation and a scale) */
const SW_GL='uniform float swT;\nvec3 swLoc(mat4 M,vec3 d){vec3 a=M[0].xyz,b=M[1].xyz,c=M[2].xyz;return vec3(dot(a,d)/dot(a,a),dot(b,d)/dot(b,b),dot(c,d)/dot(c,c));}\n';
/* trees and palms: the higher a vertex, the more it bends; each tree has its own phase from where it stands, slow gusts on top, and leaves flutter */
function swayMat(m,leaf,H=6,amp=.16){if(!m||m.userData.sway)return m;m.userData.sway=1;
 m.onBeforeCompile=s=>{s.uniforms.swT=WND;s.vertexShader=SW_GL+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+
  '#ifdef USE_INSTANCING\nmat4 swM=modelMatrix*instanceMatrix;\n#else\nmat4 swM=modelMatrix;\n#endif\n'+
  'vec3 swW=(swM*vec4(transformed,1.)).xyz;float swK=clamp(swW.y/'+H.toFixed(1)+',0.,1.6);swK*=swK;float swP=dot(swM[3].xz,vec2(.21,.17));'+
  'float swS=(sin(swT*1.1+swP)*.55+sin(swT*2.3+swP*1.7)*.25+.3)*(.75+.25*sin(swT*.31+swP*.05));vec3 swD=vec3(.8,0.,.6)*('+amp.toFixed(3)+'*swK*swS);'+
  (leaf?'swD+=vec3(sin(swT*5.3+swW.x*2.1+swW.z*1.3),.5*sin(swT*4.1+swW.z*2.7),cos(swT*4.7+swW.x*1.9))*(.035*swK);':'')+
  'transformed+=swLoc(swM,swD);')};
 m.customProgramCacheKey=()=>'sway'+(leaf?1:0)+H+amp;m.needsUpdate=true;return m}
/* the Desert palms (their materials are used by nothing else) sway everywhere, phones included */
swayMat(dsM.palm,false);swayMat(dsM.leaf,true);
/* Metro City trees: their bark is also the chimney bricks of your house, so the trees get their own copies to bend */
{const o=treeBuild;treeBuild=function(ico,tg,bm,lm){const tag=(c,k)=>{if(typeof PBK!=='undefined')PBK.set(c,k);return c};
 const b2=tag(swayMat(bm.clone(),false),'wood'),l2=lm.map(m=>tag(swayMat(m.clone(),true),'foliage'));return o.call(this,ico,tg,b2,l2)}}

const DET={ok:false,hold:!!window.__duskHoldDetail,F:{grass:1,soft:1,decals:1,puddle:1},force:{mb:-1,dof:-1,wet:-1},
 want:false,softOn:false,late:false,lc:0,mask:3,n:{soft:0,grass:0},prevVP:new THREE.Matrix4(),vp:new THREE.Matrix4(),hasPrev:false,dt:1/60,on:{puddle:false,dof:false,mb:false},
 /* does the depth texture need to exist this frame (post.js asks before drawing) */
 depth(){return this.want&&!!(this.F.soft||this.F.puddle||ST.dof!==false||ST.mb!==false)}};
const detHigh=()=>!TOUCH&&!DET.hold&&QL.lv<=1;
/* ---- 2. grass: one instanced mesh per lawn (so each lawn is culled on its own), clumps of six blades, bent by the same wind, shrinking away
   between 26 and 34 m so they never pop, lit like the ground under them (every normal points up) */
const GRS={l:[],key:'',geo:null,mats:{}};
function grassGeo(){if(GRS.geo)return GRS.geo;const p=[],u=[],n=[];
 for(let i=0;i<6;i++){const a=i/6*6.283+Math.random()*.6,r=Math.random()*.12,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.22+Math.random()*.2,w=.028+Math.random()*.018,ry=Math.random()*3.14,lx=Math.cos(ry)*w,lz=Math.sin(ry)*w,
  tx=x+Math.cos(a)*h*.35,tz=z+Math.sin(a)*h*.35;p.push(x-lx,0,z-lz,x+lx,0,z+lz,tx,h,tz);u.push(0,0,1,0,.5,1);n.push(0,1,0,0,1,0,0,1,0)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
 g.computeBoundingSphere();GRS.geo=g;return g}
function grassMat(c){const k=c.toString(16);if(GRS.mats[k])return GRS.mats[k];const m=new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide});m.userData.noPBR=1;
 m.onBeforeCompile=s=>{s.uniforms.swT=WND;
  s.vertexShader=SW_GL+'varying float vGy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmat4 gM=modelMatrix*instanceMatrix;vec3 gO=gM[3].xyz;vGy=uv.y;'+
   'transformed*=1.-smoothstep(26.,34.,distance(gO.xz,cameraPosition.xz));float gk=uv.y*uv.y,gp=dot(gO.xz,vec2(.37,.29));'+
   'vec3 gw=vec3(.8,0.,.6)*((sin(swT*1.7+gp)*.5+.4)*(.75+.25*sin(swT*.31+gp*.05))*.11*gk)+vec3(sin(swT*3.1+gp*2.3),0.,cos(swT*2.7+gp*1.9))*(.025*gk);transformed+=swLoc(gM,gw);');
  /* both faces of a blade are lit as its front (all normals point up), so no blade turns dark from behind */
  s.fragmentShader='varying float vGy;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n\tdiffuseColor.rgb*=mix(.55,1.1,vGy);').replace(/gl_FrontFacing/g,'true')};
 m.customProgramCacheKey=()=>'grass';GRS.mats[k]=m;return m}
/* the lawns of the map: Metro City's park and garden lawns (from the walking-surface table, less the paths across them), the Desert oasis ring */
function grassAreas(){const A=[];
 if(mapId==='metro'){const paths=SURF.filter(s=>s.sf==='stone'&&Math.min(s.x1-s.x0,s.z1-s.z0)<3);
  for(const s of SURF)if(s.sf==='grass')A.push({x0:s.x0,x1:s.x1,z0:s.z0,z1:s.z1,y:.19,c:0x5e8a3c,skip:(x,z)=>paths.some(p=>x>p.x0-.1&&x<p.x1+.1&&z>p.z0-.1&&z<p.z1+.1)})}
 else if(mapId==='desert'){const ox=-25,oz=24;A.push({x0:ox-8.8,x1:ox+8.8,z0:oz-8.8,z1:oz+8.8,y:0,c:0x7d8c3c,skip:(x,z)=>{const r=Math.hypot(x-ox,z-oz);return r<5.7||r>8.6+Math.sin(Math.atan2(z-oz,x-ox)*5)*.5}})}
 return A}
function grassBuild(){GRS.l.length=0;GRS.key=mapId+'|'+(world&&world.uuid);const geo=grassGeo(),o=new THREE.Object3D(),col=new THREE.Color();
 for(const a of grassAreas()){const bx=boxes.filter(b=>b.top>a.y+.12&&b.x1>a.x0&&b.x0<a.x1&&b.z1>a.z0&&b.z0<a.z1),pts=[],step=.4;
  for(let x=a.x0+.2;x<a.x1;x+=step)for(let z=a.z0+.2;z<a.z1;z+=step){const px=x+(Math.random()-.5)*step*.9,pz=z+(Math.random()-.5)*step*.9;
   if(a.skip(px,pz)||bx.some(b=>px>b.x0-.15&&px<b.x1+.15&&pz>b.z0-.15&&pz<b.z1+.15))continue;pts.push(px,pz)}
  const n=pts.length/2;if(!n)continue;const im=new THREE.InstancedMesh(geo,grassMat(a.c),n);im.name='grass';im.layers.set(2);im.receiveShadow=true;im.castShadow=false;im.frustumCulled=false;
  for(let i=0;i<n;i++){o.position.set(pts[i*2],a.y,pts[i*2+1]);o.rotation.set(0,Math.random()*6.283,0);o.scale.setScalar(.8+Math.random()*.5);o.updateMatrix();im.setMatrixAt(i,o.matrix);
   const v=.85+Math.random()*.3;im.setColorAt(i,col.setRGB(v*(.95+Math.random()*.1),v,v*(.9+Math.random()*.15)))}
  im.visible=false;world.add(im);const cx=(a.x0+a.x1)/2,cz=(a.z0+a.z1)/2;GRS.l.push({im,s:new THREE.Sphere(new V3(cx,a.y+.2,cz),Math.hypot(a.x1-a.x0,a.z1-a.z0)/2+.5)})}}
const _frs=new THREE.Frustum(),_frm=new THREE.Matrix4();
function grassTick(on){if(on&&GRS.key!==mapId+'|'+(world&&world.uuid))grassBuild();let n=0;
 if(on){_frm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_frs.setFromProjectionMatrix(_frm)}
 for(const g of GRS.l){const v=on&&g.im.parent===world&&g.s.center.distanceTo(camera.position)-g.s.radius<36&&_frs.intersectsSphere(g.s);g.im.visible=v;if(v)n+=g.im.count}DET.n.grass=n}

/* ---- 3a. decals: blood, scorch marks and tyre skids. One instanced mesh per kind (three draw calls in all), each with a cap; the oldest goes
   first. They multiply the ground under them (a white texel leaves it as it was), so they need no sorting and fade by turning white. */
const DCL={k:{},on:false,made:0};
function dclTex(draw){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);draw(g);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
function dclKinds(){if(DCL.k.blood)return;
 const blood=dclTex(g=>{const blob=(x,y,r,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(92,8,10,${a})`);q.addColorStop(.6,`rgba(110,12,14,${a*.8})`);q.addColorStop(1,'rgba(120,14,16,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  blob(64,64,34,.95);for(let i=0;i<9;i++){const a=Math.random()*6.28,d=24+Math.random()*26;blob(64+Math.cos(a)*d,64+Math.sin(a)*d,4+Math.random()*9,.85)}
  for(let i=0;i<26;i++){const a=Math.random()*6.28,d=30+Math.random()*30;g.fillStyle='rgba(80,6,8,.8)';g.beginPath();g.arc(64+Math.cos(a)*d,64+Math.sin(a)*d,1+Math.random()*2.2,0,7);g.fill()}});
 const scorch=dclTex(g=>{const q=g.createRadialGradient(64,64,4,64,64,62);q.addColorStop(0,'rgba(14,11,10,.95)');q.addColorStop(.5,'rgba(30,24,22,.7)');q.addColorStop(1,'rgba(40,34,30,0)');g.fillStyle=q;g.fillRect(0,0,128,128);
  g.strokeStyle='rgba(10,8,8,.5)';g.lineWidth=2;for(let i=0;i<14;i++){const a=Math.random()*6.28;g.beginPath();g.moveTo(64+Math.cos(a)*18,64+Math.sin(a)*18);g.lineTo(64+Math.cos(a)*(44+Math.random()*16),64+Math.sin(a)*(44+Math.random()*16));g.stroke()}});
 const skid=dclTex(g=>{const q=g.createLinearGradient(0,0,128,0);q.addColorStop(0,'rgba(20,20,22,0)');q.addColorStop(.2,'rgba(20,20,22,.7)');q.addColorStop(.8,'rgba(20,20,22,.7)');q.addColorStop(1,'rgba(20,20,22,0)');g.fillStyle=q;g.fillRect(0,0,128,128);
  for(let x=14;x<114;x+=7){g.fillStyle=`rgba(255,255,255,${.12+Math.random()*.18})`;g.fillRect(x,0,2,128)}});
 const mk=(map,cap,life,ro)=>{const m=new THREE.MeshBasicMaterial({map,blending:THREE.MultiplyBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#ifdef USE_INSTANCING_COLOR\n\tdiffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb,vColor.r);\n#endif')};m.customProgramCacheKey=()=>'decal';
  const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),m,cap);im.name='decal';im.frustumCulled=false;im.renderOrder=1;im.count=0;im.visible=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.setColorAt(0,new THREE.Color(0,0,0));im.instanceColor.setUsage(THREE.DynamicDrawUsage);scene.add(im);return{im,cap,life,i:0,age:new Float32Array(cap).fill(1e9),dirty:false}};
 DCL.k.blood=mk(blood,TOUCH?0:48,45);DCL.k.scorch=mk(scorch,16,40);DCL.k.skid=mk(skid,200,40)}
const _do=new THREE.Object3D(),_dc2=new THREE.Color();
function dclAdd(kind,x,y,z,sx,sz,ry){if(!DCL.on)return false;dclKinds();const K=DCL.k[kind];if(!K||!K.cap)return false;const i=K.i;K.i=(i+1)%K.cap;if(K.im.count<K.cap)K.im.count++;
 _do.position.set(x,y+.02,z);_do.rotation.set(0,ry,0);_do.scale.set(sx,1,sz);_do.updateMatrix();K.im.setMatrixAt(i,_do.matrix);K.im.instanceMatrix.needsUpdate=true;
 K.age[i]=0;K.im.setColorAt(i,_dc2.setScalar(1));K.im.instanceColor.needsUpdate=true;DCL.made++;return true}
function dclClear(){for(const k in DCL.k){const K=DCL.k[k];K.im.count=0;K.i=0;K.age.fill(1e9)}}
function dclTick(dt,on){DCL.on=on;if(!DCL.k.blood)return;for(const k in DCL.k){const K=DCL.k[k];K.im.visible=on&&K.im.count>0;if(!on)continue;let ch=false;
 for(let i=0;i<K.im.count;i++){const a=K.age[i];if(a>K.life+1)continue;K.age[i]=a+dt;const f=Math.min(1,(K.life-K.age[i])/4);if(f<1){K.im.setColorAt(i,_dc2.setScalar(Math.max(0,f)));ch=true}}
 if(ch)K.im.instanceColor.needsUpdate=true}}
const dclGround=(x,z,y)=>Math.max(0,groundAt(x,z,.1,y+.3));
/* blood: a small splat under the hit, thrown along the shot; a pool where a zombie falls. At most three new splats per frame (shotgun pellets) */
let dclBudget=3;
{const o=hurtZ;hurtZ=function(z,dmg,dir,head){const r=o.apply(this,arguments);
 if(DCL.on&&dclBudget>0&&z&&z.p&&dmg<1e8&&!z.ally&&(dir||head)&&Math.random()<.75){dclBudget--;const d=dir||{x:0,z:0},k=.4+Math.random()*1.1,x=z.p.x+d.x*k+(Math.random()-.5)*.5,zz=z.p.z+d.z*k+(Math.random()-.5)*.5,s=(.35+Math.random()*.45)*(z.s||1);
  dclAdd('blood',x,dclGround(x,zz,z.p.y),zz,s,s*(.8+Math.random()*.5),Math.random()*6.28)}return r}}
{const o=killZ;killZ=function(z,head){if(DCL.on&&z&&z.p){const s=(1+Math.random()*.6)*(z.s||1);dclAdd('blood',z.p.x,dclGround(z.p.x,z.p.z,z.p.y),z.p.z,s,s*(.75+Math.random()*.4),Math.random()*6.28)}return o.apply(this,arguments)}}
/* scorch marks: at High they join the decal mesh (16 kept, 40 s); below High the old separate marks stay as they were */
{const o=scorch;scorch=function(pos,R){if(DCL.on){const gy=dclGround(pos.x,pos.z,pos.y);if(pos.y-gy>1.6)return;const s=R*1.25;dclAdd('scorch',pos.x,gy,pos.z,s,s,Math.random()*6.28);return}return o.apply(this,arguments)}}
{const o=clearProps;clearProps=function(){dclClear();return o.apply(this,arguments)}}
{const o=buildMap;buildMap=function(){dclClear();SKD.w=null;return o.apply(this,arguments)}}
/* tyre skids: while your car brakes hard or turns hard at speed, each rear wheel lays a dark strip, one piece every ~35 cm */
const SKD={w:null,yaw:0,v:0};
function skidTick(dt){if(!DCL.on||!CAR.on||!CAR.g){SKD.w=null;return}const v=CAR.v,yr=(CAR.yaw-SKD.yaw)/Math.max(dt,1e-3);SKD.yaw=CAR.yaw;const dv=(v-SKD.v)/Math.max(dt,1e-3);SKD.v=v;
 const sk=Math.abs(v)>6&&(dv*Math.sign(v)<-14||Math.abs(yr*v)>15);if(!sk){SKD.w=null;return}
 const sy=Math.sin(CAR.yaw),cy=Math.cos(CAR.yaw),fx=-sy,fz=-cy,rx=cy,rz=-sy,pts=[-1,1].map(s=>[CAR.x-fx*1.3+rx*.78*s,CAR.z-fz*1.3+rz*.78*s]);
 if(!SKD.w){SKD.w=pts;return}
 for(let i=0;i<2;i++){const[a,b]=SKD.w[i],[c,d]=pts[i],L=Math.hypot(c-a,d-b);if(L<.35)continue;dclAdd('skid',(a+c)/2,dclGround((a+c)/2,(b+d)/2,.2),(b+d)/2,.24,L+.05,Math.atan2(c-a,d-b));SKD.w[i]=pts[i]}}

/* ---- 3b. soft particles. Smoke, dust and fire are moved to layer 1 (the grass is on layer 2). At High both are drawn after the world and its
   ambient occlusion, in one short second pass: the particles read the resolved depth and fade each pixel by how close it is to what is behind
   it, and the grass is not darkened by the occlusion (thin blades on the ground look like deep corners to it). Everywhere else the camera sees
   layers 1 and 2 in the one main pass, with the shaders the game always had. */
const SOFT={U:{sDp:{value:null},sPj:{value:new THREE.Vector2()},sRs:{value:new THREE.Vector2()}},mats:new Set()};
function softObc(s){if(!DET.softOn)return;const add=this.blending===THREE.AdditiveBlending,r=this.userData.softR||.7;Object.assign(s.uniforms,SOFT.U);
 s.fragmentShader='uniform sampler2D sDp;uniform vec2 sPj,sRs;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',
  '{float sd=texture2D(sDp,gl_FragCoord.xy*sRs).r,sZ=sPj.y/(sd*2.-1.+sPj.x),fZ=sPj.y/(gl_FragCoord.z*2.-1.+sPj.x),sf=clamp((sZ-fZ)/'+r.toFixed(2)+',0.,1.);sf*=sf*(3.-2.*sf);'+(add?'gl_FragColor.rgb*=sf;':'gl_FragColor.a*=sf;')+'}\n#include <tonemapping_fragment>')}
function softReg(o,r){if(TOUCH||!o||o.userData.soft)return;o.userData.soft=1;o.layers.set(1);const m=o.material;if(!m||m.userData.soft)return;m.userData.soft=1;m.userData.softR=r;
 const add=m.blending===THREE.AdditiveBlending?1:0;m.onBeforeCompile=softObc;m.customProgramCacheKey=()=>DET.softOn?'soft'+r+add:'';if(DET.softOn)m.needsUpdate=true;
 SOFT.mats.add(m);m.addEventListener('dispose',()=>SOFT.mats.delete(m))}
function softScan(){let n=0;const v=o=>{if(o.visible)n++};
 for(const s of smokes){softReg(s,.9);v(s)}for(const q of glows){softReg(q.s,.5);if(q.s.parent)v(q.s)}
 for(const f of mapFx)if(f.type==='fire'&&f.sp)for(const s of f.sp){softReg(s,.45);v(s)}
 if(typeof ATM!=='undefined')for(const L of ATM.layers){softReg(L.pts,.35);v(L.pts)}return n}
function softSet(on){if(on===DET.softOn)return;DET.softOn=on;for(const m of SOFT.mats)m.needsUpdate=true}

/* ---- every frame, just before the scene is drawn */
function detPre(dt){WND.value=(WND.value+dt)%1e4;DET.dt=dt||1/60;dclBudget=3;if(TOUCH)return;
 if(!DET.okk){DET.okk=1;DET.ok=PP.cap();camera.layers.enable(1);camera.layers.enable(2)}
 const hi=detHigh();DET.want=hi&&DET.ok&&PP.on();if(!DET.want&&(DX.pr||DX.lh))dxFree();grassTick(hi&&!!DET.F.grass);dclTick(dt,hi&&!!DET.F.decals);skidTick(dt);
 const n=softScan();DET.n.soft=n;DET.late=DET.want&&PP.depthOn();softSet(DET.late&&!!DET.F.soft);
 /* lights must be on layer 2 to light the grass in the second pass: checked every half second for lights that came since */
 if(DET.late&&DET.n.grass&&++DET.lc%30===1)scene.traverse(o=>{if(o.isLight)o.layers.enable(2)});
 camera.layers.mask=DET.late?1:7}
/* ---- right after the world (and Phase 10c's occlusion) is drawn, before the gun: puddles, the soft particle pass, then the lens effects */
const DX={pr:null,lh:null,t:0};
function detPost(){if(TOUCH||!DET.want||!PP.depthOn()){if(DX.pr||DX.lh)dxFree();DET.on.puddle=DET.on.dof=DET.on.mb=false;return}
 const X=PP.x,rt=X.rt(),[w,h]=X.size(),e=camera.projectionMatrix.elements;
 DU.pj.value.set(e[0],e[5],e[10],e[14]);DU.k1.value.set(2/w,2/h,1/e[0],1/e[5]);DU.sz.value.set(w,h);DU.dp.value=rt.depthTexture;DU.col.value=rt.texture;DU.cw.value.copy(camera.matrixWorld);
 DET.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 /* the second pass: grass and soft particles. The scene graph is not updated again and the shadow maps are not redrawn */
 if(DET.late&&(DET.n.soft||DET.n.grass)){SOFT.U.sDp.value=rt.depthTexture;SOFT.U.sPj.value.set(e[10],e[14]);SOFT.U.sRs.value.set(1/w,1/h);
  const au=scene.autoUpdate,SM=renderer.shadowMap,sa=SM.autoUpdate,sn=SM.needsUpdate;scene.autoUpdate=false;SM.autoUpdate=false;SM.needsUpdate=false;camera.layers.mask=6;renderer.setRenderTarget(rt);
  try{renderer.render(scene,camera)}finally{camera.layers.mask=1;scene.autoUpdate=au;SM.autoUpdate=sa;SM.needsUpdate=sn}}
 try{puddlePass(X,rt,w,h)}catch(er){DET.F.puddle=0;console.warn('Puddles off: '+er.message)}
 if(!DET.lensBad)try{lensPass(X,rt,w,h)}catch(er){DET.lensBad=1;DET.on.dof=DET.on.mb=false;console.warn('Lens effects off: '+er.message)}
 DET.prevVP.copy(DET.vp);DET.hasPrev=true;renderer.setRenderTarget(rt)}
function dxFree(){for(const k of['pr','lh'])if(DX[k]){DX[k].dispose();DX[k]=null}}
function dxTarget(k,w,h){const hw=Math.max(1,w+1>>1),hh=Math.max(1,h+1>>1);let t=DX[k];
 if(!t){t=DX[k]=new THREE.WebGLRenderTarget(hw,hh,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.HalfFloatType,depthBuffer:false,stencilBuffer:false})}
 else if(t.width!==hw||t.height!==hh)t.setSize(hw,hh);return t}
/* shared uniforms and GLSL: view-space position from the depth texture (as in the occlusion), world position, and the puddle pattern */
const DU={dp:{value:null},col:{value:null},pj:{value:new THREE.Vector4()},k1:{value:new THREE.Vector4()},sz:{value:new THREE.Vector2()},cw:{value:new THREE.Matrix4()},
 nv:{value:new V3()},wet:{value:0},tm:{value:0},fog:{value:new THREE.Color()},pr:{value:null},pvp:{value:new THREE.Matrix4()},k:{value:0},foc:{value:0}};
const DGL='precision highp sampler2D;uniform sampler2D dp,col;uniform vec4 pj,k1;uniform vec2 sz;uniform mat4 cw;varying vec2 vUv;'+
 'float zOf(float d){return -pj.w/(d*2.-1.+pj.z);}vec3 posAt(ivec2 p){float z=zOf(texelFetch(dp,p,0).r);vec2 n=(vec2(p)+.5)*k1.xy-1.;return vec3(n*k1.zw*(-z),z);}';
const PGL='uniform float wet,tm;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}'+
 /* puddles lie on the road (the ground at y 0, not the raised pavements), in patches from two octaves of noise; more and bigger the wetter it is */
 'float pmask(vec3 W,float dist){if(W.y>.035||W.y<-.05||dist>70.)return 0.;float n=vn(W.xz*.16)*.68+vn(W.xz*.55+17.)*.32;'+
 'return smoothstep(.66-.1*wet,.7-.1*wet,n)*smoothstep(0.,.3,wet)*(1.-smoothstep(50.,70.,dist));}';
let pudM=null,pudC=null;
function puddleShaders(X){
 /* the reflection, at half width and height: from each puddle pixel a ray goes up off the water and marches through the depth buffer
    (24 steps that grow longer, then 4 halving steps); what it hits is read from the picture so far. Misses that run into the sky take the sky */
 pudM=X.mk(DU,DGL+PGL+'uniform vec3 nv;'+
  'void main(){ivec2 T=ivec2(gl_FragCoord.xy)*2,S=ivec2(sz)-1;T=min(T,S);float d=texelFetch(dp,T,0).r;if(d>=.99999){gl_FragColor=vec4(0.);return;}'+
  'vec3 P=posAt(T),W=(cw*vec4(P,1.)).xyz;if(pmask(W,-P.z)<.002){gl_FragColor=vec4(0.);return;}'+
  'vec3 R=reflect(normalize(P),nv);float t=.15,st=.3;vec2 uv=vec2(-1.),lu=vec2(-1.);bool hit=false;'+
  'for(int i=0;i<24;i++){vec3 Q=P+R*t;if(Q.z>-.06)break;vec2 u=vec2(Q.x*pj.x,Q.y*pj.y)/(-Q.z)*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;lu=u;'+
   'float sd=texelFetch(dp,ivec2(min(u*sz,sz-1.)),0).r;if(sd<.99999){float sz2=-zOf(sd),rz=-Q.z;if(rz>sz2+.03&&rz-sz2<max(.6,st*1.6)){'+
    'float a=t-st,b=t;for(int j=0;j<4;j++){float m=(a+b)*.5;vec3 M=P+R*m;vec2 mu=vec2(M.x*pj.x,M.y*pj.y)/(-M.z)*.5+.5;if(-M.z>-zOf(texelFetch(dp,ivec2(min(clamp(mu,0.,1.)*sz,sz-1.)),0).r))b=m;else a=m;}'+
    'vec3 B=P+R*b;uv=vec2(B.x*pj.x,B.y*pj.y)/(-B.z)*.5+.5;hit=true;break;}}t+=st;st*=1.17;}'+
  'if(!hit&&lu.x>=0.&&texelFetch(dp,ivec2(min(lu*sz,sz-1.)),0).r>=.99999){uv=lu;hit=true;}if(!hit){gl_FragColor=vec4(0.);return;}'+
  'vec2 e=min(uv,1.-uv);float c=smoothstep(0.,.08,e.x)*smoothstep(0.,.1,e.y)*(1.-smoothstep(40.,80.,t));gl_FragColor=vec4(texture2D(col,uv).rgb*c,c);}');
 /* the puddles themselves, at full size over the road: the reflection where the ray found something, the fog colour of the night sky where
    it did not, a little ripple, and a Fresnel term (more mirror the flatter you look) */
 pudC=X.mk(DU,DGL+PGL+'uniform sampler2D pr;uniform vec3 nv,fog;'+
  'void main(){ivec2 f=ivec2(gl_FragCoord.xy);float d=texelFetch(dp,f,0).r;if(d>=.99999){gl_FragColor=vec4(0.);return;}vec3 P=posAt(f),W=(cw*vec4(P,1.)).xyz;float m=pmask(W,-P.z);'+
  'if(m<.002){gl_FragColor=vec4(0.);return;}vec2 rp=vec2(vn(W.xz*7.+tm*.9)-.5,vn(W.zx*7.-tm*.7)-.5)*.006;vec4 r=texture2D(pr,vUv+rp);vec3 rc=r.rgb+fog*(1.-r.a);'+
  'float c=max(dot(-normalize(P),nv),0.),F=.32+.6*pow(1.-c,4.);gl_FragColor=vec4(rc*vec3(.8,.84,.9),m*F);}');
 pudC.transparent=true;pudC.blending=THREE.NormalBlending}
function puddlePass(X,rt,w,h){const wet=DET.force.wet>=0?DET.force.wet:(mapId==='metro'&&!inVoid&&typeof NL!=='undefined'?NL.wet:0),on=!!DET.F.puddle&&wet>.05&&(mapId==='metro'||DET.force.wet>=0);DET.on.puddle=on;
 if(!on){if(DX.pr&&++DX.t>120){DX.pr.dispose();DX.pr=null}return}DX.t=0;if(!pudM)puddleShaders(X);
 DU.nv.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);DU.wet.value=wet;DU.tm.value=T;DU.fog.value.copy(scene.fog.color);
 const pr=dxTarget('pr',w,h);X.pass(pudM,pr);DU.pr.value=pr.texture;X.pass(pudC,rt);
 if(!DX.pv){DX.pv=1;dxCheck([pudM,pudC],'puddle')}}
/* the first time a shader is used: if it did not compile, that effect switches itself off and the game carries on */
function dxCheck(ms,what){for(const m of ms){const q=renderer.properties.get(m).currentProgram;if(!q||q.diagnostics&&q.diagnostics.runnable===false)throw new Error('the '+what+' shader did not compile')}}
/* ---- 4. lens effects, drawn into the scene target before the gun, so the gun in your hands stays sharp */
let dofB=null,dofC=null,mbM=null;
function lensShaders(X){
 /* depth of field: a half-size blurred copy (a 16-tap disc), then laid over the picture by how far each pixel is from the focus. The focus is the
    nearest of five depths around the crosshair, read in the shader, so nothing is read back to the CPU */
 dofB=X.mk(DU,'uniform sampler2D col;uniform vec2 sz;varying vec2 vUv;void main(){vec2 px=2./sz;vec3 c=vec3(0.);for(int i=0;i<16;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.5)*.9;c+=texture2D(col,vUv+vec2(cos(a),sin(a))*r*px).rgb;}gl_FragColor=vec4(c/16.,1.);}');
 dofC=X.mk(DU,DGL+'uniform sampler2D pr;uniform float k;void main(){ivec2 f=ivec2(gl_FragCoord.xy),c=ivec2(sz*.5);float zf=1e4;for(int i=0;i<5;i++){ivec2 o=i==0?ivec2(0):ivec2(i==1?6:i==2?-6:0,i==3?6:i==4?-6:0);zf=min(zf,-zOf(texelFetch(dp,c+o,0).r));}'+
  'float d=texelFetch(dp,f,0).r,z=d>=.99999?1e4:-zOf(d),q=smoothstep(.1,.55,abs(z-zf)/max(min(z,zf),.1));gl_FragColor=vec4(texture2D(pr,vUv).rgb,q*k);}');
 dofC.transparent=true;dofC.blending=THREE.NormalBlending;
 /* motion blur from the camera's own movement: where each pixel was in the last frame (its depth and last frame's view), 8 taps along that path,
    scaled to a 60 FPS frame and kept short */
 mbM=X.mk(DU,DGL+'uniform mat4 pvp;uniform float k;void main(){ivec2 f=ivec2(gl_FragCoord.xy);vec3 P=posAt(f);vec4 W=cw*vec4(P,1.),pc=pvp*W;'+
  'vec2 v=(vUv-(pc.xy/pc.w*.5+.5))*k;float L=length(v);if(L>.03)v*=.03/L;vec3 c=texture2D(col,vUv).rgb;if(L*sz.x<.75){gl_FragColor=vec4(c,1.);return;}'+
  'float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c=vec3(0.);for(int i=0;i<8;i++)c+=texture2D(col,vUv+v*((float(i)+j)/8.-.5)).rgb;gl_FragColor=vec4(c/8.,1.);}')}
function lensPass(X,rt,w,h){const play=state==='play',wp=W[cur]||{};
 let dk=DET.force.dof>=0?DET.force.dof:play&&ST.dof!==false&&wp.scope?Math.min(1,Math.max(0,(adsB-.55)/.4)):0;
 let mk=DET.force.mb>=0?DET.force.mb:play&&ST.mb!==false?Math.max(spB*.8,CAR.on?Math.min(1,Math.max(0,(Math.abs(CAR.v)-9)/12)):0):0;
 DET.on.dof=dk>.01;DET.on.mb=mk>.01&&DET.hasPrev&&!DET.on.dof;if(!DET.on.dof&&!DET.on.mb){if(DX.lh&&++DX.lt>120){DX.lh.dispose();DX.lh=null}return}DX.lt=0;if(!dofB)lensShaders(X);
 if(DET.on.dof){const t=dxTarget('lh',w,h);X.pass(dofB,t);DU.pr.value=t.texture;DU.k.value=dk;X.pass(dofC,rt)}
 else{DU.pvp.value.copy(DET.prevVP);DU.k.value=.45*mk*Math.min(2,Math.max(.5,(1/60)/DET.dt));X.pass(mbM,rt)}
 if(DET.on.dof&&!DX.cd){DX.cd=1;dxCheck([dofB,dofC],'depth of field')}if(DET.on.mb&&!DX.cm){DX.cm=1;dxCheck([mbM],'motion blur')}}
/* the F3 overlay line */
function detLabel(){if(TOUCH)return'sway only (phone)';if(!DET.want&&!detHigh())return'off (below High)';const o=DET.on,k=DCL.k;
 return'grass '+DET.n.grass+'  soft '+(DET.softOn?DET.n.soft:'off')+'  decals '+(DCL.on&&k.blood?k.blood.im.count+'/'+k.scorch.im.count+'/'+k.skid.im.count:DCL.on?'0':'off')+'  puddles '+(o.puddle?'on':'off')+'  '+(o.dof?'DoF':o.mb?'blur':'lens idle')}
/* for developers (tests/detail.mjs) */
window.__duskDetail={state:()=>({ok:DET.ok,want:DET.want,hold:DET.hold,lv:QL.lv,depth:PP.depthOn(),soft:DET.softOn,softN:DET.n.soft,grass:DET.n.grass,lawns:GRS.l.length,
  clumps:GRS.l.reduce((a,g)=>a+g.im.count,0),decals:DCL.on,dec:Object.fromEntries(Object.entries(DCL.k).map(([k,K])=>[k,K.im.count])),caps:Object.fromEntries(Object.entries(DCL.k).map(([k,K])=>[k,K.cap])),
  puddle:DET.on.puddle,dof:DET.on.dof,mb:DET.on.mb,st:{dof:ST.dof,mb:ST.mb},targets:{pr:!!DX.pr,lh:!!DX.lh},mask:camera.layers.mask,wind:WND.value}),
 hold:b=>{DET.hold=!!b},set:(k,v)=>{if(k==='dof'||k==='mb')ST[k]=!!v;else DET.F[k]=v?1:0},force:(k,v)=>{DET.force[k]=v},
 /* the real game paths: hit or kill the nearest zombie (blood), a scorch mark, get in or out of your car (skids) */
 hit:kill=>{let b=null,d=1e9;for(const z of zombies){const q=Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z);if(q<d){d=q;b=z}}if(!b)return null;const dir={x:(b.p.x-P.pos.x)/(d||1),z:(b.p.z-P.pos.z)/(d||1)};hurtZ(b,kill?b.hp+1:1,dir,false);return[b.p.x,b.p.z]},
 scorch:(x,z,R)=>{scorch(new V3(x,.3,z),R||3)},car:on=>{if(on)carEnter();else carExit();return CAR.on},carAt:()=>CAR.g?[CAR.x,CAR.z,CAR.yaw,CAR.v]:null,
 puddleRead(){if(!DX.pr)return null;const t=DX.pr,W=t.width,H=t.height,b=new Uint16Array(W*H*4);renderer.readRenderTargetPixels(t,0,0,W,H,b);let n=0,a=0;
  for(let i=0;i<W*H;i++){const q=b[i*4+3],e=q>>10&31,v=e?Math.pow(2,e-15)*(1+(q&1023)/1024):(q&1023)/16777216;if(v>.02){n++;a+=v}}return{w:W,h:H,hit:n/(W*H),mean:n?a/n:0}},
 decal:(kind,n,x,z)=>{let c=0;for(let i=0;i<n;i++)if(dclAdd(kind,x+Math.cos(i)*i*.03,0,z+Math.sin(i)*i*.03,1,1,i))c++;return c},clear:dclClear};
