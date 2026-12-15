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
window.__duskPhoto={state:()=>({st:PHOTO.st,on:PHOTO.on,n:PHOTO.n,sets:Object.keys(PHOTO.tex).length}),enable(b){PHOTO.off=!b;return!b},breakShader(){PHOTO.brk=true}};
