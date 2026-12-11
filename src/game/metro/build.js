function metroBuild(){MAPS.metro.cars=[];const tlLamps=[],tlNodes=[];let curDoors=new Set();INT.length=0;BLD.length=0;curBld=null;HOME.spots.length=0;HOME.x=null;CAR.g=null;CAR.on=false;DEC.g=null;JOBK.x=null;ARC.spots.length=0;ARC.x=null;ARC.fr=null;CIN.on=false;akStop();if(JOB.cur)jobEnd();CAS.spots.length=0;CAS.x=null;RNG.t.length=0;ARMS.x=null;CAS.fl=-1;CAS.rw=CAS.ww=null;const ent=(x,z,w,d,h,fm,kind,sd)=>{curDoors.add(sd[0]+','+sd[1]);inBuild(x,z,w,d,h,fm,kind,sd,8)};const M=metroMats(),C=CM,UB=C.UB,UC=M.c8,ICO=C.ICO;BAT=new Map();cityDec.length=0;
 const BC=[-80,-48,-16,16,48,80],RD=[-64,-32,0,32,64],RR=95,few=TOUCH?.6:1;
 const ck=(x,z)=>(x<0?0:1)+(z<0?0:2),B=(k,m,geo,x,z,mt,sh=true)=>bAdd(k+'|'+ck(x,z),m,geo,mt,null,sh);
 const pt=(x,z,ry,lx,lz)=>[x+lx*Math.cos(ry)+lz*Math.sin(ry),z-lx*Math.sin(ry)+lz*Math.cos(ry)];
 const part=(k,m,geo,x,z,ry,lx,ly,lz,sx,sy,sz,rx=0,rz=0)=>{const[px,pz]=pt(x,z,ry,lx,lz);B(k,m,geo,x,z,mtx(px,ly,pz,rx,ry,rz,sx,sy,sz))};
 const col=(x,z,ry,w,d,h)=>{const s=Math.abs(Math.sin(ry))>.5;addCol(x,z,s?d:w,s?w:d,h)};
 const bld=(x,z,w,d,h,fm,y0=0)=>addBox(x,z,w,d,h,fm,y0,8);
 /* boundary wall + far skyline so the city seems to go on */
 const Wm=M.wall;addBox(0,-A-.5,2*A+2,1,5,Wm,0,6);addBox(0,A+.5,2*A+2,1,5,Wm,0,6);addBox(-A-.5,0,1,2*A,5,Wm,0,6);addBox(A+.5,0,1,2*A,5,Wm,0,6);
 for(let x=-170;x<=170;x+=13)for(let z=-170;z<=170;z+=13){const m=Math.max(Math.abs(x),Math.abs(z));if(m<108||Math.random()<.35)continue;const w=rand(7,12),d=rand(7,12),h=rand(14,34)+(m-108)*rand(.2,.6),k=Math.random()*3|0;
  B('sky'+k,M.sky[k],boxGeo(w,h,d,8),x,z,mtx(x+rand(-2,2),h/2,z+rand(-2,2)),false)}
 /* tree / lamp / bench / car / signal builders (all merged per material) */
 const tree=(x,z,s=1)=>{const li=Math.random()*3|0,cr=[];for(let i=0;i<3;i++){const a=i*2.1+rand(0,1);cr.push([Math.cos(a)*.55*s,(4.3+i*.45)*s,Math.sin(a)*.55*s,rand(1.3,1.7)*s,rand(1.1,1.4)*s,rand(1.3,1.7)*s])}TRE.l.push({x,z,s,li,cr});addCol(x,z,.4,.4,3)};
 const pit=(x,z)=>B('soil',M.soil,C.UP,x,z,mtx(x,.16,z,0,0,0,1.3,1,1.3),false);
 const lampP=[],lamp=(x,z,nx,nz)=>{const ry=Math.atan2(nx,nz);{const q=pt(x,z,ry,0,1.3);lampP.push(q[0],6.85,q[1])}part('lamp',M.pole,UC,x,z,ry,0,.3,0,.34,.6,.34);part('lamp',M.pole,C.pole,x,z,ry,0,3.6,0,1.15,7.2,1.15);part('lamp',M.pole,UB,x,z,ry,0,7.1,.65,.08,.08,1.4);part('lamp',M.pole,UB,x,z,ry,0,7.05,1.3,.36,.14,.7);part('lens',C.lensOff,UB,x,z,ry,0,6.97,1.3,.28,.03,.56);addCol(x,z,.3,.3,6)};
 const bench=(x,z,ry)=>{part('wood',C.wood,UB,x,z,ry,0,.46,0,1.8,.07,.46);part('wood',C.wood,UB,x,z,ry,0,.78,-.22,1.8,.36,.06,-.12);for(const s of[-.75,.75])part('metal',C.metal,UB,x,z,ry,s,.23,0,.06,.46,.42);col(x,z,ry,1.9,.6,.6)};
 const bin=(x,z)=>{part('bin',M.bin,UC,x,z,0,0,.45,0,.55,.9,.55);part('metal',C.metal,UC,x,z,0,0,.93,0,.6,.06,.6);addCol(x,z,.55,.55,.95)};
 const hydrant=(x,z)=>{part('hyd',C.red,UC,x,z,0,0,.35,0,.3,.7,.3);part('hyd',C.red,UC,x,z,0,0,.72,0,.22,.12,.22);part('hyd',C.red,UC,x,z,0,0,.45,0,.12,.1,.5,Math.PI/2);addCol(x,z,.35,.35,.8)};
 const car=(x,z,ry)=>{(MAPS.metro.cars||(MAPS.metro.cars=[])).push([x,z]);const K=carKit(),ci=Math.random()*M.carB.length|0,bm=M.carB[ci],k='car'+ci,p=(kk,m,geo)=>part(kk,m,geo,x,z,ry,0,0,0,1,1,1);
  p(k,bm,K.body);p('cglass',M.carG,K.glass);p('trim',C.trim,K.trim);p('headoff',C.headOff,K.head);p('tail',C.tail,K.tail);p('tire',C.tire,K.tire);p('rim',C.rim,K.rim);col(x,z,ry,2,4.4,1.6)};
 const signal=(x,z,ax,az,nd,axis)=>{const ry=Math.atan2(ax,az);part('tlp',C.metal,UC,x,z,ry,0,.2,0,.36,.4,.36);part('tlp',C.metal,C.pole,x,z,ry,0,2.7,0,1.1,5.4,1.1);part('tlp',C.metal,UB,x,z,ry,0,5.25,1.8,.1,.1,3.6);
  for(const h of[1.8,3.4]){part('tlb',C.tlBox,UB,x,z,ry,0,4.75,h,.36,1.05,.36);const[lx,lz]=pt(x,z,ry,.19,h);[.32,0,-.32].forEach((dy,k)=>tlLamps.push({nd,axis,k,x:lx,y:4.75+dy,z:lz,ry}))}addCol(x,z,.4,.4,5)};
 const shelter=(x,z,ry)=>{for(const s of[-1.5,1.5])for(const t of[-.5,.4])part('metal',C.metal,UB,x,z,ry,s,1.25,t,.08,2.5,.08);part('metal',C.metal,UB,x,z,ry,0,2.52,0,3.4,.08,1.4);part('cglass',C.glassT,UB,x,z,ry,0,1.4,-.55,2.9,1.9,.03);
  part('wood',C.wood,UB,x,z,ry,0,.48,-.25,2.4,.07,.42);part('sign',M.sign,UB,x,z,ry,1.9,2.3,.6,.06,.5,.5);part('metal',C.metal,UB,x,z,ry,1.9,1.1,.6,.06,2.2,.06);col(x,z,ry,3.4,1.4,2.5)};
 const homeBlock=(x,z)=>{slab(x,z,M.pave,'walk');/* lawn around the house only, so it does not cover the floor inside */for(const[x0,x1,z0,z1]of[[-8,-4,-8,8],[7,8,-8,8],[-4,7,-8,-5],[-4,7,5,8]])SURF.push({x0:x+x0,x1:x+x1,z0:z+z0,z1:z+z1,sf:'grass'}),B('grass',M.grass,boxGeo(x1-x0,.04,z1-z0,4),x,z,mtx(x+(x0+x1)/2,.17,z+(z0+z1)/2));
  /* single-storey brick house, door facing the road to the east, pitched tile roof with a chimney */
  const hx=x+1.5,w=11,d=10,H=4,ov=.6,tn=.45,rise=w/2*tn,run=w/2+ov,L=Math.hypot(run,run*tn),ang=Math.atan(tn),HR=M.hroof||(M.hroof=new THREE.MeshLambertMaterial({color:0x9c3b2c})),HW=M.hwall||(M.hwall=new THREE.MeshLambertMaterial({color:0xe9e0cf})),HF=M.hfence||(M.hfence=new THREE.MeshLambertMaterial({color:0xf4f4f0}));
  ent(hx,z,w,d,H,M.brick,'home',[1,0]);
  part('hwall',HW,new THREE.CylinderGeometry(1,1,1,3).rotateX(-Math.PI/2),hx,z,0,0,H+rise/3,0,w/1.732,rise/1.5,d);
  for(const s of[-1,1])part('hroof',HR,UB,hx,z,0,s*run/2,H+rise-run*tn/2+.1,0,L,.16,d+1,0,-s*ang);
  part('hroof',HR,UB,hx,z,0,0,H+rise+.12,0,.34,.14,d+1.05);part('brickC',C.bark,UB,hx,z,0,-2,H+rise*.5+.9,-2.6,.75,2.6,.75);
  B('path',M.plaza,boxGeo(3,.05,2.4,3),x,z,mtx(x+8.5,.19,z));
  /* white picket fence round the garden with a gate in front */
  const rail=(ax,az,bx,bz)=>{const cx=(ax+bx)/2,cz=(az+bz)/2,lx=Math.abs(bx-ax)+.06,lz=Math.abs(bz-az)+.06;for(const y of[.35,.75])part('hfence',HF,UB,x,z,0,cx,y,cz,lx,.07,lz);
   const n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/1.1));for(let i=0;i<=n;i++)part('hfence',HF,UB,x,z,0,ax+(bx-ax)*i/n,.48,az+(bz-az)*i/n,.09,.96,.09);addCol(x+cx,z+cz,lx+.08,lz+.08,.95)};
  const F=7.6;rail(-F,-F,-F,F);rail(-F,-F,F,-F);rail(-F,F,F,F);rail(F,-F,F,-1.3);rail(F,1.3,F,F);
  part('hfence',HF,UB,x,z,0,F,.6,-1.3,.2,1.2,.2);part('hfence',HF,UB,x,z,0,F,.6,1.3,.2,1.2,.2);
  part('metal',C.metal,UB,x,z,0,F+1.9,.6,2,.08,1.2,.08);part('mailbox',M.mailbox||(M.mailbox=new THREE.MeshLambertMaterial({color:0xb8322a})),UB,x,z,0,F+1.9,1.28,2,.5,.3,.3);addCol(x+F+1.9,z+2,.3,.3,1.4);
  tree(x-6.2,z-5.6,1.05);tree(x-6.2,z+5.6,.95);
  for(const sz of[-1,1])for(let i=0;i<6;i++)part('fl'+(i%4),M.flow[i%4],ICO,x,z,0,hx-x-4.2+i*1.7,.25,sz*5.6,.32,.22,.32)};
 /* Grand Casino: a 15.6 m square, three-storey casino on the central block south-east of the roundabout. Door faces the avenue to the west.
    Ground floor: slots + bar · 1st floor: roulette + blackjack · 2nd floor: VIP lounge with the Wheel of Fortune. Two stair flights and an elevator */
 const casinoBlock=(X,Z)=>{slab(X,Z,M.pave,'walk');curDoors.add('-1,0');
  const O=7.8,I=7.4,LV=CASL,FH=4.6,TOP=15.5,DW=1.5,DH=3.4,GOLD=0xd8b048;
  const CWm=M.cwall||(M.cwall=aoMat(new THREE.MeshLambertMaterial({color:0x2b1a3a}))),GDm=M.cgold||(M.cgold=new THREE.MeshLambertMaterial({color:0xd8b048,emissive:0x3a2a08})),WNm=M.cwin||(M.cwin=casWinMats()),RCm=M.ccarpet||(M.ccarpet=new THREE.MeshLambertMaterial({color:0xa0142a}));
  const pb=(k,m,lx,ly,lz,sx,sy,sz)=>part(k,m,UB,X,Z,0,lx,ly,lz,sx,sy,sz);
  /* shell with a door gap on the west side */
  const wall=(x0,x1,z0,z1,y0,y1)=>{pb('cwall',CWm,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0);boxes.push({x0:X+x0,x1:X+x1,z0:Z+z0,z1:Z+z1,y0,top:y1})};
  wall(I,O,-O,O,0,TOP);wall(-I,I,-O,-I,0,TOP);wall(-I,I,I,O,0,TOP);wall(-O,-I,-O,-DW,0,TOP);wall(-O,-I,DW,O,0,TOP);wall(-O,-I,-DW,DW,DH,TOP);
  pb('cwall',CWm,0,TOP-.2,0,2*O,.4,2*O);
  for(const y of[5,10,15.4]){pb('cgold',GDm,0,y,-O-.06,2*O+.24,.22,.12);pb('cgold',GDm,0,y,O+.06,2*O+.24,.22,.12);pb('cgold',GDm,-O-.06,y,0,.12,.22,2*O+.24);pb('cgold',GDm,O+.06,y,0,.12,.22,2*O+.24)}
  const WU=[-5.2,-2.6,0,2.6,5.2];
  for(let f=0;f<3;f++){const y=LV[f]+2.4;const wn=()=>Math.random()*WNm.length|0,pw=(lx,lz,sx,sz)=>{const i=wn();pb('cwin'+i,WNm[i],lx,y,lz,sx,2.4,sz)};for(const u of WU){pw(u,-O-.03,1.8,.06);pw(u,O+.03,1.8,.06);pw(O+.03,u,.06,1.8);if(f>0)pw(-O-.03,u,.06,1.8)}}
  /* entrance: gold canopy on two posts, red carpet */
  pb('cgold',GDm,-O-1.1,DH+.32,0,2.2,.2,5.4);for(const s of[-1,1]){pb('cgold',GDm,-O-1.95,(DH+.3)/2,s*2.4,.16,DH+.3,.16);addCol(X-O-1.95,Z+s*2.4,.22,.22,DH+.4)}
  pb('ccarpet',RCm,-O-1,.165,0,2,.03,2.6);
  /* signs */
  const sign=(txt,w,h,cw,ch,font,x,y,z,ry)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.fillStyle='#14081e';g.fillRect(0,0,cw,ch);g.strokeStyle='#e8c060';g.lineWidth=ch*.06;g.strokeRect(ch*.05,ch*.05,cw-ch*.1,ch-ch*.1);
   const gr=g.createLinearGradient(0,ch*.2,0,ch*.8);gr.addColorStop(0,'#fff2b0');gr.addColorStop(.5,'#ffc83a');gr.addColorStop(1,'#d07a10');g.fillStyle=gr;g.font=font;g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff3a6a';g.shadowBlur=ch*.12;g.fillText(txt,cw/2,ch*.54);
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),GLOW.reg(new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}),1.8));m.position.set(X+x,y,Z+z);m.rotation.y=ry;world.add(m)};
  sign('GRAND CASINO',10.4,1.5,1024,148,'bold 100px Georgia,serif',-O-.16,4.85,0,-Math.PI/2);
  sign('CASINO',12,3.2,1024,272,'bold 200px Georgia,serif',-O+1,TOP+1.9,0,-Math.PI/2);sign('CASINO',12,3.2,1024,272,'bold 200px Georgia,serif',0,TOP+1.9,O-1,0);
  for(const s of[-4.5,0,4.5]){pb('cmetal',C.metal,-O+1.15,TOP+.25,s,.12,.5,.12);pb('cmetal',C.metal,s,TOP+.25,O-1.15,.12,.5,.12)}
  /* marquee bulbs round the signs and the canopy, chased by casinoTick */
  const bp=[],edge=(x0,y0,z0,x1,y1,z1,n)=>{for(let i=0;i<n;i++){const t=i/n;bp.push([x0+(x1-x0)*t,y0+(y1-y0)*t,z0+(z1-z0)*t])}};
  {const x=-O-.22;edge(x,4.02,-5.3,x,4.02,5.3,24);edge(x,4.02,5.3,x,5.68,5.3,4);edge(x,5.68,5.3,x,5.68,-5.3,24);edge(x,5.68,-5.3,x,4.02,-5.3,4);edge(-O-2.22,DH+.18,-2.6,-O-2.22,DH+.18,2.6,12)}
  for(let i=0;i<26;i++){const u=-6+12*i/25;bp.push([-O+.92,TOP+.24,u],[-O+.92,TOP+3.56,u],[u,TOP+.24,O-.92],[u,TOP+3.56,O-.92])}
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.09,8,6),GLOW.reg(new THREE.MeshBasicMaterial({color:0xffffff}),2.6),bp.length),m4=new THREE.Matrix4(),dim=new THREE.Color(0x5a3a10);
  bp.forEach((q,i)=>{m4.makeTranslation(X+q[0],q[1],Z+q[2]);bulbs.setMatrixAt(i,m4);bulbs.setColorAt(i,dim)});bulbs.frustumCulled=false;world.add(bulbs);
  /* interior: vertex-coloured and unlit like the other interiors. cb() takes block-local coordinates */
  const CA=inAcc(),cb=(x0,x1,y0,y1,z0,z1,col,o={})=>{const X0=X+x0,X1=X+x1,Z0=Z+z0,Z1=Z+z1,c=hc3(col),tc=o.top!=null?hc3(o.top):c,bc=o.bot!=null?hc3(o.bot):c;for(let f=0;f<6;f++)inQuadI(CA,f,X0,X1,y0,y1,Z0,Z1,f===2?tc:f===3?bc:c);if(o.solid)boxes.push({x0:X0,x1:X1,z0:Z0,z1:Z1,y0,top:y1})};
  const TH=[{w:0x6a1424,lo:0x3a0a14,c1:0x8a1a2a,c2:0x74162a,ce:0x2a0a12},{w:0x0f4a3a,lo:0x08261e,c1:0x1f5a3a,c2:0x1a4c32,ce:0x0a1f18},{w:0x3a1a5a,lo:0x1e0c30,c1:0x4a2270,c2:0x3c1c5e,ce:0x170a24}];
  const HOLE=[null,{x0:-6.4,x1:-.4,z0:-I,z1:-5.8},{x0:-6.4,x1:-.4,z0:5.8,z1:I}];
  for(let f=0;f<3;f++){const L=LV[f],t=TH[f],H=HOLE[f];
   /* floor slab with a stairwell hole on the upper floors, checked carpet on top */
   if(H){const o={top:t.c2,bot:TH[f-1].ce,solid:1};cb(-I,H.x0,L-.4,L,-I,I,0x8a6a2a,o);cb(H.x1,I,L-.4,L,-I,I,0x8a6a2a,o);if(f===1)cb(H.x0,H.x1,L-.4,L,H.z1,I,0x8a6a2a,o);else cb(H.x0,H.x1,L-.4,L,-I,H.z0,0x8a6a2a,o)}
   for(let i=0,a=-I;a<I-.01;a+=1.85,i++)for(let j=0,b=-I;b<I-.01;b+=1.85,j++){const a1=Math.min(a+1.85,I),b1=Math.min(b+1.85,I);if(H&&a1>H.x0&&a<H.x1&&b1>H.z0&&b<H.z1)continue;cb(a,a1,L+.008,L+.012,b,b1,(i+j)&1?t.c1:t.c2)}
   if(f===2)cb(-I,I,L+FH,L+FH+.02,-I,I,t.ce);
   /* walls: dark dado, gold rail, coloured upper wall; the ground floor keeps its door gap */
   const band=(y0,y1,col)=>{cb(-I,I,y0,y1,-I,-I+.02,col);cb(-I,I,y0,y1,I-.02,I,col);cb(I-.02,I,y0,y1,-I,I,col);
    if(f>0||y0>=DH)cb(-I,-I+.02,y0,y1,-I,I,col);else{const y2=Math.min(y1,DH);cb(-I,-I+.02,y0,y2,-I,-DW,col);cb(-I,-I+.02,y0,y2,DW,I,col);if(y1>DH)cb(-I,-I+.02,DH,y1,-I,I,col)}};
   band(L,L+1,t.lo);band(L+1,L+1.08,GOLD);band(L+1.08,L+FH,t.w);
   for(const u of WU){const y0=L+1.2,y1=L+3.6;cb(u-.9,u+.9,y0,y1,-I+.02,-I+.035,0x1c3050);cb(u-.9,u+.9,y0,y1,I-.035,I-.02,0x1c3050);cb(I-.035,I-.02,y0,y1,u-.9,u+.9,0x1c3050);if(f>0)cb(-I+.02,-I+.035,y0,y1,u-.9,u+.9,0x1c3050)}
   /* chandeliers and a light strip */
   for(const a of[-2.6,2.6]){cb(a-.03,a+.03,L+FH-.6,L+FH,-.03,.03,GOLD);cb(a-.7,a+.7,L+FH-1.05,L+FH-.6,-.7,.7,0xfff0b8);cb(a-.45,a+.45,L+FH-1.35,L+FH-1.05,-.45,.45,0xffe28a)}
   cb(-6,6,L+FH-.03,L+FH-.005,-.12,.12,0xfff1c8);
   /* elevator shaft in the north-east corner, doors facing west */
   cb(5.4,I,L,L+FH,-I,-5.4,0x34343e,{solid:1});cb(5.38,5.4,L,L+2.6,-6.9,-5.9,0xc8ccd4);cb(5.375,5.38,L,L+2.6,-6.41,-6.39,0x6a6e76);cb(5.37,5.4,L+2.6,L+2.68,-7,-5.8,GOLD);cb(5.36,5.38,L+2.85,L+3.15,-6.55,-6.25,0xffd24a);
   CAS.spots.push({k:'lift',x:X+4.6,z:Z-6.4,y:L});
   /* potted palms */
   for(const[a,b]of[[-6.9,-4.9],[6.9,6.9],[-6.9,4.4]]){cb(a-.3,a+.3,L,L+.5,b-.3,b+.3,0x6a4a2a,{solid:1});cb(a-.42,a+.42,L+.5,L+1.5,b-.42,b+.42,0x2f7a3a)}}
  /* stairs: ground→1st along the north wall, 1st→2nd along the south wall, gold rails round the stairwells */
  const flight=(L,z0,z1,col,top)=>{for(let k=0;k<16;k++)cb(-6+k*.35,-6+(k+1)*.35,L,L+(k+1)*.3125,z0,z1,col,{top,solid:1})};
  flight(LV[0],-I,-5.8,0x2a1a1a,0xa0142a);flight(LV[1],5.8,I,0x1a2a22,0x1f5a3a);
  cb(-6.4,-.4,LV[1],LV[1]+1,-5.8,-5.72,GOLD,{solid:1});cb(-6.48,-6.4,LV[1],LV[1]+1,-I,-5.72,GOLD,{solid:1});
  cb(-6.4,-.4,LV[2],LV[2]+1,5.72,5.8,GOLD,{solid:1});cb(-6.48,-6.4,LV[2],LV[2]+1,5.72,I,GOLD,{solid:1});
  /* door frame */
  cb(-O-.05,-I+.05,0,DH,-DW-.12,-DW,GOLD);cb(-O-.05,-I+.05,0,DH,DW,DW+.12,GOLD);cb(-O-.05,-I+.05,DH-.1,DH+.05,-DW-.12,DW+.12,GOLD);
  const npc=(a,b,yaw,L,kind,hi,lines)=>INT.push({x:X+a,z:Z+b,yaw,y:L,kind,hi,lines});
  const slot=(L,a,b,sz,cab,scr,top,k)=>{cb(a-.42,a+.42,L,L+1.55,b-.32,b+.32,cab,{solid:1});const f0=b+sz*.32,f1=b+sz*.345,l0=b+sz*.32,l1=b+sz*.46;
   cb(a-.32,a+.32,L+.9,L+1.45,Math.min(f0,f1),Math.max(f0,f1),scr);{const r0=b+sz*.345,r1=b+sz*.352;for(let q=0;q<3;q++){const c=a-.2+q*.2;cb(c-.075,c+.075,L+1.08,L+1.28,Math.min(r0,r1),Math.max(r0,r1),[0xe0203a,0xf0c020,0x2a6ad0,0x20a050][(q*3+Math.round(a*7)+(sz>0?1:0))&3])}}cb(a-.38,a+.38,L+.74,L+.84,Math.min(l0,l1),Math.max(l0,l1),0x222226);cb(a-.4,a+.4,L+1.55,L+1.92,b-.3,b+.3,top);
   cb(a+.44,a+.48,L+.9,L+1.35,b-.03,b+.03,0xc8ccd4);cb(a+.42,a+.52,L+1.35,L+1.45,b-.05,b+.05,0xe02a2a);CAS.spots.push({k,x:X+a,z:Z+b+sz*1.05,y:L})};
  /* ground floor: four back-to-back slot islands, the bar, the cashier */
  {const L=LV[0],CC=[0x8a1a2a,0x1a3a8a,0x6a1a8a,0x1a6a4a],TC=[0xffd24a,0xff5a8a,0x5ad8ff,0x9aff6a];
   let i=0;for(const b0 of[-2.6,2.6])for(const a of[-2.6,-.8,1,2.8]){slot(L,a,b0-.33,-1,CC[i%4],0x9fe8ff,TC[i%4],'slot');slot(L,a,b0+.33,1,CC[(i+2)%4],0x9fe8ff,TC[(i+1)%4],'slot');i++}
   cb(5,5.6,L,L+1.1,-3,3.6,0x4a2a1a,{top:0x2a1a10,solid:1});cb(I-.3,I-.02,L+1.2,L+2.7,-2.8,3.4,0x2a1a10);
   for(let k=0;k<14;k++)for(const y of[1.25,1.95])cb(I-.25,I-.12,L+y,L+y+.42,-2.6+k*.42,-2.45+k*.42,[0x3a8a4a,0xc8a040,0x8a2a2a,0xe8e8f0][(k+(y>1.5?1:0))%4]);
   for(const z of[-2.2,-.8,.6,2])cb(4.35,4.75,L,L+.7,z-.2,z+.2,0xa0142a,{solid:1});
   cb(-I,-4.6,L,L+1.1,5,I,0x2a2a2a,{top:GOLD,solid:1});for(let k=0;k<8;k++)cb(-4.65,-4.6,L+1.1,L+2.6,5.1+k*.3,5.14+k*.3,GOLD);
   CAS.spots.push({k:'cash',x:X-3.7,z:Z+6.2,y:L});sign('CASHIER · CHIPS',3.4,.7,512,106,'bold 54px Georgia,serif',-6,2.9,I-.05,Math.PI);
   npc(-6.3,2.6,Math.PI/2,L,'dealer',['Welcome to the Grand Casino!','Good evening!'],['Slots are on this floor, the tables are upstairs.','The VIP lounge with the Wheel of Fortune is on the top floor.','Take the elevator in the corner, or the stairs.','Please play responsibly.','Try a cocktail at the bar.']);
   npc(6.4,.3,-Math.PI/2,L,'bar',['Welcome to the bar!'],['What will it be?'])}
  /* 1st floor: a roulette table and two blackjack tables */
  {const L=LV[1];cb(.6,3.9,L,L+.8,-2.8,-1.2,0x4a2a1a,{top:0x0e5a2a,solid:1});cb(.8,2.6,L+.801,L+.806,-2.55,-1.45,0x1f7a42);for(let k=0;k<7;k++)cb(.86+k*.25,.88+k*.25,L+.806,L+.809,-2.55,-1.45,0xd8d8c8);
   npc(2.2,-3.5,0,L,'dealer',['Place your bets!'],['No more bets!','Red or black?','The wheel is fair, I promise.','Seventeen is my lucky number.']);CAS.spots.push({k:'roul',x:X+2.2,z:Z-.45,y:L});
   for(const[a,b]of[[2.2,2.6],[-3.4,1.4]]){cb(a-1.3,a+1.3,L,L+.8,b-.6,b+.6,0x4a2a1a,{top:0x0e5a2a,solid:1});cb(a-.4,a+.4,L+.8,L+.86,b-.55,b-.35,0x222226);for(let k=0;k<5;k++)cb(a-1+k*.5-.12,a-1+k*.5+.12,L+.801,L+.806,b+.2,b+.42,0xd8d8c8);
    npc(a,b-1.2,0,L,'dealer',['Take a seat!'],['Dealer stands on 17.','Blackjack pays 3 to 2.','Feeling lucky?','Hit or stand, the choice is yours.']);CAS.spots.push({k:'bj',x:X+a,z:Z+b+1.25,y:L})}
   cb(6.6,7.3,L,L+.45,-2,2,0x7a1a2a,{solid:1});cb(7.1,7.38,L+.45,L+1,-2,2,0x7a1a2a);cb(5.2,6,L,L+.4,-.6,.6,0x4a2a1a,{solid:1})}
  /* 2nd floor: VIP lounge with the Wheel of Fortune, gold high-stakes slots and a VIP bar */
  {const L=LV[2];cb(I-.12,I-.02,L+.3,L+4.3,-1.5,2.7,0x2a1a10);cb(I-.32,I-.12,L+4.02,L+4.32,.45,.75,0xffd24a);CAS.spots.push({k:'wheel',x:X+5.1,z:Z+.6,y:L});
   [-4.6,-3.2,-1.8,-.4].forEach((a,k)=>slot(L,a,-I+.33,1,0xb8902a,0xffe7a0,[0xffffff,0xff5a8a,0x5ad8ff,0xffd24a][k],'vip'));
   cb(-6,-5.4,L,L+1.1,-3,3,0x3a1a4a,{top:0x1a0a24,solid:1});cb(-I+.02,-I+.3,L+1.2,L+2.7,-2.8,2.8,0x1a0a24);for(let k=0;k<13;k++)cb(-I+.12,-I+.25,L+1.25,L+1.67,-2.6+k*.42,-2.45+k*.42,[0xe8e8f0,0xc8a040,0x8a2a2a][k%3]);
   for(const z of[-2,-.6,.8,2.2])cb(-5.1,-4.7,L,L+.7,z-.2,z+.2,0x6a2a9a,{solid:1});
   npc(-6.8,0,Math.PI/2,L,'bar',['Welcome to the VIP bar.'],['Champagne?']);
   for(const b of[2.2,4.6])cb(.7,2.9,L,L+.45,b-.4,b+.4,0x5a2a8a,{solid:1});cb(1.3,2.3,L,L+.4,3.1,3.7,GOLD,{solid:1})}
  const cm=new THREE.Mesh(inGeo(CA,true),INM||(INM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));world.add(cm);solids.push(cm);
  /* roulette wheel and Wheel of Fortune (canvas textures) spun by casinoTick */
  {const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');for(let k=0;k<37;k++){const n=ROUL_ORD[k],a0=k/37*6.2832,a1=(k+1)/37*6.2832;g.fillStyle=n===0?'#1a8a3a':REDS.has(n)?'#c02020':'#141414';g.beginPath();g.moveTo(128,128);g.arc(128,128,126,a0,a1);g.closePath();g.fill()}
   g.fillStyle='#6a4020';g.beginPath();g.arc(128,128,62,0,7);g.fill();g.fillStyle='#d8b048';g.beginPath();g.arc(128,128,16,0,7);g.fill();
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.62,.66,.12,32),new THREE.MeshBasicMaterial({color:0x4a2a14}));base.position.set(X+3.2,LV[1]+.86,Z-2);world.add(base);
   const rw=new THREE.Mesh(new THREE.CircleGeometry(.55,37),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));rw.rotation.x=-Math.PI/2;rw.position.set(X+3.2,LV[1]+.925,Z-2);world.add(rw);CAS.rw=rw}
  {const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),n=WSEG.length;
   for(let k=0;k<n;k++){const a0=k/n*6.2832-Math.PI/2-Math.PI/n,a1=a0+6.2832/n;g.fillStyle=WCOL[WSEG[k]];g.beginPath();g.moveTo(256,256);g.arc(256,256,250,a0,a1);g.closePath();g.fill();g.strokeStyle='#d8b048';g.lineWidth=3;g.stroke();
    g.save();g.translate(256,256);g.rotate(k/n*6.2832);g.fillStyle='#fff';g.font='bold 34px Arial';g.textAlign='center';g.fillText(WSEG[k]?'×'+WSEG[k]:'0',0,-190);g.restore()}
   g.fillStyle='#d8b048';g.beginPath();g.arc(256,256,34,0,7);g.fill();
   const ww=new THREE.Mesh(new THREE.CircleGeometry(1.8,64),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));ww.position.set(X+I-.2,LV[2]+2.3,Z+.6);ww.rotation.y=-Math.PI/2;world.add(ww);CAS.ww=ww;
   const rim=new THREE.Mesh(new THREE.TorusGeometry(1.84,.07,8,64),new THREE.MeshBasicMaterial({color:0xd8b048}));rim.position.copy(ww.position);rim.rotation.y=-Math.PI/2;world.add(rim)}
  CAS.x=X;CAS.z=Z;mapFx.push({type:'casino',bulbs,n:bp.length,t:0,step:0,dim})};
 /* Job board: a wooden notice board by the fountain park near the start. Press E to take a delivery job */
 const jobKiosk=(kx,kz)=>{const wm=M.jwood||(M.jwood=new THREE.MeshLambertMaterial({color:0x6a4a2c})),rm=M.jroof||(M.jroof=new THREE.MeshLambertMaterial({color:0x9e2a2a}));
  const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d');g.fillStyle='#c79a5b';g.fillRect(0,0,512,384);g.fillStyle='#2a1a0c';g.fillRect(0,0,512,74);g.fillStyle='#ffd24a';g.font='bold 54px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('JOB BOARD',256,40);
  const nc=['#fff6c8','#ffd0d0','#cfe8ff','#d8ffd0'];for(let i=0;i<8;i++){const x=30+(i%4)*118,y=100+Math.floor(i/4)*130;g.save();g.translate(x+50,y+55);g.rotate((i*37%11-5)*.025);g.fillStyle=nc[i%4];g.fillRect(-50,-55,100,110);g.fillStyle='#a02020';g.beginPath();g.arc(0,-48,6,0,7);g.fill();g.fillStyle='#444';for(let l=0;l<5;l++)g.fillRect(-38,-30+l*16,60+(l*13%30)-20,4);g.restore()}
  g.fillStyle='#14341a';g.font='bold 26px Arial';g.fillText('DELIVERIES · TAXI VIA BAG',256,365);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));sg.position.set(kx-.09,1.75,kz);sg.rotation.y=-Math.PI/2;world.add(sg);
  part('jwood',wm,UB,kx,kz,0,0,1.75,0,.14,1.9,2.5);for(const s of[-1,1])part('jwood',wm,UB,kx,kz,0,0,.85,s*1.15,.2,1.7,.2);part('jroof',rm,UB,kx,kz,0,-.05,2.85,0,.9,.12,2.8);
  addCol(kx,kz,.5,2.6,2.9);JOBK.x=kx;JOBK.z=kz};
 jobKiosk(7.6,9.8);carBuild(-4.8,9.6,Math.PI);
 const planter=(x,z,r=1.1)=>{part('stone',M.stone,UC,x,z,0,0,.3,0,r*2,.6,r*2);part('grass',M.grass,UC,x,z,0,0,.61,0,r*1.8,.02,r*1.8);for(let i=0;i<5;i++){const a=rand(0,6.3),d=rand(0,r*.6),fi=Math.random()*4|0;part('fl'+fi,M.flow[fi],ICO,x,z,0,Math.cos(a)*d,.72,Math.sin(a)*d,.22,.16,.22)}addCol(x,z,r*2,r*2,.6)};
 const fountain=(x,z)=>{part('stone',M.stone,new THREE.CylinderGeometry(3,3.2,.6,28),x,z,0,0,.3,0,1,1,1);part('water',M.water,new THREE.CylinderGeometry(2.75,2.75,.05,28),x,z,0,0,.55,0,1,1,1);part('stone',M.stone,UC,x,z,0,0,1.1,0,.6,1.6,.6);part('stone',M.stone,new THREE.CylinderGeometry(1.1,.4,.35,20),x,z,0,0,1.9,0,1,1,1);part('water',M.water,new THREE.CylinderGeometry(.95,.95,.05,20),x,z,0,0,2.05,0,1,1,1);addCol(x,z,6,6,.6);addCol(x,z,.7,.7,2.1)};
 /* ground-floor storefronts, lobbies and awnings on the faces that look onto the street */
 const shopF=(x,z,w,d,cx,cz,dr)=>{for(const F of bFaces(x,z,w,d)){if(F.nx*(cx-x)+F.nz*(cz-z)>.1)continue;const n=Math.max(1,Math.floor(F.len/7.2)),sw=F.len/n,isD=dr&&F.nx===dr[0]&&F.nz===dr[1];if(isD&&n<2)continue;for(let i=0;i<n;i++){let ww=sw-.5;let[px,pz]=F.at(sw*(i+.5));if(isD){ww=sw-2;const sg=sw*(i+.5)<F.len/2?-1:1;[px,pz]=F.at(F.len/2+sg*(1.5+ww/2))}const si=Math.random()*M.shops.length|0,ai=Math.random()*M.awn.length|0;
   B('shop'+si,M.shops[si],C.UPV,px,pz,mtx(px+F.nx*.03,1.95,pz+F.nz*.03,0,F.fy,0,ww,3.9,1),false);B('awn'+ai,M.awn[ai],UB,px,pz,mtx(px+F.nx*.9,4.05,pz+F.nz*.9,.3,F.fy,0,ww-.3,.07,1.8))}}};
 const lobbyF=(x,z,w,d,dr)=>{for(const F of bFaces(x,z,w,d)){const[px,pz]=F.at(F.len/2);if(!(dr&&F.nx===dr[0]&&F.nz===dr[1]))B('lobby',M.lobby,C.UPV,px,pz,mtx(px+F.nx*.03,2.1,pz+F.nz*.03,0,F.fy,0,8,4.2,1),false);B('canopy',C.metal,UB,px,pz,mtx(px+F.nx*1.4,4.35,pz+F.nz*1.4,0,F.fy,0,9,.18,2.8))}};
 const roofKit=(x,z,w,d,h,tank)=>{for(let i=0;i<2;i++)part('ac',C.steel,UB,x,z,0,rand(-w/4,w/4),h+.6,rand(-d/4,d/4),rand(1.6,2.6),1.2,rand(1.2,2));if(tank){part('tank',C.wood,UC,x,z,0,w/4,h+2.6,-d/4,2.4,2.4,2.4);for(const s of[-.8,.8])part('metal',C.metal,UB,x,z,0,w/4+s,h+.7,-d/4,.12,1.4,.12)}};
 /* buildings */
 const tower=(x,z,land)=>{const sd=pick(SIDES);if(land){ent(x,z,15,15,36,M.glass,'lobby',sd);bld(x,z,12,12,30,M.glass,36);bld(x,z,8.5,8.5,22,M.glass,66);bld(x,z,6,6,4,M.white,88);part('spire',C.steel,new THREE.CylinderGeometry(.12,.5,16,8),x,z,0,0,100,0,1,1,1);lobbyF(x,z,15,15,sd);return}
  const w=rand(13,15),d=rand(13,15),h=4*(9+(Math.random()*10|0));ent(x,z,w,d,h,M.glass,'lobby',sd);bld(x,z,w-3,d-3,4*(1+(Math.random()*2|0)),M.glass,h);if(Math.random()<.6)part('spire',C.steel,new THREE.CylinderGeometry(.08,.2,10,6),x,z,0,0,h+9,0,1,1,1);lobbyF(x,z,w,d,sd)};
 const office=(x,z)=>{const w=rand(13,15),d=rand(13,15),h=4*(6+(Math.random()*6|0)),sd=pick(SIDES);ent(x,z,w,d,h,M.off,'lobby',sd);roofKit(x,z,w,d,h,false);lobbyF(x,z,w,d,sd)};
 const white=(x,z)=>{const w=rand(13,15),d=rand(13,15),h=4*(3+(Math.random()*4|0)),sd=pick(SIDES);ent(x,z,w,d,h,M.white,'store',sd);roofKit(x,z,w,d,h,false);shopF(x,z,w,d,x,z,sd)};
 const brick=(x,z)=>{const w=15,d=15,h=4*(4+(Math.random()*4|0)),sd=pick(SIDES);ent(x,z,w,d,h,M.brick,shopKind(),sd);roofKit(x,z,w,d,h,true);shopF(x,z,w,d,x,z,sd)};
 const shops=(x,z)=>{const al=Math.random()<.5;for(const s of[-1,1]){const bx=al?x+s*3.9:x,bz=al?z:z+s*3.9,w=al?6.8:15,d=al?15:6.8,h=4*(2+(Math.random()*2|0)),mt=Math.random()<.35?M.brick:pick(M.stuc),sd=al?[s,0]:[0,s];ent(bx,bz,w,d,h,mt,shopKind(),sd);roofKit(bx,bz,w*.6,d*.6,h,false);shopF(bx,bz,w,d,x,z,sd)}};
 const stucco=(x,z)=>{const h=4*(2+(Math.random()*3|0)),sd=pick(SIDES);ent(x,z,15,15,h,pick(M.stuc),'apartment',sd);roofKit(x,z,15,15,h,Math.random()<.5);shopF(x,z,15,15,x,z,sd)};
 /* block slabs (raised sidewalks) */
 const slab=(x,z,m,k)=>{B(k,m,boxGeo(20,.15,20,4),x,z,mtx(x,.075,z));addCol(x,z,20,20,.15);SURF.push({x0:x-10,x1:x+10,z0:z-10,z1:z+10,sf:k==='lotA'?'asph':'stone'})};
 const park=(x,z,big)=>{slab(x,z,M.pave,'walk');B('grass',M.grass,boxGeo(16,.04,16,4),x,z,mtx(x,.17,z));SURF.push({x0:x-8,x1:x+8,z0:z-8,z1:z+8,sf:'grass'},{x0:x-8,x1:x+8,z0:z-1.3,z1:z+1.3,sf:'stone'},{x0:x-1.3,x1:x+1.3,z0:z-8,z1:z+8,sf:'stone'});for(const r of[0,Math.PI/2])B('path',M.plaza,boxGeo(16,.05,2.6,3),x,z,mtx(x,.18,z,0,r,0));
  if(big)fountain(x,z);else planter(x,z,1.3);for(const[qx,qz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){for(let i=0;i<(big?2:3);i++)tree(x+qx*rand(3.2,6.6),z+qz*rand(3.2,6.6),rand(.9,1.25));bench(x+qx*2.2,z+qz*4.6,-qx*Math.PI/2)}};
 const plazaB=(x,z)=>{slab(x,z,M.plaza,'plz');part('stone',M.stone,UB,x,z,0,0,.6,0,2.4,1.2,2.4);part('spire',C.steel,ICO,x,z,0,0,2.6,0,1.1,1.6,1.1);addCol(x,z,2.4,2.4,1.2);for(const[qx,qz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){planter(x+qx*5.5,z+qz*5.5);bench(x+qx*5.5,z+qz*2.6,qz>0?Math.PI:0)}
  for(const s of[-1,0,1]){part('metal',C.steel,C.pole,x,z,0,s*3,4,-7.5,.9,8,.9);part('flag'+(s+1),M.awn[s+1],UB,x,z,0,s*3+.75,7.2,-7.5,1.4,.9,.03)}addCol(x-3,z-7.5,.3,.3,8);addCol(x,z-7.5,.3,.3,8);addCol(x+3,z-7.5,.3,.3,8)};
 const parking=(x,z)=>{slab(x,z,M.asph,'lotA');for(const s of[-1,1]){for(let i=0;i<7;i++)B('lineW',M.lineW,C.UP,x,z,mtx(x-7.8+i*2.6,.16,z+s*4.2,0,0,0,.12,1,4.6),false);for(let i=0;i<6;i++)if(Math.random()<.7)car(x-6.5+i*2.6,z+s*4.3,s>0?0:Math.PI)}
  part('white',C.white,UB,x,z,0,8,1.2,0,1.6,2.4,1.6);part('metal',C.metal,UB,x,z,0,8,2.45,0,2,.12,2);col(x+8,z,0,1.6,1.6,2.4)};
 /* Arcade & Cinema: a 15 m purple hall with a neon sign, door facing east. Games at the front, cinema at the back */
 const arcadeBlock=(x,z)=>{slab(x,z,M.pave,'walk');const w=15.4,d=16,H=7,hx=x+.6;ent(hx,z,w,d,H,M.stuc[0],'arcade',[1,0]);roofKit(hx,z,w,d,H,true);ARC.x=x;ARC.z=z;ARC.dx=hx+w/2+2.6;ARC.dz=z;
  const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d');g.fillStyle='#120a24';g.fillRect(0,0,512,160);g.strokeStyle='#35d8ff';g.lineWidth=6;g.strokeRect(6,6,500,148);g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff4fd0';g.shadowBlur=22;g.fillStyle='#ff8ad8';g.font='bold 74px Arial';g.fillText('ARCADE',256,56);g.shadowColor='#35d8ff';g.fillStyle='#9ae8ff';g.font='bold 48px Arial';g.fillText('& CINEMA',256,120);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(10,3.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));sg.position.set(hx+w/2+.07,5.2,z);sg.rotation.y=Math.PI/2;world.add(sg);
  for(const sz of[-1,1])for(let i=0;i<6;i++)part('fl'+(i%4),M.flow[i%4],ICO,x,z,0,hx-x+w/2+1.1,.25,sz*(5.2+i*.5),.32,.22,.32)};
 /* Metro Arms: the big gun store, a 15 m dark steel hall with a lit sign, door facing east towards your house. Showroom at the front, shooting range at the back */
 const armsBlock=(x,z)=>{slab(x,z,M.pave,'walk');const w=15.4,d=16,H=7,hx=x+.6;ent(hx,z,w,d,H,M.off,'armory',[1,0]);roofKit(hx,z,w,d,H,false);ARMS.x=x;ARMS.z=z;ARMS.dx=hx+w/2+2.6;ARMS.dz=z;
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#16181c';g.fillRect(0,0,512,128);g.strokeStyle='#e8c070';g.lineWidth=6;g.strokeRect(6,6,500,116);g.textAlign='center';g.textBaseline='middle';
  g.shadowColor='#ff4a3a';g.shadowBlur=18;g.fillStyle='#ff6a5a';g.font='bold 66px Arial';g.fillText('METRO ARMS',256,54);g.shadowBlur=0;g.fillStyle='#e8c070';g.font='bold 24px Arial';g.fillText('GUNS · AMMO · SHOOTING RANGE',256,104);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(9,2.25),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));sg.position.set(hx+w/2+.07,5.3,z);sg.rotation.y=Math.PI/2;world.add(sg)};
 /* city plan: 6×6 blocks; centre 4 are parks around the roundabout */
 const inner=['glass','glass','glass','glass','office','office','office','office','white','plaza'],outer=['brick','brick','brick','brick','shops','shops','shops','shops','shops','office','office','white','white','stucco','stucco','stucco','parking','parking','park','park'];
 const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};shuf(inner);shuf(outer);
 for(const cz of BC)for(const cx of BC){curDoors=new Set();const ring=Math.max(Math.abs(cx),Math.abs(cz));let t;
  if(cx===HOMEB[0]&&cz===HOMEB[1])t='home';else if(cx===CASB[0]&&cz===CASB[1])t='casino';else if(cx===ARCB[0]&&cz===ARCB[1])t='arcade';else if(cx===ARMB[0]&&cz===ARMB[1])t='armory';else if(ring===16)t='cpark';else if(cx===48&&cz===-48)t='land';else t=ring===48?inner.pop():outer.pop();
  if(t==='home')homeBlock(cx,cz);else if(t==='casino')casinoBlock(cx,cz);else if(t==='arcade')arcadeBlock(cx,cz);else if(t==='armory')armsBlock(cx,cz);else if(t==='cpark')park(cx,cz,Math.abs(cx)===Math.abs(cz)&&cx*cz>0);else if(t==='park')park(cx,cz,false);else if(t==='plaza')plazaB(cx,cz);else if(t==='parking')parking(cx,cz);
  else{slab(cx,cz,M.pave,'walk');if(t==='land')tower(cx,cz,true);else if(t==='glass')tower(cx,cz,false);else if(t==='office')office(cx,cz);else if(t==='white')white(cx,cz);else if(t==='brick')brick(cx,cz);else if(t==='shops')shops(cx,cz);else stucco(cx,cz)}
  /* sidewalk furniture + parked cars on every side */
  for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]]){const ax=nz?1:0,az=nx?1:0,ry=Math.atan2(nx,nz),at=(o,t)=>[cx+nx*o+ax*t,cz+nz*o+az*t],green=t==='cpark'||t==='park',dr=curDoors.has(nx+','+nz);
   if(Math.random()<.07&&!green&&!dr){const[x,z]=at(8.6,0);shelter(x,z,ry)}else{const[x,z]=at(9.3,dr?4.7:0);lamp(x,z,nx,nz)}
   if(!green)for(const s of[-6.5,6.5]){if(Math.random()>few)continue;const[x,z]=at(9.1,s);pit(x,z);tree(x,z,rand(.8,1))}
   const r=dr?1:Math.random();if(r<.3){const[x,z]=at(8.9,s3());bench(x,z,ry)}else if(r<.5){const[x,z]=at(9.2,s3());bin(x,z)}else if(r<.62){const[x,z]=at(9.3,-3.3);hydrant(x,z)}
   const outerEdge=Math.abs(cx+nx*10)>=90||Math.abs(cz+nz*10)>=90;for(const s of[-4.2,4.2])if(Math.random()<(outerEdge||((t==='home'||t==='arcade'||t==='armory')&&nx===1)?0:.32)){const[x,z]=at(11.2,s);car(x,z,ry+Math.PI/2+(Math.random()<.5?0:Math.PI))}}}
 function s3(){return Math.random()<.5?-3.2:3.2}
 /* street lamp glow after dark: one additive point cloud, faded in by the day/night cycle */
 {const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(lampP,3));const gp=new THREE.Points(gg,new THREE.PointsMaterial({map:flashT,color:0xffd9a0,size:7,sizeAttenuation:true,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));gp.frustumCulled=false;gp.visible=false;world.add(gp);DN.glow=gp;nlBuild(lampP)}
 /* roundabout with the golden chest in the middle */
 B('stone',M.stone,new THREE.RingGeometry(4.6,5,40).rotateX(-Math.PI/2),0,0,mtx(0,.12,0),false);B('grass',M.grass,new THREE.RingGeometry(2.2,4.6,40).rotateX(-Math.PI/2),0,0,mtx(0,.04,0),false);B('plz',M.plaza,new THREE.CircleGeometry(2.2,32).rotateX(-Math.PI/2),0,0,mtx(0,.03,0),false);
 for(let i=0;i<10;i++){const a=i/10*6.283,fi=i%4;part('fl'+fi,M.flow[fi],ICO,0,0,0,Math.cos(a)*3.4,.15,Math.sin(a)*3.4,.4,.25,.4)}
 /* central fountain: stone basin, pedestal, upper bowl, animated water jets (see fountTick) */
 {part('stone',M.stone,new THREE.CylinderGeometry(2.15,2.25,.7,32),0,0,0,0,.35,0,1,1,1);part('stone',M.stone,new THREE.CylinderGeometry(.3,.45,1.2,16),0,0,0,0,1.3,0,1,1,1);
  part('stone',M.stone,new THREE.CylinderGeometry(1.15,.5,.32,28),0,0,0,0,1.95,0,1,1,1);part('water',M.water,new THREE.CylinderGeometry(.98,.98,.05,24),0,0,0,0,2.12,0,1,1,1);
  part('stone',M.stone,new THREE.CylinderGeometry(.1,.18,.7,12),0,0,0,0,2.47,0,1,1,1);part('stone',M.stone,new THREE.SphereGeometry(.17,12,8),0,0,0,0,2.88,0,1,1,1);addCol(0,0,4.4,4.4,.7);addCol(0,0,.9,.9,3);
  const bw=new THREE.Mesh(new THREE.CircleGeometry(1.85,32).rotateX(-Math.PI/2),M.water.clone());bw.position.set(0,.72,0);world.add(bw);
  const N=72,pos=new Float32Array(N*3),dr=[];for(let i=0;i<N;i++){const j=i-20;dr.push(i<20?{k:0,a:Math.random()*6.283,ph:i/20}:{k:1,a:(j%16)/16*6.283,ph:j/52})}
  const dc=document.createElement('canvas');dc.width=dc.height=32;{const g=dc.getContext('2d'),rg=g.createRadialGradient(16,16,3,16,16,15);rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(0,0,32,32)}const dropT=new THREE.CanvasTexture(dc);
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({map:dropT,color:0xcfeaff,size:.34,transparent:true,opacity:.95,depthWrite:false}));pts.frustumCulled=false;world.add(pts);
  mapFx.push({type:'fount',pts,pos,dr,bw})}
 /* traffic lights at the corners of every crossing */
 for(const rx of RD)for(const rz of RD){if(!rx&&!rz)continue;const nd={x:rx,z:rz,off:(RD.indexOf(rx)*7+RD.indexOf(rz)*11)%26,ph:-1,lamps:[]};tlNodes.push(nd);
  signal(rx+7.1,rz+7.1,-1,0,nd,1);signal(rx-7.1,rz-7.1,1,0,nd,1);signal(rx-7.1,rz+7.1,0,-1,nd,0);signal(rx+7.1,rz-7.1,0,1,nd,0)}
 /* road markings */
 const dash=new THREE.InstancedMesh(new THREE.PlaneGeometry(.2,2.2).rotateX(-Math.PI/2),M.lineY,900),cw=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,2.8).rotateX(-Math.PI/2),M.lineW,1100),o=new THREE.Object3D();let nd=0,nc=0;
 const nearR=v=>RD.some(r=>Math.abs(v-r)<10)||Math.abs(v)>88,put=(m,x,z,rot)=>{o.position.set(x,.02,z);o.rotation.set(0,rot?Math.PI/2:0,0);o.updateMatrix();m.setMatrixAt(m===dash?nd++:nc++,o.matrix)};
 for(const r of RD)for(let t=-86;t<=86;t+=4.5){if(nearR(t))continue;put(dash,r,t,0);put(dash,t,r,1)}
 for(const s of[-RR,RR])for(let t=-92;t<=92;t+=4.5){if(RD.some(r=>Math.abs(t-r)<8)||Math.abs(t)>91)continue;put(dash,s,t,0);put(dash,t,s,1)}
 for(const rx of RD)for(const rz of RD)for(const s of[-1,1])for(let k=-4;k<=4;k++){put(cw,rx+k*1.2,rz+s*7.7,0);put(cw,rx+s*7.7,rz+k*1.2,1)}
 dash.count=nd;cw.count=nc;dash.receiveShadow=cw.receiveShadow=true;world.add(dash,cw);
 bFlush();treeBuild(ICO,M.c5,C.bark,M.leaf);statics.length=0;
 /* working traffic-light lamps: one instanced mesh, recoloured when a crossing changes phase */
 TLN=tlNodes;TLK={};for(const nd of tlNodes)TLK[nd.x+','+nd.z]=nd;TLM=null;
 if(tlLamps.length){const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.2,.2),new THREE.MeshBasicMaterial(),tlLamps.length),m4=new THREE.Matrix4();im.frustumCulled=false;
  tlLamps.forEach((l,i)=>{m4.makeRotationY(l.ry);m4.setPosition(l.x,l.y,l.z);im.setMatrixAt(i,m4);im.setColorAt(i,TLOFF);l.nd.lamps.push({i,ax:l.axis,k:l.k})});
  TLM=im;world.add(im);for(const nd of tlNodes)tlApply(nd,tlPhase(nd.off))}}
MAPS.metro={name:'Metro City',A:100,peace:true,clouds:1,exposure:1.02,sunDir:MSUN,shR:TOUCH?72:100,shD:150,shF:330,sky:[0x2f64b4,0xc4dcf0,0xdce2e8],fog:TOUCH?[0xc8d6e4,40,180]:[0xc8d6e4,55,280],hemi:[0xdde8ff,0x625e56,.95],sun:[0xfff0d8,1.3],ground:null,chest:[0,0],start:[-6.9,16.6],yaw:-.62,cam:[34,46],
 pre(){metroMats();this.ground=MC.asph},build(){metroBuild()}};
