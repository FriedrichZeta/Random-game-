/* ---------- desert dusk rebuild ---------- */
const duneT=tex(256,(g,s)=>{g.fillStyle='#d8a468';g.fillRect(0,0,s,s);for(let i=0;i<5;i++){g.fillStyle=`rgba(${rand(180,230)|0},${rand(130,170)|0},${rand(80,110)|0},.25)`;g.beginPath();g.ellipse(rand(0,s),rand(0,s),rand(40,110),rand(20,60),rand(0,3),0,7);g.fill()}
 g.lineWidth=2;for(let y=-10;y<s+10;y+=11){g.strokeStyle=`rgba(140,85,45,${rand(.12,.24)})`;g.beginPath();g.moveTo(0,y);for(let x=0;x<=s;x+=16)g.lineTo(x,y+Math.sin(x*.045+y*.3)*4);g.stroke();g.strokeStyle='rgba(255,225,175,.16)';g.beginPath();g.moveTo(0,y+3);for(let x=0;x<=s;x+=16)g.lineTo(x,y+3+Math.sin(x*.045+y*.3)*4);g.stroke()}
 grain(g,s,3400,.08);g.fillStyle='rgba(90,60,40,.5)';for(let i=0;i<40;i++)g.fillRect(rand(0,s),rand(0,s),rand(1,3),rand(1,2))},70);
const sstoneT=tex(256,(g,s)=>{g.fillStyle='#c4925a';g.fillRect(0,0,s,s);let y=0;while(y<s){const h=rand(14,34);g.fillStyle=`rgb(${rand(176,214)|0},${rand(126,156)|0},${rand(78,100)|0})`;g.fillRect(0,y,s,h);g.fillStyle='rgba(90,50,25,.35)';g.fillRect(0,y+h-2,s,2);
  for(let x=rand(-40,0);x<s;x+=rand(40,80)){g.fillStyle='rgba(90,50,25,.25)';g.fillRect(x,y,2,h)}y+=h}grain(g,s,2600,.1);cracks(g,s,3,.3)});
const adobeT=tex(256,(g,s)=>{g.fillStyle='#c98f62';g.fillRect(0,0,s,s);grain(g,s,3000,.09);for(let i=0;i<4;i++){const x=rand(0,s-70),y=rand(0,s-50);g.fillStyle='#a8683f';g.fillRect(x,y,rand(40,80),rand(26,50));g.strokeStyle='rgba(70,35,20,.5)';g.lineWidth=2;for(let yy=y;yy<y+50;yy+=12)for(let xx=x+(yy/12%2)*10;xx<x+80;xx+=20)g.strokeRect(xx,yy,20,12)}
 g.fillStyle='rgba(255,230,190,.12)';g.fillRect(0,0,s,s*.08);cracks(g,s,4,.35)});
mats.sstone=L_({map:sstoneT});mats.adobe=L_({map:adobeT});
const dsM={cac:L_({color:0x4f7a3e}),cacD:L_({color:0x3c6230}),wood:L_({color:0x5a3a24}),dead:L_({color:0x6a4a34}),bone:L_({color:0xe8dcc4}),tent:L_({color:0xb07848,side:THREE.DoubleSide}),tent2:L_({color:0x8a4a3a,side:THREE.DoubleSide}),
 palm:L_({color:0x7a5a3a}),leaf:L_({color:0x5a8a3a,side:THREE.DoubleSide}),rock:L_({map:sstoneT}),grass:L_({color:0x7a8a3a,side:THREE.DoubleSide}),
 water:new THREE.MeshPhongMaterial({color:0x2a7a9a,emissive:0x0a2a3a,shininess:90,specular:0xffd0a0,transparent:true,opacity:.86})};
function dsCactus(x,z,h){const g=new THREE.Group();deco(new THREE.CylinderGeometry(.28,.32,h,8),dsM.cac,0,h/2,0,0,0,0,g);deco(new THREE.SphereGeometry(.28,8,5,0,6.29,0,1.6),dsM.cac,0,h,0,0,0,0,g,false);
 for(const sd of[-1,1]){if(Math.random()<.25)continue;const ah=rand(.9,1.6),ay=rand(h*.35,h*.6);deco(new THREE.CylinderGeometry(.18,.18,.7,7),dsM.cac,sd*.45,ay,0,0,0,Math.PI/2,g);deco(new THREE.CylinderGeometry(.18,.2,ah,7),dsM.cacD,sd*.78,ay+ah/2-.1,0,0,0,0,g);deco(new THREE.SphereGeometry(.18,7,4,0,6.29,0,1.6),dsM.cacD,sd*.78,ay+ah-.1,0,0,0,0,g,false)}
 g.position.set(x,0,z);g.rotation.y=rand(0,6.28);world.add(g);addCol(x,z,.6,.6,h)}
function dsDeadTree(x,z){const g=new THREE.Group(),h=rand(2.4,3.6);deco(new THREE.CylinderGeometry(.1,.2,h,6),dsM.dead,0,h/2,0,0,0,rand(-.12,.12),g);
 for(let i=0;i<4;i++){const l=rand(.8,1.6),y=rand(h*.45,h*.95),a=rand(0,6.28),b=deco(new THREE.CylinderGeometry(.04,.08,l,5),dsM.dead,Math.cos(a)*l*.35,y+l*.3,Math.sin(a)*l*.35,0,0,0,g);b.rotation.set(Math.sin(a)*.9,0,-Math.cos(a)*.9)}
 g.position.set(x,0,z);world.add(g);addCol(x,z,.4,.4,h)}
function dsBones(x,z){const g=new THREE.Group();deco(new THREE.BoxGeometry(.34,.28,.38),dsM.bone,0,.14,0,0,0,0,g,false);deco(new THREE.BoxGeometry(.08,.07,.03),darkL||dsM.wood,-.08,.17,.2,0,0,0,g,false);deco(new THREE.BoxGeometry(.08,.07,.03),darkL||dsM.wood,.08,.17,.2,0,0,0,g,false);
 for(let i=0;i<5;i++){deco(new THREE.CylinderGeometry(.03,.03,rand(.5,.9),5),dsM.bone,rand(-.8,.8),.04,rand(-.8,.8),Math.PI/2,0,rand(0,3),g,false)}
 for(let i=0;i<4;i++){const r=deco(new THREE.TorusGeometry(.32,.03,4,10,Math.PI),dsM.bone,.9+i*.18,.02,.3,0,Math.PI/2,0,g,false);r.rotation.x=-.1}
 g.position.set(x,0,z);g.rotation.y=rand(0,6.28);world.add(g)}
function dsRock(x,z,s){const m=deco(new THREE.DodecahedronGeometry(s,0),dsM.rock,x,s*.45,z,rand(0,3),rand(0,3),rand(0,3));m.scale.set(1,rand(.55,.9),rand(.8,1.2));addCol(x,z,s*1.5,s*1.5,s*1.1)}
function dsPalm(x,z){const g=new THREE.Group(),h=rand(4.5,6.2),lean=rand(.1,.3),n=7;let px=0,py=0;for(let i=0;i<n;i++){const seg=deco(new THREE.CylinderGeometry(.17-i*.01,.22-i*.01,h/n+.05,7),dsM.palm,px,py+h/n/2,0,0,0,-lean,g);px+=Math.sin(lean)*h/n;py+=Math.cos(lean)*h/n}
 for(let i=0;i<8;i++){const a=i/8*6.28,l=new THREE.Mesh(new THREE.PlaneGeometry(.7,2.8,1,4),dsM.leaf),pos=l.geometry.attributes.position;for(let k=0;k<pos.count;k++){const yy=pos.getY(k);pos.setZ(k,-Math.pow((yy+1.4)/2.8,2)*1.1)}l.geometry.computeVertexNormals();
  l.position.set(px+Math.cos(a)*1.2,py-.2,Math.sin(a)*1.2);l.rotation.set(0,-a+Math.PI/2,0);l.rotateX(-1.15);l.castShadow=!TOUCH;g.add(l)}
 g.position.set(x,0,z);g.rotation.y=rand(0,6.28);world.add(g);addCol(x,z,.5,.5,h)}
function dsTent(x,z,rot,m){const g=new THREE.Group(),sh=new THREE.Shape();sh.moveTo(-1.6,0);sh.lineTo(0,2.1);sh.lineTo(1.6,0);sh.closePath();const geo=new THREE.ExtrudeGeometry(sh,{depth:3,bevelEnabled:false});geo.translate(0,0,-1.5);
 const t=new THREE.Mesh(geo,m);t.castShadow=!TOUCH;t.receiveShadow=true;g.add(t);deco(new THREE.CylinderGeometry(.04,.04,2.6,5),dsM.wood,0,1.3,1.6,0,0,0,g);deco(new THREE.CylinderGeometry(.04,.04,2.6,5),dsM.wood,0,1.3,-1.6,0,0,0,g);
 g.position.set(x,0,z);g.rotation.y=rot;world.add(g);const al=Math.abs(Math.sin(rot))>.7;addCol(x,z,al?3.2:3.4,al?3.4:3.2,2)}
function dsHut(x,z,rot){const t=.5,w=6,h=2.7,dw=1.6;const seg=(cx,cz,ww,dd,hh,y0=0)=>{if(ww>.2&&dd>.2)addBox(cx,cz,ww,dd,hh,'adobe',y0)};const sx=Math.cos(rot)>0?1:-1;
 seg(x,z-w/2,w,t,h);seg(x-w/2,z,t,w-t,h);seg(x+w/2,z-w/4-.1,t,w/2-t,h);seg(x+w/2,z+w/4+.6,t,w/2-1.4,h*.55);const L=(w-dw)/2;seg(x-(dw+L)/2,z+w/2,L,t,h);seg(x+(dw+L)/2,z+w/2,L,t,h*.75);
 for(let i=0;i<3;i++)deco(new THREE.CylinderGeometry(.07,.07,w+.6,5),dsM.wood,x-w/2+1+i*2,h+.05,z,Math.PI/2,0,0,null,false)}
function dsColumns(x,z,along){for(let i=0;i<4;i++){const ox=along?i*3.2-4.8:0,oz=along?0:i*3.2-4.8,hh=i===1?1.6:i===3?2.4:rand(4,5.2);addBox(x+ox,z+oz,1.2,1.2,hh,'sstone');addBox(x+ox,z+oz,1.6,1.6,.4,'sstone');if(hh>3.5)addBox(x+ox,z+oz,1.7,1.7,.5,'sstone',hh)}
 addBox(x+(along?0:2.6),z+(along?2.6:0),along?5:1,along?1:5,.9,'sstone')}
function dsMesaFar(){const cols=[0xa8604c,0x9a5650,0xb87058];for(let l=0;l<2;l++){const m=new THREE.MeshLambertMaterial({color:cols[l],fog:true});for(let i=0;i<10;i++){const a=i/10*6.28+l*.31+rand(-.15,.15),R=165+l*30,h=rand(22,48),r=rand(18,34),c=new THREE.Mesh(new THREE.CylinderGeometry(r*.8,r,h,7),m);c.position.set(Math.cos(a)*R,h/2-2,Math.sin(a)*R);c.rotation.y=rand(0,3);world.add(c);
  if(Math.random()<.5){const c2=new THREE.Mesh(new THREE.CylinderGeometry(r*.45,r*.6,h*.4,6),m);c2.position.set(c.position.x,h-2+h*.2,c.position.z);world.add(c2)}}}
 const dm=new THREE.MeshLambertMaterial({map:duneT,color:0xf0c890});for(let i=0;i<34;i++){const a=i/34*6.28+rand(-.08,.08),R=rand(62,120),s=rand(14,30),d=new THREE.Mesh(new THREE.SphereGeometry(1,16,8,0,6.29,0,1.5),dm);d.scale.set(s*rand(1.2,2.2),s*rand(.22,.4),s);d.position.set(Math.cos(a)*R,-.5,Math.sin(a)*R);d.rotation.y=-a+rand(-.5,.5);d.receiveShadow=true;world.add(d)}}
function dsBuild(){const sp=(x,z,w,d)=>!boxes.some(b=>x+w/2+1.8>b.x0&&x-w/2-1.8<b.x1&&z+d/2+1.8>b.z0&&z-d/2-1.8<b.z1);
 for(const[sx,sz,al]of[[0,-A-.5,1],[0,A+.5,1],[-A-.5,0,0],[A+.5,0,0]]){for(let t=-A;t<A;t+=4){const hh=rand(3.6,6),c=t+2;addBox(al?c:sx,al?sz:c,al?4.05:1.4,al?1.4:4.05,hh,'sstone');if(Math.random()<.35)addBox(al?c+rand(-1,1):sx,al?sz:c+rand(-1,1),1.4,1.4,1,'sstone',hh)}}
 let seed=11;const sr=()=>(seed=seed*16807%2147483647)/2147483647,R2=(a,b)=>a+sr()*(b-a),pt=(m=5)=>[R2(-A+m,A-m),R2(-A+m,A-m)];
 const OA=[-25,24];
 dsHut(22,-22,0);dsHut(-24,-20,0);dsHut(24,20,0);
 dsColumns(-6,-26,true);dsColumns(28,-2,false);
 for(const[x,z]of[[-30,4],[12,28],[-12,-12],[14,-8]]){addBox(x,z,1.8,1.8,R2(5,7),'sstone');}
 for(let i=0,n=0;i<300&&n<10;i++){const[x,z]=pt(6);if(Math.hypot(x,z)<10||Math.hypot(x-OA[0],z-OA[1])<11)continue;const w=R2(2.2,4),d=R2(1.8,3.4),h=R2(1.2,3.2);if(!sp(x,z,w,d))continue;addBox(x,z,w,d,h,'sstone');if(sr()<.6)addBox(x+R2(-.5,.5),z+R2(-.5,.5),w*.6,d*.6,R2(.8,1.6),'sstone',h);n++}
 for(let i=0,n=0;i<200&&n<6;i++){const[x,z]=pt(6);if(Math.hypot(x,z)<10||Math.hypot(x-OA[0],z-OA[1])<10)continue;const al=sr()<.5,w=al?R2(3.5,5):.8,d=al?.8:R2(3.5,5);if(!sp(x,z,w,d))continue;addBox(x,z,w,d,1.25,'adobe');n++}
 for(let i=0,n=0;i<300&&n<16;i++){const[x,z]=pt(4);if(Math.hypot(x,z)<9||Math.hypot(x-OA[0],z-OA[1])<8)continue;if(!sp(x,z,1,1))continue;dsCactus(x,z,R2(2,3.6));n++}
 for(let i=0,n=0;i<200&&n<9;i++){const[x,z]=pt(5);if(Math.hypot(x,z)<10)continue;const s=R2(.7,1.5);if(!sp(x,z,s*1.5,s*1.5))continue;dsRock(x,z,s);n++}
 for(let i=0,n=0;i<200&&n<4;i++){const[x,z]=pt(5);if(Math.hypot(x,z)<10)continue;if(!sp(x,z,.6,.6))continue;dsDeadTree(x,z);n++}
 for(let i=0;i<6;i++){const[x,z]=pt(4);if(Math.hypot(x,z)<6)continue;dsBones(x,z)}
 /* oasis */
 const pond=new THREE.Mesh(new THREE.CircleGeometry(5.2,32),dsM.water);pond.rotation.x=-Math.PI/2;pond.position.set(OA[0],.04,OA[1]);world.add(pond);mapFx.push({type:'pond',m:pond,ph:0});
 const rim=new THREE.Mesh(new THREE.RingGeometry(5.2,6.4,32),L_({color:0x8a7a4a}));rim.rotation.x=-Math.PI/2;rim.position.set(OA[0],.03,OA[1]);world.add(rim);
 for(const[a,r]of[[.4,7.4],[2.2,7],[4.1,7.6],[5.4,6.9]])dsPalm(OA[0]+Math.cos(a)*r,OA[1]+Math.sin(a)*r);
 for(let i=0;i<22;i++){const a=rand(0,6.28),r=rand(5.6,8),x=OA[0]+Math.cos(a)*r,z=OA[1]+Math.sin(a)*r,gm=deco(new THREE.ConeGeometry(.25,rand(.4,.8),4),dsM.grass,x,.25,z,0,rand(0,3),0,null,false)}
 /* camp */
 dsTent(-18,6,.3,dsM.tent);dsTent(-12,14,1.9,dsM.tent2);fireFx(-14.5,.35,9,true);for(let i=0;i<7;i++){const a=i/7*6.28;deco(new THREE.DodecahedronGeometry(.22,0),dsM.rock,-14.5+Math.cos(a)*.6,.12,9+Math.sin(a)*.6,0,0,0,null,false)}
 addBox(-9,6,1.5,1.5,1.5,'crate');addBox(-9,6,1.1,1.1,1.1,'crate',1.5);addBox(-20,13,1.6,1.6,1.6,'crate');
 mapFx.push({type:'smoke',x:-14.5,y:1.2,z:9,acc:0,rate:TOUCH?1.4:.6,big:.9});
 dsMesaFar()}
const MAPS={
 desert:{name:'Desert Dusk',exposure:1.3,sky:[0x2a3866,0xff9e58,0xc07050],fog:[0xeab07a,34,150],hemi:[0xffd8b0,0x7a5038,.82],sun:[0xffc080,1.2],ground:null,chest:[0,-6],cam:[30,10],
  pre(){this.ground=L_({map:duneT})},build(){dsBuild()}},
 city:{name:'Ruined City',exposure:.9,sky:[0x14141c,0xb8582e,0x2a2222],fog:[0x5a4440,14,100],hemi:[0xc8a090,0x2a2226,.7],sun:[0xff9050,.95],ground:null,chest:[0,-6],cam:[24,17],
  pre(){cityInit();this.ground=CM.asphalt;mats.cwall=CM.cwall},
  build(){BAT=new Map();cityDec.length=0;const C=CM,WK=[C.walk,C.walk,C.walk,C.walk,C.walk,C.walk];
   addBox(0,-A-.5,2*A+2,1,4.5,'cwall');addBox(0,A+.5,2*A+2,1,4.5,'cwall');addBox(-A-.5,0,1,2*A,4.5,'cwall');addBox(A+.5,0,1,2*A,4.5,'cwall');
   const RD=[-20,0,20],BC=[-30,-10,10,30],lights={n:TOUCH?0:3},tw=[];
   const LAY=[['tower','ruin','tower','lot'],['ruin','lot','ruin','tower'],['tower','ruin','lot','ruin'],['lot','tower','ruin','tower']];
   BC.forEach((cz,j)=>BC.forEach((cx,i)=>{addBox(cx,cz,12,12,.15,WK,0,4);const t=LAY[j][i],fm=pick(C.fac);if(t==='tower')tw.push([cx,cz,fm]);else if(t==='ruin')ruin(cx,cz,fm);else lotHD(cx,cz,lights)}));
   const bi=Math.random()*tw.length|0;tw.forEach((q,i)=>towerHD(q[0],q[1],q[2],'t'+i,i===bi));
   const dash=new THREE.InstancedMesh(new THREE.PlaneGeometry(.22,2).rotateX(-Math.PI/2),stripeY,240),cw=new THREE.InstancedMesh(new THREE.PlaneGeometry(.5,2.6).rotateX(-Math.PI/2),stripeW,320),o=new THREE.Object3D();let nd=0,nc=0;
   const nearX=v=>RD.some(r=>Math.abs(v-r)<5.5);
   for(const r of RD)for(let t=-38;t<=38;t+=4){if(nearX(t))continue;o.rotation.set(0,0,0);o.position.set(r,.02,t);o.updateMatrix();dash.setMatrixAt(nd++,o.matrix);o.position.set(t,.02,r);o.rotation.y=Math.PI/2;o.updateMatrix();dash.setMatrixAt(nd++,o.matrix)}
   for(const rx of RD)for(const rz of RD)for(const s of[-1,1])for(let k=-3;k<=3;k++){o.rotation.set(0,0,0);o.position.set(rx+k*1.1,.021,rz+s*5.4);o.updateMatrix();cw.setMatrixAt(nc++,o.matrix);o.position.set(rx+s*5.4,.021,rz+k*1.1);o.rotation.y=Math.PI/2;o.updateMatrix();cw.setMatrixAt(nc++,o.matrix)}
   dash.count=nd;cw.count=nc;dash.receiveShadow=cw.receiveShadow=true;world.add(dash,cw);
   const carSpots=[[-22,-30,1],[18,-34,1],[2,-26,1],[-2,14,1],[22,8,1],[-18,30,1],[30,-18,0],[-30,22,0],[-12,-22,0],[12,22,0],[34,2,0],[-26,-2,0]];
   for(const[x,z,al]of carSpots)carHD(x+(al?rand(-.6,.6):0),z+(al?0:rand(-.6,.6)),!!al,Math.random()<.15);
   jersey(-6,-20,false);jersey(20,-12,true);jersey(-20,6,true);jersey(6,20,false);sandbags(-3,6.5,false);sandbags(3.5,-12,false);
   barrel(5,-5,lights.n-->0);barrel(-21,-21,lights.n-->0);barrel(19,19,false);
   for(let i=0;i<(TOUCH?10:22);i++){const r=pick(RD),t=rand(-36,36);if(Math.abs(t)<7)continue;const[x,z]=Math.random()<.5?[r+rand(-3,3),t]:[t,r+rand(-3,3)];deco(bxg(rand(.2,.6),rand(.1,.3),rand(.2,.6)),mats.conc,x,.1,z,0,rand(0,3),0,null,false)}
   streetHD(RD,BC,LAY);bFlush()}}
};
/* hospital map */
const tileT=tex(256,(g,s)=>{g.fillStyle='#8fa5a2';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=64)for(let x=0;x<s;x+=64){g.fillStyle=((x+y)/64)%2?'#9bb1ad':'#86a09c';g.fillRect(x+2,y+2,60,60)}grain(g,s,3000,.07);g.strokeStyle='rgba(20,40,40,.45)';g.lineWidth=2;for(let i=0;i<=s;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,s);g.moveTo(0,i);g.lineTo(s,i);g.stroke()}
 g.fillStyle='rgba(90,10,10,.28)';for(let i=0;i<3;i++){g.beginPath();g.ellipse(rand(20,230),rand(20,230),rand(8,26),rand(5,16),rand(0,3),0,7);g.fill()}},80);
const hwallT=tex(256,(g,s)=>{g.fillStyle='#c4d2cb';g.fillRect(0,0,s,s);grain(g,s,2600,.08);g.fillStyle='#2f6f6a';g.fillRect(0,s*.62,s,s*.38);g.fillStyle='#e8f0ec';g.fillRect(0,s*.6,s,5);g.fillStyle='rgba(0,0,0,.14)';for(let y=s*.62;y<s;y+=24)g.fillRect(0,y,s,1);
 for(let i=0;i<4;i++){const x=rand(10,s-10),y=rand(0,s*.5),gr=g.createLinearGradient(0,y,0,y+rand(40,120));gr.addColorStop(0,'rgba(110,10,10,.55)');gr.addColorStop(1,'rgba(110,10,10,0)');g.fillStyle=gr;g.fillRect(x,y,rand(3,9),rand(40,120))}
 if(Math.random()<.5){g.fillStyle='#b82a2a';g.fillRect(s*.4,s*.18,s*.2,s*.06);g.fillRect(s*.47,s*.1,s*.06,s*.22)}cracks(g,s,3,.35)});
mats.hwall=L_({map:hwallT});
const medW=L_({color:0xe4ece8}),medM=L_({color:0x8f9a9e}),medB=L_({color:0x4f6f9a}),medR=L_({color:0xb02828}),curtL=L_({color:0x7fb8c8,transparent:true,opacity:.7,side:THREE.DoubleSide}),bloodM=new THREE.MeshBasicMaterial({color:0x4a0808,transparent:true,opacity:.55,depthWrite:false}),cross2=GLOW.reg(new THREE.MeshBasicMaterial({color:0x2dffa0,fog:false}),2.4,false),tubeM=GLOW.reg(new THREE.MeshBasicMaterial({color:0xd8fff0}),1.8,false),bloodG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
function hbed(x,z,along){const g=new THREE.Group();deco(bxg(1,.3,2.1),medM,0,.5,0,0,0,0,g,false);deco(bxg(.92,.18,1.95),medW,0,.74,0,0,0,0,g,false);deco(bxg(.6,.1,.4),medW,0,.9,-.7,0,0,0,g,false);
 if(Math.random()<.45)deco(bxg(.8,.04,.9),medR,rand(-.05,.05),.85,.3,0,0,0,g,false);for(const[a,b]of[[.4,.95],[-.4,.95],[.4,-.95],[-.4,-.95]])deco(bxg(.06,.5,.06),medM,a,.25,b,0,0,0,g,false);
 g.position.set(x,0,z);g.rotation.y=along?Math.PI/2:0;world.add(g);addCol(x,z,along?2.1:1.05,along?1.05:2.1,.95);regG(g,'metal')}
function hcart(x,z){const g=new THREE.Group();deco(bxg(.75,.08,.5),medM,0,.92,0,0,0,0,g,false);deco(bxg(.7,.45,.45),medW,0,.6,0,0,0,0,g,false);deco(bxg(.04,.9,.04),medM,.34,.45,.2,0,0,0,g,false);deco(bxg(.04,.9,.04),medM,-.34,.45,-.2,0,0,0,g,false);
 g.position.set(x,0,z);g.rotation.y=rand(0,6.28);world.add(g);addCol(x,z,.8,.8,1);regG(g,'metal')}
function hiv(x,z){const g=new THREE.Group();deco(new THREE.CylinderGeometry(.02,.02,2,6),medM,0,1,0,0,0,0,g,false);deco(bxg(.14,.22,.05),medB,0,1.85,0,0,0,0,g,false);deco(new THREE.CylinderGeometry(.18,.18,.03,10),medM,0,.02,0,0,0,0,g,false);g.position.set(x,0,z);world.add(g)}
function hcurtain(x,z,len,along){deco(bxg(along?len:.04,2,along?.04:len),curtL,x,1.4,z,0,0,0,null,false)}
function hdesk(x,z,w,d){const g=new THREE.Group();deco(bxg(w,1,d),medM,0,.5,0,0,0,0,g,false);deco(bxg(w+.1,.08,d+.1),medW,0,1.04,0,0,0,0,g,false);if(Math.random()<.6)deco(bxg(.35,.28,.05),darkL,rand(-w/3,w/3),1.25,0,0,0,0,g,false);g.position.set(x,0,z);world.add(g);addCol(x,z,w,d,1.1);regG(g,'metal')}
function hbench(x,z,along){const g=new THREE.Group();deco(bxg(2.2,.1,.5),medB,0,.5,0,0,0,0,g,false);deco(bxg(2.2,.5,.08),medB,0,.8,-.22,0,0,0,g,false);for(const a of[-1,1])deco(bxg(.06,.5,.4),medM,a*1,.25,0,0,0,0,g,false);g.position.set(x,0,z);g.rotation.y=along?Math.PI/2:0;world.add(g);addCol(x,z,along?.55:2.2,along?2.2:.55,.9);regG(g,'metal')}
function hsurg(cx,cz){const g=new THREE.Group();deco(bxg(1,.9,2.2),medM,0,.45,0,0,0,0,g,false);deco(bxg(.92,.12,2.1),medW,0,.96,0,0,0,0,g,false);deco(bxg(.4,.04,.9),bloodM,0,1.03,.2,0,0,0,g,false);
 deco(new THREE.CylinderGeometry(.03,.03,2.4,6),medM,.9,2.2,0,0,0,0,g,false);deco(bxg(.9,.06,.05),medM,.5,3.3,0,0,0,0,g,false);deco(new THREE.CylinderGeometry(.35,.4,.08,12),tubeM,0,3.25,0,0,0,0,g,false);
 g.position.set(cx,0,cz);world.add(g);addCol(cx,cz,1.1,2.3,1.1);regG(g,'metal')}
function ambulance(x,z,along){const g=new THREE.Group();deco(bxg(2.1,1.9,4.2),medW,0,1.25,.4,0,0,0,g);deco(bxg(2.05,1.2,1.5),[glassL,glassL,medW,medW,glassL,glassL],0,1.1,-2.2,0,0,0,g);deco(bxg(2.12,.08,3),medR,0,1.3,.4,0,0,0,g,false);
 for(const sx of[-1.06,1.06]){deco(bxg(.03,.9,.2),medR,sx,1.6,.3,0,0,0,g,false);deco(bxg(.03,.2,.9),medR,sx,1.6,.3,0,0,0,g,false)}
 deco(bxg(.5,.14,.2),new THREE.MeshBasicMaterial({color:0xff3030}),-.5,2.28,-1.9,0,0,0,g,false);deco(bxg(.5,.14,.2),new THREE.MeshBasicMaterial({color:0x4080ff}),.5,2.28,-1.9,0,0,0,g,false);
 for(const[wx,wz]of[[1,1.4],[-1,1.4],[1,-1.5],[-1,-1.5]])deco(new THREE.CylinderGeometry(.4,.4,.28,14),tireL,wx,.4,wz,0,0,Math.PI/2,g);
 g.position.set(x,0,z);g.rotation.y=along?Math.PI/2:0;world.add(g);g.updateMatrixWorld(true);addCol(x,z,along?4.4:2.2,along?2.2:4.4,2.4);regG(g,'metal')}
function hwseg(cx,cz,w,d){if(w>.3&&d>.3)addBox(cx,cz,w,d,3.4,'hwall')}
function hroom(cx,cz,w,d,doors){const t=.5,dw=3.4,x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,has=(a,b)=>doors.some(q=>q[0]===a&&q[1]===b);
 for(const[zc,dz]of[[z0,-1],[z1,1]]){if(!has(0,dz))hwseg(cx,zc,w+t,t);else{const L=(w+t-dw)/2;hwseg(cx-(dw+L)/2,zc,L,t);hwseg(cx+(dw+L)/2,zc,L,t)}}
 for(const[xc,dx]of[[x0,-1],[x1,1]]){if(!has(dx,0))hwseg(xc,cz,t,d-t);else{const L=(d-t-dw)/2;hwseg(xc,cz-(dw+L)/2,t,L);hwseg(xc,cz+(dw+L)/2,t,L)}}}
function hinterior(cx,cz,w,d,kind){
 if(kind==='ward'){const n=Math.floor((w-3)/2.1);for(const sz of[-1,1]){const z=cz+sz*(d/2-1.65);for(let i=0;i<n;i++){const x=cx-(n-1)*1.05+i*2.1;if(Math.abs(x-cx)<1.9||Math.random()<.18)continue;hbed(x,z,false);if(Math.random()<.5)hiv(x+.75,z-sz*.2);if(i<n-1&&Math.random()<.7)hcurtain(x+1.05,z,2,false)}}
  hcart(cx+rand(-1,1)*(w/2-1.5),cz+rand(-.8,.8))}
 else if(kind==='surgery'){hsurg(cx,cz);hcart(cx-2.2,cz+1.4);hcart(cx+2.2,cz-1.6);hiv(cx-1.6,cz-1.2);hiv(cx+1.5,cz+1.5)}
 else{for(let i=0;i<6;i++){const s=rand(.9,1.5),x=cx+rand(-1,1)*(w/2-2),z=cz+rand(-1,1)*(d/2-2);if(Math.hypot(x-cx,z-cz)<1.8)continue;addBox(x,z,s,s,s,'crate');if(Math.random()<.4)addBox(x,z,s*.75,s*.75,s*.75,'crate',s)}
  hdesk(cx-(w/2-1.4),cz-(d/2-1.2),1.6,.8);hdesk(cx+(w/2-1.4),cz+(d/2-1.2),1.6,.8)}}
MAPS.hospital={name:'Abandoned Hospital',exposure:.82,sky:[0x070d12,0x143232,0x0a1618],fog:[0x0f2426,10,80],hemi:[0xa8dccf,0x1c2c2c,.78],sun:[0x9ac8e0,.5],ground:L_({map:tileT}),chest:[0,-6],cam:[30,15],
 build(){addBox(0,-A-.5,2*A+2,1,4.5,'hwall');addBox(0,A+.5,2*A+2,1,4.5,'hwall');addBox(-A-.5,0,1,2*A,4.5,'hwall');addBox(A+.5,0,1,2*A,4.5,'hwall');
  const RM=[[11,11,11,11,[[-1,0],[0,-1]],'ward'],[28,10,13,9,[[-1,0],[0,-1]],'ward'],[11,27.5,9,13,[[0,-1],[1,0]],'surgery'],[28,27.5,11,11,[[-1,0],[0,-1]],'store']];
  for(const sx of[-1,1])for(const sz of[-1,1])for(const[rx,rz,w,d,doors,kind]of RM){const cx=rx*sx,cz=rz*sz;hroom(cx,cz,w,d,doors.map(q=>[q[0]*sx,q[1]*sz]));hinterior(cx,cz,w,d,kind==='store'&&Math.random()<.4?'ward':kind)}
  hdesk(-3.5,3.4,4,.9);hdesk(3.5,3.4,2.2,.9);hbench(3.4,-14,true);hbench(-3.4,-16,true);hbench(3.4,13,true);hbench(-3.4,16,true);hbench(-14,3.4,false);hbench(15,-3.4,false);hcart(-2,-12);hcart(2.5,19);
  ambulance(-37.2,-6,true);ambulance(37.2,14,true);ambulance(8,37.4,false);ambulance(-20,-37.4,false);
  const nb=TOUCH?7:16;for(let i=0;i<nb;i++){const m=new THREE.Mesh(bloodG,bloodM);m.scale.set(rand(.8,2.4),1,rand(.8,2.4));m.position.set(rand(-36,36),.03,rand(-36,36));m.rotation.y=rand(0,3);world.add(m)}
  const lights=TOUCH?[[0,0,0xcfeeff,1.3]]:[[0,0,0xcfeeff,1.3],[0,-18,0xbfe8ff,1.1],[0,18,0xbfe8ff,1.1]];
  for(const[lx,lz,c,i]of lights){const l=new THREE.PointLight(c,i,26,1.5);l.position.set(lx,3.3,lz);world.add(l);const tb=new THREE.Mesh(bxg(1.6,.06,.2),tubeM);tb.position.set(lx,3.9,lz);world.add(tb);
   const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xcfffee,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5}));gs.position.set(lx,3.9,lz);gs.scale.setScalar(3);world.add(gs);mapFx.push({type:'flick',light:l,gs,base:i,ph:rand(0,9)})}
  const er=new THREE.PointLight(0xff2a20,0,22,1.6);er.position.set(0,3,-30);world.add(er);mapFx.push({type:'alarm',light:er,ph:0});
  for(const[sx,sz,ry]of[[0,-A+.08,0],[A-.08,-18,-Math.PI/2],[-A+.08,18,Math.PI/2]]){const sg=new THREE.Group();sg.add(new THREE.Mesh(bxg(.7,2.4,.1),cross2));sg.add(new THREE.Mesh(bxg(2.4,.7,.1),cross2));const gl2=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0x2dffa0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.45}));gl2.scale.setScalar(7);sg.add(gl2);sg.position.set(sx,3,sz);sg.rotation.y=ry;world.add(sg)}
  for(let i=0;i<(TOUCH?18:34);i++){const a=i/34*Math.PI*2+rand(-.05,.05),R=rand(56,100),w=rand(10,22),h=rand(16,50),m=new THREE.Mesh(bxg(w,h,rand(9,16)),skyB);m.position.set(Math.cos(a)*R,h/2,Math.sin(a)*R);m.rotation.y=-a;world.add(m);
   if(i%6===0){const lw=new THREE.Mesh(bxg(w*.5,.8,.2),new THREE.MeshBasicMaterial({color:0x6affc8,fog:true}));lw.position.set(m.position.x-Math.cos(a)*(5),h*.6,m.position.z-Math.sin(a)*5);lw.rotation.y=-a;world.add(lw)}}}};
