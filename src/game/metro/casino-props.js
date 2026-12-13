/* ---------- Grand Casino props: code-built casino models, from docs/superpowers/specs/2026-12-13-casino-props-look.md.
   A small kit: shared materials, textures and geometries (cpMat/cpTex/cpGeo), static parts merged per material across every
   copy (cpPart → one draw call per material), repeats with their own colour or motion as InstancedMesh (cpInst).
   build.js keeps the solid collision boxes and calls the builders; cpFlush makes the meshes once the casino is built.
   cpTick animates only while the player is inside the casino, and only the props on the player's floor.
   cpClear frees everything when Metro City is rebuilt. Phones (TOUCH) get a simpler version of every prop. ---------- */
const CP={live:{geo:0,tex:0,mat:0},seen:new WeakSet(),g:[],tick:[],geo:{},mat:{},tex:{},n:{},S:[],B:new Map(),I:new Map(),im:{},nt:0,at:0,tmp:new THREE.Matrix4(),tc:new THREE.Color()};
const cpGeo=(k,make)=>CP.geo[k]||(CP.geo[k]=make()),cpMat=(k,make)=>CP.mat[k]||(CP.mat[k]=make()),cpTex=(k,make)=>CP.tex[k]||(CP.tex[k]=make());
function cpAdd(o){o.castShadow=o.receiveShadow=false;world.add(o);CP.g.push(o);return o}
/* lit material with the emissive floor (0.1 of the look spec); vc = per-vertex colour, which the emissive floor follows too */
function cpLit(k,col,o={}){return cpMat(k,()=>{const em=new THREE.Color(o.em!=null&&!TOUCH?o.em:col);if(o.em==null||TOUCH)em.multiplyScalar(TOUCH?(o.ef||.3)+.15:(o.ef||.3));let m;
 if(TOUCH)m=new THREE.MeshLambertMaterial({color:col,emissive:em,vertexColors:!!o.vc,transparent:!!o.op,opacity:o.op||1,depthWrite:!o.op});
 else{envBuild();m=new THREE.MeshStandardMaterial({color:col,roughness:o.r!=null?o.r:.5,metalness:mm(o.m||0),emissive:em,vertexColors:!!o.vc,transparent:!!o.op,opacity:o.op||1,depthWrite:!o.op});if(o.env)envReg(m,o.env)}
 if(o.vc)m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = emissive * vColor;')};return m})}
/* unlit glowing material (bulbs, screens, signs): brighter at night through GLOW */
const cpGlow=(k,col,g,o={})=>cpMat(k,()=>{const m=new THREE.MeshBasicMaterial(Object.assign({color:col},o));return g?GLOW.reg(m,g):m});
/* the shared palette (0.2) */
const cpPal=k=>({
 lacq:()=>cpLit('lacq',0x0d0a0c,{m:.1,r:.22,env:.6,em:0x060406}),
 gold:()=>cpLit('gold',0xc9a046,{m:.9,r:.28,env:1,em:0x2a1c04}),
 chrome:()=>cpLit('chrome',0xd8dce4,{m:1,r:.15,env:1.2,em:0x202226}),
 body:()=>cpLit('slotBody',0xffffff,{m:.2,r:.35,env:.5,vc:1})}[k])();
/* merge [geometry, matrix, colour?] parts into one geometry; colours become a vertex colour attribute */
function cpMerge(list){let nv=0,ni=0,vc=false;for(const[q,,c]of list){nv+=q.attributes.position.count;ni+=q.index?q.index.count:q.attributes.position.count;if(c)vc=true}
 const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),col=vc?new Float32Array(nv*3):null,idx=new(nv>65535?Uint32Array:Uint16Array)(ni),v=new V3(),nm=new THREE.Matrix3();let vo=0,io=0;
 for(const[q,m,c]of list){const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv;nm.getNormalMatrix(m);
  for(let i=0;i<P.count;i++){const o=(vo+i)*3;v.fromBufferAttribute(P,i).applyMatrix4(m);pos[o]=v.x;pos[o+1]=v.y;pos[o+2]=v.z;v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor[o]=v.x;nor[o+1]=v.y;nor[o+2]=v.z;
   if(U){uv[(vo+i)*2]=U.getX(i);uv[(vo+i)*2+1]=U.getY(i)}if(col){const k=c||_cpW;col[o]=k.r;col[o+1]=k.g;col[o+2]=k.b}}
  if(q.index){const I=q.index.array;for(let k=0;k<I.length;k++)idx[io+k]=I[k]+vo;io+=I.length}else{for(let k=0;k<P.count;k++)idx[io+k]=vo+k;io+=P.count}vo+=P.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)g.setAttribute('color',new THREE.BufferAttribute(col,3));
 g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();return g}
const _cpW=new THREE.Color(1,1,1);
/* a static part: merged with every other part that uses the same material */
function cpPart(k,mat,geo,m,c,solid){let e=CP.B.get(k);if(!e)CP.B.set(k,e={mat,list:[],solid:false});e.list.push([geo,m,c||null]);if(solid)e.solid=true}
/* a repeated part with its own colour or motion: returns its instance index */
function cpInst(k,geo,mat,m,c){let e=CP.I.get(k);if(!e)CP.I.set(k,e={geo,mat,list:[]});e.list.push([m.clone(),c?new THREE.Color(c):new THREE.Color(1,1,1)]);return e.list.length-1}
function cpFlush(){for(const[k,e]of CP.B){const o=cpAdd(new THREE.Mesh(cpMerge(e.list),e.mat));o.name='cp:'+k;if(e.solid)solids.push(o)}CP.B.clear();
 const s=new THREE.Sphere(),bx=new THREE.Box3(),p=new V3();
 for(const[k,e]of CP.I){const o=new THREE.InstancedMesh(e.geo,e.mat,e.list.length);o.name='cp:'+k;bx.makeEmpty();
  e.list.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c);bx.expandByPoint(p.setFromMatrixPosition(m))});
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);bx.getBoundingSphere(s);if(!e.geo.boundingSphere)e.geo.computeBoundingSphere();s.radius+=e.geo.boundingSphere.radius+.5;
  /* the instanced geometry is used by this mesh only: its bounding sphere covers every instance, so the mesh is culled as a whole */
  e.geo.boundingSphere=s.clone();CP.im[k]=cpAdd(o)}CP.I.clear()
 /* count what the kit owns and is still alive (not disposed): tests check this returns to the same value after each rebuild */
 const track=(o,k)=>{if(!o||CP.seen.has(o))return;CP.seen.add(o);CP.live[k]++;const f=()=>{o.removeEventListener('dispose',f);CP.live[k]--};o.addEventListener('dispose',f)},
  tg=g=>{if(!g)return;if(g.isBufferGeometry)track(g,'geo');else for(const k in g)tg(g[k])};
 for(const o of CP.g)tg(o.geometry);tg(CP.geo);for(const k in CP.tex)track(CP.tex[k],'tex');for(const k in CP.mat)track(CP.mat[k],'mat')}
function cpClear(){for(const o of CP.g){if(o.parent)o.parent.remove(o);const k=solids.indexOf(o);if(k>=0)solids.splice(k,1);if(o.isInstancedMesh)o.dispatchEvent({type:'dispose'});if(o.geometry)o.geometry.dispose()}
 const dg=g=>{if(!g)return;if(g.isBufferGeometry)g.dispose();else for(const k in g)dg(g[k])};dg(CP.geo);for(const k in CP.tex)CP.tex[k].dispose();
 for(const k in CP.mat){const m=CP.mat[k];m.dispose();const i=RFL.list.findIndex(e=>e[0]===m);if(i>=0)RFL.list.splice(i,1)}
 CP.g.length=CP.S.length=CP.tick.length=0;CP.geo={};CP.mat={};CP.tex={};CP.n={};CP.im={};CP.B.clear();CP.I.clear();CP.at=0}
/* a new run (clearWorld) keeps the map: finish any spin at once so nothing is left mid-motion */
function cpStop(){for(const s of CP.S)if(s.sp){s.sp.t0=-1e9;s.fx=null}}
{const o=clearWorld;clearWorld=function(){cpStop();return o.apply(this,arguments)}}
/* loading any other map frees the kit at once (Metro frees it itself at the start of metroBuild) */
{const o=buildMap;buildMap=function(id){if(id!=='metro')cpClear();return o.apply(this,arguments)}}
/* ---------- geometry helpers ---------- */
const cpRR=(p,x,y,w,h,r)=>{p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);return p};
/* extrude a side profile given as (z,y) points along x, centred on x = 0, total width w (bevel inside the outline) */
function cpProfX(pts,w,b,seg){const sh=new THREE.Shape();pts.forEach(([z,y],i)=>i?sh.lineTo(z,y):sh.moveTo(z,y));
 const g=new THREE.ExtrudeGeometry(sh,b?{depth:w-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:4}:{depth:w,bevelEnabled:false,curveSegments:4});
 g.rotateY(-Math.PI/2);g.translate(b?(w-2*b)/2:w/2,0,0);return g}
/* remap a geometry's v (0..1) into an atlas band [v0, v1] */
const cpUV=(g,u0,u1,v0,v1)=>{const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,u0+U.getX(i)*(u1-u0),v0+U.getY(i)*(v1-v0));return g};
const cpCan=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const cpCT=(c,flat)=>{const t=new THREE.CanvasTexture(c);t.anisotropy=flat&&!TOUCH?renderer.capabilities.getMaxAnisotropy():1;return t};
/* ---------- slot machines (look spec 1) ---------- */
const SL_PRO=[[-.32,0],[.33,0],[.33,.10],[.30,.12],[.30,.72],[.42,.77],[.42,.81],[.30,.90],[.30,1.02],[.05,1.02],[.05,1.30],[.30,1.30],[.30,1.50],[.26,1.55],[-.32,1.55]],
 SL_CHK=SL_PRO.filter(([z,y])=>!(y>1.01&&y<1.31)),SL_FRONT=[[.33,0],[.33,.10],[.30,.12],[.30,.72],[.42,.77],[.42,.81],[.30,.90],[.30,1.50],[.26,1.55]],
 SL_RX=[-.2,0,.2],SL_SEG=Math.PI/3,SL_BX=[-.26,-.14,-.02,.10,.24],SL_BC=[0xfff0c0,0xffb030,0x3aff7a,0x3aa0ff,0xff2a3a],SL_TILT=.6435,
 SL_BUL=(()=>{const q=[];for(let i=0;i<6;i++){const x=-.25+i*.1;q.push([x,1.30],[x,1.02])}for(const x of[-.32,.32])q.push([x,1.12],[x,1.20]);return q})(),
 SL_PAL=[new THREE.Color(0xffd24a),new THREE.Color(0xff3a6a),new THREE.Color(0xffe2a0)],SL_DIM=new THREE.Color(0x5a3a10),SL_WHITE=new THREE.Color(0xffffff),
 SL_JP=[new THREE.Color(0xffd24a),new THREE.Color(0xff3a6a),new THREE.Color(0x5ad8ff),new THREE.Color(0x9aff6a)];
/* reel strip: six symbols drawn as vector paths, each turned -90° because the strip runs round the drum */
function cpReelTex(){return cpTex('reel',()=>{const W=TOUCH?384:768,H=W/6,s=H/128,[c,g]=cpCan(W,H);
 const ol=()=>{g.lineWidth=4;g.strokeStyle='#1a0a10';g.stroke()},star=(R,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i&1?r:R;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath()};
 const SYM=[()=>{g.lineWidth=5;g.strokeStyle='#2a7a2a';g.beginPath();g.moveTo(-18,0);g.quadraticCurveTo(-14,-26,4,-40);g.moveTo(20,4);g.quadraticCurveTo(14,-22,4,-40);g.stroke();
   g.fillStyle='#3aa04a';g.beginPath();g.ellipse(18,-42,15,7,-.4,0,7);g.fill();ol();
   for(const[x,y]of[[-18,18],[20,22]]){g.fillStyle='#d0182a';g.beginPath();g.arc(x,y,22,0,7);g.fill();ol();g.fillStyle='#fff';g.beginPath();g.arc(x-8,y-8,5,0,7);g.fill()}},
  ()=>{g.fillStyle='#f2d22a';g.beginPath();g.moveTo(-50,0);g.quadraticCurveTo(-42,-32,0,-32);g.quadraticCurveTo(42,-32,50,0);g.quadraticCurveTo(42,32,0,32);g.quadraticCurveTo(-42,32,-50,0);g.closePath();g.fill();ol();
   g.fillStyle='#fff6a0';g.beginPath();g.ellipse(-12,-14,16,6,-.2,0,7);g.fill()},
  ()=>{g.fillStyle='#e8b020';g.beginPath();g.moveTo(-42,28);g.bezierCurveTo(-30,18,-36,-40,0,-40);g.bezierCurveTo(36,-40,30,18,42,28);g.closePath();g.fill();ol();
   g.beginPath();g.arc(0,-44,6,0,7);g.fill();ol();g.fillStyle='#fff0a0';g.fillRect(-20,-26,6,40);g.fillStyle='#8a5a10';g.beginPath();g.arc(0,34,7,0,7);g.fill();ol()},
  ()=>{star(44,19);g.fillStyle='#2a6ad0';g.fill();ol();star(24,10);g.fillStyle='#5ad8ff';g.fill()},
  ()=>{g.beginPath();g.moveTo(-26,-30);g.lineTo(26,-30);g.lineTo(42,-10);g.lineTo(0,40);g.lineTo(-42,-10);g.closePath();g.fillStyle='#5ad8ff';g.fill();
   g.fillStyle='#2a8ad0';g.beginPath();g.moveTo(0,-10);g.lineTo(42,-10);g.lineTo(0,40);g.closePath();g.fill();
   g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(-42,-10);g.lineTo(42,-10);g.moveTo(-12,-30);g.lineTo(-20,-10);g.lineTo(0,40);g.moveTo(12,-30);g.lineTo(20,-10);g.lineTo(0,40);g.stroke();
   g.beginPath();g.moveTo(-26,-30);g.lineTo(26,-30);g.lineTo(42,-10);g.lineTo(0,40);g.lineTo(-42,-10);g.closePath();ol()},
  ()=>{g.font='bold 104px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#1a0a10';g.shadowOffsetX=g.shadowOffsetY=4;g.fillStyle='#d0182a';g.fillText('7',0,4);
   g.shadowColor='transparent';g.lineWidth=6;g.strokeStyle='#d8b048';g.strokeText('7',0,4);g.fillText('7',0,4)}];
 g.fillStyle='#f6efe0';g.fillRect(0,0,W,H);
 for(let k=0;k<6;k++){g.fillStyle='#c8bfae';g.fillRect(k*H,0,2*s,H);g.save();g.translate((k+.5)*H,H/2);g.rotate(-Math.PI/2);g.scale(s,s);SYM[k]();g.restore()}
 return cpCT(c)})}
/* topper marquees: an atlas of three designs (A 777, B JACKPOT, C VIP), light on dark so the instance colour tints them */
const SL_ARCH=(i)=>{const s=new THREE.Shape(),w=.40-i,b=i;s.moveTo(-w,b);s.lineTo(w,b);s.lineTo(w,.26);s.absellipse(0,.26,w,.14-i,0,Math.PI,false);s.lineTo(-w,b);return s};
function cpMarqTex(){return cpTex('marq',()=>{const W=TOUCH?256:512,H=W/2,[c,g]=cpCan(W,H*3),k=W/512;
 for(let d=0;d<3;d++){g.save();g.translate(0,d*H);g.scale(k,k);const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#3a3a3a');gr.addColorStop(1,'#1a1a1a');g.fillStyle=gr;g.fillRect(0,0,512,256);
  g.fillStyle='#fff';for(let i=0;i<22;i++){const t=i/21;let x,y;if(t<.18){x=.34;y=.05+t/.18*.21}else if(t>.82){x=-.34;y=.05+(1-t)/.18*.21}else{const a=(t-.18)/.64*Math.PI;x=Math.cos(a)*.34;y=.26+Math.sin(a)*.09}
   g.beginPath();g.arc((x+.37)/.74*512,256-(y-.03)/.34*256,6,0,7);g.fill()}
  g.textAlign='center';g.textBaseline='middle';g.shadowColor='#fff';g.shadowBlur=12;g.fillStyle='#fff';
  if(d===0){g.font='bold 150px Georgia,serif';g.fillText('777',256,160)}
  else if(d===1){g.font='bold 92px Georgia,serif';g.fillText('JACKPOT',256,165);g.shadowBlur=6;g.translate(0,0);for(const x of[28,484]){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i&1?6:15;g.lineTo(x+Math.cos(a)*q,120+Math.sin(a)*q)}g.closePath();g.fill()}}
  else{g.font='bold 120px Georgia,serif';g.fillText('VIP',256,118);g.font='bold 64px Arial,sans-serif';g.fillText('500×',256,205)}
  g.restore()}
 return cpCT(c)})}
/* art glass (normal and VIP) and the LED meter, in one atlas: 512 x 512, bands 0..112, 112..224, 224..272 */
function cpArtTex(){return cpTex('art',()=>{const W=TOUCH?256:512,k=W/512,[c,g]=cpCan(W,W);g.scale(k,k);
 for(const[y,t1,t2]of[[0,'GRAND CASINO','3 OF A KIND WINS'],[112,'HIGH LIMIT','500× JACKPOT']]){const gr=g.createLinearGradient(0,y,0,y+112);gr.addColorStop(0,'#2a0610');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,y,512,112);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#d8b048';g.font='bold 44px Georgia,serif';g.fillText(t1,256,y+42);g.fillStyle='#f6efe0';g.font='bold 22px Arial,sans-serif';g.fillText(t2,256,y+86)}
 g.fillStyle='#050505';g.fillRect(0,224,512,48);g.font='bold 26px "Courier New",monospace';g.fillStyle='#ff3030';g.shadowColor='#ff3030';g.shadowBlur=8;g.textBaseline='middle';g.textAlign='center';
 [['CREDIT 8888',100],['BET 10',290],['WIN 0',430]].forEach(([t,x])=>g.fillText(t,x,248));return cpCT(c)})}
const SL_ART=[[1,1-112/512],[1-112/512,1-224/512],[1-224/512,1-272/512]];
function cpSlotGeo(){return cpGeo('slot',()=>{const D=!TOUCH,o={},sl=1,b=D?.012:0;
 o.shell=cpProfX(SL_PRO,.76,b,sl);o.cheek=cpProfX(SL_CHK,.04,0,1);o.notch=[1,-1].map(k=>new THREE.PlaneGeometry(.25,.28).rotateY(k*Math.PI/2).translate(k*.38,1.16,.175));
 {const s=SL_ARCH(0),t=D?.01:0,g=new THREE.ExtrudeGeometry(s,t?{depth:.48-2*t,bevelEnabled:true,bevelThickness:t,bevelSize:t,bevelOffset:-t,bevelSegments:1,curveSegments:10}:{depth:.48,bevelEnabled:false,curveSegments:4});g.translate(0,1.55,-.28+t);o.top=g}
 {const s=new THREE.Shape();cpRR(s,-.34,1.0,.68,.32,.03);s.holes.push(cpRR(new THREE.Path(),-.30,1.04,.60,.24,.02));const t=0;
  const g=new THREE.ExtrudeGeometry(s,t?{depth:.03-2*t,bevelEnabled:true,bevelThickness:t,bevelSize:t,bevelOffset:-t,bevelSegments:1,curveSegments:3}:{depth:.03,bevelEnabled:false,curveSegments:D?3:1});g.translate(0,0,.30+t);o.bezel=g}
 o.cavity=new THREE.PlaneGeometry(.72,.28).translate(0,1.16,.055);o.payline=new THREE.PlaneGeometry(.60,.006).translate(0,1.16,.31);
 o.art=[0,1].map(i=>cpUV(new THREE.PlaneGeometry(.64,.14),0,1,SL_ART[i][1],SL_ART[i][0]).translate(0,1.38,.302));
 o.meter=cpUV(new THREE.PlaneGeometry(.64,.06),0,1,SL_ART[2][1],SL_ART[2][0]).translate(0,.98,.302);
 o.glass=new THREE.PlaneGeometry(.60,.24).translate(0,1.16,.305);
 o.lip=new THREE.BoxGeometry(.76,.015,.015).translate(0,.80,.4275);o.kick=new THREE.BoxGeometry(.84,.03,.01).translate(0,.10,.335);
 /* cheek edge trim: thin strips along each cheek's front edge */
 o.trim=[];if(D)for(let i=0;i<SL_FRONT.length-1;i++){const[z0,y0]=SL_FRONT[i],[z1,y1]=SL_FRONT[i+1],dz=z1-z0,dy=y1-y0,l=Math.hypot(dz,dy),nz=dy/l,ny=-dz/l;
  for(const x of[-.40,.40])o.trim.push(new THREE.BoxGeometry(.046,.012,l+.01).applyMatrix4(mtx(x,(y0+y1)/2+ny*.004,(z0+z1)/2+nz*.004,Math.atan2(-dy,dz))))}
 /* topper rim: a tube along the arch outline at the front edge */
 if(D){const p=[new V3(.40,1.55,.20),new V3(.40,1.68,.20),new V3(.40,1.81,.20)];for(let i=1;i<12;i++){const a=i/12*Math.PI;p.push(new V3(Math.cos(a)*.40,1.81+Math.sin(a)*.14,.20))}p.push(new V3(-.40,1.81,.20),new V3(-.40,1.68,.20),new V3(-.40,1.55,.20));
  o.rim=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p,false,'centripetal'),24,.012,4,false)}
 o.marq=(()=>{const g=new THREE.ShapeGeometry(SL_ARCH(.03),D?10:4);const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,(U.getX(i)+.37)/.74,(U.getY(i)-.03)/.34);g.translate(0,1.55,.205);return g})();
 o.reel=new THREE.CylinderGeometry(.12,.12,.17,D?24:8,1,true).rotateZ(-Math.PI/2);
 o.button=D?cpCap(8):new THREE.CircleGeometry(1,6).rotateX(-Math.PI/2).translate(0,.5,0);
 o.lever=D?cpMerge([[new THREE.CylinderGeometry(.045,.045,.06,10).rotateZ(Math.PI/2),new THREE.Matrix4()],[new THREE.CylinderGeometry(.012,.012,.40,8),mtx(.02,.20,0)]]):cpMerge([[new THREE.CylinderGeometry(.012,.012,.40,4,1,true),mtx(.02,.20,0)],[new THREE.CylinderGeometry(.03,.03,.11,6,1,true).rotateZ(Math.PI/2),mtx(-.015,0,0)]]);/* phone: rod plus a small hub reaching back to the shell side */
 o.ball=(D?new THREE.SphereGeometry(.045,8,6):new THREE.OctahedronGeometry(.05,0)).translate(.02,.40,0);
 o.candle=D?cpMerge([[new THREE.CylinderGeometry(.035,.035,.08,8),mtx(0,.04,0)],[new THREE.CylinderGeometry(.028,.028,.08,8),mtx(0,.12,0)]]):new THREE.CylinderGeometry(.03,.035,.16,6,1,true).translate(0,.08,0);
 o.bulb=new THREE.OctahedronGeometry(.016,0);return o})}
/* a unit cylinder (r 1, h 1) with only its top cap: buttons sit in the deck */
const cpCap=n=>cpMerge([[new THREE.CylinderGeometry(1,1,1,n,1,true),new THREE.Matrix4()],[new THREE.CircleGeometry(1,n).rotateX(-Math.PI/2),mtx(0,.5,0)]]);
/* one slot machine. x, z: world centre of its collision box; face ±1: which way it faces (+z or -z) */
function cpSlot(L,x,z,face,cab,top,gold){const G=cpSlotGeo(),D=!TOUCH,M=mtx(x,L,z,0,face>0?0:Math.PI),put=(k,m,g,c,sol)=>cpPart(k,m,g,M,c,sol),cc=new THREE.Color(cab),i=CP.S.length;
 CP.n.slot=(CP.n.slot||0)+1;
 const gm=cpPal('gold'),ch=cpPal('chrome'),trim=gold?gm:ch,trimK=gold?'gold':'chrome';
 if(gold){put('gold',gm,G.shell,null,1);put('gold',gm,G.top,null,1)}else{put('body',cpPal('body'),G.shell,cc,1);put('body',cpPal('body'),G.top,cc,1)}
 /* cheeks: deep lacquer in the cabinet's own colour (gold on VIP); phones skip them, the shell side has the same profile */
 if(D){const ck=gold?null:cc.clone().multiplyScalar(.35);for(const sx of[-1,1])cpPart(gold?'gold':'body',gold?gm:cpPal('body'),G.cheek,M.clone().multiply(mtx(sx*.40,0,0)),ck,1)}
 else for(const q of G.notch)put(gold?'gold':'body',gold?gm:cpPal('body'),q,gold?null:cc,1);
 for(const t of G.trim)put(trimK,trim,t);put(trimK,trim,G.bezel);if(G.rim)put(trimK,trim,G.rim);put(trimK,trim,G.lip);put('gold',gm,G.kick);
 const cav=cpGlow('cav',0xffffff,1.8,{vertexColors:true});put('cav',cav,G.cavity,new THREE.Color(0x050505));put('cav',cav,G.payline,new THREE.Color(0xff2a3a));
 put('art',cpGlow('art',0xffffff,1.6,{map:cpArtTex()}),G.art[gold?1:0]);if(D)put('art',cpMat('art'),G.meter);
 if(D)put('glass',cpMat('glass',()=>new THREE.MeshBasicMaterial({map:cpTex('glass',()=>{const[c,g]=cpCan(64,32);g.fillStyle='rgba(190,232,255,.08)';g.fillRect(0,0,64,32);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=6;g.beginPath();g.moveTo(8,34);g.lineTo(26,-2);g.stroke();g.lineWidth=2;g.beginPath();g.moveTo(22,34);g.lineTo(40,-2);g.stroke();
  return cpCT(c)}),transparent:true,depthWrite:false})),G.glass);
 const s={i,L,x,z,face,gold,M,sx:x,sz:z+face*1.05,tc:new THREE.Color(top),mc:new THREE.Color(gold?0xffd24a:top),a:[0,0,0],sp:null,fx:null,pull:0,ph:Math.random()*6.28,step:-1};
 const reelM=cpMat('reel',()=>new THREE.MeshBasicMaterial({map:cpReelTex(),color:0xfff6e8}));
 s.ri=SL_RX.map((rx,k)=>{s.a[k]=-((Math.random()*6|0)+.5)*SL_SEG;return cpInst('reel',G.reel,reelM,cpSlotM(s,rx,1.16,.17,s.a[k]))});
 const bm=cpGlow('button',0xffffff,2);s.bi=SL_BX.map((bx,k)=>{const r=k===4?.036:.026;return cpInst('button',G.button,bm,CP.tmp.copy(M).multiply(mtx(bx,.8606,.3642,SL_TILT,0,0,r,.014,r)),SL_BC[k])});
 s.li=cpInst('lever',G.lever,trim,cpSlotLever(s,0));
 s.bl=cpInst('ball',G.ball,cpGlow('ball',0xffffff,1.4),CP.tmp.clone(),gold?0xffd24a:0xe02a2a);
 s.ci=cpInst('candle',G.candle,cpGlow('candle',0xffffff,2.6),CP.tmp.copy(M).multiply(mtx(0,1.94,-.04)),top);
 s.mk=gold?'mqC':CP.S.filter(q=>!q.gold).length%2?'mqB':'mqA';{const d=s.mk==='mqA'?0:s.mk==='mqB'?1:2;
  s.mi=cpInst(s.mk,cpGeo(s.mk,()=>cpUV(G.marq.clone(),0,1,1-(d+1)/3,1-d/3)),cpGlow('marq',0xffffff,1.8,{map:cpMarqTex()}),M,s.mc)}
 if(D){const bu=cpGlow('bulb',0xffffff,2.6);s.wi=SL_BUL.map(([bx,by])=>cpInst('bulb',G.bulb,bu,CP.tmp.copy(M).multiply(mtx(bx,by,.335)),SL_DIM))}
 CP.S.push(s);return{reels:s.ri.map(k=>({mesh:'reel',index:k})),light:{mesh:'candle',index:s.ci},slot:s}}
/* instance matrices: reel k at (rx,ry,rz) turned by angle a about x; the lever about its pivot */
const _cpR=new THREE.Matrix4();
function cpSlotM(s,rx,ry,rz,a){_cpR.makeRotationX(a).setPosition(rx,ry,rz);return CP.tmp.copy(s.M).multiply(_cpR)}
function cpSlotLever(s,p){_cpR.makeRotationX(p).setPosition(.45,1.0,.02);return CP.tmp.copy(s.M).multiply(_cpR)}
/* the slot nearest the player (the one in use) */
function cpNearSlot(){let b=null,bd=2.2;for(const s of CP.S){if(Math.abs(P.pos.y-s.L)>1.2)continue;const d=Math.hypot(P.pos.x-s.sx,P.pos.z-s.sz);if(d<bd){bd=d;b=s}}return b}
/* spin a slot's reels: reel k lands at dur·(620+380k)/1380 s, on result[k] (0..5 in SLS order) */
function cpSpin(spot,dur=1.38,result,attract){const s=typeof spot==='number'?CP.S[spot]:spot&&spot.a?spot:spot?CP.S.find(q=>Math.hypot(q.sx-spot.x,q.sz-spot.z)<.1):cpNearSlot();if(!s)return-1;
 const res=result||[0,1,2].map(()=>Math.random()*6|0),tk=[0,1,2].map(k=>dur*(620+380*k)/1380),run=e=>e<.15?40*e*e:12*(e-.075),ab=[],tg=[];
 for(let k=0;k<3;k++){const tb=tk[k]-.28;ab[k]=s.a[k]+run(tb);let t=-(res[k]+.5)*SL_SEG;t+=6.2832*Math.ceil((ab[k]+1.2-t)/6.2832);tg[k]=t}
 const ch=res.filter(r=>r===0).length,m=res[0]===res[1]&&res[1]===res[2]?slotPay(s.gold)[res[0]]:ch===2?1:0;
 s.sp={t0:performance.now()/1000,a0:s.a.slice(),res:res.slice(),tk,ab,tg,run,m:attract?0:m};return s.i}
/* ---------- the casino tick: only inside the casino, only the player's floor ---------- */
function cpTick(dt){if(CAS.fl<0||!CP.S.length||mapId!=='metro')return;CP.nt++;const now=performance.now()/1000,Lf=CASL[CAS.fl],D=!TOUCH,I=CP.im,c=CP.tc;
 let rd=0,ld=0,cd=0,bd=0,bt=0;
 for(const s of CP.S){if(Math.abs(s.L-Lf)>.5)continue;const sp=s.sp;
  if(sp){const e=now-sp.t0;let done=true;
   for(let k=0;k<3;k++){const tk=sp.tk[k],tb=tk-.28;let a;
    if(e<tb){a=sp.a0[k]+sp.run(Math.max(0,e));done=false}else if(e<tk){const u=(e-tb)/.28;a=sp.ab[k]+(sp.tg[k]+.1-sp.ab[k])*(1-Math.pow(1-u,3));done=false}
    else if(e<tk+.1){const u=(e-tk)/.1;a=sp.tg[k]+.1*(1-u*u*(3-2*u));done=false}else a=sp.tg[k];
    s.a[k]=a;I.reel.setMatrixAt(s.ri[k],cpSlotM(s,SL_RX[k],1.16,.17,a))}rd=1;
   /* lever: pulled 70° in 0.12 s, then springs back with an ease-out-back */
   const p=e<.12?1.2217*Math.max(0,e)/.12:e<.37?1.2217*(1-(()=>{const u=(e-.12)/.25,k1=1.70158,k3=k1+1;return 1+k3*Math.pow(u-1,3)+k1*Math.pow(u-1,2)})()):0;
   if(p!==s.pull||e<.5){s.pull=p;I.lever.setMatrixAt(s.li,cpSlotLever(s,p));I.ball.setMatrixAt(s.bl,CP.tmp);ld=1}
   I.button.setColorAt(s.bi[4],e<.2&&e>=0?SL_WHITE:c.setHex(SL_BC[4]));bt=1;
   if(done){for(let k=0;k<3;k++)s.a[k]=((sp.tg[k]%6.2832)+6.2832)%6.2832-6.2832;s.sp=null;
    if(sp.m>0&&e<sp.tk[2]+3)s.fx={t0:sp.t0+sp.tk[2],k:sp.m>=60?'jack':sp.m>1?'win':'pulse',d:sp.m>=60?4:sp.m>1?2.5:.5}}}
  /* candle and marquee: idle blink and breathing, or the win flourish */
  const fx=s.fx,fe=fx?now-fx.t0:0;if(fx&&fe>fx.d){s.fx=null;s.st0=0}let cand=s.tc,mq=null,bulbMode=0;
  if(s.fx){if(fx.k==='jack'){cand=SL_JP[Math.floor(fe*8)%4];mq=cand;bulbMode=2}else if(fx.k==='win'){const on=Math.floor(fe*(D?12:4))%2===0;cand=on?SL_WHITE:s.tc;mq=on?SL_WHITE:s.mc;bulbMode=on?1:3}
   else{const k=Math.sin(Math.PI*fe/fx.d);cand=c.copy(s.tc).lerp(SL_WHITE,k).clone();mq=c.copy(s.mc).lerp(SL_WHITE,k*.7).clone()}}
  else if(D){cand=((now+s.ph)%1)<.5?s.tc:c.copy(s.tc).multiplyScalar(.35).clone();mq=c.copy(s.mc).multiplyScalar(.875+.125*Math.sin(now*Math.PI+s.ph)).clone()}
  else if(!s.st0){s.st0=1;mq=s.mc}
  if(cand!==s.lc){I.candle.setColorAt(s.ci,cand);s.lc=cand;cd=1}if(mq){I[s.mk].setColorAt(s.mi,mq);I[s.mk].instanceColor.needsUpdate=true}
  if(D){const st=bulbMode===2?Math.floor(now/.04):Math.floor(now/.13);if(st!==s.step||bulbMode||s.bm){s.step=st;s.bm=bulbMode;bd=1;
   s.wi.forEach((j,n)=>{let col;if(bulbMode===1)col=SL_PAL[0];else if(bulbMode===3)col=SL_DIM;else{const q=(n+st)%4;col=q===3?SL_DIM:SL_PAL[(((n+st)/4|0))%3]}I.bulb.setColorAt(j,col)})}}}
 if(rd)I.reel.instanceMatrix.needsUpdate=true;if(ld){I.lever.instanceMatrix.needsUpdate=true;I.ball.instanceMatrix.needsUpdate=true}if(bt)I.button.instanceColor.needsUpdate=true;
 if(cd)I.candle.instanceColor.needsUpdate=true;if(bd)I.bulb.instanceColor.needsUpdate=true;
 /* attract spin (desktop): now and then an idle slot on the player's floor spins by itself */
 if(D){CP.at-=Math.min(dt,.1);if(CP.at<=0){if(CP.at>-1){const me=cpNearSlot(),fl=CP.S.filter(q=>Math.abs(q.L-Lf)<.5&&q!==me&&!q.sp);if(fl.length)cpSpin(fl[Math.random()*fl.length|0],1.2,null,true)}CP.at=25+Math.random()*20}}}
/* dev hook for tests/casino.mjs */
window.__duskCasino={
 props:()=>Object.assign({},CP.n),
 spots:()=>CAS.spots.map(q=>[q.k,+q.x.toFixed(3),+q.z.toFixed(3),+q.y.toFixed(3)]),
 ints:()=>INT.filter(o=>CAS.x!=null&&Math.abs(o.x-CAS.x)<8&&Math.abs(o.z-CAS.z)<8).map(o=>[o.kind,+o.x.toFixed(3),+o.z.toFixed(3),+o.y.toFixed(3),+o.yaw.toFixed(3)]),
 solids:()=>boxes.filter(b=>CAS.x!=null&&b.x0>CAS.x-8.6&&b.x1<CAS.x+8.6&&b.z0>CAS.z-8.6&&b.z1<CAS.z+8.6).map(b=>[b.x0,b.x1,b.z0,b.z1,b.y0,b.top].map(v=>+v.toFixed(3))),
 ticks:()=>{const n=CP.nt;CP.nt=0;return n},
 mem:()=>({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),
 draws:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles}),
 stats:()=>{let tris=0;for(const o of CP.g){const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;tris+=n*(o.isInstancedMesh?o.count:1)}return{meshes:CP.g.length,tris:Math.round(tris)}},
 parts:()=>CP.g.map(o=>{const g=o.geometry;return o.name.slice(3)+':'+Math.round((g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1))}).join(' '),
 go(f,x,z,yaw,pitch){if(CAS.x==null)return false;const V=[[-5.2,0,-Math.PI/2,-.12],[-1,0,-Math.PI/2,-.1],[-2.5,-3.4,0,-.08]];
  if(f<0){P.pos.set(CAS.x-14,0,CAS.z);P.yaw=Math.PI/2;P.pitch=0}else{const v=V[f];P.pos.set(CAS.x+(x!=null?x:v[0]),CASL[f],CAS.z+(z!=null?z:v[1]));P.yaw=yaw!=null?yaw:v[2];P.pitch=pitch!=null?pitch:v[3]}
  P.vel.set(0,0,0);P.vy=0;return[P.pos.x,P.pos.y,P.pos.z]},
 spin:(i,r,dur)=>{const res=r||[0,1,2].map(()=>Math.random()*6|0);cpSpin(i,dur||1.38,res);return res},
 ang:i=>CP.S[i].a.map(v=>+v.toFixed(3)),
 sym:i=>CP.S[i].a.map(a=>((Math.round(((-a)%6.2832+6.2832)%6.2832/SL_SEG-.5)%6)+6)%6),
 play(i){const s=CP.S[i];P.pos.set(s.sx,s.L,s.sz);P.yaw=s.face>0?0:Math.PI;P.pitch=-.15;P.vel.set(0,0,0);chipsLoad();CHIPS=Math.max(CHIPS,5000);csOpen(s.gold?'vip':'slot');csSlotSpin();return{slot:cpNearSlot().i}},
 reels:()=>CS.reels.slice(),
 close:()=>{if(state==='upg')closeUpg();return state},
 rebuild:()=>{buildMap('metro');return CP.S.length},
 gcIdle:()=>!GC.old,
 live:()=>Object.assign({},CP.live),
 busy:i=>!!CP.S[i].sp,
 newRun:()=>{clearWorld();return true}};
