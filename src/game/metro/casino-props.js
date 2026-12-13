/* ---------- Grand Casino props: code-built casino models, from docs/superpowers/specs/2026-12-13-casino-props-look.md.
   A small kit: shared materials, textures and geometries (cpMat/cpTex/cpGeo), static parts merged per material across every
   copy (cpPart → one draw call per material), repeats with their own colour or motion as InstancedMesh (cpInst).
   build.js keeps the solid collision boxes and calls the builders; cpFlush makes the meshes once the casino is built.
   cpTick animates only while the player is inside the casino, and only the props on the player's floor.
   cpClear frees everything when Metro City is rebuilt. Phones (TOUCH) get a simpler version of every prop. ---------- */
const CP={live:{geo:0,tex:0,mat:0},tag:'',bud:{},R:null,W:null,C:null,bars:[],seen:new WeakSet(),g:[],tick:[],geo:{},mat:{},tex:{},n:{},S:[],B:new Map(),I:new Map(),im:{},nt:0,at:0,tmp:new THREE.Matrix4(),tc:new THREE.Color()};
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
/* per-prop budget (tests/casino.mjs pins it): triangles each prop adds, and the meshes (draw calls) it uses; CP.tag names the prop being built */
const cpTriN=g=>(g.index?g.index.count:g.attributes.position.count)/3;
function cpCnt(k,g){if(!CP.tag)return;const e=CP.bud[CP.tag]||(CP.bud[CP.tag]={tris:0,keys:new Set()});e.tris+=cpTriN(g);e.keys.add(k)}
/* a static part: merged with every other part that uses the same material */
function cpPart(k,mat,geo,m,c,solid){cpCnt(k,geo);let e=CP.B.get(k);if(!e)CP.B.set(k,e={mat,list:[],solid:false});e.list.push([geo,m,c||null]);if(solid)e.solid=true}
/* a repeated part with its own colour or motion: returns its instance index */
function cpInst(k,geo,mat,m,c){cpCnt(k,geo);let e=CP.I.get(k);if(!e)CP.I.set(k,e={geo,mat,list:[]});e.list.push([m.clone(),c?new THREE.Color(c):new THREE.Color(1,1,1)]);return e.list.length-1}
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
 CP.g.length=CP.S.length=CP.tick.length=CP.bars.length=0;CP.R=CP.W=CP.C=null;CP.bud={};CP.tag='';CP.geo={};CP.mat={};CP.tex={};CP.n={};CP.im={};CP.B.clear();CP.I.clear();CP.at=0}
/* a new run (clearWorld) keeps the map: finish any spin at once so nothing is left mid-motion */
function cpStop(){for(const s of CP.S)if(s.sp){s.sp.t0=-1e9;s.fx=null}if(CP.R&&CP.R.sp)CP.R.sp.t0=-1e9;if(CP.W){CP.W.sp=CP.W.fx=null}}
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
 CP.n.slot=(CP.n.slot||0)+1;CP.tag='slot';
 const gm=cpPal('gold'),ch=cpPal('chrome'),trim=gold?gm:ch,trimK=gold?'gold':'chrome';
 if(gold){put('gold',gm,G.shell,null,1);put('gold',gm,G.top,null,1)}else{put('body',cpPal('body'),G.shell,cc,1);put('body',cpPal('body'),G.top,cc,1)}
 /* cheeks: deep lacquer in the cabinet's own colour (gold on VIP); phones skip them, the shell side has the same profile */
 if(D){const ck=gold?null:cc.clone().multiplyScalar(.35);for(const sx of[-1,1])cpPart(gold?'gold':'body',gold?gm:cpPal('body'),G.cheek,M.clone().multiply(mtx(sx*.40,0,0)),ck,1)}
 else for(const q of G.notch)put(gold?'gold':'body',gold?gm:cpPal('body'),q,gold?null:cc,1);
 for(const t of G.trim)put(trimK,trim,t);put(trimK,trim,G.bezel);if(G.rim)put(trimK,trim,G.rim);put(trimK,trim,G.lip);put('gold',gm,G.kick);
 const cav=cpGlow('cav',0xffffff,1.8,{vertexColors:true});put('cav',cav,G.cavity,new THREE.Color(0x050505));put('cav',cav,G.payline,new THREE.Color(0xff2a3a));
 put('art',cpGlow('art',0xffffff,1.6,{map:cpArtTex()}),G.art[gold?1:0]);if(D)put('art',cpMat('art'),G.meter);
 if(D)put('glass',cpGlassMat(),G.glass);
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
/* ---------- shared table kit: materials, rounded slabs, felt, chips (look spec 0.2, 2.5) ---------- */
const cpWood=()=>cpLit('wood',0x4a2a1a,{r:.55}),cpLeather=()=>cpLit('leather',0x1a1214,{r:.6,em:0x0c0809}),cpWine=()=>cpLit('wine',0x4a0812,{r:.6});
/* felt: the texture sets both colour and the emissive floor, so the print stays readable at night. The lit part is
   kept low (0x262626): the noon sun through tone mapping turned a white-lit felt pale mint, this keeps it deep green */
const cpFelt=(k,tex)=>cpMat(k,()=>new THREE.MeshLambertMaterial({color:0x262626,map:tex,emissive:new THREE.Color(1,1,1).multiplyScalar(TOUCH?.5:.45),emissiveMap:tex}));
/* a rounded box (0.3 rbox): w × h × d centred on the origin */
function cpRBox(w,h,d,r,seg){const s=cpRR(new THREE.Shape(),-w/2+r,-h/2+r,w-2*r,h-2*r,Math.min(r,(w-2*r)/2,(h-2*r)/2)*.999||.001);
 const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:seg,curveSegments:seg});g.translate(0,0,-(d-2*r)/2);return g}
/* a flat slab: a Shape drawn in (x, z) and extruded down from y1 to y0, bevel b inside the outline */
function cpSlab(sh,y0,y1,b,cs){const d=y1-y0-2*b,g=new THREE.ExtrudeGeometry(sh,b?{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1,curveSegments:cs}:{depth:y1-y0,bevelEnabled:false,curveSegments:cs});
 g.rotateX(Math.PI/2);g.translate(0,b?y1-b:y1,0);return g}
/* cloth: faint light and dark dots over the felt green */
function cpCloth(g,W,H){g.fillStyle='#0e5a2a';g.fillRect(0,0,W,H);const n=W*H*.02|0;for(let i=0;i<n;i++){g.fillStyle=i&1?'#15703a':'#0a4a22';g.fillRect(Math.random()*W|0,Math.random()*H|0,1,1)}}
/* chips: one InstancedMesh for every stack. Its scale.y is the stack height (0.0035 per chip), and the edge texture repeats once per chip */
function cpChipGeo(){return cpGeo('chip',()=>new THREE.CylinderGeometry(.02,.02,1,TOUCH?8:12).translate(0,.5,0))}
function cpChipMat(){return cpMat('chip',()=>{const t=cpTex('chip',()=>{const[c,g]=cpCan(64,16);g.fillStyle='#fff';g.fillRect(0,0,64,16);g.fillStyle='#9a9a9a';for(let i=0;i<6;i++)g.fillRect(i*64/6+3,1,5,14);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,15,64,1);
  const t=cpCT(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t});
 const o={color:0xffffff,map:t,emissive:new THREE.Color(1,1,1).multiplyScalar(TOUCH?.45:.3)},m=TOUCH?new THREE.MeshLambertMaterial(o):new THREE.MeshStandardMaterial(Object.assign(o,{roughness:.45,metalness:0}));
 /* the side repeats the texture once per chip; the emissive floor follows the instance colour */
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_INSTANCING\nif(abs(normal.y)<.5)vUv.y*=length(instanceMatrix[1].xyz)/.0035;\n#endif');
  s.fragmentShader=s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = emissive * vColor;')};return m})}
const CHIPC=[0xc01a2a,0x1a8a3a,0x1a1a1a,0x2a4ad0,0x7a2aa0];
/* a stack of n chips standing at (x, y, z) of frame M */
const cpChips=(M,x,y,z,n,col)=>cpInst('chip',cpChipGeo(),cpChipMat(),CP.tmp.copy(M).multiply(mtx(x,y,z,0,Math.random()*6,0,1,.0035*n,1)),col);
/* ---------- roulette (look spec 2) ---------- */
const RL_WX=.9;/* wheel centre along the table (the spec's 0.95, moved 5 cm so the bowl clears the padded rail) */
/* the wheel head: pocket k (index into ROUL_ORD) is centred at head angle k·2π/37, about +y from +x toward -z */
function cpRoulTex(){return cpTex('roul',()=>{const S=TOUCH?512:1024,k=S/1024,C=S/2,R=S/2,[c,g]=cpCan(S,S),h=Math.PI/37;
 g.fillStyle='#e8eaf0';g.fillRect(0,0,16*k,16*k);g.fillStyle='#d8b048';g.fillRect(16*k,0,16*k,16*k);/* light and gold texels in the corner: frets, and the phone turret */
 g.fillStyle='#6a4020';g.beginPath();g.arc(C,C,R*.733,0,7);g.fill();
 /* the cone: darker turned rings and four gold spokes */
 g.strokeStyle='#4a2a14';g.lineWidth=3*k;for(const f of[.2,.36,.52,.68]){g.beginPath();g.arc(C,C,R*f,0,7);g.stroke()}
 g.strokeStyle='#d8b048';g.lineWidth=10*k;g.lineCap='round';for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;g.beginPath();g.moveTo(C+Math.cos(a)*R*.17,C+Math.sin(a)*R*.17);g.lineTo(C+Math.cos(a)*R*.68,C+Math.sin(a)*R*.68);g.stroke()}
 const col=n=>n===0?['#127a3a','#0b5226']:REDS.has(n)?['#b3121f','#740c14']:['#121212','#060606'];
 for(let i=0;i<37;i++){const n=ROUL_ORD[i],f=i*2*h,[c1,c2]=col(n);
  g.fillStyle=c1;g.beginPath();g.arc(C,C,R,-f-h,-f+h);g.arc(C,C,R*.889,-f+h,-f-h,true);g.closePath();g.fill();
  g.fillStyle=c2;g.beginPath();g.arc(C,C,R*.889,-f-h,-f+h);g.arc(C,C,R*.733,-f+h,-f-h,true);g.closePath();g.fill();
  g.save();g.translate(C+Math.cos(f)*R*.945,C-Math.sin(f)*R*.945);g.rotate(-f+Math.PI/2);g.fillStyle='#f6efe0';g.font=`bold ${34*k}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,0,0);g.restore()}
 g.strokeStyle='#d8b048';g.lineWidth=2*k;g.lineCap='butt';
 for(let i=0;i<37;i++){const a=-i*2*h-h;g.beginPath();g.moveTo(C+Math.cos(a)*R*.733,C+Math.sin(a)*R*.733);g.lineTo(C+Math.cos(a)*R,C+Math.sin(a)*R);g.stroke()}
 for(const f of[.733,.889,.997]){g.beginPath();g.arc(C,C,R*f,0,7);g.stroke()}return cpCT(c)})}
/* the layout print (2.4): 3.14 × 1.44 m; numbers, dozens and outside bets from the zero end (x 0.03..0.15) leftward */
const RL_CELL=n=>{if(!n)return[.09,-.09];const c=(n-1)/3|0,r=2-(n-1)%3;return[.03-(c+.5)*.12,-.36+(r+.5)*.18]};
function cpRFeltTex(){return cpTex('rfelt',()=>{const W=TOUCH?1024:2048,H=W*940/2048|0,s=W/3.14,k=W/2048,[c,g]=cpCan(W,H);cpCloth(g,W,H);
 const P=(x,z)=>[(x+1.57)*s,(z+.72)*s],gold='#d8b048',txt=(t,x,z,f)=>{g.fillStyle='#f6efe0';g.font=f;g.textAlign='center';g.textBaseline='middle';g.fillText(t,...P(x,z))};
 const rect=(x0,z0,x1,z1)=>{const[a,b]=P(x0,z0),[e,d]=P(x1,z1);g.strokeRect(a,b,e-a,d-b)};
 g.strokeStyle=gold;g.lineWidth=3*k;
 /* zero: a pentagon pointing toward the wheel */
 {g.fillStyle='#127a3a';g.beginPath();for(const[x,z]of[[.03,-.36],[.11,-.36],[.15,-.09],[.11,.18],[.03,.18]])g.lineTo(...P(x,z));g.closePath();g.fill();g.stroke();txt('0',.085,-.09,`bold ${48*k}px Georgia`)}
 for(let cI=0;cI<12;cI++)for(let r=0;r<3;r++){const n=3*cI+3-r,x0=.03-(cI+1)*.12,z0=-.36+r*.18,[a,b]=P(x0,z0),w=.12*s,i=6*k;
  g.fillStyle=REDS.has(n)?'#b3121f':'#121212';g.beginPath();cpRR(g,a+i,b+i,w-2*i,.18*s-2*i,6*k);g.fill();rect(x0,z0,x0+.12,z0+.18);txt(n,x0+.06,z0+.09,`bold ${48*k}px Georgia`)}
 ['1st 12','2nd 12','3rd 12'].forEach((t,i)=>{const x1=.03-i*.48;rect(x1-.48,.18,x1,.32);txt(t,x1-.24,.25,`bold ${36*k}px Georgia`)});
 ['1-18','EVEN','R','B','ODD','19-36'].forEach((t,i)=>{const x1=.03-i*.24;rect(x1-.24,.32,x1,.46);
  if(t.length>1)txt(t,x1-.12,.39,`bold ${32*k}px Georgia`);else{const[cx,cz]=P(x1-.12,.39),d=.05*s;g.fillStyle=t==='R'?'#b3121f':'#121212';g.beginPath();g.moveTo(cx-d*1.3,cz);g.lineTo(cx,cz-d*.8);g.lineTo(cx+d*1.3,cz);g.lineTo(cx,cz+d*.8);g.closePath();g.fill();g.stroke()}});
 g.lineWidth=4*k;g.beginPath();g.arc(...P(RL_WX,0),.69*s,0,7);g.stroke();
 g.fillStyle=gold;g.font=`italic ${40*k}px Georgia`;g.textAlign='center';g.textBaseline='middle';g.fillText('GRAND CASINO',...P(-.7,.6));
 return cpCT(c,true)})}
function cpRoulGeo(){return cpGeo('roul',()=>{const D=!TOUCH,o={},V2=THREE.Vector2,W=RL_WX;
 /* table: base cabinet with panels, gold kick, wooden top slab, felt, padded rail and brass bead */
 o.base=cpRBox(2.9,.58,1.2,.04,D?2:1).translate(0,.33,0);o.kick=new THREE.BoxGeometry(2.94,.04,1.24).translate(0,.02,0);
 o.panels=[];o.frames=[];for(const[px,pz,w,ry]of[[-.95,.601,.8,0],[0,.601,.8,0],[.95,.601,.8,0],[-.95,-.601,.8,0],[0,-.601,.8,0],[.95,-.601,.8,0],[1.451,0,.9,Math.PI/2],[-1.451,0,.9,Math.PI/2]]){
  if(D)o.panels.push(new THREE.BoxGeometry(w,.36,.012).applyMatrix4(mtx(px,.33,pz,0,ry)));
  if(D)for(const[fx,fy,fw,fh]of[[0,.19,w+.04,.02],[0,-.19,w+.04,.02],[w/2+.01,0,.02,.36],[-w/2-.01,0,.02,.36]])o.frames.push(new THREE.BoxGeometry(fw,fh,.02).applyMatrix4(mtx(px,.33,pz,0,ry).multiply(mtx(fx,fy,0))))}
 o.top=cpSlab(cpRR(new THREE.Shape(),-1.65,-.8,3.3,1.6,.12),.62,.80,D?.02:0,D?6:3);
 o.felt=new THREE.PlaneGeometry(3.14,1.44).rotateX(-Math.PI/2).translate(0,.802,0);
 const loop=(w,d,r,y,n)=>new THREE.CatmullRomCurve3(cpRR(new THREE.Path(),-w/2,-d/2,w,d,r).getSpacedPoints(n).slice(0,-1).map(p=>new V3(p.x,y,p.y)),true,'centripetal');
 o.rail=new THREE.TubeGeometry(loop(3.22,1.52,.14,.83,96),D?64:32,.045,D?8:5,true);
 if(D)o.bead=new THREE.TubeGeometry(loop(3.31,1.61,.125,.80,96),48,.008,3,true);
 o.float=new THREE.BoxGeometry(.7,.03,.14).translate(-.4,.815,-.58);
 o.dolly=new THREE.CylinderGeometry(.018,.018,.05,D?10:6).translate(0,.025,0);
 /* the bowl, on the felt at the wheel centre */
 const bs=D?40:20,lp=q=>q.map(([r,y])=>new V2(r,y));
 o.bowlW=new THREE.LatheGeometry(lp([[.66,0],[.66,.095],[.645,.115],[.62,.12]]),bs).translate(W,.80,0);
 o.bowlL=new THREE.LatheGeometry(lp([[.62,.12],[.60,.11],[.57,.098],[.52,.075],[.47,.055],[.455,.05],[.44,.047]]),bs).translate(W,.80,0);
 o.rim=new THREE.TorusGeometry(.64,.012,D?4:3,D?40:20).rotateX(Math.PI/2).translate(W,.918,0);
 o.defl=[];if(D)for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;o.defl.push(new THREE.OctahedronGeometry(.016,0).scale(1,.6,1).translate(W+Math.cos(a)*.52,.88,-Math.sin(a)*.52))}
 /* the head (rotates): number disc, cone and frets in one unlit mesh, shaded by vertex colour; gold turret; the ball */
 const tex=(g,sh)=>{const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,C=new Float32Array(P.count*3);
  for(let i=0;i<P.count;i++){if(sh!=null){U.setXY(i,sh[0],sh[1])}else U.setXY(i,.5+P.getX(i)/.9,.5-P.getZ(i)/.9);const l=sh?sh[2]*(.7+.3*Math.abs(N.getY(i))):.78+.22*N.getY(i);C[i*3]=C[i*3+1]=C[i*3+2]=l}
  g.setAttribute('color',new THREE.BufferAttribute(C,3));return g};
 const disc=new THREE.CircleGeometry(.45,D?74:37).rotateX(-Math.PI/2).translate(0,.05,0),cone=new THREE.LatheGeometry(lp([[.33,.05],[.30,.058],[.14,.09],[.07,.10],[0,.102]]),D?32:12);
 const hp=[[tex(disc),new THREE.Matrix4()],[tex(cone),new THREE.Matrix4()]];
 if(D)for(let i=0;i<37;i++){const a=(i+.5)*2*Math.PI/37;hp.push([tex(new THREE.BoxGeometry(.07,.014,.004).translate(.365,.057,0),[.004,.996,1]),mtx(0,0,0,0,a)])}
 const tur=new THREE.LatheGeometry(lp([[.05,.10],[.045,.11],[.018,.13],[.018,.17],[.03,.185],[0,.20]]),D?16:8);
 if(!D)hp.push([tex(tur,[.024,.996,1.1]),new THREE.Matrix4()]);/* phones: the turret is part of the head mesh (gold texel) */
 o.head=cpMerge(hp.map(([g,m])=>[g,m]));{const C=[];for(const[g,m]of hp){const a=g.attributes.color.array;for(let i=0;i<a.length;i++)C.push(a[i])}o.head.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3))}
 if(D){const q=[[tur,new THREE.Matrix4()]];for(let i=0;i<4;i++){const a=i*Math.PI/2;q.push([new THREE.CylinderGeometry(.007,.007,.11,6,1,true).rotateZ(Math.PI/2).translate(.055,.175,0),mtx(0,0,0,0,a)],[new THREE.SphereGeometry(.014,8,6).translate(.11,.175,0),mtx(0,0,0,0,a)])}o.turret=cpMerge(q)}
 o.ball=new THREE.SphereGeometry(.016,D?12:8,D?8:5);return o})}
/* the roulette table. x, z: world centre of its collision box; yaw about y (0: the player side is +z, the wheel at +x) */
function cpRoulette(L,x,z,yaw){const G=cpRoulGeo(),D=!TOUCH,M=mtx(x,L,z,0,yaw),put=(k,m,g,sol)=>cpPart(k,m,g,M,null,sol);CP.n.roulette=(CP.n.roulette||0)+1;CP.tag='roulette';
 const gold=cpPal('gold');
 /* phones: the base is wood (no wide black faces), panels only */
 put(D?'lacq':'wood',D?cpPal('lacq'):cpWood(),G.base,1);put('gold',gold,G.kick);if(D)for(const q of G.panels)put('wine',cpWine(),q);for(const q of G.frames)put('gold',gold,q);
 put('wood',cpWood(),G.top,1);put('rfelt',cpFelt('rfelt',cpRFeltTex()),G.felt);put('leather',cpLeather(),G.rail);if(G.bead)put('gold',gold,G.bead);put(D?'lacq':'wood',D?cpPal('lacq'):cpWood(),G.float);
 put('wood',cpWood(),G.bowlW,1);put(D?'lacq':'wood',D?cpPal('lacq'):cpWood(),G.bowlL);put('gold',gold,G.rim);for(const q of G.defl)put('gold',gold,q);
 /* decor chips (desktop): 10 stacks in the dealer's float, 8 on numbers */
 if(D){for(let i=0;i<10;i++)cpChips(M,-.4+(i%5-2)*.12+(i<5?0:.06),.83,-.58+(i<5?-.025:.025),8+(i*7)%5,CHIPC[i%5]);
  for(let i=0;i<8;i++){const n=1+(i*13+5)%36,[cx,cz]=RL_CELL(n);cpChips(M,cx+(i%2?.02:-.02),.802,cz,2+(i*5)%10,CHIPC[(i+2)%5])}}
 const R={L,M,yaw,sp:null,a:Math.random()*6.28,bk:Math.random()*37|0,dk:-1,trav:0};
 R.di=cpInst('dolly',G.dolly,gold,CP.tmp.copy(M).multiply(mtx(0,.8,0,0,0,0,0,0,0)));
 /* the head turns about +y at the wheel centre; the ball lives in its frame, so it lands exactly in the pocket */
 const head=new THREE.Group(),wp=new V3(RL_WX,.80,0).applyMatrix4(M);head.position.copy(wp);head.name='cp:roulHead';head.rotation.y=yaw+R.a;
 const hm=cpMat('roulHead',()=>new THREE.MeshBasicMaterial({map:cpRoulTex(),vertexColors:true}));
 const mk=(k,g,m)=>{const o=new THREE.Mesh(g,m);o.name='cp:'+k;head.add(o);cpCnt(k,g);return o};
 mk('roulHead',G.head,hm);if(G.turret)mk('roulTurret',G.turret,gold);R.ball=mk('roulBall',G.ball,cpMat('roulBall',()=>new THREE.MeshBasicMaterial({color:0xfafafa})));
 R.head=head;cpAdd(head);CP.R=R;CAS.rw=head;cpRoulBall(R,R.bk*2*Math.PI/37,.37,.066);CP.tag='';return{wheel:head,ball:R.ball}}
function cpRoulBall(R,f,r,y){R.ball.position.set(Math.cos(f)*r,y,-Math.sin(f)*r)}
/* a spin: the ball runs against the head and ends in pocket pos (index into ROUL_ORD) after dur seconds (2.6) */
function cpRoulSpin(dur,pos){const R=CP.R;if(!R)return false;R.sp={t0:performance.now()/1000,dur,pos,ph:-1};R.dk=-1;R.bk=-1;
 /* the dolly comes off the table while the ball runs */
 CP.im.dolly.setMatrixAt(R.di,CP.tmp.copy(R.M).multiply(mtx(0,.8,0,0,0,0,0,0,0)));CP.im.dolly.instanceMatrix.needsUpdate=true;return true}
function cpRoulTick(R,dt,now){CAS.rv+=(.35-CAS.rv)*Math.min(1,dt*.45);R.a+=CAS.rv*dt;R.head.rotation.y=R.yaw+R.a;const sp=R.sp;if(!sp)return;
 const k=Math.min(1,(now-sp.t0)/sp.dur),fk=sp.pos*2*Math.PI/37,f=fk+12*Math.PI*Math.pow(1-k,3);let r=.555,y=.104;
 if(k>=.86){r=.37;y=.066}else if(k>=.72){const u=(k-.72)/.14,e=u*u*(3-2*u);r=.555-.185*e;y=.104-.038*e+.02*Math.abs(Math.sin(4*Math.PI*u))*(1-u);
  const ph=Math.floor(u*4);if(ph!==sp.ph&&sp.ph>=0)tone(2200,1800,.015,.03,'triangle');sp.ph=ph}
 /* trav: the ball's unwrapped travel round the head (radians), for the motion check */
 if(sp.pf!=null)R.trav+=Math.abs(f-sp.pf);sp.pf=f;cpRoulBall(R,f,r,y);
 if(k>=1){R.sp=null;R.bk=sp.pos;const[cx,cz]=RL_CELL(ROUL_ORD[sp.pos]);CP.im.dolly.setMatrixAt(R.di,CP.tmp.copy(R.M).multiply(mtx(cx,.802,cz)));CP.im.dolly.instanceMatrix.needsUpdate=true;R.dk=ROUL_ORD[sp.pos]}}
/* ---------- blackjack tables (look spec 3) ---------- */
/* seats: 5 on an arc of radius 0.82 round the middle of the dealer edge (0, -0.6), from the player's left to right */
const BJ_TH=[150,120,90,60,30].map(d=>d*Math.PI/180),BJ_SEAT=(t,r)=>[r*Math.cos(t),-.6+r*Math.sin(t)];
/* suits as vector paths (no emoji), centred on (x, y), size s */
function cpSuit(g,k,x,y,s){g.beginPath();
 if(k===0){g.moveTo(x,y-s*.45);g.bezierCurveTo(x-s*.62,y-s*.02,x-s*.38,y+s*.42,x,y+s*.15);g.bezierCurveTo(x+s*.38,y+s*.42,x+s*.62,y-s*.02,x,y-s*.45);g.fill();g.beginPath();g.moveTo(x,y+s*.05);g.lineTo(x+s*.14,y+s*.45);g.lineTo(x-s*.14,y+s*.45);g.closePath()}
 else if(k===1){g.moveTo(x,y+s*.42);g.bezierCurveTo(x-s*.62,y,x-s*.4,y-s*.55,x,y-s*.2);g.bezierCurveTo(x+s*.4,y-s*.55,x+s*.62,y,x,y+s*.42)}
 else if(k===2){g.moveTo(x,y-s*.45);g.lineTo(x+s*.32,y);g.lineTo(x,y+s*.45);g.lineTo(x-s*.32,y);g.closePath()}
 else{for(const[dx,dy]of[[0,-.2],[-.21,.06],[.21,.06]]){g.moveTo(x+dx*s+s*.17,y+dy*s);g.arc(x+dx*s,y+dy*s,s*.17,0,7)}g.fill();g.beginPath();g.moveTo(x,y);g.lineTo(x+s*.13,y+s*.45);g.lineTo(x-s*.13,y+s*.45);g.closePath()}
 g.fill()}
/* cards: one atlas of five 128 × 176 cells, A♠ K♥ 10♦ 7♣ and the card back (3.4) */
function cpCardTex(){return cpTex('cards',()=>{const k=TOUCH?.5:1,[c,g]=cpCan(640*k,176*k);g.scale(k,k);
 const rr=(x,i)=>{g.beginPath();cpRR(g,x+i,i,128-2*i,176-2*i,12-i/2)};
 [['A',0],['K',1],['10',2],['7',3]].forEach(([r,s],i)=>{const x=i*128,col=s===1||s===2?'#c01a2a':'#121212';g.fillStyle='#c8bfae';rr(x,2);g.fill();g.fillStyle='#fbf8f0';rr(x,5);g.fill();
  g.fillStyle=col;g.font='bold 30px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(r,x+24,26);cpSuit(g,s,x+24,54,22);cpSuit(g,s,x+64,98,62)});
 {const x=512;g.fillStyle='#fbf8f0';rr(x,2);g.fill();g.fillStyle='#8a0f1e';rr(x,10);g.fill();g.save();rr(x,10);g.clip();g.strokeStyle='#d8b048';g.lineWidth=1.5;
  for(let d=-176;d<300;d+=16){g.beginPath();g.moveTo(x+d,0);g.lineTo(x+d+176,176);g.moveTo(x+d+176,0);g.lineTo(x+d,176);g.stroke()}g.restore();
  g.fillStyle='#4a0812';g.beginPath();g.ellipse(x+64,88,34,26,0,0,7);g.fill();g.strokeStyle='#d8b048';g.lineWidth=2;g.stroke();g.fillStyle='#d8b048';g.font='bold 34px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('GC',x+64,90)}
 return cpCT(c,true)})}
/* felt print: covers x -1.3..1.3, z -0.6..0.6, drawn in units of 1/400 m */
function cpBJFeltTex(){return cpTex('bjfelt',()=>{const W=TOUCH?512:1024,H=W/2,[c,g]=cpCan(W,H);cpCloth(g,W,H);g.setTransform(W/1040,0,0,H/480,0,0);
 const C=[520,0],gold='#d8b048',arcText=(t,r,font,col)=>{g.font=font;g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';const R=r*400,ws=[...t].map(ch=>g.measureText(ch).width),tot=ws.reduce((a,b)=>a+b,0)/R;
  let th=Math.PI/2+tot/2;[...t].forEach((ch,i)=>{const a=th-ws[i]/2/R;g.save();g.translate(C[0]+R*Math.cos(a),C[1]+R*Math.sin(a));g.rotate(a-Math.PI/2);g.fillText(ch,0,0);g.restore();th-=ws[i]/R})};
 g.strokeStyle=gold;for(const t of BJ_TH){const[x,z]=BJ_SEAT(t,.82),X=(x+1.3)*400,Y=(z+.6)*400;g.lineWidth=3;g.beginPath();g.arc(X,Y,30,0,7);g.stroke();if(!TOUCH){g.lineWidth=1;g.beginPath();g.arc(X,Y,24,0,7);g.stroke()}}
 if(!TOUCH){g.lineWidth=2;g.beginPath();g.arc(C[0],C[1],.55*400,Math.PI*.12,Math.PI*.88);g.stroke()}
 arcText('BLACKJACK PAYS 3 TO 2',.42,'bold 30px Georgia',gold);if(!TOUCH)arcText('Dealer must stand on 17',.34,'italic 22px Georgia','#f6efe0');
 return cpCT(c,true)})}
const cpGlassMat=()=>cpMat('glass',()=>new THREE.MeshBasicMaterial({map:cpTex('glass',()=>{const[c,g]=cpCan(64,32);g.fillStyle='rgba(190,232,255,.08)';g.fillRect(0,0,64,32);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=6;g.beginPath();g.moveTo(8,34);g.lineTo(26,-2);g.stroke();g.lineWidth=2;g.beginPath();g.moveTo(22,34);g.lineTo(40,-2);g.stroke();
 return cpCT(c)}),transparent:true,depthWrite:false}));
function cpBJGeo(){return cpGeo('bj',()=>{const D=!TOUCH,o={},V2=THREE.Vector2;
 const moon=new THREE.Shape();moon.moveTo(-1.3,-.6);moon.lineTo(1.3,-.6);moon.absellipse(0,-.6,1.3,1.2,0,Math.PI,false);o.top=cpSlab(moon,.66,.78,D?.015:0,D?24:12);
 /* the felt: the half-moon inset 0.06, drawn in (x, -z) so it faces up once laid flat */
 {const s=new THREE.Shape();s.moveTo(-1.24,.6);s.absellipse(0,.6,1.24,1.14,Math.PI,2*Math.PI,false);s.lineTo(-1.24,.6);const g=new THREE.ShapeGeometry(s,D?24:12),U=g.attributes.uv;
  for(let i=0;i<U.count;i++)U.setXY(i,(U.getX(i)+1.3)/2.6,(U.getY(i)+.6)/1.2);o.felt=g.rotateX(-Math.PI/2).translate(0,.782,0)}
 const arc=(rx,rz,y,n)=>new THREE.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>{const t=i/n*Math.PI;return new V3(rx*Math.cos(t),y,-.6+rz*Math.sin(t))}));
 o.rail=new THREE.TubeGeometry(arc(1.25,1.15,.80,40),D?40:20,.05,D?8:5,false);
 o.caps=[-1,1].map(s=>new THREE.SphereGeometry(.05,D?8:6,D?6:4).translate(s*1.25,.80,-.6));
 if(D)o.bead=new THREE.TubeGeometry(arc(1.31,1.21,.76,40),40,.008,4,false);
 o.strip=new THREE.BoxGeometry(2.6,.04,.04).translate(0,.80,-.6);
 o.ped=[-.6,.6].map(x=>new THREE.LatheGeometry([new V2(.25,0),new V2(.15,.33),new V2(.30,.66)],D?16:8).translate(x,0,-.15));
 o.ring=D?[-.6,.6].map(x=>new THREE.TorusGeometry(.26,.02,4,16).rotateX(Math.PI/2).translate(x,.02,-.15)):[];
 o.rack=cpRBox(.70,.05,.18,.012,D?2:1).translate(0,.805,-.47);
 o.shoe=cpProfX([[-.11,0],[.11,0],[.05,.10],[-.11,.10]],.11,0).translate(.85,.78,-.38);
 o.lip=new THREE.BoxGeometry(.11,.012,.012).translate(.85,.786,-.27);
 if(D)o.discard=new THREE.BoxGeometry(.10,.06,.08).translate(-.85,.81,-.40);
 o.card=[0,1,2,3,4].map(i=>cpUV(new THREE.PlaneGeometry(.063,.088),i/5,(i+1)/5,0,1).rotateX(-Math.PI/2));
 o.peek=cpUV(new THREE.PlaneGeometry(.09,.06),4/5,1,.3,.7).applyMatrix4(mtx(.85,.78+.05+.514*.002,-.38+.08+.857*.002,-.54));
 return o})}
/* one blackjack table. x, z: world centre of its collision box; yaw about y (0: the player side is +z); n: table number (varies the decor) */
function cpBJ(L,x,z,yaw,n=0){const G=cpBJGeo(),D=!TOUCH,M=mtx(x,L,z,0,yaw),put=(k,m,g,sol)=>cpPart(k,m,g,M,null,sol);CP.n.blackjack=(CP.n.blackjack||0)+1;CP.tag='blackjack';
 const gold=cpPal('gold'),lacq=cpPal('lacq'),cm=cpMat('cards',()=>new THREE.MeshBasicMaterial({map:cpCardTex(),color:0xf0ece4}));
 put('wood',cpWood(),G.top,1);put('bjfelt',cpFelt('bjfelt',cpBJFeltTex()),G.felt);put('leather',cpLeather(),G.rail);for(const q of G.caps)put('leather',cpLeather(),q);
 if(G.bead)put('gold',gold,G.bead);put('gold',gold,G.strip);for(const q of G.ped)put('lacq',lacq,q,1);for(const q of G.ring)put('gold',gold,q);
 put('lacq',lacq,G.rack);put('lacq',lacq,G.shoe);put('gold',gold,G.lip);put('cards',cm,G.peek);if(G.discard)put('glass',cpGlassMat(),G.discard);
 /* the chip rack: six rows of chips lying in their channels (phones: the tray only) */
 if(D)[0x1a1a1a,0x7a2aa0,0x1a8a3a,0xc01a2a,0x2a4ad0,0xe8e8e8].forEach((c,i)=>cpInst('chip',cpChipGeo(),cpChipMat(),CP.tmp.copy(M).multiply(mtx(-.25+i*.1,.828,-.55,Math.PI/2,0,0,1,.16,1)),c));
 /* decor cards: the dealer's two (one face down), then two fanned at each seat (phones: seat 3 only) */
 const card=(cell,cx,cz,a,y)=>cpPart('cards',cm,G.card[cell],M.clone().multiply(mtx(cx,y,cz,0,a)));
 card(4,-.04,-.33,.04,.785);card((n+1)%4,.04,-.33,-.05,.786);
 BJ_TH.forEach((t,s)=>{if(!D&&s!==2)return;const[sx,sz]=BJ_SEAT(t,.64),b=Math.PI/2-t;card((s+n)%4,sx-.01,sz,b+.14,.785);card((s*3+n+2)%4,sx+.01,sz+.015,b-.14,.786)});
 if(D)for(const s of n?[1,3,4]:[0,2,3]){const[sx,sz]=BJ_SEAT(BJ_TH[s],.82);cpChips(M,sx,.782,sz,3+(s*5+n)%8,CHIPC[(s+n)%5])}
 CP.tag='';return{table:n}}
/* ---------- upholstery and bars (look spec 4) ---------- */
/* upholstery (leather, velvet, satin): Lambert tinted by vertex colour. As with the felt, the lit part is kept low and the
   colour comes mostly from the emissive floor, so the noon sun does not wash it pale and it does not go black at night */
function cpUph(k,tex){return cpMat(k,()=>{const g=v=>new THREE.Color(v,v,v),m=new THREE.MeshLambertMaterial({color:g(.26),vertexColors:true,map:tex||null,emissive:g(TOUCH?.62:.58),emissiveMap:tex||null});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = emissive * vColor;')};m.userData.obc=1;/* the desktop PBR swap keeps the shader change */return m})}
/* diamond tufting in greys (tinted by the vertex colour): repeats every 0.6 m on extruded faces, whose uv is in metres */
function cpTuftTex(){return cpTex('tuft',()=>{const S=TOUCH?128:256,k=S/256,[c,g]=cpCan(S,S);g.scale(k,k);const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#e6e6e6');gr.addColorStop(1,'#c4c4c4');g.fillStyle=gr;g.fillRect(0,0,256,256);
 g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=2;for(let d=-256;d<=512;d+=64){g.beginPath();g.moveTo(d,0);g.lineTo(d+256,256);g.moveTo(d,256);g.lineTo(d+256,0);g.stroke()}
 for(let y=0;y<=256;y+=32)for(let x=(y/32)%2?32:0;x<=256;x+=64){g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.arc(x,y,4,0,7);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(x-1,y-1,1.5,0,7);g.fill()}
 const t=cpCT(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/.6,1/.6);return t})}
/* back-bar mirror: Casino in the top half, VIP in the bottom half. Dark glass, a warm glow behind each shelf, faint tile lines */
function cpMirrorTex(){return cpTex('mirror',()=>{const[c,g]=cpCan(256,512);
 [['#2a1a10',0],['#1a0a24',256]].forEach(([base,y0])=>{g.fillStyle=base;g.fillRect(0,y0,256,256);g.save();g.beginPath();g.rect(0,y0,256,256);g.clip();g.filter='blur(14px)';
  for(const f of[.2,.53,.86]){g.fillStyle='rgba(106,64,32,.85)';g.fillRect(-20,y0+256*(1-f)-22,296,44)}g.filter='none';
  g.strokeStyle='rgba(138,106,64,.45)';g.lineWidth=1;for(let x=0;x<=256;x+=25.6){g.beginPath();g.moveTo(x+.5,y0);g.lineTo(x+.5,y0+256);g.stroke()}for(const y of[1,128,255]){g.beginPath();g.moveTo(0,y0+y+.5);g.lineTo(256,y0+y+.5);g.stroke()}g.restore()});
 return cpCT(c)})}
/* neon signs: Cocktails (pink) on top, Champagne (gold) below; transparent, three passes (wide glow, glow, sharp core) */
function cpNeonTex(){return cpTex('neon',()=>{const W=TOUCH?256:512,k=W/512,[c,g]=cpCan(W,288*k);g.scale(k,k);g.font='italic bold 84px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
 [['Cocktails','#ff3a6a','#ffe6f0',72],['Champagne','#ffd24a','#fff6d0',216]].forEach(([t,col,core,y])=>{
  if(!TOUCH){g.shadowColor=col;g.shadowBlur=24;g.globalAlpha=.6;g.fillStyle=col;g.fillText(t,256,y);g.globalAlpha=1}
  g.shadowColor=col;g.shadowBlur=8;g.fillStyle=col;g.fillText(t,256,y);g.shadowBlur=0;g.lineWidth=4;g.strokeStyle=core;g.strokeText(t,256,y)});return cpCT(c)})}
/* bottle: a lathe with vertex shading (darker base, bright shoulder, darker neck); the instance colour tints it */
const BAR_BOT=[[0,0],[.042,0],[.043,.20],[.040,.23],[.020,.27],[.014,.29],[.014,.34],[.017,.36],[0,.36]],
 BAR_BOT_P=[[0,0],[.043,0],[.043,.20],[.020,.27],[.014,.29],[.017,.36],[0,.36]],
 BAR_COL=[[0x3a8a4a,0xc8a040,0x8a2a2a,0xe8e8f0,0x5a3a1a,0x2a5ad0],[0xe8e8f0,0xc8a040,0x8a2a2a,0x1a3a1a]];
function cpBarGeo(){return cpGeo('bar',()=>{const D=!TOUCH,o={},V2=THREE.Vector2,lp=q=>q.map(([r,y])=>new V2(r,y));
 {const g=new THREE.LatheGeometry(lp(D?BAR_BOT:BAR_BOT_P),D?10:5),P=g.attributes.position,C=new Float32Array(P.count*3);
  for(let i=0;i<P.count;i++){const y=P.getY(i),l=y<.23?.55+.45*y/.23:.8;C[i*3]=C[i*3+1]=C[i*3+2]=l}g.setAttribute('color',new THREE.BufferAttribute(C,3));o.bottle=g}
 o.cap=new THREE.CylinderGeometry(.018,.018,.03,6,1,true).translate(0,.35,0);
 /* stool: base, column, foot ring, seat, piping (phones: base, column and seat) */
 o.sBase=new THREE.LatheGeometry(lp([[0,0],[.19,0],[.19,.015],[.16,.03],[.05,.045],[0,.045]]),D?12:6);
 o.sCol=new THREE.CylinderGeometry(.028,.028,.575,D?8:6,1,true).translate(0,.3325,0);
 o.sSeat=new THREE.LatheGeometry(lp([[0,.60],[.17,.60],[.195,.62],[.20,.66],[.185,.695],[.12,.705],[0,.705]]),D?16:8);
 if(D){o.sRing=new THREE.TorusGeometry(.15,.012,4,12).rotateX(Math.PI/2).translate(0,.26,0);o.sPipe=new THREE.TorusGeometry(.198,.008,4,16).rotateX(Math.PI/2).translate(0,.64,0)}
 /* counter top: a bullnose front (r 0.03) drawn in (z, y) and run along x */
 {const p=[[-.32,1.04],[.31,1.04]];for(let i=1;i<8;i++){const a=-Math.PI/2+i*Math.PI/8;p.push([.31+Math.cos(a)*.03,1.07+Math.sin(a)*.03])}p.push([.31,1.10],[-.32,1.10]);o.topPro=p}
 /* beer taps: column, crossbar, three handles, drip tray */
 o.tapCol=new THREE.CylinderGeometry(.04,.04,.28,10).translate(0,1.24,0);o.tapBar=new THREE.CylinderGeometry(.025,.025,.36,10).rotateZ(Math.PI/2).translate(0,1.36,0);
 o.spout=new THREE.CylinderGeometry(.008,.008,.06,6).translate(0,1.32,-.03);
 o.handle=new THREE.LatheGeometry(lp([[0,0],[.012,0],[.018,.085],[.018,.10],[0,.10]]),D?8:5).translate(0,1.385,0);o.tray=new THREE.BoxGeometry(.40,.02,.10).translate(0,1.11,-.10);
 /* ice bucket, flute, lowball */
 o.bucket=new THREE.LatheGeometry(lp([[0,0],[.085,0],[.095,.18],[.10,.19],[0,.19]]),D?16:8);
 o.flute=new THREE.LatheGeometry(lp([[.03,0],[.005,.01],[.004,.08],[.025,.11],[.03,.20]]),12);
 o.lowball=cpMerge([[new THREE.CylinderGeometry(.035,.035,.08,12,1,true),mtx(0,.04,0)],[new THREE.CircleGeometry(.035,12).rotateX(-Math.PI/2),mtx(0,.005,0)]]);
 return o})}
/* the panel / plane geometries depend on the counter length */
const cpBarLen=(Lc,wall)=>cpGeo('bar'+Lc,()=>{const D=!TOUCH,o={},Lp=Lc-.4,zw=-wall+.05;
 o.body=new THREE.BoxGeometry(Lc,.96,.56).translate(0,.54,-.02);o.kick=new THREE.BoxGeometry(Lc,.06,.52).translate(0,.03,-.04);
 o.top=cpProfX(BAR_TOP(),Lc+.04,0,1);o.edge=new THREE.BoxGeometry(Lc+.04,.02,.012).translate(0,1.03,.336);
 const n=Math.round(Lc/.6),pw=Lc/n;o.panels=[];o.pil=[];
 if(D){for(let i=0;i<n;i++)o.panels.push(cpRBox(pw-.1,.62,.015,.006,1).translate(-Lc/2+(i+.5)*pw,.53,.2675));for(let i=0;i<=n;i++)o.pil.push(new THREE.BoxGeometry(.04,.80,.02).translate(-Lc/2+i*pw+(i===0?.02:i===n?-.02:0),.52,.275))}
 else o.panels.push(cpUV(new THREE.PlaneGeometry(Lc-.04,.66),0,Lc-.04,0,.66).translate(0,.53,.261));
 o.rail=new THREE.CylinderGeometry(.022,.022,Lc-.3,10).rotateZ(Math.PI/2).translate(0,.18,.38);o.brk=[];
 const nb=Math.max(2,Math.round((Lc-.3)/1.2)+1);for(let i=0;i<nb;i++)o.brk.push(new THREE.CylinderGeometry(.012,.012,.12,6).rotateX(Math.PI/2).translate(-(Lc-.5)/2+i*(Lc-.5)/(nb-1),.18,.32));
 /* back bar against the wall */
 o.mirror=[0,1].map(v=>cpUV(new THREE.PlaneGeometry(Lp,1.5),0,1,v?0:.5,v?.5:1).translate(0,1.95,zw));
 o.shelf=[];o.led=[];for(const y of BAR_SH.slice(0,D?3:2)){o.shelf.push(new THREE.BoxGeometry(Lp,.015,.24).translate(0,1.2+y,zw+.12));o.led.push(new THREE.BoxGeometry(Lp,.012,.012).translate(0,1.2+y-.0135,zw+.234))}
 o.up=[];const nu=Math.max(2,Math.round(Lp/2)+1);for(let i=0;i<nu;i++)o.up.push(new THREE.BoxGeometry(.03,1.5,.03).translate(-Lp/2+.015+i*(Lp-.03)/(nu-1),1.95,zw+.25));
 o.brace=new THREE.BoxGeometry(Lp,.03,.03).translate(0,2.7,zw+.25);
 o.sign=[0,1].map(v=>cpUV(new THREE.PlaneGeometry(1.6,.45),0,1,v?0:.5,v?.5:1).translate(0,3.1,zw+.01));return o});
const BAR_SH=[.03,.52,1.01],BAR_TOP=()=>cpGeo('bar').topPro;
/* one bar. x, z: world centre of the counter's collision box; yaw: the customer side faces local +z (Casino -π/2, VIP +π/2);
   len: counter length; wall: distance from the counter centre to the wall behind the bartender; stools: [[x, z]] world centres */
function cpBar(L,x,z,yaw,len,vip,wall,stools){const G=cpBarGeo(),B=cpBarLen(len,wall),D=!TOUCH,M=mtx(x,L,z,0,yaw),put=(k,m,g,c,sol)=>cpPart(k,m,g,M,c,sol);CP.n.bar=(CP.n.bar||0)+1;CP.tag='bar';
 const gold=cpPal('gold'),chrome=cpPal('chrome'),metal=vip?gold:chrome,metK=vip?'gold':'chrome',zw=-wall+.05,glass=cpGlassMat();
 put(vip?'plum':'wood',vip?cpLit('plum',0x3a1a4a,{r:.4}):cpWood(),B.body,null,1);if(D)put('lacq',cpPal('lacq'),B.kick);
 put('lacq',cpPal('lacq'),B.top,null,1);/* black lacquer, glossy with the env reflection on desktop */put('gold',gold,B.edge);
 const tuft=cpUph('uphT',cpTuftTex()),pc=new THREE.Color(vip?0x5a2a8a:0x8a0f1e);for(const q of B.panels)put('uphT',tuft,q,pc);for(const q of B.pil)put('gold',gold,q);
 put('gold',gold,B.rail);for(const q of B.brk)put('gold',gold,q);
 const at=(dx,dy,dz,rx,ry,rz,sc)=>M.clone().multiply(mtx(dx,dy,dz,rx,ry,rz,sc,sc,sc));
 if(!vip){/* beer taps at local x 0.6 */const tx=.6,hm=cpMat('tapH',()=>new THREE.MeshBasicMaterial({vertexColors:true}));
  for(const q of[G.tapCol,G.tapBar,G.tray])cpPart('chrome',chrome,q,at(tx,0,0));
  [0xc01a2a,0xc9a046,0x2a2224].forEach((c,i)=>{cpPart('tapH',hm,G.handle,at(tx+(i-1)*.12,0,0),new THREE.Color(c));cpPart('chrome',chrome,G.spout,at(tx+(i-1)*.12,0,0))})}
 const bm=cpMat('bottle',()=>new THREE.MeshBasicMaterial({vertexColors:true})),cm=cpMat('cap',()=>new THREE.MeshBasicMaterial({color:0xffffff}));
 if(vip){/* champagne on ice at local x -0.8, and two flutes (desktop) */const bx=-.8,bt=mtx(bx,1.13,.05,.35,0,0,1.1,1.1,1.1);cpPart('chrome',chrome,G.bucket,at(bx,1.10,.05));
  cpInst('bottle',G.bottle,bm,CP.tmp.copy(M).multiply(bt),0x1a3a1a);if(D){cpInst('cap',G.cap,cm,CP.tmp.copy(M).multiply(bt),0xffd24a);for(const fx of[-.5,-.4])cpPart('glass',glass,G.flute,at(fx,1.10,.12))}}
 else if(D)for(const[gx,gz]of[[-1.6,.14],[-1.45,.1],[2.1,.12]])cpPart('glass',glass,G.lowball,at(gx,1.10,gz));
 /* the back bar: mirror, glass shelves with LED strips, gold uprights, bottles, the neon sign */
 put('mirror',cpMat('mirror',()=>new THREE.MeshBasicMaterial({map:cpMirrorTex()})),B.mirror[vip?1:0]);
 for(const q of B.shelf)put('shelf',cpMat('shelf',()=>new THREE.MeshBasicMaterial({color:0xbfe8ff,transparent:true,opacity:.3,depthWrite:false})),q);
 for(const q of B.led)put('led',cpGlow('led',0xffb050,2.2),q);for(const q of B.up)put('gold',gold,q);put('gold',gold,B.brace);
 put('neon',cpGlow('neon',0xffffff,2.2,{map:cpNeonTex(),transparent:true,alphaTest:.05,depthWrite:false}),B.sign[vip?1:0]);
 /* desktop rows; phones put half as many bottles on two shelves (one in the VIP), spread evenly along the shelf */
 const rows=D?(vip?[13,10]:[14,14,10]):vip?[12]:[10,9],pal=BAR_COL[vip?1:0],Lp=len-.4;
 rows.forEach((n,r)=>{const sp=D?.42:Math.min(.6,(Lp-.3)/(n-1));for(let k=0;k<n;k++){const c=pal[(k+r*2)%pal.length],s=.85+Math.random()*.3,bxp=(k-(n-1)/2)*sp+(Math.random()-.5)*.12,m=mtx(bxp,1.2+BAR_SH[r]+.0075,zw+.12,0,Math.random()*6,0,1,s,1);
  cpInst('bottle',G.bottle,bm,CP.tmp.copy(M).multiply(m),c);if(D)cpInst('cap',G.cap,cm,CP.tmp.copy(M).multiply(m),k%2?0xd8dce4:0xffd24a)}});
 /* stools */
 const seat=cpUph('uph'),sc=new THREE.Color(vip?0x6a2a9a:0xa0142a);
 for(const[sx,sz]of stools){const S=mtx(sx,L,sz);cpPart(metK,metal,G.sBase,S);cpPart(metK,metal,G.sCol,S);cpPart('uph',seat,G.sSeat,S,sc,1);if(G.sRing){cpPart(metK,metal,G.sRing,S);cpPart('gold',gold,G.sPipe,S)}}
 CP.bars.push({L,vip,nx:3+Math.random()*5});CP.tag='';return{bar:vip?'vip':'casino'}}
/* a glowing material's colour scaled by f (on top of the night GLOW boost) */
function cpGlowSet(m,f){const o=m._gl||(m._gl=GLOW.l.find(e=>e.m===m));if(!o)return;const c=o.e?m.emissive:m.color;c.copy(o.c).multiplyScalar(f*(GLOW.on?o.k:1))}
/* bars: the neon sign flickers now and then, the shelf LEDs breathe (desktop) */
function cpBarTick(b,now){const n=CP.mat.neon,l=CP.mat.led;if(l)cpGlowSet(l,.925+.075*Math.sin(now*Math.PI/2));
 if(n){if(now>b.nx+.2)b.nx=now+6+Math.random()*4;const e=now-b.nx;cpGlowSet(n,e>=0&&(e<.06||(e>=.1&&e<.18))?.12:1)}}
/* ---------- VIP Wheel of Fortune and sofas (look spec 5) ---------- */
/* the wheel face: today's layout (segment k centred at k/n·2π from the top, clockwise on the canvas) with shaded segments,
   gold dividers, labels running along the radius from the rim inward, and a dark outer band with a gold dot at each peg */
function cpWheelTex(){return cpTex('wheel',()=>{const S=TOUCH?512:1024,k=S/1024,C=S/2,R=S/2-2*k,[c,g]=cpCan(S,S),n=WSEG.length,sg=2*Math.PI/n;
 const sh=(hex,f)=>{const v=parseInt(hex.slice(1),16),ch=[v>>16,v>>8&255,v&255].map(x=>Math.round(f>0?x+(255-x)*f:x*(1+f)));return`rgb(${ch})`};
 for(let i=0;i<n;i++){const a0=i*sg-Math.PI/2-sg/2,col=WCOL[WSEG[i]],gr=g.createRadialGradient(C,C,0,C,C,R);gr.addColorStop(.3,col);gr.addColorStop(.85,sh(col,.25));gr.addColorStop(1,sh(col,-.2));
  g.fillStyle=gr;g.beginPath();g.moveTo(C,C);g.arc(C,C,R,a0,a0+sg);g.closePath();g.fill()}
 g.lineCap='round';for(let i=0;i<n;i++){const a=i*sg-Math.PI/2-sg/2,p=f=>[C+Math.cos(a)*R*f,C+Math.sin(a)*R*f];for(const[w,s]of[[6,'#d8b048'],[2,'#fff0b0']]){g.lineWidth=w*k;g.strokeStyle=s;g.beginPath();g.moveTo(...p(.16));g.lineTo(...p(.96));g.stroke()}}
 g.lineWidth=R*.04;g.strokeStyle='#1a0a10';g.beginPath();g.arc(C,C,R*.98,0,7);g.stroke();g.fillStyle='#d8b048';
 for(let i=0;i<n;i++){const a=i*sg-Math.PI/2-sg/2;g.beginPath();g.arc(C+Math.cos(a)*R*.98,C+Math.sin(a)*R*.98,5*k,0,7);g.fill()}
 g.textAlign='center';g.textBaseline='middle';g.font=`bold ${64*k}px Arial`;g.lineJoin='round';
 for(let i=0;i<n;i++){const m=WSEG[i],t=m?'×'+m:'0';g.save();g.translate(C,C);g.rotate(i*sg);g.translate(0,-R*.72);g.rotate(Math.PI/2);
  g.lineWidth=6*k;g.strokeStyle='#1a0a10';g.strokeText(t,0,0);g.fillStyle=m>=10?'#ffd24a':'#ffffff';g.fillText(t,0,0);
  if(m>=10){g.translate(-g.measureText(t).width/2-30*k,0);g.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,q=j&1?7*k:17*k;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.fill();g.stroke();g.fill()}
  g.restore()}
 return cpCT(c)})}
/* the starburst behind the wheel: 24 dark red rays fading out toward the board edge */
function cpBurstTex(){return cpTex('burst',()=>{const S=512,C=S/2,[c,g]=cpCan(S,S);g.fillStyle='#2a0a14';g.fillRect(0,0,S,S);
 for(let i=0;i<24;i++){const a=i*Math.PI/12;g.fillStyle=i&1?'#4a0812':'#7a1020';g.beginPath();g.moveTo(C,C);g.arc(C,C,S,a,a+Math.PI/12);g.closePath();g.fill()}
 const gr=g.createRadialGradient(C,C,S*.18,C,C,S*.72);gr.addColorStop(0,'rgba(42,10,20,0)');gr.addColorStop(1,'rgba(42,10,20,1)');g.fillStyle=gr;g.fillRect(0,0,S,S);return cpCT(c)})}
const WH_NB=32,WH_R=1.96;
function cpWheelGeo(){return cpGeo('wheel',()=>{const D=!TOUCH,o={},V2=THREE.Vector2,n=WSEG.length,sg=2*Math.PI/n;
 o.face=new THREE.CircleGeometry(1.8,D?64:32).translate(0,0,.03);
 /* the turning gold: disc edge, rim and hub (phones: the pegs too) */
 const gp=[[new THREE.CylinderGeometry(1.8,1.8,.06,D?64:32,1,true).rotateX(Math.PI/2),new THREE.Matrix4()],[new THREE.TorusGeometry(1.84,.07,D?6:4,D?64:40),new THREE.Matrix4()],
  [new THREE.LatheGeometry([[.34,0],[.30,.05],[.16,.12],[.05,.16],[0,.165]].map(([r,y])=>new V2(r,y)),D?32:10).rotateX(Math.PI/2).translate(0,0,.03),new THREE.Matrix4()]];
 /* pegs on the segment borders at r 1.70, sticking out 0.10 toward the player, with ball heads (desktop) */
 const pg=[];for(let i=0;i<n;i++){const a=Math.PI/2-(i+.5)*sg,x=Math.cos(a)*1.7,y=Math.sin(a)*1.7;
  pg.push([new THREE.CylinderGeometry(.022,.022,.10,D?5:3,1,true).rotateX(Math.PI/2),mtx(x,y,.08)]);if(D)pg.push([new THREE.SphereGeometry(.03,5,3),mtx(x,y,.13)])}
 if(D)o.pegs=cpMerge(pg);else gp.push(...pg);o.gold=cpMerge(gp);
 if(D){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,q=i&1?.065:.16;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q)}o.star=new THREE.ShapeGeometry(s).translate(0,0,.197)}
 /* static: the board (its face at z -0.08), the gold frame, the starburst, bulb sockets, the pointer mount */
 o.board=cpRBox(4.2,4.0,.1,.04,D?2:1).translate(0,0,-.13);
 o.frame=[[0,1.9,4.0,.06],[0,-1.9,4.0,.06],[1.97,0,.06,3.74],[-1.97,0,.06,3.74]].map(([x,y,w,h])=>new THREE.BoxGeometry(w,h,.02).translate(x,y,-.07));
 if(D){o.burst=new THREE.PlaneGeometry(3.9,3.74).translate(0,0,-.078);o.sock=new THREE.RingGeometry(.03,.058,8).translate(0,0,-.076)}
 o.bulb=D?new THREE.SphereGeometry(.045,6,4):new THREE.OctahedronGeometry(.05,0);
 o.mount=[new THREE.BoxGeometry(.12,.16,.02).translate(0,1.99,-.07),new THREE.BoxGeometry(.04,.04,.16).translate(0,2.05,.0),new THREE.CylinderGeometry(.05,.05,.06,D?12:8).rotateX(Math.PI/2).translate(0,2.05,.10)];
 /* the pointer blade, hanging from its pivot: tip at r 1.76 */
 {const s=new THREE.Shape();s.moveTo(-.09,0);s.lineTo(.09,0);s.lineTo(0,-.28);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.01,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:1});g.translate(0,0,-.015);o.blade=g}
 return o})}
const WH_PAL=[new THREE.Color(0xffd24a),new THREE.Color(0xff3a6a),new THREE.Color(0xffe2a0)],WH_DIM=new THREE.Color(0x5a3a10),WH_JP=[0xffd24a,0xff3a6a,0x5ad8ff,0x9aff6a].map(c=>new THREE.Color(c)),WH_WHITE=new THREE.Color(0xfff6e0);
/* the wheel. x, y, z: world centre of the disc; yaw -π/2 faces the disc toward -x. The disc group is CAS.ww, which
   casinoTick turns by rotation.z exactly as before (segment i under the pointer at rotation i·2π/16) */
function cpWheel(L,x,y,z,yaw){const G=cpWheelGeo(),D=!TOUCH,M=mtx(x,y,z,0,yaw),put=(k,m,g)=>cpPart(k,m,g,M);CP.n.wheel=(CP.n.wheel||0)+1;CP.tag='wheel';
 const gold=cpPal('gold');put(D?'lacq':'wood',D?cpPal('lacq'):cpWood(),G.board);for(const q of G.frame)put('gold',gold,q);for(const q of G.mount)put('gold',gold,q);
 if(D)put('burst',cpGlow('burst',0xffffff,1.4,{map:cpBurstTex()}),G.burst);
 const disc=new THREE.Group();disc.name='cp:wheelDisc';disc.position.set(x,y,z);disc.rotation.y=yaw;
 const mk=(k,g,m,par)=>{const o=new THREE.Mesh(g,m);o.name='cp:'+k;par.add(o);cpCnt(k,g);return o};
 mk('wheelFace',G.face,cpMat('wheelFace',()=>new THREE.MeshBasicMaterial({map:cpWheelTex()})),disc);mk('wheelGold',G.gold,gold,disc);
 if(G.pegs)mk('wheelPegs',G.pegs,cpPal('chrome'),disc);if(G.star)mk('wheelStar',G.star,cpGlow('wstar',0xffd24a,1.4),disc);cpAdd(disc);CAS.ww=disc;
 /* bulbs on a fixed ring on the board, none at the very top (the pointer mount) */
 const WH={L,disc,bi:[],sp:null,fx:null,ti:null,ft:-9,step:-1,mode:-1,seg:-1,nst:0};const bm=cpGlow('wbulb',0xffffff,2.6);
 for(let i=0;i<WH_NB;i++){const a=Math.PI/2+(i+.5)*2*Math.PI/WH_NB,bx=Math.cos(a)*WH_R,by=Math.sin(a)*WH_R;
  WH.bi.push(cpInst('wbulb',G.bulb,bm,CP.tmp.copy(M).multiply(mtx(bx,by,-.04)),D?WH_DIM:i&1?WH_PAL[2]:WH_PAL[0]));if(G.sock)cpPart('gold',gold,G.sock,M.clone().multiply(mtx(bx,by,0)))}
 /* the pointer: a pivot frame at the mount; the blade swings about its z axis */
 const pv=new THREE.Group();pv.name='cp:wheelPtr';pv.matrixAutoUpdate=false;pv.matrix.copy(M).multiply(mtx(0,2.05,.10));WH.blade=mk('wheelPtr',G.blade,cpLit('wred',0x8a0f1e,{r:.45,em:0x5a0a14}),pv);cpAdd(pv);
 CP.W=WH;CP.tag='';return{disc,bulbs:CP.im.wbulb||'wbulb'}}
/* the game's spin (wheelSpin): dur seconds, ending on segment seg. The disc itself follows CAS.w3 in casinoTick */
function cpWheelSpin(dur,seg){const W=CP.W;if(!W)return false;W.sp={t0:performance.now()/1000,dur,seg};W.seg=seg;W.fx=null;return true}
function cpWheelTick(W,dt,now){const D=!TOUCH,n=WSEG.length,sg=2*Math.PI/n,r=W.disc.rotation.z;
 /* the pointer flaps on every peg it passes, deflecting the way the disc turns */
 const ti=Math.floor((r+sg/2)/sg);if(ti!==W.ti){if(W.ti!=null)W.ft=now;W.ti=ti}
 const t=now-W.ft,ang=t<.7?-.384*Math.exp(-14*t)*Math.cos(30*t):0;if(ang!==W.blade.rotation.z){W.blade.rotation.z=ang}
 if(W.sp&&now>=W.sp.t0+W.sp.dur){const m=WSEG[W.sp.seg];W.fx={t0:now,k:m>=10?'jack':m>=1?'win':'lose',d:m>=10?3.5:m>=1?2:.6};W.sp=null}
 if(W.fx&&now-W.fx.t0>W.fx.d){W.fx=null;if(CP.mat.burst)cpGlowSet(CP.mat.burst,1)}
 if(!D)return;/* phones: static bulbs */
 const I=CP.im.wbulb,fx=W.fx,fe=fx?now-fx.t0:0;let mode,st;
 if(fx&&fx.k==='jack'){mode=3;st=Math.floor(fe*8);if(CP.mat.burst)cpGlowSet(CP.mat.burst,1+.6*Math.sin(Math.PI*Math.min(1,fe/fx.d)))}
 else if(fx&&fx.k==='win'){mode=4;st=Math.floor(fe*8)}else if(fx){mode=5;st=0}
 else if(W.sp){mode=1;st=Math.floor(now/.06)}else{mode=2;st=Math.floor(now/.25)}
 if(st===W.step&&mode===W.mode)return;W.step=st;W.mode=mode;W.nst++;/* nst: bulb steps taken, for the chase check */
 W.bi.forEach((j,i)=>{let c;if(mode===3)c=WH_JP[(st+i)%4];else if(mode===4)c=st%2?WH_DIM:i&1?WH_WHITE:WH_PAL[0];else if(mode===5)c=WH_DIM;
  else{const q=(i+st)%3;c=mode===1?(q===2?WH_DIM:WH_PAL[((i+st)/3|0)%3]):(q===0?WH_DIM:WH_PAL[((i+st)/3|0)%3])}I.setColorAt(j,c)});I.instanceColor.needsUpdate=true}
/* sofas and coffee tables (5.5 - 5.6). Sofa local frame: origin on the floor at the footprint centre, +z = the seat front */
function cpSofaGeo(len,d){return cpGeo('sofa'+len+'x'+d,()=>{const D=!TOUCH,o={},s=D?2:1,n=len>3?3:2,iw=len-.44,b=-d/2;
 o.plinth=new THREE.BoxGeometry(len-.06,.08,d-.06).translate(0,.08,0);
 o.feet=D?[-1,1].flatMap(sx=>[-1,1].map(sz=>new THREE.CylinderGeometry(.03,.02,.06,6,1,true).translate(sx*(len/2-.08),.03,sz*(d/2-.08)))):[];
 o.base=cpRBox(len,.18,d,.04,1).translate(0,.21,0);
 o.cush=Array.from({length:n},(_,i)=>(D?cpRBox(iw/n-.02,.15,d-.24,.05,1):new THREE.BoxGeometry(iw/n-.02,.15,d-.24)).translate(-iw/2+(i+.5)*iw/n,.375,b+.20+(d-.24)/2));
 o.back=cpRBox(len,.55,.20,.07,s).translate(0,.575,b+.10);
 o.arms=[-1,1].map(sx=>D?cpRBox(.22,.22,d-.04,.04,1).translate(sx*(len/2-.11),.41,.0):new THREE.BoxGeometry(.22,.30,d-.04).translate(sx*(len/2-.11),.45,0));
 o.rolls=D?[-1,1].map(sx=>new THREE.CylinderGeometry(.11,.11,d-.04,12).rotateX(Math.PI/2).translate(sx*(len/2-.11),.52,0)):[];
 o.pipe=D?[new THREE.CylinderGeometry(.008,.008,len-.44,6,1,true).rotateZ(Math.PI/2).translate(0,.80,b+.205),
  ...[-1,1].map(sx=>new THREE.TorusGeometry(.11,.008,3,12).translate(sx*(len/2-.11),.52,d/2-.02))]:[];
 o.pillow=D?[-1,1].map(sx=>cpRBox(.36,.32,.10,.05,2).applyMatrix4(mtx(sx*(len/2-.45),.62,b+.28,-.26))):[];
 return o})}
function cpSofa(L,x,z,yaw,len,d,col,vip){const G=cpSofaGeo(len,d),D=!TOUCH,M=mtx(x,L,z,0,yaw),c=new THREE.Color(col),cl=c.clone().multiplyScalar(1.1),uph=cpUph('uph');CP.n.sofa=(CP.n.sofa||0)+1;CP.tag='sofa';
 const put=(k,m,g,cc,sol)=>cpPart(k,m,g,M,cc,sol);put('lacq',cpPal('lacq'),G.plinth);for(const q of G.feet)put('gold',cpPal('gold'),q);
 put('uph',uph,G.base,c,1);for(const q of G.cush)put('uph',uph,q,cl,1);put(D?'uphT':'uph',D?cpUph('uphT',cpTuftTex()):uph,G.back,c,1);
 for(const q of G.arms)put('uph',uph,q,c,1);for(const q of G.rolls)put('uph',uph,q,c);for(const q of G.pipe)put('gold',cpPal('gold'),q);
 if(vip)for(const q of G.pillow)put('uph',uph,q,new THREE.Color(0xc9a046));CP.tag='';return{sofa:CP.n.sofa}}
/* a coffee table over the footprint a0..a1, b0..b1 (world), height h: a top with a gold edge band on a drum base and a gold kick.
   VIP: black glass top with champagne on ice; 1st floor: black lacquer with three chip stacks (desktop) */
function cpTable(L,a0,a1,b0,b1,h,vip){const D=!TOUCH,w=a1-a0,d=b1-b0,M=mtx((a0+a1)/2,L,(b0+b1)/2),put=(k,m,g)=>cpPart(k,m,g,M);CP.n.table=(CP.n.table||0)+1;CP.tag='sofa';
 const G=cpGeo('table'+w+'x'+d,()=>({top:cpRBox(w,.04,d,.015,1).translate(0,h-.02,0),band:new THREE.BoxGeometry(w+.01,.02,d+.01).translate(0,h-.05,0),
  drum:cpRBox(w-.24,h-.09,d-.24,.04,1).translate(0,.03+(h-.09)/2,0),kick:new THREE.BoxGeometry(w-.2,.03,d-.2).translate(0,.015,0)}));
 /* tops: black glass in the VIP (desktop), black lacquer on the 1st floor; both on a lacquer drum with gold trim */
 const gold=cpPal('gold'),lacq=cpPal('lacq'),bg=vip&&D;put(bg?'bglass':'lacq',bg?cpLit('bglass',0x0d0a0c,{m:.1,r:.1,env:1,em:0x060406}):lacq,G.top);put('gold',gold,G.band);put('lacq',lacq,G.drum);put('gold',gold,G.kick);
 if(D){if(vip){const bg=cpBarGeo();cpPart('chrome',cpPal('chrome'),bg.bucket,M.clone().multiply(mtx(.15,h,0)));
   cpInst('bottle',bg.bottle,cpMat('bottle',()=>new THREE.MeshBasicMaterial({vertexColors:true})),CP.tmp.copy(M).multiply(mtx(.15,h+.03,0,.3,0,0,1.1,1.1,1.1)),0x1a3a1a)}
  else[[-.15,-.08],[0,.1],[.16,-.05]].forEach(([cx,cz],i)=>cpChips(M,cx,h,cz,4+i*3,CHIPC[i]))}
 CP.tag='';return{table:CP.n.table}}
/* ---------- cashier (look spec 6) ---------- */
/* marble for the counter top: cream with grey and gold veins; uv in metres, repeats every 1.2 m */
function cpMarbleTex(){return cpTex('marble',()=>{const S=TOUCH?128:256,[c,g]=cpCan(S,S),k=S/256;g.fillStyle='#e0d6c2';g.fillRect(0,0,S,S);g.globalAlpha=.6;
 for(let i=0;i<12;i++){g.strokeStyle=i%3?'#b8ae9a':'#c9a046';g.lineWidth=(1.5+Math.random()*2.5)*k;g.beginPath();const y=Math.random()*S;g.moveTo(-10,y);
  g.bezierCurveTo(S*.3,y+(Math.random()-.5)*S*.6,S*.6,y+(Math.random()-.5)*S*.6,S+10,y+(Math.random()-.5)*S*.4);g.stroke()}g.globalAlpha=1;
 const t=cpCT(c,1);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/1.2,1/1.2);return t})}
/* the header sign (CHIPS · CASH, top half) and the speaking grille (a brass disc with holes, bottom-left square) in one atlas */
function cpCashTex(){return cpTex('cash',()=>{const W=TOUCH?512:1024,k=W/1024,[c,g]=cpCan(W,128*k);g.scale(k,k);g.fillStyle='#14081e';g.fillRect(0,0,1024,64);
 g.strokeStyle='#e8c060';g.lineWidth=3;g.strokeRect(3,3,1018,58);const gr=g.createLinearGradient(0,12,0,52);gr.addColorStop(0,'#fff2b0');gr.addColorStop(.5,'#ffc83a');gr.addColorStop(1,'#d07a10');
 g.fillStyle=gr;g.font='bold 40px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff3a6a';g.shadowBlur=6;g.fillText('CHIPS  ·  CASH',512,34);g.shadowBlur=0;
 g.fillStyle='#6a4a18';g.fillRect(0,64,64,64);g.fillStyle='#a07a30';g.beginPath();g.arc(32,96,31,0,7);g.fill();g.fillStyle='#1a1008';
 for(let r=0;r<4;r++){const n=r?r*6:1;for(let i=0;i<n;i++){const a=i*2*Math.PI/n;g.beginPath();g.arc(32+Math.cos(a)*r*7.5,96+Math.sin(a)*r*7.5,2.2,0,7);g.fill()}}
 return cpCT(c)})}
/* local frame: origin on the floor at the counter's footprint centre (block a -6.0, b 6.2); +x = east (the teller window, a -4.6),
   -z = north (b 5, the display). Footprint x -1.4..1.4, z -1.2..1.2, top at 1.10 */
function cpCashGeo(){return cpGeo('cash',()=>{const D=!TOUCH,o={},Z2=[-.565,.565],side=g=>g.rotateY(Math.PI/2);
 /* body: on desktop the north 0.22 m holds a recessed display, so the main box stops short of it */
 o.body=D?[new THREE.BoxGeometry(2.76,.98,2.14).translate(0,.55,.11),new THREE.BoxGeometry(2.76,.39,.22).translate(0,.255,-1.07),new THREE.BoxGeometry(2.76,.09,.22).translate(0,.995,-1.07),
  ...[-1,1].map(s=>new THREE.BoxGeometry(.48,.5,.22).translate(s*1.14,.70,-1.07))]:[new THREE.BoxGeometry(2.76,.98,2.36).translate(0,.55,0)];
 o.kick=new THREE.BoxGeometry(2.8,.06,2.4).translate(0,.03,0);
 /* raised red panels with gold pinstripes: four on the east face; on the north face one under the display and one at each side */
 o.panels=[];o.stripes=[];const pan=(w,h,cx,cy,cz,east)=>{const p=new THREE.BoxGeometry(w,h,.015),q=[new THREE.BoxGeometry(w,.008,.008).translate(0,h/2,.008),new THREE.BoxGeometry(w,.008,.008).translate(0,-h/2,.008),
  new THREE.BoxGeometry(.008,h,.008).translate(w/2,0,.008),new THREE.BoxGeometry(.008,h,.008).translate(-w/2,0,.008)];const m=east?mtx(cx,cy,cz,0,Math.PI/2):mtx(cx,cy,cz,0,Math.PI);
  o.panels.push(p.applyMatrix4(m));o.stripes.push(...q.map(g=>g.applyMatrix4(m)))};
 if(D){for(let i=0;i<4;i++)pan(.5,.72,1.388,.54,-1.18+.295+i*.59,true);pan(1.7,.24,0,.29,-1.188);for(const s of[-1,1])pan(.36,.72,s*1.14,.54,-1.188)}
 else for(const[w,x,z,e]of[[2.36,1.388,0,1],[2.76,0,-1.188,0]])o.panels.push(new THREE.BoxGeometry(w,.10,.012).applyMatrix4(e?mtx(x,.62,z,0,Math.PI/2):mtx(x,.62,z,0,Math.PI)));
 /* marble top, 3 cm over the two open faces, with a rounded edge */
 o.top=cpSlab(cpRR(new THREE.Shape(),-1.4,-1.23,2.83,2.43,.03),1.04,1.10,D?.02:0,D?4:1);
 /* teller window: three posts and a header beam (gold), the sign on the beam, two glass panes, deal trays under them */
 o.frame=[-1.15,0,1.15].map(z=>new THREE.BoxGeometry(.06,1.6,.06).translate(1.37,1.90,z));o.frame.push(new THREE.BoxGeometry(.10,.16,2.36).translate(1.35,2.70,0));
 o.sign=side(cpUV(new THREE.PlaneGeometry(2.2,.13),0,1,.5,1)).translate(1.401,2.70,0);
 o.glass=Z2.map(z=>side(new THREE.PlaneGeometry(1.07,1.30)).translate(1.38,1.97,z));
 o.tray=Z2.map(z=>new THREE.BoxGeometry(.22,.012,.40).translate(1.30,1.104,z));
 /* the speaking grille in each pane (desktop) */
 o.speak=D?Z2.map(z=>side(cpUV(new THREE.CircleGeometry(.07,14),0,64/1024,0,.5)).translate(1.386,1.75,z)):[];
 /* brass grille over the upper glass: vertical bars every 0.10 m (0.20 on phones), a rail at 1.95 and an arch per pane (desktop) */
 o.bars=[];const st=D?.1:.2;for(let z=-1.1;z<1.11;z+=st){if(Math.abs(z)<.05)continue;o.bars.push(new THREE.CylinderGeometry(.009,.009,.67,D?6:4,1,true).translate(1.395,2.285,z))}
 o.bars.push(new THREE.CylinderGeometry(.009,.009,2.2,D?6:4,1,true).rotateX(Math.PI/2).translate(1.395,1.95,0));
 o.arch=D?Z2.map(z=>side(new THREE.TorusGeometry(.53,.01,3,20,Math.PI)).translate(1.395,2.09,z)):[];
 /* the north display (desktop): a velvet-red shelf behind glass in the recess */
 if(D){o.shelf=new THREE.BoxGeometry(1.8,.03,.2).translate(0,.465,-1.07);o.dglass=new THREE.PlaneGeometry(1.8,.5).rotateY(Math.PI).translate(0,.70,-1.185)}
 /* chip trays behind the panes, and the banker's lamp (gold stem, green shade, a warm glow under it on desktop) */
 o.ctray=Z2.map(z=>cpRBox(.25,.04,.40,.012,1).translate(1.05,1.12,z));
 o.lamp=[new THREE.CylinderGeometry(.055,.06,.02,D?12:6).translate(.95,1.11,0),new THREE.CylinderGeometry(.01,.01,.30,D?6:4,1,true).translate(.95,1.27,0)];
 o.shade=new THREE.CylinderGeometry(.08,.08,.36,D?12:6,1,false,-Math.PI/2,Math.PI).rotateX(Math.PI/2).translate(.95,1.42,0);
 if(D)o.glow=new THREE.PlaneGeometry(.15,.34).rotateX(Math.PI/2).translate(.95,1.415,0);
 return o})}
/* the cashier counter. x, z: world centre of its footprint (block a -6.0, b 6.2) */
function cpCashier(L,x,z){const G=cpCashGeo(),D=!TOUCH,M=mtx(x,L,z),put=(k,m,g,c,sol)=>cpPart(k,m,g,M,c,sol);CP.n.cashier=(CP.n.cashier||0)+1;CP.tag='cashier';
 const gold=cpPal('gold'),lacq=cpPal('lacq'),body=cpPal('body'),red=new THREE.Color(0x8a0f1e),glass=cpGlassMat();
 for(const q of G.body)put('lacq',lacq,q,null,1);put('gold',gold,G.kick);for(const q of G.panels)put('body',body,q,red);for(const q of G.stripes)put('gold',gold,q);
 if(D)put('marble',cpMat('marble',()=>{const t=cpMarbleTex();return new THREE.MeshLambertMaterial({color:0x5a5a5a,map:t,emissive:new THREE.Color(1,1,1).multiplyScalar(.3),emissiveMap:t})}),G.top,null,1);else put('body',body,G.top,new THREE.Color(0xe8e0d0),1);
 for(const q of G.frame)put('gold',gold,q);put('cash',cpGlow('cash',0xffffff,1.8,{map:cpCashTex()}),G.sign);for(const q of G.speak)put('cash',cpMat('cash'),q);
 for(const q of G.glass)put('glass',glass,q);for(const q of G.tray)put('gold',gold,q);for(const q of G.bars)put('gold',gold,q);for(const q of G.arch)put('gold',gold,q);
 if(D){put('body',body,G.shelf,red);put('glass',glass,G.dglass)}
 for(const q of G.ctray)put('lacq',lacq,q);for(const q of G.lamp)put('gold',gold,q);put('body',body,G.shade,new THREE.Color(0x1a6a3a));if(G.glow)put('lampGlow',cpGlow('lampGlow',0xffe2a0,1.8),G.glow);
 /* chips: 6 stacks per tray (3 on phones), 8 in the north display (desktop) */
 const C={L,z,t0:-9,st:[]},n=D?6:3;
 [-.565,.565].forEach((tz,t)=>{for(let i=0;i<n;i++){const cx=1.05+(D?(i%2?.05:-.05):0),cz=tz+(D?((i>>1)-1)*.12:(i-1)*.12),h=6+(i*5+t*3)%9;
  C.st.push({i:cpChips(M,cx,1.14,cz,h,CHIPC[(i+t)%5]),t,m:CP.tmp.clone()})}});
 if(D)for(let i=0;i<8;i++)cpChips(M,-.77+i*.22,.48,-1.07,5+(i*7)%10,CHIPC[i%5]);
 CP.C=C;CP.tag='';return{cashier:CP.n.cashier}}
/* a buy or a sell at the cashier: the chips in the tray nearest the player hop (desktop) */
function cpCashHop(){if(CP.C&&!TOUCH)CP.C.t0=performance.now()/1000}
function cpCashTick(C,now){const e=now-C.t0;if(e>=.3&&!C.up)return;const I=CP.im.chip,u=e<.3?Math.sin(Math.PI*Math.max(0,e)/.3)*.02:0;C.up=u>0;
 const tn=P.pos.z<C.z?0:1;
 for(const s of C.st)if(s.t===tn){CP.tmp.copy(s.m);CP.tmp.elements[13]+=u;I.setMatrixAt(s.i,CP.tmp)}I.instanceMatrix.needsUpdate=true}
/* ---------- the casino tick: only inside the casino, only the player's floor ---------- */
function cpTick(dt){if(CAS.fl<0||!CP.S.length||mapId!=='metro')return;CP.nt++;const now=performance.now()/1000,Lf=CASL[CAS.fl],D=!TOUCH,I=CP.im,c=CP.tc;
 let rd=0,ld=0,cd=0,bd=0,bt=0;
 if(CP.R&&Math.abs(CP.R.L-Lf)<.5)cpRoulTick(CP.R,dt,now);
 if(D)for(const b of CP.bars)if(Math.abs(b.L-Lf)<.5)cpBarTick(b,now);
 if(CP.W&&Math.abs(CP.W.L-Lf)<.5)cpWheelTick(CP.W,dt,now);if(CP.C&&D&&Math.abs(CP.C.L-Lf)<.5)cpCashTick(CP.C,now);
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
 inst:k=>CP.im[k]?CP.im[k].count:0,
 ticks:()=>{const n=CP.nt;CP.nt=0;return n},
 mem:()=>({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),
 /* the same, after one frame drawn with frustum culling off, so every geometry in the scene has been uploaded: the renderer
    counts a geometry only once it has drawn it, so without this the total moves with what the cameras happened to see */
 memAll(){const f=[];scene.traverse(o=>{if(o.frustumCulled&&o.geometry){o.frustumCulled=false;f.push(o)}});try{renderer.render(scene,camera)}finally{for(const o of f)o.frustumCulled=true}
  const g=new Set();for(const sc of[scene,gunScene])sc.traverseVisible(o=>{if(o.geometry)g.add(o.geometry)});
  return{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,scene:g.size,orphans:renderer.info.memory.geometries-g.size}},
 draws:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles}),
 stats:()=>{let tris=0,meshes=0;for(const r of CP.g)r.traverse(o=>{if(!o.geometry)return;meshes++;tris+=cpTriN(o.geometry)*(o.isInstancedMesh?o.count:1)});return{meshes,tris:Math.round(tris)}},
 parts:()=>{const q=[];for(const r of CP.g)r.traverse(o=>{if(o.geometry)q.push(o.name.slice(3)+':'+Math.round(cpTriN(o.geometry)*(o.isInstancedMesh?o.count:1)))});return q.join(' ')},
 /* per prop: triangles and meshes used (a mesh merged across props counts for each prop that uses it) */
 budget:()=>{const o={};for(const k in CP.bud)o[k]={tris:Math.round(CP.bud[k].tris),draws:CP.bud[k].keys.size};return o},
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
 newRun:()=>{clearWorld();return true},
 /* roulette: the pocket under the ball, worked out from where the ball is in the world and how the head is turned */
 roul(){const R=CP.R;if(!R)return null;R.head.updateMatrixWorld(true);const p=R.ball.getWorldPosition(new V3());R.head.worldToLocal(p);
  const f=((Math.atan2(-p.z,p.x)%6.2832)+6.2832)%6.2832,k=Math.round(f/(2*Math.PI/37))%37;
  return{rot:+R.head.rotation.y.toFixed(3),ang:+f.toFixed(3),r:+Math.hypot(p.x,p.z).toFixed(3),y:+p.y.toFixed(3),pocket:k,num:ROUL_ORD[k],off:+Math.abs(f-k*2*Math.PI/37-(k===0&&f>3?2*Math.PI:0)).toFixed(3),spin:!!R.sp,dolly:R.dk,trav:+R.trav.toFixed(3)}},
 rplay(){const q=CAS.spots.find(s=>s.k==='roul');P.pos.set(q.x,q.y,q.z);P.yaw=0;P.pitch=-.35;P.vel.set(0,0,0);chipsLoad();CHIPS=Math.max(CHIPS,5000);csOpen('roul');CS.rb={red:10};CHIPS-=10;csRSpin();return CS.spin},
 rnum:()=>CS.rnum,
 rspin:(pos,dur)=>{cpRoulSpin(dur||2.98,pos);return ROUL_ORD[pos]},
 /* the wheel: the segment under the pointer, worked out from the disc's turn; res is the segment the game rolled */
 wheel(){const W=CP.W;if(!W||!CAS.ww)return null;const n=WSEG.length,q=CAS.ww.rotation.z/(2*Math.PI/n),k=((Math.round(q)%n)+n)%n,I=CP.im.wbulb;
  return{rot:+CAS.ww.rotation.z.toFixed(3),seg:k,mult:WSEG[k],off:+Math.abs(q-Math.round(q)).toFixed(3),spin:!!CAS.w3||CS.wspin,res:W.seg,flap:+W.blade.rotation.z.toFixed(3),nst:W.nst,bulbs:Array.from(I.instanceColor.array).map(v=>v.toFixed(2)).join()}},
 wplay(){const q=CAS.spots.find(s=>s.k==='wheel');P.pos.set(q.x,q.y,q.z);P.yaw=-Math.PI/2;P.pitch=.2;P.vel.set(0,0,0);chipsLoad();CHIPS=Math.max(CHIPS,5000);wheelSpin();return{after:CHIPS,cost:WCOST}},
 chips:()=>CHIPS,
 /* the cashier: a real buy through the menu's action (csAct), and the height of the first chip stack in the tray nearest the player */
 cashBuy(){coins=Math.max(coins,1000);const v=SHP.v;SHP.v='cs_cash';try{csAct('c_buy','10')}finally{SHP.v=v}return CHIPS},
 cashY(){const C=CP.C;if(!C)return null;const tn=P.pos.z<C.z?0:1,s=C.st.find(q=>q.t===tn);CP.im.chip.getMatrixAt(s.i,CP.tmp);return+CP.tmp.elements[13].toFixed(4)}};
