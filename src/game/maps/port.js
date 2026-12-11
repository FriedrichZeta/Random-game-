/* ---------- Rustport Docks: large harbour map (150 x 150) ---------- */
let PT=null,PTM=null;
function portMats(){
 if(PTM)return PTM;cityInit();const C=CM,PP=o=>TOUCH?new THREE.MeshLambertMaterial(o):new THREE.MeshPhongMaterial(Object.assign({shininess:10,specular:0x141414},o));
 const gT=cvT(512,512,(g,S)=>{g.fillStyle='#8b8883';g.fillRect(0,0,S,S);nzF(g,S,S,22000,.2,2.2);
  for(let y=0;y<S;y+=256)for(let x=0;x<S;x+=256){g.fillStyle=shd('#8d8a85',rand(-9,7));g.fillRect(x+3,y+3,250,250)}
  g.fillStyle='rgba(0,0,0,.55)';for(const k of[0,256]){g.fillRect(0,k,S,3);g.fillRect(k,0,3,S)}g.fillStyle='rgba(255,255,255,.1)';for(const k of[3,259]){g.fillRect(0,k,S,2);g.fillRect(k,0,2,S)}
  for(let i=0;i<10;i++)blot(g,rand(0,S),rand(0,S),rand(18,60),'rgba(24,22,20,.22)');for(let i=0;i<6;i++)blot(g,rand(0,S),rand(0,S),rand(10,34),'rgba(12,12,16,.45)');for(let i=0;i<6;i++)crk(g,rand(0,S),rand(0,S),9,13,.55)},50);
 const ctT=cvT(256,256,(g,S)=>{g.fillStyle='#d8d8d3';g.fillRect(0,0,S,S);
  for(let x=0;x<S;x+=16){g.fillStyle='rgba(0,0,0,.36)';g.fillRect(x,14,3,S-28);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x+3,14,3,S-28);g.fillStyle='rgba(0,0,0,.1)';g.fillRect(x+6,14,6,S-28)}
  g.fillStyle='rgba(0,0,0,.42)';g.fillRect(0,0,S,14);g.fillRect(0,S-14,S,14);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(0,14,S,2);g.fillRect(0,S-16,S,2);
  for(let i=0;i<16;i++)blot(g,rand(0,S),rand(S*.55,S),rand(10,34),'rgba(122,62,26,.42)');for(let i=0;i<5;i++)blot(g,rand(0,S),rand(20,S),rand(8,22),'rgba(10,10,10,.28)');
  for(let i=0;i<22;i++)streak(g,rand(0,S),rand(10,S*.5),rand(2,7),rand(40,150),rand(.1,.3),'80,42,20');
  g.fillStyle='rgba(255,255,255,.6)';g.font='bold 15px monospace';g.fillText('MSKU 4829137',18,46);g.fillText('22G1',18,62);nzF(g,S,S,5000,.16)},1);
 const hullT=cvT(256,256,(g,S)=>{g.fillStyle='#7d2c24';g.fillRect(0,0,S,S);for(let y=0;y<S;y+=64)for(let x=0;x<S;x+=128){g.fillStyle=shd('#7d2c24',rand(-14,10));g.fillRect(x+2,y+2,124,60)}
  g.fillStyle='rgba(0,0,0,.4)';for(let y=0;y<=S;y+=64)g.fillRect(0,y,S,2);for(let y=0;y<S;y+=64)for(let x=0;x<S;x+=128)g.fillRect(x,y,2,64);
  g.fillStyle='rgba(30,20,18,.55)';for(let i=0;i<70;i++)g.fillRect(rand(0,S),rand(0,S),2,2);
  g.fillStyle='#14161a';g.fillRect(0,S-34,S,34);g.fillStyle='#e8e2d0';g.font='bold 40px Impact,Arial,sans-serif';g.fillText('MV KARAT',22,S-62);
  for(let i=0;i<30;i++)streak(g,rand(0,S),rand(0,S*.7),rand(3,12),rand(60,180),rand(.15,.4),'90,40,20');nzF(g,S,S,5000,.18)},1);
 const deckT=cvT(256,256,(g,S)=>{g.fillStyle='#4c5a52';g.fillRect(0,0,S,S);for(let y=0;y<S;y+=64)for(let x=0;x<S;x+=64){g.fillStyle=shd('#4c5a52',rand(-10,8));g.fillRect(x+2,y+2,60,60)}nzF(g,S,S,6000,.2);
  g.fillStyle='#d8b52a';g.fillRect(0,0,S,6);g.fillRect(0,S-6,S,6);for(let i=0;i<8;i++)blot(g,rand(0,S),rand(0,S),rand(14,40),'rgba(20,16,12,.3)')},1);
 const sideT=cvT(256,256,(g,S)=>{g.fillStyle='#6d7b86';g.fillRect(0,0,S,S);for(let x=0;x<S;x+=10){g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x,0,2,S);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x+2,0,2,S)}
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,S-26,S,26);for(let i=0;i<24;i++)streak(g,rand(0,S),rand(0,S*.6),rand(3,12),rand(50,170),rand(.1,.3),'90,50,28');for(let i=0;i<10;i++)blot(g,rand(0,S),rand(S*.5,S),rand(12,40),'rgba(110,56,26,.35)');nzF(g,S,S,5000,.18)},1);
 const roofT=cvT(256,256,(g,S)=>{g.fillStyle='#3d4247';g.fillRect(0,0,S,S);for(let x=0;x<S;x+=16){g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x,0,3,S);g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x+3,0,2,S)}for(let i=0;i<12;i++)blot(g,rand(0,S),rand(0,S),rand(14,40),'rgba(120,60,26,.3)');nzF(g,S,S,4000,.2)},1);
 const seaT=cvT(256,256,(g,S)=>{g.fillStyle='#233f52';g.fillRect(0,0,S,S);for(let i=0;i<340;i++){g.strokeStyle=`rgba(190,215,228,${rand(.04,.16)})`;g.lineWidth=rand(1,2.4);const x=rand(0,S),y=rand(0,S),l=rand(10,36);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-rand(2,6),x+l,y);g.stroke()}},30,10);
 const cc=[0xb23a2e,0x2f5f9e,0x3b7d4c,0xd2782a,0xd2b432,0x7c858b,0x7a4c36,0x2f8c8c,0xc8c4b8],lineM=c=>new THREE.MeshLambertMaterial({color:c,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),em=(c,i)=>new THREE.MeshLambertMaterial({color:0x111111,emissive:c,emissiveIntensity:i});
 PTM={C,PP,ground:PP({map:gT,bumpMap:TOUCH?null:gT,bumpScale:.04}),seaT,cont:cc.map(c=>PP({map:ctT,bumpMap:TOUCH?null:ctT,bumpScale:.05,color:c})),
  hull:PP({map:hullT}),deck:PP({map:deckT}),side:PP({map:sideT}),roof:PP({map:roofT}),yellow:PP({color:0xe2b21c,shininess:20}),yel:lineM(0xd8b22a),wht:lineM(0xe8e4da),rail:PP({color:0x3a3d40}),
  sea:TOUCH?new THREE.MeshLambertMaterial({map:seaT,color:0x9bbccc,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}):new THREE.MeshPhongMaterial({map:seaT,color:0x9bbccc,specular:0xaaccdd,shininess:70,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),
  far:new THREE.MeshBasicMaterial({color:0x2a2e3b,fog:false}),lamp:em(0xffd59a,1.4),lampOff:new THREE.MeshLambertMaterial({color:0x2a2a2a}),tank:PP({color:0x9aa0a4,shininess:30,specular:0x555555}),tankR:PP({color:0xb04a30}),
  white:PP({color:0xe6e2da}),red:PP({color:0xb02a24}),bands:[PP({color:0xe8e4dc}),PP({color:0xc02a24})],glass:new THREE.MeshLambertMaterial({color:0x151a22,emissive:0xffcf7a,emissiveIntensity:.15})};
 return PTM}
function portStairs(x,z,dx,dz,n,rise,tread,w,mat){const M=PTM,C=M.C;for(let i=1;i<=n;i++){const d=(i-.5)*tread;addBox(x+dx*d,z+dz*d,dx?tread:w,dz?tread:w,i*rise,mat,0,2)}
 const th=Math.atan2(n*rise,n*tread),len=Math.hypot(n*tread,n*rise),md=n*tread/2;for(const s of[-1,1]){const o=s*(w/2+.06),px=x+dx*md+(dz?o:0),pz=z+dz*md+(dx?o:0);bAdd('ps|r',C.metal,C.UB,mtx(px,n*rise/2+.95,pz,-dz*th,0,dx*th,dx?len:.06,dx?.06:.06,dz?len:.06),null,false);
  for(let k=0;k<=3;k++){const t=k/3,qx=x+dx*n*tread*t+(dz?o:0),qz=z+dz*n*tread*t+(dx?o:0);bAdd('ps|p',C.metal,C.UB,mtx(qx,n*rise*t/2+(.5*t)+.45,qz,0,0,0,.07,n*rise*t+.9,.07),null,false)}}}
function portStack(cx,cz,alongX,levels,pair,y0=0,short){const M=PTM,H=2.6,L=short?6:12,W=2.5,offs=pair?[-1.3,1.3]:[0];
 for(const o of offs){const lx=cx+(alongX?0:o),lz=cz+(alongX?o:0);let lv=levels;const ci=Math.random()*M.cont.length|0;
  for(let k=0;k<lv;k++){if(k>0&&Math.random()<.14)break;const sh=k?rand(-.35,.35):0;addBox(lx+(alongX?sh:0),lz+(alongX?0:sh),alongX?L:W,alongX?W:L,H,M.cont[k?Math.random()*M.cont.length|0:ci],y0+k*H,2.6)}}}
function portWall(x0,z0,x1,z1,thick,h,mat,gaps){const alongX=Math.abs(z1-z0)<.01,a0=alongX?x0:z0,a1=alongX?x1:z1,gs=(gaps||[]).slice().sort((p,q)=>p[0]-q[0]);let cur=a0;
 const seg=(s,e,y0,hh)=>{if(e-s<.05)return;const c=(s+e)/2,l=e-s;if(alongX)addBox(c,z0,l,thick,hh,mat,y0,6);else addBox(x0,c,thick,l,hh,mat,y0,6)};
 for(const[s,e]of gs){seg(cur,s,0,h);seg(s,e,4,h-4);cur=e}seg(cur,a1,0,h)}
function portGen(i,x,z,ry){const M=PTM,C=M.C,g=new THREE.Group(),ind=new THREE.MeshLambertMaterial({color:0x220000,emissive:0xff2010,emissiveIntensity:1.3}),lampM=new THREE.MeshLambertMaterial({color:0x2a2a2a,emissive:0xffe0a0,emissiveIntensity:0});
 deco(bxg(3.2,1.5,1.7),M.yellow,0,.95,0,0,0,0,g);deco(bxg(3.3,.3,1.8),C.metal,0,.15,0,0,0,0,g);deco(bxg(1.2,1.1,1.74),C.metal,-.8,1.2,0,0,0,0,g);deco(new THREE.CylinderGeometry(.14,.14,1.2,8),C.metal,1.1,2.2,.5,0,0,0,g);
 deco(bxg(.5,.36,.04),ind,.7,1.35,.87,0,0,0,g,false);for(let k=0;k<5;k++)deco(bxg(.04,.5,.04),C.metal,-1.4+k*.12,1.2,.88,0,0,0,g,false);
 deco(bxg(.14,7,.14),C.metal,2.4,3.5,-.8,0,0,0,g);deco(bxg(1.3,.5,.5),lampM,2.4,7.1,-.55,0,0,0,g,false);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffe0a0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));s.position.set(2.4,7,-.4);s.scale.setScalar(8);s.visible=false;g.add(s);
 g.position.set(x,0,z);g.rotation.y=ry;world.add(g);addCol(x,z,3.4,2,2);PT.gens.push({x,z,on:false,ind,lamp:lampM,spr:s,sx:x,sz:z})}
function portTower(x,z,h,r,mats,bands){for(let k=0;k<bands;k++)deco(new THREE.CylinderGeometry(r*(1-k*.04),r*(1-k*.04+.04),h/bands,16),mats[k%mats.length],x,h/bands*(k+.5),z)}
function portForklift(x,z,ry){const M=PTM,C=M.C,g=new THREE.Group();deco(bxg(1.2,.9,2.2),M.yellow,0,.7,0,0,0,0,g);deco(bxg(1.1,.12,.8),C.metal,0,1.55,.4,0,0,0,g);for(const s of[-.5,.5])deco(bxg(.08,.9,.08),C.metal,s,1.1,.4,0,0,0,g,false);
 deco(bxg(.9,.12,.9),C.metal,0,1.62,.4,0,0,0,g,false);deco(bxg(.1,2.1,.12),C.metal,-.3,1.2,-1.2,0,0,0,g);deco(bxg(.1,2.1,.12),C.metal,.3,1.2,-1.2,0,0,0,g);for(const s of[-.32,.32])deco(bxg(.1,.06,1.2),C.metal,s,.25,-1.85,0,0,0,g);
 for(const[wx,wz]of[[-.6,.7],[.6,.7],[-.6,-.6],[.6,-.6]])deco(new THREE.CylinderGeometry(.32,.32,.28,10),C.tire,wx,.32,wz,0,0,Math.PI/2,g,false);g.position.set(x,0,z);g.rotation.y=ry;world.add(g);addCol(x,z,2.4,2.4,2)}
function portBuild(){
 BAT=new Map();PT={gens:[],n:0,craneOn:false,fin:0,cd:0,hi:0,drop:null,hang:null,panel:{x:0,z:13.7},cyc:0,tk:0};const M=portMats(),C=M.C,UB=C.UB;
 // perimeter: concrete walls on three sides, low quay barrier to the sea in the north
 addBox(0,A+.5,2*A+2,1,4.5,C.cwall,0,5);addBox(-A-.5,0,1,2*A,4.5,C.cwall,0,5);addBox(A+.5,0,1,2*A,4.5,C.cwall,0,5);
 addBox(0,-A+.5,2*A,1,1,C.curb,0,4);addCol(0,-A+.5,2*A,1,2.2);addCol(0,-A-.5,2*A+2,1,4.5);
 for(let x=-70;x<=70;x+=7){deco(new THREE.CylinderGeometry(.28,.34,.8,8),C.metal,x,.4,-A+1.6,0,0,0,null,false)}
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(700,300).rotateX(-Math.PI/2),M.sea);sea.position.set(0,.05,-225);world.add(sea);mapFx.push({type:'sea',t:M.seaT});
 // central plaza with the yard crane
 for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){deco(bxg(1.5,17,1.5),M.yellow,sx*13.5,8.5,sz*13.5);addCol(sx*13.5,sz*13.5,1.5,1.5,17);deco(bxg(2.4,.5,2.4),C.metal,sx*13.5,.25,sz*13.5,0,0,0,null,false)}
 for(const sz of[-1,1])deco(bxg(31,1.5,1.5),M.yellow,0,17.4,sz*13.5);deco(bxg(1.4,1.4,29),M.yellow,0,16.7,0);for(const sx of[-1,1])deco(bxg(1.2,1.2,29),M.yellow,sx*13.5,16.4,0);
 {const hg=new THREE.Group(),hc=new THREE.Mesh(boxGeo(12,2.6,2.5,2.6),M.cont[3]);hc.castShadow=!TOUCH;hg.add(hc);for(const[cx2,cz2]of[[-5.4,-1],[5.4,-1],[-5.4,1],[5.4,1]]){const cb2=new THREE.Mesh(bxg(.06,3.2,.06),C.metal);cb2.position.set(cx2,2.9,cz2);hg.add(cb2)}
  const tr=new THREE.Mesh(bxg(3,1,3),C.metal);tr.position.set(0,4.6,0);hg.add(tr);hg.position.set(0,12.6,0);world.add(hg);PT.hang=hg}
 const bk=new THREE.MeshLambertMaterial({color:0x222222,emissive:0xff2418,emissiveIntensity:1.6});deco(bxg(.5,.5,.5),bk,-13.5,18.4,-13.5,0,0,0,null,false);deco(bxg(.5,.5,.5),bk,13.5,18.4,13.5,0,0,0,null,false);mapFx.push({type:'blink',m:bk,rate:.6,base:1.8,ph:0});
 portStack(-8,0,false,2,false,0,false);portStack(8,0,false,2,false,0,false);portStairs(-8,12.3,0,-1,14,.371,.45,1.6,C.metal);portStairs(8,-12.3,0,1,14,.371,.45,1.6,C.metal);
 for(const[x,z,ax]of[[-3,-11,true],[4,-10,false],[-4,9.5,false],[3,10.5,true]])portStack(x,z,ax,1,false,0,true);
 addBox(0,16.6,3.4,2.6,3.2,C.fac[2],0,8);deco(bxg(1.8,.8,.1),M.glass,0,2.2,15.25,0,0,0,null,false);{const pm=new THREE.MeshLambertMaterial({color:0x220000,emissive:0xff2010,emissiveIntensity:1.4});deco(bxg(.9,.5,.1),pm,0,1.2,15.28,0,0,0,null,false);PT.panelM=pm}
 // container maze ring
 const cells=[-27,-9,9,27];for(const cz of cells)for(const cx of cells){if(Math.abs(cx)<18&&Math.abs(cz)<18)continue;const ax=Math.random()<.5,two=Math.random()<.35,lv=1+(Math.random()*3|0);
  if(two){for(const o of[-3.9,3.9])portStack(cx+(ax?rand(-1,1):o),cz+(ax?o:rand(-1,1)),ax,1+(Math.random()*2|0),false,0,Math.random()<.25)}
  else portStack(cx+(ax?rand(-1,1):rand(-2.5,2.5)),cz+(ax?rand(-2.5,2.5):rand(-1,1)),ax,lv,true,0,false)}
 // ship moored at the north quay
 {const sx=38,sz=-65;addBox(sx,sz,62,15,6,[M.hull,M.hull,M.deck,M.hull,M.hull,M.hull],0,6);addBox(61,sz,10,13,9,C.fac[2],6,8);addBox(61,sz,8,12,3,C.fac[2],15,8);
  deco(new THREE.CylinderGeometry(1.9,2.2,6,14),M.red,60,21,sz-2);deco(new THREE.CylinderGeometry(1.95,1.95,1.2,14),C.dark,60,24.4,sz-2);for(const mx of[10,45])deco(bxg(.4,16,.4),C.metal,mx,14,sz);deco(bxg(.2,.2,9),C.metal,45,20,sz);
  deco(bxg(7.5,2,.2),M.glass,61,17,sz+6.1,0,0,0,null,false);for(let k=0;k<4;k++)deco(bxg(1.2,1,.2),M.glass,57.4+k*2.2,10,sz+6.6,0,0,0,null,false);
  for(const cx2 of[20,34])for(const oz of[-6.3,-3.8,-1.3]){const lv=1+(Math.random()*3|0);for(let k=0;k<lv;k++)addBox(cx2,sz+oz,12,2.5,2.6,M.cont[Math.random()*M.cont.length|0],6+k*2.6,2.6)}
  portStairs(22,-49.5,0,-1,16,.375,.5,1.8,C.metal);addCol(22,-49,2.4,2.4,.5)}
 // lighthouse
 portTower(71,-47,24,2.4,M.bands,6);{const lm=new THREE.MeshLambertMaterial({color:0x222222,emissive:0xffcc66,emissiveIntensity:1.6});deco(new THREE.CylinderGeometry(1.7,1.7,2.4,12),lm,71,25.2,-47,0,0,0,null,false);deco(new THREE.ConeGeometry(2.1,1.8,12),M.red,71,27.3,-47);addCol(71,-47,4.8,4.8,27);mapFx.push({type:'blink',m:lm,rate:.4,base:1.8,ph:0});
  const ls=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffd070,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6}));ls.position.set(71,25.2,-47);ls.scale.setScalar(12);world.add(ls)}
 // office + gate (south-west)
 addBox(-62,57,16,12,8,C.fac[1],0,8);for(let k=0;k<3;k++)deco(bxg(1.6,1.1,1.4),C.ac,-66+k*4,8.55,57,0,0,0,null,false);deco(bxg(.2,6,.2),C.metal,-56,11,52,0,0,0,null,false);deco(bxg(1.6,1,.05),M.red,-55.2,13.4,52,0,0,0,null,false);
 addBox(-66,68.5,3,3,3.2,C.fac[2],0,8);deco(bxg(8,.15,.15),C.metal,-61,1.3,70.5,0,0,0,null,false);
 for(const[x,z,al,fl]of[[-40,62,true,0],[-47,70,true,0],[-30,66,false,0],[-55,42,false,1]])carHD(x,z,al,Math.random()<.1);
 // warehouse (east)
 {const cx=57,cz=-4,mw=M.side,sw=[M.side,M.side,M.roof,M.roof,M.side,M.side];portWall(42,-17,72,-17,.7,9,mw,[[54,60]]);portWall(42,9,72,9,.7,9,mw,[[46,52],[62,68]]);portWall(42,-17,42,9,.7,9,mw,[[-7,-1]]);portWall(72,-17,72,9,.7,9,mw,[[-9,-3]]);
  addBox(cx,cz,30.6,26.6,.6,M.roof,8.4,8);for(const rx of[47,57,67]){addBox(rx,-12,9,1.3,3,'crate',0,3);addBox(rx,3,9,1.3,3,'crate',0,3)}
  for(let k=0;k<8;k++)addBox(rand(46,68),rand(-9,0),1.1,1.1,1.1,'crate',0,1.1);portForklift(50,-1,rand(0,6));
  for(const[lx,lz]of[[48,-8],[57,-8],[66,-8],[48,0],[57,0],[66,0]])bAdd('wh|l',M.lamp,UB,mtx(lx,8.2,lz,0,0,0,5,.15,.5),null,false);
  for(const[lx,lz]of[[50,-8],[64,0]]){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffe0a0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5}));s.position.set(lx,7.4,lz);s.scale.setScalar(7);world.add(s);mapFx.push({type:'glow',s,base:.5,ph:rand(0,9),bad:Math.random()<.5})}
  portGen(1,65,-10,-.4)}
 // open shed (south-east)
 {for(const px of[41,48,55,62,69])for(const pz of[48,62])addBox(px,pz,1,1,6,C.conc,0,3);addBox(55,55,30.4,15,.5,M.roof,6,8);for(let k=0;k<9;k++)addBox(rand(43,67),rand(51,59),1.2,1.2,1.2,'crate',0,1.2);portForklift(60,54,rand(0,6));portForklift(46,58,rand(0,6))}
 // rail yard (west)
 {for(const rz of[-20.3,-22.7])bAdd('rail',M.rail,UB,mtx(-50,.12,rz,0,0,0,46,.14,.14),null,false);for(let x=-72;x<=-28;x+=1.3)bAdd('rail',M.rail,UB,mtx(x,.05,-21.5,0,0,0,.3,.1,3.6),null,false);
  for(const rx of[-66,-50,-34]){addBox(rx,-21.5,12,2.8,3.2,M.cont[rx<-60?6:rx<-40?0:5],.5,2.6);for(const wx of[-4.5,-3,3,4.5])for(const ws of[-1,1])bAdd('rail|w',C.tire,C.UC,mtx(rx+wx,.3,-21.5+ws*1.2,Math.PI/2,0,0,.55,.2,.55),null,false)}portGen(2,-58,-29,.3)}
 // tank farm (north-west)
 for(const[x,z,r]of[[-62,-52,4.5],[-50,-52,4.5],[-62,-64,4.5]]){deco(new THREE.CylinderGeometry(r,r,8,20),M.tank,x,4,z);deco(new THREE.CylinderGeometry(r*1.02,r*.9,.8,20),M.tankR,x,8.3,z);addCol(x,z,r*2,r*2,8.5)}
 for(const[x,z]of[[-56,-52],[-62,-58],[-56,-64]])bAdd('pipe',C.rust,UB,mtx(x,.5,z,0,0,0,x===-56&&z===-52?7:.3,.3,x===-56&&z===-52?.3:6),null,false);
 // lamps, bollard rows, barrels, cars, pallets
 {const spots=[[-36,-36],[36,-36],[-36,36],[36,36],[-18,-36],[18,-36],[-18,36],[18,36],[-45,10],[45,34],[-45,-5],[30,-50],[-15,-50],[0,-50],[0,50],[-60,30],[-30,50],[30,-30]];let lit=TOUCH?3:7;spots.forEach(([x,z])=>{if(TOUCH&&Math.random()<.35)return;if(boxes.some(b=>b.top>.3&&x>b.x0-1.2&&x<b.x1+1.2&&z>b.z0-1.2&&z<b.z1+1.2))return;lampHD(x,z,x>0?-1:1,0,lit-->0&&Math.random()<.65)})}
 for(let i=0;i<(TOUCH?10:22);i++){const x=rand(-70,70),z=rand(-48,68);if(Math.hypot(x,z)<16)continue;if(boxes.some(b=>b.top>.3&&x>b.x0-1.5&&x<b.x1+1.5&&z>b.z0-1.5&&z<b.z1+1.5))continue;barrel(x,z,false)}
 for(let i=0;i<(TOUCH?10:22);i++){const x=rand(-70,70),z=rand(-48,68);if(Math.hypot(x,z)<16)continue;if(boxes.some(b=>b.top>.3&&x>b.x0-1.5&&x<b.x1+1.5&&z>b.z0-1.5&&z<b.z1+1.5))continue;jersey(x,z,Math.random()<.5)}
 for(const[x,z]of[[-48,38],[-46,50],[-40,48]]){const q=sandbags;q(x,z,Math.random()<.5)}
 // painted lanes and plaza markings
 for(const z of[-45.5,45.5]){bAdd('ln|y',M.yel,C.UP,mtx(0,.03,z,0,0,0,140,1,.25),null,false)}for(const x of[-45.5,45.5])bAdd('ln|y',M.yel,C.UP,mtx(x,.03,0,0,0,0,.25,1,140),null,false);
 for(const q of[-17.5,17.5]){bAdd('ln|w',M.wht,C.UP,mtx(q,.03,0,0,0,0,.2,1,36),null,false);bAdd('ln|w',M.wht,C.UP,mtx(0,.03,q,0,0,0,36,1,.2),null,false)}
 for(let i=0;i<14;i++)bAdd('ln|w',M.wht,C.UP,mtx(-45+i*6.5,.03,-47.5,0,0,0,3,1,.3),null,false);
 // distant cranes across the water
 for(let i=0;i<5;i++){const x=-110+i*55+rand(-8,8),z=rand(-150,-115),h=rand(26,36);bAdd('far',M.far,UB,mtx(x,h/2,z,0,0,0,2,h,2),null,false);bAdd('far',M.far,UB,mtx(x+14,h/2,z,0,0,0,2,h,2),null,false);bAdd('far',M.far,UB,mtx(x+7,h,z,0,0,0,26,2,2),null,false);bAdd('far',M.far,UB,mtx(x+22,h+1,z,0,0,0,18,1.2,1.2),null,false)}
 portGen(0,-30,56,-.2);
 for(const g of PT.gens)bAdd('ln|y',M.yel,C.UP,mtx(g.x,.03,g.z,0,0,0,5,1,3.6),null,false);
 bFlush()}
function portSpawn(x,z,r0,r1,type){for(let i=0;i<40;i++){const a=rand(0,6.283),r=rand(r0,r1),px=clamp(x+Math.cos(a)*r,-A+3,A-3),pz=clamp(z+Math.sin(a)*r,-A+6,A-3),c=gi(px,pz);if(c<0||grid[c])continue;if(boxes.some(b=>b.top>.5&&px>b.x0-1&&px<b.x1+1&&pz>b.z0-1&&pz<b.z1+1))continue;if(zombies.length>=(TOUCH?32:48))return null;return spawnZombie(type,px,pz)}return null}
function portReset(){if(!PT)return;PT.n=0;PT.craneOn=false;PT.fin=0;PT.cd=0;PT.hi=0;PT.drop=null;if(PT.hang)PT.hang.position.set(0,12.6,0);if(PT.panelM){PT.panelM.emissive.setHex(0xff2010)}
 for(const g of PT.gens){g.on=false;g.ind.emissive.setHex(0xff2010);g.lamp.emissiveIntensity=0;g.spr.visible=false}}
function portUse(i){if(state!=='play'||!PT)return;
 if(i===10){if(!PT.craneOn||PT.cd>0||PT.drop)return;PT.drop={t:0,s:0};PT.cd=45;msg('Crane strike','Stand clear of the plaza',1.6);return}
 const g=PT.gens[i];if(!g||g.on)return;g.on=true;PT.n++;g.ind.emissive.setHex(0x30ff60);g.lamp.emissiveIntensity=1.5;g.spr.visible=true;coins+=40;coinTotal+=40;addAmmo(.25);P.hp=Math.min(P.mhp,P.hp+20);sfx.rare&&sfx.rare();
 for(let k=0;k<4;k++)portSpawn(g.x,g.z,16,28,pick(['walker','runner','runner']));
 if(PT.n>=3){PT.craneOn=true;PT.fin=60;PT.panelM.emissive.setHex(0x30ff60);msg('Power restored','Crane online · tug boat arriving, hold out 60s',3.6)}else msg(`Generator ${PT.n}/3 online`,'+40 coins · ammo · health · noise draws zombies',2.4)}
function portTick(dt){if(!PT||state!=='play')return;PT.cd=Math.max(0,PT.cd-dt);
 if(PT.fin>0){PT.fin-=dt;PT.tk-=dt;if(PT.tk<=0){PT.tk=1.7;for(let k=0;k<2;k++)portSpawn(P.pos.x,P.pos.z,24,48,pick(['walker','runner','runner','leaper']))}
  if(PT.fin<=0){PT.fin=0;coins+=250;coinTotal+=250;score+=2500;msg('Tug boat arrived','Dock cleared · +250 coins · generators reset',3.2);for(const g of PT.gens){g.on=false;g.ind.emissive.setHex(0xff2010);g.lamp.emissiveIntensity=0;g.spr.visible=false}PT.n=0;PT.cyc++}}
 const d=PT.drop,hg=PT.hang;if(d&&hg){d.t+=dt;if(d.s===0){const k=Math.min(1,d.t/.7);hg.position.y=12.6-11.3*k*k;if(k>=1){d.s=1;d.t=0;explode(new V3(0,1,0),340,8.5,{});shake=1}}else if(d.s===1&&d.t>1.6){d.s=2;d.t=0}else if(d.s===2){hg.position.y=1.3+11.3*Math.min(1,d.t/3);if(d.t>=3){PT.drop=null;hg.position.y=12.6}}}
 if(P.pos.y>4){PT.hi+=dt;if(PT.hi>10&&Math.random()<dt*.35){PT.hi=6;portSpawn(P.pos.x,P.pos.z,9,16,'leaper')}}else PT.hi=0}
MAPS.port={name:'Rustport Docks',exposure:1.15,A:75,sky:[0x1a2142,0xe08040,0x50505c],fog:TOUCH?[0x6b7384,16,88]:[0x6b7384,20,118],hemi:[0xe8b890,0x2a3040,.82],sun:[0xffa868,1],ground:null,chest:[-44,46],start:[-50,52],yaw:-.785,cam:[84,52],
 pre(){portMats();this.ground=PTM.ground},build(){portBuild()}};
