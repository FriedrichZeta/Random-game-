/* ---------- class auras ---------- */
const AUR={k:0,s:0,cls:null,col:new THREE.Color(0xffffff)};
const clsGlow=new THREE.PointLight(0xffffff,0,2.4);clsGlow.position.set(.2,-.2,-.5);gunScene.add(clsGlow);
const aurSp=[];for(let i=0;i<28;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffffff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));s.visible=false;scene.add(s);aurSp.push({s,l:0,m:1,a:0,r:1,y:0,v:0,w:0,sz:.2})}
function auraHide(){AUR.k=AUR.s=0;clsGlow.intensity=0;$('aura').style.opacity=0;for(const p of aurSp){p.l=0;p.s.visible=false}}
function updAura(dt){const on=state==='play'&&pCls!=='none',act=(clT>0||orbT>0||(pCls==='demon'&&DM.a))?1:0;
 AUR.k+=((on?1:0)-AUR.k)*Math.min(1,dt*3);AUR.s+=(act-AUR.s)*Math.min(1,dt*4);
 if(AUR.cls!==pCls){AUR.cls=pCls;if(CL[pCls]){AUR.col.set(CL[pCls].c);$('aura').style.setProperty('--ac',CL[pCls].c);clsGlow.color.copy(AUR.col)}}
 $('aura').style.opacity=(AUR.k*(.3+.3*AUR.s+.07*Math.sin(T*3))).toFixed(3);clsGlow.intensity=AUR.k*(.3+.6*AUR.s)*(.85+.15*Math.sin(T*4));
 if(AUR.k<.02&&!on){for(const p of aurSp){p.l=0;p.s.visible=false}return}
 const want=Math.round(10+14*AUR.s);let act2=0;for(const p of aurSp)if(p.l>0)act2++;const c=pCls,px=P.pos.x,py=P.pos.y,pz=P.pos.z;
 for(const p of aurSp){p.l-=dt;
  if(p.l<=0){if(on&&act2<want&&Math.random()<dt*14){act2++;p.a=Math.random()*6.28;p.s.material.color.copy(AUR.col);
    if(c==='tank'){p.r=1.5;p.y=rand(.3,1.8);p.w=rand(.6,1);p.v=0;p.m=p.l=rand(1.6,2.6);p.sz=rand(.1,.17)}
    else if(c==='fighter'){p.r=rand(.5,1.6);p.y=.1;p.v=rand(1.4,3);p.w=1.2;p.m=p.l=rand(.8,1.4);p.sz=rand(.06,.13)}
    else if(c==='assassin'){p.r=rand(1,1.9);p.y=rand(.3,1.7);p.v=0;p.w=rand(2.2,3.4)*(Math.random()<.5?-1:1);p.m=p.l=rand(.7,1.2);p.sz=rand(.07,.13)}
    else if(c==='vampire'){p.r=rand(.8,2.2);p.y=rand(.05,.5);p.v=rand(.1,.3);p.w=.4;p.m=p.l=rand(1.4,2.2);p.sz=rand(.5,.9)}
    else{p.r=rand(.4,1.5);p.y=.1;p.v=rand(2,4);p.w=rand(-1,1);p.m=p.l=rand(.8,1.5);p.sz=rand(.07,.18)}
    p.s.visible=true}else{p.s.visible=false;continue}}
  p.a+=p.w*dt;p.y+=p.v*dt;const k=1-p.l/p.m,fade=Math.sin(Math.PI*k),base=(c==='vampire'?.22:.55)+.35*AUR.s;
  p.s.position.set(px+Math.cos(p.a)*p.r,py+p.y+(c==='tank'?Math.sin(T*2+p.a)*.12:0),pz+Math.sin(p.a)*p.r);p.s.material.opacity=fade*base*AUR.k;p.s.scale.setScalar(p.sz*(1+AUR.s*.4)*(c==='tank'?1:(1-.3*k)))}}

