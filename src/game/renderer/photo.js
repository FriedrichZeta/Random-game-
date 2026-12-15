/* ---------- real photo textures: Ruined City at High and High- on a computer ----------
   CC0 photo sets (assets/textures/<set>/albedo|normal|rough.jpg, from Poly Haven, see assets/textures/CREDITS.md) load in the background
   the first time Ruined City is drawn at High over http(s). Until every set is in, the map keeps its canvas textures; then it switches in one
   frame. Any failure (a missing file, offline without a cache, a page opened as a file) leaves the canvas textures for the session.
   Phones, Medium and Low never get here: photoTick() only runs inside pbrStep(), after its High check. ---------- */
/* tile: metres covered by one repeat of the photo */
const PHOTO_SETS={asphalt:{tile:4},walk:{tile:2.5},conc:{tile:2},cwall:{tile:4},brick:{tile:2},brickDark:{tile:2},plaster:{tile:3},plasterGrey:{tile:3},
 stone:{tile:3},panel:{tile:4},roof:{tile:4},wood:{tile:1.5},dirt:{tile:1.5}};
const PHOTO={st:'idle',on:false,off:false,tex:{},n:0};
const photoWant=()=>pbrWant()&&mapId==='city'&&!TOUCH&&/^https?:$/.test(location.protocol);
/* the average colour of an image, from a 16 px copy */
function photoAvg(img){const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.drawImage(img,0,0,16,16);const d=g.getImageData(0,0,16,16).data;let r=0,gg=0,b=0;
 for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2]}const n=d.length/4*255;return new THREE.Color(r/n,gg/n,b/n)}
function photoLoad(){PHOTO.st='loading';const L=new THREE.TextureLoader(),got=[];
 const one=(set,f)=>new Promise((ok,no)=>{L.load('assets/textures/'+set+'/'+f+'.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANI;t.name='photo:'+set+':'+f;got.push(t);ok(t)},undefined,()=>no(new Error(set+'/'+f+'.jpg')))});
 return Promise.all(Object.keys(PHOTO_SETS).map(s=>Promise.all([one(s,'albedo'),one(s,'normal'),one(s,'rough')]).then(([a,n,r])=>[s,{a,n,r,avg:photoAvg(a.image)}])))
  .then(l=>{for(const[s,v]of l)PHOTO.tex[s]=v;PHOTO.st='ready'})
  .catch(e=>{for(const t of got)t.dispose();PHOTO.tex={};PHOTO.st='failed';console.warn('Photo textures off:',e&&e.message||e)})}
/* once a frame from pbrStep(): start loading, and turn the photos on or off (PBR.gen tells the PBR step to convert the meshes again) */
function photoTick(){const want=photoWant();if(want&&PHOTO.st==='idle')photoLoad();
 const on=want&&PHOTO.st==='ready'&&!PHOTO.off;if(on!==PHOTO.on){PHOTO.on=on;PBR.gen++}}
/* the photo textures uploaded to the GPU right now */
const photoGpu=()=>{let n=0;for(const s in PHOTO.tex)for(const k of['a','n','r'])if(renderer.properties.get(PHOTO.tex[s][k]).__webglTexture)n++;return n};
window.__duskPhoto={state:()=>({st:PHOTO.st,on:PHOTO.on,n:PHOTO.n,sets:Object.keys(PHOTO.tex).length,gpu:photoGpu()}),enable(b){PHOTO.off=!b;return!b},breakShader(){PHOTO.brk=true}};
/* ---------- the photo materials ----------
   For a tagged source material (userData.photo, set in cityInit) the PBR step asks photoConv() first. The photo copy is a second
   PBR copy of the same source, so pbrSync() keeps its colour, emissive and maps in step; its shader samples the photo by world position
   on the plane the surface faces (the city is built from axis-aligned boxes, so one sample per map is enough, and nothing stretches).
   The photo is tinted so its average colour is the canvas colour it replaces; the mask keeps the canvas where it has painted details. */
PHOTO.dst=new WeakMap();
const PH_VS_HEAD='varying vec3 vPhW;\nvarying vec3 vPhN;\n';
const PH_FS_HEAD=`uniform sampler2D phA;uniform sampler2D phN;uniform sampler2D phR;uniform vec3 phTint;uniform float phTile;uniform float phRb;
#ifdef PH_MASK
uniform sampler2D phM;
#endif
varying vec3 vPhW;varying vec3 vPhN;
`;
/* dominant axis → tangent T, bitangent B and normal N (right-handed), and the photo's uv on that plane */
const PH_FS_UV=`
	vec3 phAx=abs(vPhN);vec3 phT,phB,phNn;
	if(phAx.x>=phAx.y&&phAx.x>=phAx.z){float s=sign(vPhN.x);phNn=vec3(s,0.,0.);phT=vec3(0.,0.,-s);phB=vec3(0.,1.,0.);}
	else if(phAx.z>=phAx.y){float s=sign(vPhN.z);phNn=vec3(0.,0.,s);phT=vec3(s,0.,0.);phB=vec3(0.,1.,0.);}
	else{float s=sign(vPhN.y);phNn=vec3(0.,s,0.);phT=vec3(1.,0.,0.);phB=vec3(0.,0.,-s);}
	vec2 phUv=vec2(dot(vPhW,phT),dot(vPhW,phB))/phTile;
	#ifdef PH_MASK
	float phMk=texture2D(phM,vUv).r;
	#else
	float phMk=1.;
	#endif
	diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(phA,phUv).rgb*phTint*diffuse,phMk);
`;
function photoPatch(s,u){
 Object.assign(s.uniforms,u);
 s.vertexShader=PH_VS_HEAD+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
	vec4 phP=vec4(transformed,1.);
	#ifdef USE_INSTANCING
	phP=instanceMatrix*phP;
	#endif
	vPhW=(modelMatrix*phP).xyz;vPhN=mat3(modelMatrix)*objectNormal;`);
 let f=PH_FS_HEAD+s.fragmentShader;
 f=f.replace('#include <map_fragment>','#include <map_fragment>'+PH_FS_UV);
 f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n\troughnessFactor=mix(roughnessFactor,clamp(phRb+(texture2D(phR,phUv).g-.5)*.6,.3,1.),phMk);');
 f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
	vec3 phTn=texture2D(phN,phUv).xyz*2.-1.;
	vec3 phNv=normalize((viewMatrix*vec4(normalize(phT*phTn.x+phB*phTn.y+phNn*phTn.z),0.)).xyz);
	normal=normalize(mix(normal,phNv,phMk));`);
 if(PHOTO.brk)f=f.replace('void main() {','void main() {\n\tphoto_broken_on_purpose;');
 s.fragmentShader=f}
function photoConv(src){const P=src.userData.photo;if(!PHOTO.on||mapId!=='city'||!P)return null;const T=PHOTO.tex[P.set];if(!T)return null;
 let d=PHOTO.dst.get(src);if(d)return d;
 d=pbrMake(src);d.userData.ph=1;
 /* the colour to match: the canvas texture's own average where the photo covers it all, the wall colour under a mask (windows would darken the average) */
 const cv=!P.mask&&src.map&&src.map.image&&src.map.image.getContext?src.map.image:null,base=cv?photoAvg(cv):new THREE.Color(P.base),tint=new THREE.Vector3(...['r','g','b'].map(k=>clamp(base[k]/Math.max(.02,T.avg[k]),.5,2))),mask=P.mask&&src.map?P.mask:null;
 const u={phA:{value:T.a},phN:{value:T.n},phR:{value:T.r},phTint:{value:tint},phTile:{value:PHOTO_SETS[P.set].tile},phRb:{value:d.roughness}};if(mask)u.phM={value:mask};
 if(mask)d.defines=Object.assign(d.defines||{},{PH_MASK:''});
 /* the photo brings its own relief and roughness; under a mask the painted details (frames, sills, graffiti) stay flat, so the canvas
    relief and roughness maps would only cost texture reads */
 d.normalMap=null;d.roughnessMap=null;d.bumpMap=null;
 const ob=d.onBeforeCompile&&Object.prototype.hasOwnProperty.call(d,'onBeforeCompile')?d.onBeforeCompile:null,ck=d.customProgramCacheKey&&Object.prototype.hasOwnProperty.call(d,'customProgramCacheKey')?d.customProgramCacheKey:null;
 d.onBeforeCompile=function(s,r){if(ob)ob.call(this,s,r);photoPatch(s,u)};
 const key='|ph'+(mask?'m':'')+(PHOTO.brk?'x':'');d.customProgramCacheKey=()=>(ck?ck():ob?ob.toString():'')+key;
 PHOTO.dst.set(src,d);return d}
/* after the frame: count the photo materials drawn, and if one of their shaders failed to link, turn the photos off for the session */
function photoDone(){if(!PHOTO.on){PHOTO.n=0;return}let n=0,bad=false;const gl=renderer.getContext();
 for(const d of PBR.live){if(!d.userData.ph)continue;n++;if(d.userData.phOk)continue;const pr=renderer.properties.get(d).currentProgram;if(!pr||!pr.program)continue;
  if(gl.getProgramParameter(pr.program,gl.LINK_STATUS))d.userData.phOk=1;else bad=true}
 PHOTO.n=n;if(bad){PHOTO.st='failed';PBR.gen++;photoFree();console.warn('Photo textures off: shader failed')}}
/* GPU copies of the photos go; the images stay in PHOTO.tex, so coming back to High uploads them again without a download */
function photoFree(){PHOTO.on=false;PHOTO.n=0;for(const s in PHOTO.tex)for(const k of['a','n','r'])PHOTO.tex[s][k].dispose()}
/* from pbrOff(): the preset dropped below High- */
function photoOff(){if(PHOTO.on)PBR.gen++;photoFree()}
