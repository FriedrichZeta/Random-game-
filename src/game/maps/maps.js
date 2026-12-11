/* ---------- maps ---------- */
function fireFx(x,y,z,light){const sp=[],sz=[];for(let i=0;i<3;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:i?0xff7a20:0xffd070,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.set(x+rand(-.1,.1),y+i*.25,z+rand(-.1,.1));world.add(s);sp.push(s);sz.push(1.3-i*.3)}
 let l=null;if(light){l=new THREE.PointLight(0xff7a30,1.3,13,1.6);l.position.set(x,y+.6,z);world.add(l)}mapFx.push({type:'fire',sp,sz,y,light:l,ph:rand(0,9),x,z})}
function barrel(x,z,light){deco(new THREE.CylinderGeometry(.3,.3,.9,14),rustL,x,.45,z);deco(new THREE.CylinderGeometry(.31,.31,.05,14),poleL,x,.7,z);addCol(x,z,.6,.6,.9);fireFx(x,.95,z,light);mapFx.push({type:'smoke',x,y:1.6,z,acc:rand(0,1),rate:.9,big:.5})}
function car(x,z,along,flip){const g=new THREE.Group(),col=pick(carCols),bm=L_({map:carT,color:col}),gl=glassL;
 const b=deco(bxg(4.2,.75,1.9),bm,0,.62,0,0,0,0,g);deco(bxg(4.3,.2,1.95),poleL,0,.32,0,0,0,0,g);const c=deco(bxg(2.2,.62,1.72),[gl,gl,bm,bm,gl,gl],-.2,1.3,0,0,0,0,g);
 for(const[wx,wz]of[[1.35,.86],[-1.35,.86],[1.35,-.86],[-1.35,-.86]])if(Math.random()<.85)deco(new THREE.CylinderGeometry(.36,.36,.26,14),tireL,wx,.36,wz,Math.PI/2,0,0,g);
 deco(bxg(.06,.14,.3),stripeW,2.11,.68,.6,0,0,0,g);deco(bxg(.06,.14,.3),stripeW,2.11,.68,-.6,0,0,0,g);
 if(Math.random()<.4)fireAt(g,x,z);
 g.position.set(x,0,z);g.rotation.y=(along?Math.PI/2:0)+rand(-.08,.08);if(flip){g.rotation.z=Math.PI;g.position.y=1.65}world.add(g);g.updateMatrixWorld(true);solids.push(b,c);
 addCol(x,z,along?2:4.3,along?4.3:2,1.7);regG(g,'metal')}
function fireAt(g,x,z){if(TOUCH)return;mapFx.push({type:'smoke',x,y:1.8,z,acc:rand(0,1),rate:.7,big:.8})}
function jersey(x,z,along){const g=new THREE.Group();deco(bxg(3,.35,.7),mats.conc,0,.175,0,0,0,0,g);deco(bxg(3,.65,.34),mats.conc,0,.67,0,0,0,0,g);deco(bxg(3.02,.12,.36),stripeY,0,.86,0,0,0,0,g);g.position.set(x,0,z);g.rotation.y=along?Math.PI/2:0;world.add(g);g.updateMatrixWorld(true);g.children.forEach(o=>solids.push(o));addCol(x,z,along?.7:3,along?3:.7,1);regG(g)}
function sandbags(x,z,along){const g=new THREE.Group();for(let r=0;r<3;r++)for(let i=0;i<5;i++)deco(bxg(.58,.28,.36),sandL,-1.2+i*.6+(r%2)*.3-.15,.14+r*.28,0,0,rand(-.1,.1),0,g,false);g.position.set(x,0,z);g.rotation.y=along?Math.PI/2:0;world.add(g);g.updateMatrixWorld(true);g.children.forEach(o=>solids.push(o));addCol(x,z,along?.5:3.1,along?3.1:.5,.85);regG(g)}
function rubble(x,z,r,n,m){for(let i=0;i<n;i++){const s=rand(.3,1.3),a=rand(0,6.3),d=rand(0,r);deco(bxg(s*rand(.8,1.8),s*rand(.4,.9),s),Math.random()<.6?mats.conc:m||mats.conc,x+Math.cos(a)*d,rand(.05,.5)*(1-d/r)+.1,z+Math.sin(a)*d,rand(-.6,.6),rand(0,3),rand(-.6,.6))}
 for(let i=0;i<4;i++)deco(new THREE.CylinderGeometry(.025,.025,rand(1,2.2),5),rebarL,x+rand(-r,r)*.6,.7,z+rand(-r,r)*.6,rand(-.6,.6),0,rand(-.6,.6),null,false);addCol(x,z,r*1.3,r*1.3,.8)}
function lamp(x,z){const bent=Math.random()<.45,g=new THREE.Group();deco(new THREE.CylinderGeometry(.08,.11,6,8),poleL,0,3,0,0,0,0,g);deco(bxg(1.4,.08,.1),poleL,.65,5.95,0,0,0,0,g);deco(bxg(.45,.12,.25),poleL,1.3,5.86,0,0,0,0,g);
 g.position.set(x,0,z);g.rotation.set(bent?rand(-.35,.35):0,rand(0,6.3),bent?rand(.2,.5):0);world.add(g);addCol(x,z,.3,.3,5);regG(g,'metal')}
function tower(cx,cz,fm){const w=rand(7.5,9.5),d=rand(7.5,9.5),h=4*((rand(3,5.99))|0);addBox(cx,cz,w,d,h,fm,0,8);
 for(let i=0;i<3;i++){const pw=w*rand(.3,.6),pd=d*rand(.3,.6);addBox(cx+rand(-1,1)*(w-pw)/2,cz+rand(-1,1)*(d-pd)/2,pw,pd,rand(1.2,3.8),fm,h,8)}
 for(let i=0;i<7;i++)deco(new THREE.CylinderGeometry(.03,.03,rand(.8,2),5),rebarL,cx+rand(-w,w)/2,h+.6,cz+rand(-d,d)/2,rand(-.4,.4),0,rand(-.4,.4),null,false);
 const side=Math.random()<.5?1:-1,hy=rand(5,h-3);deco(bxg(.2,rand(2,3.2),rand(2.4,3.6)),darkL,cx+side*(w/2+.06),hy,cz+rand(-2,2),0,0,0,null,false);rubble(cx+side*(w/2+1.4),cz,1.3,7);
 if(Math.random()<.6)mapFx.push({type:'smoke',x:cx,y:h+2,z:cz,acc:rand(0,2),rate:TOUCH?1.6:.7,big:2.2})}
function ruin(cx,cz,fm){const sx=Math.random()<.5?1:-1,sz=Math.random()<.5?1:-1,h1=4*((rand(1,2.99))|0),h2=4*((rand(1,2.99))|0);
 addBox(cx,cz-sz*2.25,9,4.5,h1,fm,0,8);addBox(cx-sx*2.25,cz+sz*2.25,4.5,4.5,h2,fm,0,8);
 for(let i=0;i<2;i++)addBox(cx+rand(-3,3),cz-sz*2.25+rand(-1,1),rand(1.5,3),rand(1.5,3),rand(.8,2.2),fm,h1,8);
 rubble(cx+sx*2.4,cz+sz*2.4,2.2,TOUCH?8:14,fm[0]);const sl=deco(bxg(4.6,.35,3.2),mats.conc,cx+sx*2.2,1.1,cz+sz*2.6,sz*.35,0,sx*.25);solids.push(sl);
 if(Math.random()<.7)mapFx.push({type:'smoke',x:cx+sx*2.4,y:1.2,z:cz+sz*2.4,acc:rand(0,2),rate:TOUCH?1.8:.9,big:1.4})}
function lot(cx,cz,lights){car(cx+rand(-2,2),cz-3,false,Math.random()<.2);car(cx+rand(-2,2),cz+3.2,false,false);jersey(cx-4.4,cz,true);sandbags(cx+4.5,cz,true);barrel(cx+rand(-1,1),cz+rand(-.4,.4),lights.n-->0)}
