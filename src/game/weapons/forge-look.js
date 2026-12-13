/* ---------- Arcane Forge looks: the gun model changes with each forge level ----------
   Built on the cached buildGun() model: a separate "deco" group is added to the gun (or to each blade of a dual weapon), so hands,
   ADS offsets, scopes, attachments, reload pivots and the muzzle stay exactly as built. A new level rebuilds the deco and disposes the
   old one (its own geometries and materials); a new match removes it.
   I: energy coils round the barrel, glowing trim lines on the body in the level colour.
   II: + heavier shroud at the muzzle, side fins, a small floating core that pulses when you fire.
   III: + armour plates, a bigger core, runes orbiting the barrel (not on phones) and a bigger muzzle flash in the level colour.
   Each gun adds its own theme from level I: Storm Wyrm lightning arcs, Dragon Rifle blue flame vents and scale plates, sniper ice
   crystals, swords a longer glowing blade, and so on (FGL_TH). Phones get fewer parts and no orbiting runes.
   Taking a gun back from the forge plays a short reveal: it rises and spins in front of you with a flash, then settles in your hands. */
const FGL_TH={pistol:{c:0xff8a3a,k:'ember'},smg:{c:0x7fe0ff,k:'ring'},ar:{c:0x9fd0ff,k:'ring'},shotgun:{c:0xff6a1a,k:'ember'},sniper:{c:0xbfe8ff,k:'ice'},
 minigun:{c:0xffc04a,k:'spin'},plasma:{c:0x5ff0ff,k:'ring'},revolver:{c:0x9fe8ff,k:'arc'},rocket:{c:0xff7a3a,k:'fin'},dragon:{c:0x4fb0ff,k:'vent'},storm:{c:0x9fe8ff,k:'arc'},
 void:{c:0xb35bff,k:'blade'},great:{c:0xffa040,k:'blade'},twin:{c:0xd090ff,k:'blade'}};
const FGL={rv:null,inner:null,flash:null,_m:new THREE.Matrix4(),_m2:new THREE.Matrix4(),_b:new THREE.Box3(),_v:new V3()};
/* gun-space box of the model's own meshes (no hands, camo or deco) */
function fglBox(root){root.updateMatrixWorld(true);FGL._m.copy(root.matrixWorld).invert();const bb=new THREE.Box3();
 root.traverse(o=>{if(!o.isMesh||o.userData.hand||o.userData.fgo||!o.geometry)return;let p=o.parent;while(p&&p!==root){if(p.userData.fgd)return;p=p.parent}
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();FGL._b.copy(o.geometry.boundingBox).applyMatrix4(FGL._m2.multiplyMatrices(FGL._m,o.matrixWorld));bb.union(FGL._b)});return bb}
function fglClear(id){const G0=gunCache[id];if(!G0||!G0.fgd)return;for(const d of G0.fgd){d.parent&&d.parent.remove(d);d.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}G0.fgd=null;
 if(G0.fgFl){G0.flash.material.color.setHex(G0.fgFl[0]);G0.flash.scale.setScalar(1);G0.fgFl=null}}
/* build the deco for level l on one root (the gun group, or one blade of a dual weapon) */
function fglBuild(id,l,root,mz,melee){const col=FG_COL[l],th=FGL_TH[id]||{c:col,k:'ring'},d=new THREE.Group();d.userData.fgd=1;root.add(d);
 const bb=fglBox(root),sz=bb.getSize(new V3()),ce=bb.getCenter(new V3()),lo=TOUCH,
  glowM=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}),
  metal=new THREE.MeshStandardMaterial({color:0x2a2838,metalness:.8,roughness:.35,emissive:col,emissiveIntensity:.12}),
  trim=glowM(col),acc=glowM(th.c),mesh=(g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.userData.fgo=1;d.add(o);return o};
 const parts={d,spin:[],orb:[],core:null,arc:null,vent:[]};
 if(melee){/* swords: a longer glowing blade along the longest axis, past the tip */
  const ax=sz.x>sz.y&&sz.x>sz.z?'x':sz.y>sz.z?'y':'z',len=sz[ax]*(.25+.15*l),w=Math.max(.012,Math.min(sz.x,sz.y,sz.z)*.5),bg=new THREE.BoxGeometry(ax==='x'?len:w,ax==='y'?len:w,ax==='z'?len:w*.4);
  const tip=ce.clone();tip[ax]=(ax==='z'?bb.min.z:bb.max[ax])+(ax==='z'?-len/2:len/2);mesh(bg,acc,tip.x,tip.y,tip.z);
  const edge=new THREE.BoxGeometry(ax==='x'?sz.x:.004,ax==='y'?sz.y:.004,ax==='z'?sz.z:.004);for(const s of[-1,1]){const p=ce.clone();const o=ax==='x'?'y':'x';p[o]+=s*w*.9;mesh(edge,trim,p.x,p.y,p.z)}
  if(l>=2){const cg=new THREE.OctahedronGeometry(.018+.008*l);parts.core=mesh(cg,glowM(col),ce.x,ce.y,ce.z)}
  if(l>=3&&!lo){const rg=new THREE.OctahedronGeometry(.008);for(let i=0;i<5;i++)parts.orb.push({o:mesh(rg,glowM(i%2?col:th.c),0,0,0),a:i/5*6.283,r:Math.max(sz.x,sz.z)*.7+.03,y:ce.y,c:ce})}
  return parts}
 const y0=.02,zb=Math.min(-.02,mz*.45),zm=mz,blen=zb-zm,r=Math.max(.022,Math.min(.045,sz.y*.18));
 /* level I: coils round the barrel and trim lines on both sides of the body */
 const n=lo?2:3+l,tg=new THREE.TorusGeometry(r,.0045,5,lo?10:16);for(let i=0;i<n;i++){const o=mesh(tg,trim,0,y0,zb-blen*(.15+.7*i/Math.max(1,n-1)));parts.spin.push(o)}
 const tl=new THREE.BoxGeometry(.003,.004,Math.max(.05,sz.z*.7));for(const s of[-1,1])mesh(tl,trim,ce.x+s*(sz.x/2+.002),ce.y+sz.y*.15,ce.z);
 if(!lo){const tl2=new THREE.BoxGeometry(.003,.003,Math.max(.04,sz.z*.45));for(const s of[-1,1])mesh(tl2,trim,ce.x+s*(sz.x/2+.002),ce.y-sz.y*.2,ce.z+sz.z*.1)}
 /* level II: shroud, fins, a floating core that pulses on each shot */
 if(l>=2){mesh(new THREE.CylinderGeometry(r*1.35,r*1.5,.08,lo?8:12,1,true),metal,0,y0,zm+.05,Math.PI/2);mesh(new THREE.TorusGeometry(r*1.45,.006,5,lo?10:18),acc,0,y0,zm+.01);
  const fg=new THREE.BoxGeometry(.004,.035,.09);for(const s of[-1,1])mesh(fg,metal,s*(sz.x/2+.012),ce.y+.01,ce.z-sz.z*.15,0,0,s*.35);
  parts.core=mesh(new THREE.OctahedronGeometry(l>=3?.026:.016),glowM(th.c),0,bb.max.y+.04,ce.z)}
 /* level III: armour plates, bigger core (above), orbiting runes, a bigger muzzle flash in the level colour */
 if(l>=3){const pg=new THREE.BoxGeometry(.008,sz.y*.55,sz.z*.35);for(const s of[-1,1]){mesh(pg,metal,s*(sz.x/2+.006),ce.y,ce.z+sz.z*.12);if(!lo)mesh(pg,metal,s*(sz.x/2+.006),ce.y-.004,ce.z-sz.z*.22)}
  mesh(new THREE.BoxGeometry(sz.x*.7,.008,sz.z*.4),metal,ce.x,bb.max.y+.005,ce.z+sz.z*.1);
  if(!lo){const rg=new THREE.PlaneGeometry(.018,.018);for(let i=0;i<6;i++){const m=new THREE.MeshBasicMaterial({map:flashT,color:i%2?col:th.c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});parts.orb.push({o:mesh(rg,m,0,0,0),a:i/6*6.283,r:r*2.6,y:y0,c:new V3(0,y0,zb-blen*.5)})}}}
 /* the gun's own theme */
 const k=th.k;
 if(k==='ice'){const ig=new THREE.ConeGeometry(.007,.03,4),im=glowM(0xbfe8ff);for(let i=0;i<(lo?3:4+l*2);i++){const a=i*2.4;mesh(ig,im,Math.cos(a)*r*1.1,y0+Math.sin(a)*r*1.1,zb-blen*(.2+.6*((i*.37)%1)),Math.sin(a)*1.2,0,-Math.cos(a)*1.2)}}
 else if(k==='vent'){const vg=new THREE.ConeGeometry(.012,.05,6),vm=glowM(0x4fb0ff);for(let i=0;i<(lo?2:2+l);i++)for(const s of[-1,1])parts.vent.push(mesh(vg,vm,s*(sz.x/2+.01),ce.y+.01,ce.z-i*.05,0,0,-s*Math.PI/2));
  if(l>=2){const sg=new THREE.BoxGeometry(.018,.004,.022),sm=new THREE.MeshStandardMaterial({color:0x1d3a5a,metalness:.7,roughness:.4,emissive:0x2a6aff,emissiveIntensity:.3});for(let i=0;i<(lo?4:8);i++)mesh(sg,sm,(i%2-.5)*.02,bb.max.y+.003,ce.z+sz.z*.3-i*.025,0,.785,0)}}
 else if(k==='arc'){const ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(new Float32Array(lo?9:15),3));const al=new THREE.Line(ag,new THREE.LineBasicMaterial({color:th.c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));al.userData.fgo=1;al.frustumCulled=false;d.add(al);parts.arc={o:al,a:new V3(0,bb.max.y,ce.z),b:new V3(0,y0,zm),t:0}}
 else if(k==='ember'){const eg=new THREE.SphereGeometry(.006,6,4),em=glowM(th.c);for(let i=0;i<(lo?2:3+l);i++)parts.vent.push(mesh(eg,em,(i%2?1:-1)*(sz.x/2+.004),ce.y+.012,ce.z-i*.03))}
 else if(k==='fin'){const fg=new THREE.BoxGeometry(.004,.05,.06);for(let i=0;i<4;i++){const a=i*Math.PI/2;mesh(fg,metal,Math.cos(a)*r*1.6,y0+Math.sin(a)*r*1.6,ce.z+sz.z*.3,0,0,a)}}
 else if(k==='spin'){const rg=new THREE.TorusGeometry(r*1.5,.008,5,lo?12:20);parts.spin.push(mesh(rg,acc,0,y0,zm+.06))}
 if(l>=3){const G0=gunCache[id];if(G0&&!G0.fgFl){G0.fgFl=[G0.flash.material.color.getHex()];G0.flash.material.color.setHex(col);G0.flash.scale.setScalar(1.6)}}
 return parts}
function fglLook(id,l){fglClear(id);const G0=gunCache[id];if(!G0||!l)return;const melee=!!W[id].melee;G0.fgd=[];G0.fgp=[];
 const roots=G0.R&&G0.L?[G0.R,G0.L]:[G0.g];for(const rt of roots){const p=fglBuild(id,l,rt,G0.muzzle.position.z,melee);G0.fgd.push(p.d);G0.fgp.push(p)}}
{const o=fgCamoSet;fgCamoSet=function(id,l=FG.lv[id]||0){fglClear(id);const r=o.apply(this,arguments);fglLook(id,l);return r}}
/* per frame: coils turn, runes orbit, the core pulses with each shot, arcs crackle, vents flicker; and the reveal */
function fglTick(dt){if(G&&G.fgp)for(const p of G.fgp){for(const o of p.spin)o.rotation.z+=dt*3;
  for(const q of p.orb){q.a+=dt*2.2;q.o.position.set(q.c.x+Math.cos(q.a)*q.r,q.y+Math.sin(q.a)*q.r,q.c.z+Math.sin(q.a*1.3)*.02);q.o.rotation.z=q.a}
  if(p.core){const s=1+Math.max(0,flashT0)*12+Math.sin(T*4)*.08;p.core.scale.setScalar(s);p.core.rotation.y+=dt*2}
  for(const v of p.vent)v.scale.setScalar(.75+Math.random()*.5);
  if(p.arc&&(p.arc.t-=dt)<=0){p.arc.t=rand(.05,.14);const a=p.arc.o.geometry.attributes.position,n=a.count;for(let i=0;i<n;i++){const k=i/(n-1);FGL._v.lerpVectors(p.arc.a,p.arc.b,k);if(i&&i<n-1){FGL._v.x+=rand(-.025,.025);FGL._v.y+=rand(-.02,.02)}a.setXYZ(i,FGL._v.x,FGL._v.y,FGL._v.z)}a.needsUpdate=true;p.arc.o.visible=Math.random()<.75}}
 fglRevTick(dt)}
/* the reveal: the gun goes into a pivot under the gun camera, rises and spins once with a flash, then comes back to the normal pose */
function fglReveal(){if(!G||FGL.rv)return;const outer=new THREE.Group(),inner=new THREE.Group();outer.add(inner);gunCam.add(outer);gunCam.remove(G.g);inner.add(G.g);
 const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:FG_COL[FG.lv[cur]||1],blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:1}));outer.add(fl);
 FGL.rv={t:0,dur:.9,outer,inner,fl,g:G.g}}
function fglRevEnd(){const r=FGL.rv;if(!r)return;FGL.rv=null;r.inner.remove(r.g);if(G&&G.g===r.g)gunCam.add(r.g);gunCam.remove(r.outer);r.fl.material.dispose()}
function fglRevTick(dt){const r=FGL.rv;if(!r)return;r.t+=dt;const k=Math.min(1,r.t/r.dur),c=r.g.position,e=1-Math.pow(1-k,3);
 r.outer.position.set(c.x,c.y-.25*(1-e),c.z);r.inner.position.set(-c.x,-c.y,-c.z);r.outer.rotation.set(0,(1-e)*Math.PI*2,(1-e)*.3);
 r.fl.position.set(0,0,0);r.fl.scale.setScalar(.25+.6*Math.sin(k*Math.PI));r.fl.material.opacity=Math.max(0,1-k*1.2);if(k>=1)fglRevEnd()}
{const o=fgTake;fgTake=function(quiet){const was=FG.hold,r=o.apply(this,arguments);if(was&&!quiet&&G&&cur===was)fglReveal();return r}}
{const o=equip;equip=function(){if(FGL.rv)fglRevEnd();return o.apply(this,arguments)}}
{const o=fgTick;fgTick=function(dt){const r=o.apply(this,arguments);fglTick(dt);return r}}
{const o=reset;reset=function(){fglRevEnd();return o.apply(this,arguments)}}
