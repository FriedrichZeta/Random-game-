/* ---------- Phase 10a: physically based materials (PBR) on desktop at High and High-.
   Every frame, just before the scene is drawn, pbrTick() swaps each Lambert or Phong material in the scene for a MeshStandardMaterial
   copy (one copy per source material, cached) with a roughness and metalness for its kind of surface, a normal map (and for some
   surfaces a roughness map) made from its colour texture, and the reflection environment map. The source material stays the one the
   game code talks to: colours, emissive, opacity and texture swaps are copied to the copy every frame, so day and night, hit flashes
   and window lights keep working. When the preset drops to Medium or Low the source materials go back and the copies are freed by the
   usual dispose code (disposeWorld / gcSweep). Phones never get here: everything below returns at once on TOUCH. ---------- */
const PBR={gen:0,lts:[],on:false,dst:new WeakMap(),nt:new WeakMap(),ni:new WeakMap(),live:[],seen:new Set(),k:'',ms:0,n:0,tag:''};
const PBK=new WeakMap();
/* r roughness · m metalness · n normal-map strength · e reflection (environment) strength · rm roughness-map spread · w roughness when wet */
const PBRK={
 brick:{r:.86,m:0,n:1.3,e:.3},concrete:{r:.9,m:0,n:.8,e:.28},stucco:{r:.92,m:0,n:.5,e:.26},asphalt:{r:.8,m:0,n:.7,e:.32,rm:.6,w:.16},
 pave:{r:.84,m:0,n:.9,e:.3,rm:.5,w:.24},sand:{r:.97,m:0,n:1.2,e:.16},sandstone:{r:.9,m:0,n:1.2,e:.22},wood:{r:.74,m:0,n:.9,e:.25},
 tile:{r:.38,m:0,n:.7,e:.55,rm:.5},hosp:{r:.26,m:0,n:.5,e:.6,rm:.4},dock:{r:.72,m:.1,n:.9,e:.35,rm:.5},cont:{r:.5,m:.4,n:1,e:.55},
 paint:{r:.36,m:.25,n:.25,e:.7},chrome:{r:.16,m:1,n:0,e:1.1},metal:{r:.45,m:.7,n:.35,e:.75},gold:{r:.3,m:1,n:0,e:1},glass:{r:.07,m:.1,n:0,e:1},
 carpet:{r:1,m:0,n:.7,e:.08},fabric:{r:.95,m:0,n:.4,e:.12},foliage:{r:.82,m:0,n:.6,e:.12},rubber:{r:.92,m:0,n:0,e:.08},skin:{r:.7,m:0,n:0,e:.15},
 def:{r:.85,m:0,n:.5,e:.25}};
/* per map, while PBR is on: hemisphere (h, plus hn at night in Metro City), sun (s), lamp (p) and flashlight (f) light and reflection (e) multipliers, so each map keeps
   its brightness and mood. Lambert lights each vertex, the standard material each pixel: lamp pools and the flashlight cone that used
   to fall between the vertices of big floors and walls now land, so lamps and the flashlight are turned down to keep the night dark. */
const PBRL={desert:{h:1,s:1,p:.6,f:.35,e:.8},colosseum:{h:1,s:1,p:.6,f:.35,e:.8},city:{h:.88,s:.9,p:.6,f:.35,e:.55},hospital:{h:.9,s:1,p:.4,f:.35,e:.3},
 port:{h:1.04,s:1,p:.7,f:.35,e:.75},metro:{h:1.03,hn:.22,s:1.02,p:.7,f:.3,e:1},void:{h:1,s:1,p:.6,f:.35,e:.4}};
/* only surfaces that visibly reflect sample the environment map: on rough ones it was a faint, costly tint, and the hemisphere light already gives them their sky light */
const PBR_ENV=.45;
const pbrWant=()=>!TOUCH&&QL.lv<=1;
/* which kind of surface a material is: tagged here from the tables that create them, by material first and then by colour texture */
function pbrTags(){const key=[mapId,!!(typeof MC!=='undefined'&&MC),!!(typeof CM!=='undefined'&&CM),!!(typeof PTM!=='undefined'&&PTM)].join();if(key===PBR.tag)return;PBR.tag=key;
 const K=(x,k)=>{if(!x)return;if(Array.isArray(x)){for(const y of x)K(y,k);return}if(x.isMaterial||x.isTexture)PBK.set(x,k)},I=(o,t)=>{if(o)for(const n in t)K(o[n],t[n])};
 K(groundT,'sand');K(crateT,'wood');K(wallT,'stucco');K(asphaltT,'asphalt');K(walkT,'pave');K(concT,'concrete');K(roofT,'concrete');K(cwallT,'concrete');K(carT,'paint');
 K(rebarL,'metal');K(rustL,'metal');K(poleL,'metal');K(tireL,'rubber');K(glassL,'glass');K(sandL,'sand');K(stripeY,'paint');K(stripeW,'paint');K(darkL,'rubber');
 if(mats.fac)mats.fac.forEach((a,i)=>{K(a[0],i===2?'brick':'stucco');K(a[2],'concrete')});
 I(mats,{crate:'wood',wall:'stucco',walk:'pave',conc:'concrete',cwall:'concrete',sstone:'sandstone',adobe:'stucco',colw:'sandstone',hwall:'tile'});
 K(sstoneT,'sandstone');K(adobeT,'stucco');K(duneT,'sand');K(hwallT,'tile');K(tileT,'hosp');K(coloT,'sandstone');K(archT,'sandstone');K(sandT,'sand');K(vStoneT,'sandstone');K(eRockT,'sandstone');K(woodT,'wood');
 if(typeof dsM!=='undefined')I(dsM,{cac:'foliage',cacD:'foliage',wood:'wood',dead:'wood',bone:'def',tent:'fabric',tent2:'fabric',palm:'wood',leaf:'foliage',rock:'sandstone',grass:'foliage'});
 K(npcWhite,'fabric');K(coinMat,'gold');K(goldM,'gold');K(woodM,'wood');if(TRE.im)K(TRE.im.far.material,'foliage');
 K(medW,'hosp');K(medM,'metal');K(medB,'fabric');K(medR,'fabric');
 if(typeof CM!=='undefined'&&CM)I(CM,{cwall:'concrete',asphalt:'asphalt',walk:'pave',conc:'concrete',curb:'concrete',fac:'brick',car:'paint',carD:'paint',ac:'metal',wood:'wood',metal:'metal',steel:'chrome',rust:'metal',
  dark:'rubber',awn:'fabric',par:'concrete',red:'paint',green:'paint',blue:'paint',orange:'paint',white:'paint',bark:'wood',leaf:'foliage',dirt:'sand',glass:'glass',rim:'chrome',tire:'rubber',trim:'metal',plate:'metal',tlOff:'metal',tlBox:'metal',lensOff:'glass',paper:'fabric'});
 if(typeof PTM!=='undefined'&&PTM)I(PTM,{ground:'dock',cont:'cont',hull:'metal',deck:'wood',side:'cont',roof:'metal',yellow:'paint',yel:'paint',wht:'paint',rail:'metal',lampOff:'metal',tank:'paint',tankR:'paint',white:'paint',red:'paint',bands:'paint'});
 if(typeof MC!=='undefined'&&MC){I(MC,{asph:'asphalt',pave:'pave',grass:'foliage',plaza:'tile',roof:'concrete',glass:'glass',off:'concrete',brick:'brick',white:'stucco',stuc:'stucco',lobby:'glass',shops:'glass',awn:'fabric',
  leaf:'foliage',flow:'foliage',pole:'metal',bin:'metal',stone:'concrete',wall:'stucco',soil:'sand',lineW:'paint',lineY:'paint',sign:'paint',ccarpet:'carpet',cgold:'gold',cwall:'fabric'});if(MC.sky){K(MC.sky[0],'glass');K(MC.sky[1],'concrete');K(MC.sky[2],'stucco')}}}
const pbrKind=m=>PBK.get(m)||(m.map&&PBK.get(m.map))||'def';
/* normal map (and roughness map) from a colour texture: luminance is height, a Sobel filter turns it into a tangent-space normal.
   Built once per image at up to 256 px, wrapping at the edges like the texture repeats. */
function pbrMaps(t){let r=PBR.nt.get(t);if(r!==undefined)return r;r=null;
 try{const img=t.image;if(img&&img.width&&img.height&&!img.data){let c=PBR.ni.get(img);
  if(!c){const t0=performance.now(),sc=Math.min(1,256/Math.max(img.width,img.height)),w=Math.max(4,Math.round(img.width*sc)),h=Math.max(4,Math.round(img.height*sc)),cv=document.createElement('canvas');cv.width=w;cv.height=h;
   const g=cv.getContext('2d');g.drawImage(img,0,0,w,h);const d=g.getImageData(0,0,w,h),p=d.data,H=new Float32Array(w*h);let mean=0;
   for(let i=0;i<w*h;i++){const v=(p[i*4]*.2126+p[i*4+1]*.7152+p[i*4+2]*.0722)/255;H[i]=v;mean+=v}mean/=w*h;
   const nd=g.createImageData(w,h),q=nd.data,rd=g.createImageData(w,h),rq=rd.data,at=(x,y)=>H[((y+h)%h)*w+(x+w)%w],k=2*sc+.6;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const tl=at(x-1,y-1),tc=at(x,y-1),tr=at(x+1,y-1),ml=at(x-1,y),mr=at(x+1,y),bl=at(x-1,y+1),bc=at(x,y+1),br=at(x+1,y+1);
    /* canvas rows run down the image, v runs up it: the y slope changes sign */
    const dx=(tr+2*mr+br)-(tl+2*ml+bl),dy=(bl+2*bc+br)-(tl+2*tc+tr),nx=-dx*k,ny=dy*k,l=1/Math.sqrt(nx*nx+ny*ny+1),i=(y*w+x)*4;
    q[i]=(nx*l*.5+.5)*255;q[i+1]=(ny*l*.5+.5)*255;q[i+2]=(l*.5+.5)*255;q[i+3]=255;
    const ro=Math.max(.45,Math.min(1,.8+(mean-H[y*w+x])*1.6))*255;rq[i]=rq[i+1]=rq[i+2]=ro;rq[i+3]=255}
   g.putImageData(nd,0,0);const rc=document.createElement('canvas');rc.width=w;rc.height=h;rc.getContext('2d').putImageData(rd,0,0);c={n:cv,r:rc};PBR.ni.set(img,c);PBR.ms+=performance.now()-t0}
  const mk=cv=>{const o=new THREE.CanvasTexture(cv);for(const k of['wrapS','wrapT','flipY','anisotropy','rotation'])o[k]=t[k];o.repeat.copy(t.repeat);o.offset.copy(t.offset);o.center.copy(t.center);o.name='pbr:'+(t.name||'n');return o};
  r={n:mk(c.n),r:mk(c.r)}}}catch(e){r=null}
 PBR.nt.set(t,r);return r}
function pbrEnvK(){const L=PBRL[inVoid?'void':mapId]||PBRL.desert;return RFL.f*L.e}
function pbrMake(s){const k=pbrKind(s),P=PBRK[k]||PBRK.def,d=new THREE.MeshStandardMaterial();
 d.userData.pbr={s,k,P,v:-1,map:undefined,w:-1,e:-1};d.name=s.name;d.roughness=P.r;d.metalness=P.m;
 for(const n of['skinning','side','shadowSide','vertexColors','flatShading','fog','depthWrite','depthTest','alphaTest','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','blending','wireframe','toneMapped','colorWrite','dithering'])if(s[n]!==undefined)d[n]=s[n];
 if(s.onBeforeCompile&&(s.userData.ao||s.userData.sway||s.userData.obc)){d.onBeforeCompile=s.userData.csm?s.userData.csmOb:s.onBeforeCompile;d.customProgramCacheKey=s.customProgramCacheKey;if(s.userData.ao)d.userData.ao=1;if(s.userData.sway)d.userData.sway=1;if(s.userData.obc)d.userData.obc=1}
 if(RFL.tex&&P.e>=PBR_ENV)d.envMap=RFL.tex;pbrSync(d.userData.pbr,d);return d}
/* copy the parts of the source the game changes at run time; textures and anything that needs a new shader only when the source's version moved */
function pbrSync(u,d){const s=u.s;d.color.copy(s.color);if(s.emissive)d.emissive.copy(s.emissive);d.emissiveIntensity=s.emissiveIntensity!=null?s.emissiveIntensity:1;d.opacity=s.opacity;d.visible=s.visible;
 if(u.v!==s.version){u.v=s.version;d.transparent=s.transparent;d.map=s.map;d.emissiveMap=s.emissiveMap||null;d.alphaMap=s.alphaMap||null;d.aoMap=s.aoMap||null;d.lightMap=s.lightMap||null;d.side=s.side;
  if(u.map!==s.map){u.map=s.map;const M=s.map&&u.P.n>0?pbrMaps(s.map):null;d.normalMap=M?M.n:null;d.normalScale.set(u.P.n,u.P.n);d.roughnessMap=M&&u.P.rm?M.r:null;if(!M&&s.bumpMap&&u.P.n>0){d.bumpMap=s.bumpMap;d.bumpScale=s.bumpScale||.04}else d.bumpMap=null}
  d.needsUpdate=true}
 const w=u.P.w!=null&&mapId==='metro'&&typeof NL!=='undefined'?NL.wet:0;if(w!==u.w){u.w=w;d.roughness=u.P.w!=null?u.P.r+(u.P.w-u.P.r)*w:u.P.r}
 const e=u.P.e*PBR.envK;if(e!==u.e){u.e=e;d.envMapIntensity=e}}
/* which materials to leave alone: anything already standard, transparent (water, puddles, curtains, decals) or made to glow */
function pbrSkip(m){if(!(m.isMeshLambertMaterial||m.isMeshPhongMaterial))return true;if(m.userData.noPBR||m.transparent||m.blending===THREE.AdditiveBlending)return true;
 if(m.emissive&&!m.emissiveMap){const e=m.emissive,c=m.color;if((e.r+e.g+e.b)*(m.emissiveIntensity||1)>.45&&c.r+c.g+c.b<.6)return true}return false}
function pbrLive(d){if(d&&d.userData.pbr&&!PBR.seen.has(d)){PBR.seen.add(d);PBR.live.push(d)}}
function pbrConv(m){if(!m||pbrSkip(m))return m;const p=photoConv(m);if(p){pbrLive(p);return p}let d=PBR.dst.get(m);if(!d){d=pbrMake(m);PBR.dst.set(m,d)}pbrLive(d);return d}
/* u.pbr0 is the source material (or array) of a mesh, u.pbrD what it got instead. If the game gives the mesh another material, that one is the new source */
function pbrVisit(o){if(o.isLight){if(o.visible&&o.intensity>0)PBR.lts.push(o);return}if(!o.isMesh)return;const u=o.userData;
 /* photo textures turned on or off: convert this mesh again */
 if(u.pbrD&&u.pbrG!==PBR.gen){if(o.material===u.pbrD)o.material=u.pbr0;delete u.pbr0;delete u.pbrD}
 if(u.pbrD){if(o.material===u.pbrD){if(Array.isArray(u.pbrD))for(const d of u.pbrD)pbrLive(d);else pbrLive(u.pbrD);return}delete u.pbr0;delete u.pbrD}
 const a=o.material;let b=a;if(Array.isArray(a)){let ch=false;const c=a.map(x=>{const y=pbrConv(x);if(y!==x)ch=true;return y});if(ch)b=c}else b=pbrConv(a);
 if(b!==a){u.pbr0=a;u.pbrD=b;u.pbrG=PBR.gen;o.material=b}}
/* swap back, for a lower preset */
function pbrOff(){photoOff();disposeWorld();scene.traverse(o=>{const u=o.userData;if(u.pbrD){if(o.material===u.pbrD)o.material=u.pbr0;delete u.pbr0;delete u.pbrD}});PBR.on=false;PBR.n=0;PBR.live.length=0;PBR.seen.clear();PBR.lts.length=0}
/* called just before the scene is drawn */
function pbrTick(){if(TOUCH||PBR.bad)return;try{pbrStep()}catch(e){PBR.bad=true;console.warn('PBR off:',e);try{pbrOff()}catch(e2){}}}
function pbrStep(){const want=pbrWant();if(!want){if(PBR.on)pbrOff();return}
 if(!PBR.on){PBR.on=true;PBR.ons=(PBR.ons||0)+1;disposeWorld();envBuild()}
 const t0=performance.now();pbrTags();photoTick();PBR.envK=pbrEnvK();PBR.live.length=0;PBR.seen.clear();PBR.lts.length=0;scene.traverse(pbrVisit);
 for(const d of PBR.live)pbrSync(d.userData.pbr,d);PBR.n=PBR.live.length;PBR.tick=performance.now()-t0;
 const L=PBRL[inVoid?'void':mapId]||PBRL.desert,I=PBR.lti=PBR.lti||[],h=L.h+(L.hn&&mapId==='metro'&&!inVoid?L.hn*DN.nt:0);I.length=0;
 for(const l of PBR.lts){I.push(l.intensity);l.intensity*=l.isHemisphereLight?h:l.isDirectionalLight?L.s:l.isSpotLight?L.f:l.isPointLight?L.p:1}}
/* called right after: the light levels go back, so the game code that sets them never sees the multipliers */
function pbrDone(){if(!PBR.on)return;photoDone();const I=PBR.lti;if(I)for(let i=0;i<I.length;i++)PBR.lts[i].intensity=I[i]}
window.__duskPBR={setGfx:v=>{ST.gfx=v;gfxApply()},state:()=>({on:PBR.on,n:PBR.n,tick:+(PBR.tick||0).toFixed(2),mapsMs:+PBR.ms.toFixed(1),env:!!RFL.tex,kinds:(()=>{const c={};for(const d of PBR.live){const k=d.userData.pbr.k;c[k]=(c[k]||0)+1}return c})()}),
 types:()=>{const c={};scene.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material))if(m)c[m.type]=(c[m.type]||0)+1});return c}};
