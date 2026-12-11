/* ---------- effects ---------- */
const parts=[],glows=[],tracers=[],pGeo=new THREE.BoxGeometry(.08,.08,.08),pMats={};
const pm=c=>pMats[c]||(pMats[c]=new THREE.MeshBasicMaterial({color:c}));
/* pools: particles, glows and tracers are reused instead of made new for every shot */
const pFree=[],pNew=c=>{const q=pFree.pop()||{m:new THREE.Mesh(pGeo,pm(c)),v:new V3(),l:0,w:0};q.m.material=pm(c);q.m.rotation.set(0,0,0);q.w=0;return q},pDrop=q=>{scene.remove(q.m);pFree.push(q)};
const gFree=[],trFree=[];
let PCAP=TOUCH?90:180;const GCAP=TOUCH?12:24;
function burst(pos,c,n,sp,life){for(let i=0;i<n;i++){if(parts.length>PCAP)pDrop(parts.shift());const q=pNew(c),m=q.m;m.position.copy(pos);m.scale.setScalar(rand(.6,2));scene.add(m);
 q.v.set(rand(-1,1),rand(-.3,1),rand(-1,1)).normalize().multiplyScalar(sp*rand(.4,1.2));q.l=life*rand(.6,1.2);parts.push(q)}}
function glow(pos,size,life,color=0xffffff){if(glows.length>GCAP){const o=glows.shift();scene.remove(o.s);gFree.push(o)}
 const q=gFree.pop()||{s:new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}))},s=q.s;s.material.color.setHex(color);GLOW.c(s.material.color,1.8);s.material.opacity=1;
 s.position.copy(pos);s.scale.setScalar(size*.3);scene.add(s);q.l=q.m=life;q.size=size;glows.push(q)}
function tracer(a,b,c){let q=trFree.pop();if(!q){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const l=new THREE.Line(g,new THREE.LineBasicMaterial({transparent:true,opacity:.9}));l.frustumCulled=false;q={l}}
 const l=q.l,P_=l.geometry.attributes.position;P_.setXYZ(0,a.x,a.y,a.z);P_.setXYZ(1,b.x,b.y,b.z);P_.needsUpdate=true;l.material.color.setHex(c||(fireLit()?0xff8a30:0xffe0a0));GLOW.c(l.material.color,1.8);l.material.opacity=.9;scene.add(l);q.t=.06;tracers.push(q)}

