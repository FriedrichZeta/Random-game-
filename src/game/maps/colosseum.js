/* ---------- colosseum (Element Boss arena) ---------- */
const sandT=tex(256,(g,s)=>{g.fillStyle='#d9b27a';g.fillRect(0,0,s,s);grain(g,s,5200,.09);g.strokeStyle='rgba(120,80,40,.16)';g.lineWidth=2;for(let i=0;i<14;i++){g.beginPath();const y=rand(0,s);g.moveTo(0,y);g.bezierCurveTo(s*.3,y+rand(-9,9),s*.6,y+rand(-9,9),s,y+rand(-5,5));g.stroke()}},60);
const coloT=tex(256,(g,s)=>{g.fillStyle='#c9b28a';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=42){const o=(y/42|0)%2?32:0;for(let x=-o;x<s;x+=64){g.fillStyle=`rgb(${190+rand(-14,14)|0},${168+rand(-14,14)|0},${130+rand(-12,12)|0})`;g.fillRect(x+2,y+2,60,38)}}grain(g,s,2400,.1);cracks(g,s,2,.3)});
const archT=tex(256,(g,s)=>{g.fillStyle='#bfa57c';g.fillRect(0,0,s,s);for(let r=0;r<3;r++){const y=r*85;g.fillStyle='#8a7050';g.fillRect(0,y+80,s,5);for(let i=0;i<2;i++){const x=i*128+64;g.fillStyle='#2b2018';g.beginPath();g.moveTo(x-30,y+80);g.lineTo(x-30,y+36);g.arc(x,y+36,30,Math.PI,0);g.lineTo(x+30,y+80);g.closePath();g.fill();g.fillStyle='#d8c29a';g.fillRect(x-36,y+34,6,46);g.fillRect(x+30,y+34,6,46)}}grain(g,s,2600,.1)});
const sealT=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#d9b27a';g.fillRect(0,0,512,512);grain(g,512,12000,.08);g.translate(256,256);
 for(const[r,w,a]of[[250,10,.35],[200,4,.25],[120,6,.3],[56,4,.3]]){g.strokeStyle=`rgba(110,64,30,${a})`;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,7);g.stroke()}
 g.strokeStyle='rgba(110,64,30,.28)';g.lineWidth=5;for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,60);g.lineTo(0,118);g.stroke()}
 g.fillStyle='rgba(130,80,40,.18)';for(let i=0;i<30;i++){g.beginPath();g.ellipse(rand(-220,220),rand(-220,220),rand(6,30),rand(4,16),rand(0,3),0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t})();
mats.colw=L_({map:coloT});
MAPS.colosseum={name:'Colosseum',exposure:1.1,A:40,sky:[0x2c5a9c,0xf0c48e,0xd09a6c],fog:[0xe6c49c,45,170],hemi:[0xfff0d8,0x7a5a40,.85],sun:[0xfff0c8,1.35],ground:null,chest:[0,-7],cam:[30,13],
 pre(){this.ground=L_({map:sandT})},
 build(){const R=37.5,N=48,stone=mats.colw,st2=L_({map:coloT,side:THREE.DoubleSide});
  const fl=new THREE.Mesh(new THREE.CircleGeometry(R+.5,64),new THREE.MeshLambertMaterial({map:sealT}));fl.rotation.x=-Math.PI/2;fl.position.y=.02;fl.receiveShadow=true;world.add(fl);
  const seg=new THREE.InstancedMesh(new THREE.BoxGeometry(6.1,6,1.6),stone,N),o=new THREE.Object3D();
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,x=Math.cos(a)*R,z=Math.sin(a)*R;o.position.set(x,3,z);o.rotation.set(0,-a-Math.PI/2,0);o.updateMatrix();seg.setMatrixAt(i,o.matrix);addCol(x,z,5.9,5.9,6)}
  seg.castShadow=seg.receiveShadow=!TOUCH;world.add(seg);solids.push(seg);
  const pts=[[38.2,0],[38.2,6]];for(let i=0;i<6;i++){const r0=40+i*3.6,y=6+i*2.9;pts.push([r0,y],[r0,y+2.9])}pts.push([62,24],[62,0]);
  const stands=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),64),st2);stands.receiveShadow=true;world.add(stands);solids.push(stands);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(62,62,28,64,1,true),new THREE.MeshLambertMaterial({map:(()=>{const t=archT.clone();t.needsUpdate=true;t.repeat.set(16,1);return t})(),side:THREE.BackSide}));rim.position.y=14;world.add(rim);
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;deco(new THREE.CylinderGeometry(.9,1.1,9,10),stone,Math.cos(a)*40,10.5,Math.sin(a)*40,0,0,0,null,false);deco(new THREE.BoxGeometry(2.4,.9,2.4),stone,Math.cos(a)*40,15.4,Math.sin(a)*40,0,-a,0,null,false)}
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=Math.cos(a)*(R-.5),z=Math.sin(a)*(R-.5);deco(new THREE.BoxGeometry(7,5,.5),new THREE.MeshBasicMaterial({color:0x140e0a}),x,2.5,z,0,-a-Math.PI/2,0,null,false)}
  for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2,x=Math.cos(a)*(R-1.4),z=Math.sin(a)*(R-1.4);deco(new THREE.CylinderGeometry(.25,.35,2.4,8),stone,x,1.2,z,0,0,0,null,false);deco(new THREE.CylinderGeometry(.6,.35,.5,10),L_({color:0x3a3430}),x,2.6,z,0,0,0,null,false);fireFx(x,3.1,z,i%2===0&&!TOUCH)}
  const pil=[[0,-14],[13,-7],[-13,-7],[17,8],[-17,8],[0,14]];
  for(const[x,z]of pil){addBox(x,z,2.4,2.4,7,'colw');addBox(x,z,3.2,3.2,.7,'colw');addBox(x,z,3.2,3.2,.7,'colw',6.3)}
  for(const[x,z,w]of[[-6,-3,2.4],[7,3,2.2],[-4,9,1.8],[5,-12,2],[24,-3,2.4],[-25,2,2.2]])addBox(x,z,w,w,1.2,'colw');
  }};
