/* ---------- renderer & world ---------- */
const renderer=new THREE.WebGLRenderer({antialias:!TOUCH,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,TOUCH?1.5:2));
renderer.setSize(innerWidth,innerHeight);renderer.autoClear=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=!TOUCH;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const cvs=renderer.domElement;$('game').appendChild(cvs);
/* Phase 7 bloom: neon, lamps, muzzle flash and skills are drawn brighter than everything else only while the HDR bloom pass runs,
   so they are the things that glow. Registered materials get their colour (or emissive) scaled; transient effects scale theirs when made. */
/* Phase 7 fake ambient occlusion: a wall gets darker over its lowest 2.6 m, where it meets the pavement, the way light is blocked in that corner.
   Done in the shader from the world height instead of vertex colours: the facade materials are shared by thousands of merged boxes,
   so this needs no extra vertex data and costs one multiply per pixel. Only for plain (not instanced) meshes. */
/* Phase 10c: on a computer at High the real screen-space ambient occlusion (renderer/post.js) takes over, and AOK.value goes to 0 so this fake
   corner darkening is not added on top of it. Every aoMat material shares this one uniform, so it switches with no shader rebuild.
   Phones keep the exact shader they always had (AOK is not used there). */
const AOK={value:1};
function aoMat(m,k=.62,h=2.6){if(!m||m.userData.ao)return m;m.userData.ao=1;const K=k.toFixed(2),Hh=h.toFixed(2);
 m.onBeforeCompile=s=>{s.vertexShader='varying float vAoY;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tvAoY=(modelMatrix*vec4(transformed,1.)).y;');
  if(!TOUCH)s.uniforms.aoK=AOK;
  s.fragmentShader=(TOUCH?'':'uniform float aoK;\n')+'varying float vAoY;\n'+s.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb*=mix('+(TOUCH?K:'mix(1.,'+K+',aoK)')+',1.,smoothstep(.1,'+Hh+',vAoY));\n\t#include <fog_fragment>')};
 m.customProgramCacheKey=()=>'ao'+K+Hh+(TOUCH?'':'u');return m}
/* Phase 7 LOD. Detail you cannot see from far away is switched off by distance, checked three times a second:
   building interiors (seen only through the door), and tree crowns, which go from three crowns near you to one crown far away. */
const LODD={l:[],t:0,add(o,x,z,r){this.l.push({o,x,z,r2:r*r});return o},clear(){this.l.length=0;TRE.l.length=0;TRE.im=null},
 tick(px,pz){const n=performance.now();if(n-this.t<330)return;this.t=n;for(const e of this.l){const dx=e.x-px,dz=e.z-pz;e.o.visible=dx*dx+dz*dz<e.r2}treeLod(px,pz)}};
/* Metro City trees as instanced meshes: one draw for all trunks, one per leaf colour for near crowns, one for all far crowns (coloured per tree) */
const TRE={l:[],im:null,near:TOUCH?36:58};
function treeBuild(ico,trunkG,barkM,leafM){if(!TRE.l.length)return;const n=TRE.l.length,cnt=[0,0,0];for(const t of TRE.l)cnt[t.li]+=3;
 const IM=(g,m,c)=>{const o=new THREE.InstancedMesh(g,m,Math.max(1,c));o.castShadow=!TOUCH;o.receiveShadow=true;o.frustumCulled=false;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);world.add(o);return o};
 const tr=IM(trunkG,barkM,n);tr.name='tree:trunk';const o=new THREE.Object3D(),col=new THREE.Color();
 TRE.l.forEach((t,i)=>{o.position.set(t.x,1.95*t.s,t.z);o.rotation.set(0,0,0);o.scale.set(.26*t.s,3.9*t.s,.26*t.s);o.updateMatrix();tr.setMatrixAt(i,o.matrix)});
 const near=leafM.map((m,li)=>{const q=IM(ico,m,cnt[li]);q.name='tree:near'+li;return q}),fm=new THREE.MeshLambertMaterial({color:0xffffff}),far=IM(ico,fm,n);far.name='tree:far';
 TRE.l.forEach((t,i)=>far.setColorAt(i,col.copy(leafM[t.li].color)));TRE.im={near,far};TRE.px=TRE.pz=1e9;treeLod(0,0,true)}
function treeLod(px,pz,force){const I=TRE.im;if(!I)return;if(!force&&Math.abs(px-TRE.px)+Math.abs(pz-TRE.pz)<4)return;TRE.px=px;TRE.pz=pz;
 const o=new THREE.Object3D(),c=[0,0,0],r2=TRE.near*TRE.near,col=new THREE.Color();let f=0;
 for(const t of TRE.l){const dx=t.x-px,dz=t.z-pz;if(dx*dx+dz*dz<r2){const q=I.near[t.li];for(const k of t.cr){o.position.set(t.x+k[0],k[1],t.z+k[2]);o.scale.set(k[3],k[4],k[5]);o.updateMatrix();q.setMatrixAt(c[t.li]++,o.matrix)}}
  else{o.position.set(t.x,4.75*t.s,t.z);o.scale.set(1.95*t.s,1.7*t.s,1.95*t.s);o.updateMatrix();I.far.setMatrixAt(f,o.matrix);I.far.setColorAt(f,col.copy(I.near[t.li].material.color));f++}}
 I.near.forEach((q,li)=>{q.count=c[li];q.instanceMatrix.needsUpdate=true});I.far.count=f;I.far.instanceMatrix.needsUpdate=true;if(I.far.instanceColor)I.far.instanceColor.needsUpdate=true}
const GLOW={l:[],on:false,
 reg(m,k=2.4,map=true){if(!m)return m;const e=!!(m.emissive&&(m.emissive.r+m.emissive.g+m.emissive.b)>0),o={m,e,c:(e?m.emissive:m.color).clone(),k,map};this.l.push(o);if(this.on)this.ap(o);return m},
 ap(o){const c=o.e?o.m.emissive:o.m.color;c.copy(o.c);if(this.on)c.multiplyScalar(o.k)},
 c(col,k=2.2){if(this.on)col.multiplyScalar(k);return col},
 set(on){on=!!on;if(on===this.on)return;this.on=on;for(const o of this.l)this.ap(o)},
 drop(){this.l=this.l.filter(o=>{if(o.map){const c=o.e?o.m.emissive:o.m.color;c.copy(o.c);return false}return true})}};
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xe8a36f,30,135);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,400);camera.rotation.order='YXZ';scene.add(camera);
const SUN=new V3(-.6,.22,-.75).normalize(),skyU={nt:{value:0},cl:{value:0},tm:{value:0},sun:{value:SUN},top:{value:new THREE.Color(.14,.2,.4)},mid:{value:new THREE.Color(.99,.62,.36)},bot:{value:new THREE.Color(.6,.36,.3)}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform vec3 sun,top,mid,bot;uniform float nt,cl,tm;varying vec3 v;float hs2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs2(i),hs2(i+vec2(1.,0.)),f.x),mix(hs2(i+vec2(0.,1.)),hs2(i+vec2(1.,1.)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}void main(){float h=v.y;vec3 c=h>0.?mix(mid,top,pow(clamp(h*1.7,0.,1.),.7)):mix(mid,bot,clamp(-h*5.,0.,1.));float s=max(dot(v,sun),0.);c+=vec3(1.,.88,.62)*pow(s,700.)*3.+mid*pow(s,9.)*.4;if(nt>0.){vec3 q=floor(v*300.);float hs=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);if(h>.02&&hs>.9988)c+=vec3(.9,.95,1.)*nt*(.4+.6*fract(hs*91.7));float m=max(dot(v,-sun),0.);c+=vec3(.85,.9,1.)*smoothstep(.9994,.9997,m)*nt*1.6+vec3(.3,.4,.7)*pow(m,60.)*nt*.35;} if(cl>0.&&h>.01){vec2 uv=v.xz/(h*.85+.2)*1.1+vec2(tm*.011,tm*.005);float d=fbm(uv),d2=fbm(uv+normalize(sun.xz+vec2(1e-4))*.1);float warm=smoothstep(0.,.35,distance(mid,vec3(.77,.86,.94)));vec3 lit=mix(vec3(1.),mid*1.35+vec3(.16),warm),shd=lit*vec3(.6,.65,.75);float k=clamp(.72-(d2-d)*4.5,.2,1.);vec3 cc=mix(shd,lit,k);float a=smoothstep(.5,.8,d)*smoothstep(.0,.2,h)*cl*(1.-.55*nt);c=mix(c,cc,a);} gl_FragColor=vec4(c,1.);}'}));
sky.renderOrder=-1;scene.add(sky);
const hemi=new THREE.HemisphereLight(0xffd2a8,0x5a3d3a,.78);scene.add(hemi);
const sunL=new THREE.DirectionalLight(0xffc08a,1.15);sunL.position.copy(SUN).multiplyScalar(60);sunL.castShadow=true;
sunL.shadow.mapSize.set(2048,2048);Object.assign(sunL.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:1,far:170});sunL.shadow.bias=-.0006;scene.add(sunL);
const camFlash=new THREE.PointLight(0xffa040,0,10);camFlash.position.set(.2,0,-1);camera.add(camFlash);
/* declared early: buildMap() resets wxLight and the frame loop reads ATMC/ATM, both before the weather and atmosphere sections below run */
const wxLight=new THREE.SpotLight(0xfff0d0,0,52,.55,.65,1.2);wxLight.visible=false;wxLight.position.set(.25,-.15,0);wxLight.target.position.set(0,0,-12);camera.add(wxLight);camera.add(wxLight.target);
const ATMC={
 desert:{p:[{n:520,c:0xf4c890,s:.26,o:.6,v:[2.6,.05,.9],sw:.35,h:9}],devil:1,
  bed:[{t:'n',f:520,q:.5,g:.045,lf:.07,ld:.03},{t:'n',f:1800,q:1.2,g:.012,lf:.11,ld:.01}],ev:['howl','hawk','howl'],evT:[7,15]},
 city:{p:[{n:420,c:0xb0a49c,s:.2,o:.7,v:[.5,-.45,.25],sw:.6,h:16},{n:80,c:0xff8a3a,s:.17,o:1,v:[.3,.8,.1],sw:.9,h:12,add:1}],
  bed:[{t:'n',f:170,q:.6,g:.07,lf:.05,ld:.03,ty:'lowpass'},{t:'n',f:900,q:.8,g:.012,lf:.09,ld:.008}],ev:['siren','pops','rumble','creak','siren'],evT:[6,13]},
 hospital:{p:[{n:380,c:0xd6f0e6,s:.13,o:.6,v:[.06,.03,.05],sw:.22,h:5,add:1}],
  bed:[{t:'o',f:60,g:.022,ty:'sine'},{t:'o',f:120,g:.012,ty:'sawtooth',lp:400},{t:'n',f:3800,q:6,g:.006,lf:.3,ld:.005}],ev:['creak','drip','scream','drip','slam'],evT:[5,11]},
 port:{p:[{n:340,c:0xe4eef6,s:.34,o:.4,v:[1.4,.05,.4],sw:.5,h:8}],
  bed:[{t:'n',f:420,q:.4,g:.08,lf:.11,ld:.065,ty:'lowpass'},{t:'n',f:2400,q:.6,g:.012,lf:.11,ld:.01,ty:'highpass'}],ev:['gull','gull','horn','bell','gull'],evT:[5,12]},
 metro:{p:[{n:200,c:0xffffff,s:.12,o:.35,v:[.4,.06,.25],sw:.3,h:12}],
  bed:[{t:'n',f:300,q:.5,g:.05,lf:.08,ld:.02,ty:'lowpass'},{t:'n',f:1500,q:.8,g:.008,lf:.1,ld:.005}],ev:['horn','bell','hawk','horn','gull'],evT:[7,15]},
 colosseum:{p:[{n:420,c:0xf4d09a,s:.24,o:.55,v:[1.6,.05,.6],sw:.4,h:10},{n:60,c:0xffb060,s:.16,o:1,v:[.1,.9,.1],sw:.7,h:8,add:1}],devil:1,
  bed:[{t:'n',f:650,q:.7,g:.05,lf:.09,ld:.025},{t:'n',f:280,q:.6,g:.03,lf:.06,ld:.015}],ev:['roar','drum','roar','horn2'],evT:[6,12]}};
const ATM={map:null,layers:[],nodes:null,g:null,evT:4,devils:[],dvT:6,fl:0};

function tex(size,draw,rep){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep,rep);t.anisotropy=4;return t}
function grain(g,s,n,a){for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${a})`:`rgba(255,240,220,${a})`;g.fillRect(Math.random()*s,Math.random()*s,1+Math.random()*2,1+Math.random()*2)}}
function cracks(g,s,n,a=.6){g.strokeStyle=`rgba(18,14,12,${a})`;g.lineWidth=1.5;for(let i=0;i<n;i++){let x=rand(0,s),y=rand(0,s);g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=rand(-14,14);y+=rand(-14,14);g.lineTo(x,y)}g.stroke()}}
const groundT=tex(256,(g,s)=>{g.fillStyle='#d49a64';g.fillRect(0,0,s,s);grain(g,s,2600,.08);g.strokeStyle='rgba(95,52,30,.28)';g.lineWidth=3;g.strokeRect(0,0,s,s);g.fillStyle='rgba(120,70,40,.12)';for(let i=0;i<6;i++){g.beginPath();g.ellipse(Math.random()*s,Math.random()*s,30,10,Math.random()*3,0,7);g.fill()}},100);
const crateT=tex(128,(g,s)=>{g.fillStyle='#a2683f';g.fillRect(0,0,s,s);g.strokeStyle='#5e3a24';g.lineWidth=12;g.strokeRect(6,6,s-12,s-12);g.lineWidth=9;g.beginPath();g.moveTo(10,10);g.lineTo(s-10,s-10);g.moveTo(s-10,10);g.lineTo(10,s-10);g.stroke();grain(g,s,700,.12)});
const wallT=tex(256,(g,s)=>{g.fillStyle='#b98a6e';g.fillRect(0,0,s,s);g.fillStyle='rgba(80,45,35,.18)';for(let y=0;y<s;y+=32)g.fillRect(0,y,s,2);grain(g,s,2000,.1);const y0=s*.86;g.fillStyle='#1d1a1c';g.fillRect(0,y0,s,s-y0);g.fillStyle='#f2b631';for(let x=-40;x<s;x+=40){g.beginPath();g.moveTo(x,s);g.lineTo(x+20,s);g.lineTo(x+40,y0);g.lineTo(x+20,y0);g.fill()}});
const flashT=tex(64,(g,s)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,230,1)');r.addColorStop(.3,'rgba(255,170,60,.9)');r.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const smokeT=tex(64,(g,s)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(80,74,72,.75)');r.addColorStop(.6,'rgba(70,64,62,.35)');r.addColorStop(1,'rgba(60,56,54,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
/* city textures */
const asphaltT=tex(256,(g,s)=>{g.fillStyle='#3c3c40';g.fillRect(0,0,s,s);grain(g,s,6000,.1);for(let i=0;i<5;i++){g.fillStyle=`rgba(${rand(45,75)|0},${rand(45,75)|0},${rand(50,80)|0},.45)`;g.fillRect(rand(0,s),rand(0,s),rand(20,80),rand(20,80))}cracks(g,s,7,.8);g.fillStyle='rgba(10,10,12,.35)';g.beginPath();g.ellipse(rand(40,200),rand(40,200),22,12,0,0,7);g.fill()},100);
const walkT=tex(128,(g,s)=>{g.fillStyle='#8d8882';g.fillRect(0,0,s,s);grain(g,s,2000,.09);g.fillStyle='rgba(40,36,34,.45)';for(let i=0;i<=s;i+=32){g.fillRect(i,0,2,s);g.fillRect(0,i,s,2)}cracks(g,s,3);g.fillStyle='rgba(40,30,20,.2)';g.beginPath();g.ellipse(rand(20,100),rand(20,100),14,9,0,0,7);g.fill()});
const concT=tex(128,(g,s)=>{g.fillStyle='#9a958e';g.fillRect(0,0,s,s);grain(g,s,2400,.1);cracks(g,s,2,.4);g.fillStyle='rgba(50,40,30,.2)';g.fillRect(0,s*.8,s,s*.2)});
const roofT=tex(128,(g,s)=>{g.fillStyle='#4a4644';g.fillRect(0,0,s,s);grain(g,s,4000,.15);g.fillStyle='rgba(20,18,18,.4)';g.fillRect(rand(10,60),rand(10,60),40,30)});
const cwallT=tex(256,(g,s)=>{g.fillStyle='#8f8a84';g.fillRect(0,0,s,s);grain(g,s,3000,.1);g.fillStyle='rgba(40,36,34,.5)';for(let x=0;x<s;x+=64)g.fillRect(x,0,3,s);
 const cols=['#c0392b','#2f7fbf','#e0c040','#e8e4dc'];for(let i=0;i<6;i++){g.strokeStyle=cols[i%4];g.lineWidth=rand(3,7);g.beginPath();let x=rand(0,s),y=rand(60,200);g.moveTo(x,y);for(let k=0;k<5;k++){x+=rand(-30,30);y+=rand(-25,25);g.lineTo(x,y)}g.stroke()}
 g.save();g.translate(s/2,s*.45);g.rotate(-.06);g.fillStyle='#c0392b';g.font='bold 44px Impact,Arial,sans-serif';g.textAlign='center';g.fillText(Math.random()<.5?'AWAS ZOMBI':'ZONA MERAH',0,0);g.restore();
 const gr=g.createLinearGradient(0,s*.7,0,s);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(20,16,14,.55)');g.fillStyle=gr;g.fillRect(0,s*.7,s,s*.3)});
const carT=tex(128,(g,s)=>{g.fillStyle='#d4d4d4';g.fillRect(0,0,s,s);grain(g,s,1500,.1);for(let i=0;i<10;i++){g.fillStyle=`rgba(${rand(110,150)|0},60,25,${rand(.35,.7)})`;g.beginPath();g.ellipse(rand(0,s),rand(0,s),rand(4,16),rand(3,12),rand(0,3),0,7);g.fill()}for(let i=0;i<4;i++){g.fillStyle=`rgba(15,12,10,${rand(.3,.6)})`;g.beginPath();g.ellipse(rand(0,s),rand(0,s),rand(8,24),rand(6,18),0,0,7);g.fill()}});
function facadeT(base,brick){return tex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);grain(g,s,3000,.07);
 if(brick){g.fillStyle='rgba(40,20,15,.35)';for(let y=0;y<s;y+=8){g.fillRect(0,y,s,1);for(let x=(y/8%2)*8;x<s;x+=16)g.fillRect(x,y,1,8)}}
 for(let f=0;f<2;f++){const y0=f*128;g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,y0+120,s,8);
  for(let c=0;c<4;c++){const x=c*64+14,y=y0+30,w=36,h=56,st=Math.random();g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-3,y-3,w+6,h+6);
   if(st<.2){g.fillStyle='#14120f';g.fillRect(x,y,w,h);g.fillStyle='#7a5a3a';for(let k=0;k<4;k++){g.save();g.translate(x+w/2,y+8+k*13);g.rotate(rand(-.25,.25));g.fillRect(-w/2-3,-4,w+6,8);g.restore()}}
   else{g.fillStyle='#121418';g.fillRect(x,y,w,h);g.fillStyle='rgba(150,170,190,.32)';if(st<.6){g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(8,20),y);g.lineTo(x,y+rand(10,25));g.fill();g.beginPath();g.moveTo(x+w,y+h);g.lineTo(x+w-rand(8,20),y+h);g.lineTo(x+w,y+h-rand(10,30));g.fill()}else g.fillRect(x+4,y+4,6,h-8);
    if(Math.random()<.35){const gr=g.createLinearGradient(0,y-34,0,y);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,8,8,.8)');g.fillStyle=gr;g.fillRect(x-4,y-34,w+8,34)}
    if(Math.random()<.12){g.fillStyle='rgba(255,130,40,.6)';g.fillRect(x+2,y+h-14,w-4,12)}}
   g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x-4,y+h,w+8,4)}}
 for(let i=0;i<20;i++){g.fillStyle=`rgba(30,25,20,${rand(.05,.15)})`;g.fillRect(rand(0,s),rand(0,s),rand(2,5),rand(30,120))}cracks(g,s,4)})}
const L_=(o)=>new THREE.MeshLambertMaterial(o);
const mats={crate:L_({map:crateT}),wall:L_({map:wallT}),walk:L_({map:walkT}),conc:L_({map:concT}),cwall:L_({map:cwallT})};
{const roof=L_({map:roofT});mats.fac=[['#8c8a86',0],['#b5a58a',0],['#8a4a3a',1],['#6e7a80',0]].map(([c,b])=>{const f=L_({map:facadeT(c,b)});return[f,f,roof,roof,f,f]})}
const darkL=L_({color:0x0c0a0a}),rebarL=L_({color:0x3a2a22}),glassL=L_({color:0x15181c}),tireL=L_({color:0x161616}),rustL=L_({color:0x6a3a22}),poleL=L_({color:0x2e3034}),sandL=L_({color:0xa08a62}),stripeY=L_({color:0xc8a838}),stripeW=L_({color:0xcfcac0}),skyB=new THREE.MeshBasicMaterial({color:0x221c20});
const carCols=[0x7a2a22,0x2a3a5a,0x8a8a80,0x3a4a3a,0x2a2a2c,0xb08a30];

let A=40;const boxes=[],solids=[],mapFx=[],smokes=[],statics=[];let mapDamaged=false,gridDirty=false,gridT=0,lastCrack=0,lastRipS=0;
const regG=(g,snd)=>{g.userData.st=1;statics.push({o:g,b:boxes[boxes.length-1],snd})};let world=null,mapId='desert',sr=Math.random;
function boxGeo(w,h,d,u){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,dm=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*dm[f][0]/u,uv.getY(i)*dm[f][1]/u)}return g}
function addBox(x,z,w,d,h,kind,y0=0,u){const m=new THREE.Mesh(boxGeo(w,h,d,u||(kind==='crate'?h:5)),typeof kind==='string'?mats[kind]:kind);m.position.set(x,y0+h/2,z);m.castShadow=m.receiveShadow=true;world.add(m);solids.push(m);const b={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,top:y0+h};if(kind==='crate')b.sf='wood';boxes.push(b);if(h>=.3&&w<40&&d<40){m.userData.st=1;statics.push({o:m,b,h0:h,u:u||(kind==='crate'?h:5)})}return b}
const addCol=(x,z,w,d,h,y0=0)=>boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,top:y0+h});
function deco(geo,m,x,y,z,rx=0,ry=0,rz=0,p,shadow=true){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=shadow&&!TOUCH;o.receiveShadow=true;(p||world).add(o);return o}
const bxg=(w,h,d)=>new THREE.BoxGeometry(w,h,d);

