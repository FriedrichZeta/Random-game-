/* ---------- void sword ---------- */
let swT=0,swDir=1,swHeavy=false,swHit=false,swN=0,swMult=1;const voidW=[],_m1=new V3(),_m2=new V3();
function meleeHit(d){if(!d||!d.melee)return;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),R=(swHeavy?4.2:3.5)*(d.rch||1),dmg=d.dmg*swMult*(swHeavy?1.6:1),ey=camera.position.y;let hits=0,kn=0;
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,dd=Math.hypot(dx,dz)||.01;if(dd>R+z.r||Math.abs(z.p.y+z.s-ey)>2.6)continue;if(dd>z.r+.4&&(dx*fx+dz*fz)/dd<(swHeavy?.25:.4))continue;
  const cr=cur==='twin'&&Math.random()<.25;if(cr)burst(_m2.set(z.p.x,z.p.y+z.s*1.2,z.p.z),0xe0b0ff,10,6,.5);const k=hurtZ(z,cr?dmg*2:dmg,_m1.set(dx/dd,0,dz/dd),false);hits++;if(k)kn++;else{z.v.x+=dx/dd*(swHeavy?9:5);z.v.z+=dz/dd*(swHeavy?9:5)}
  _m2.set(z.p.x,z.p.y+z.s*1.1,z.p.z);burst(_m2,d.glow||0xb35bff,8,5,.4);burst(_m2,0x7fb050,5,4,.35)}
 /* street crime: walkers in the arc take the hit too (not shop staff, not at Zombie Night) */
 if(PEACE()&&!ZN.on)for(const n of npcs.slice()){if(n.stay||n.dead)continue;const dx=n.x-P.pos.x,dz=n.z-P.pos.z,dd=Math.hypot(dx,dz)||.01;if(dd>R+.35||Math.abs(n.y+1-ey)>2.6)continue;if(dd>.75&&(dx*fx+dz*fz)/dd<(swHeavy?.25:.4))continue;
  npcDamage(n,dmg,{x:P.pos.x,y:n.y+1.1,z:P.pos.z},false);_m2.set(n.x,n.y+1.1,n.z);burst(_m2,d.glow||0xb35bff,8,5,.4)}
 for(const pr of props){const dx=pr.p.x-P.pos.x,dz=pr.p.z-P.pos.z,dd=Math.hypot(dx,dz)||.01;if(dd>R+.6||(dx*fx+dz*fz)/dd<.3)continue;pImpulse(pr,null,_m1.set(fx,.35,fz).multiplyScalar(pr.m*(swHeavy?9:5)));if(pr.ex&&!pr.fuse){pr.hp-=dmg;if(pr.hp<=0)pr.fuse=.1}}
 const cut=d.cut?swordCut(R,swHeavy?.2:.35,swHeavy):0;
 if(hits||cut){hitStop=swHeavy?.06:.035;shake=Math.max(shake,swHeavy?.35:.18)}
 if(hits){hitT=.18;$('hit').className=kn?'k':'';kn?sfx.kill():sfx.hit();const vd=cur==='void';if(kn||vd)P.hp=Math.min(P.mhp,P.hp+((vd?8:cur==='twin'?6:4)*kn+(vd?hits-kn:0))*P.hk)}
 if(swHeavy)heavyFx(d,fx,fz);else if(cur==='void')voidWave(fx,fz,d.dmg*swMult*.6,.7,.55)}
function voidWave(fx,fz,dmg,sc=1,life=.9,quiet=false){const m=new THREE.Group(),mt=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),
  a=new THREE.Mesh(new THREE.RingGeometry(1,1.4,28,1,0,Math.PI),mt(0x9a3cff)),b=new THREE.Mesh(new THREE.RingGeometry(1.08,1.22,28,1,0,Math.PI),mt(0xf0dcff));
 a.rotation.x=b.rotation.x=-Math.PI/2;m.add(a,b);m.position.set(P.pos.x+fx*.9,P.pos.y+1.15+.45*Math.abs(Math.sin(swAng)),P.pos.z+fz*.9);m.rotation.y=Math.atan2(-fx,-fz);m.rotation.z=swAng;m.scale.setScalar(sc);scene.add(m);voidW.push({m,v:new V3(fx*30,0,fz*30),l:life,l0:life,sc,dmg,hs:new Set(),vert:Math.abs(Math.sin(swAng))>.6});if(!quiet)sfx.voidw()}
function updVoid(dt){updSlices(dt);for(let i=slashFx.length-1;i>=0;i--){const f=slashFx[i];f.l-=dt;const k=Math.max(0,f.l/f.m);f.o.material.opacity=k;if(!f.ns)f.o.scale.y=1+(1-k)*3;if(f.l<=0){scene.remove(f.o);f.o.geometry.dispose();f.o.material.dispose();slashFx.splice(i,1)}}
 for(let i=voidW.length-1;i>=0;i--){const w=voidW[i],p=w.m.position;p.addScaledVector(w.v,dt);w.l-=dt;const k=Math.max(0,w.l/(w.l0||.9));w.m.scale.setScalar((w.sc||1)*(1+(1-k)*.9));w.m.children.forEach(c=>c.material.opacity=k);
 if(Math.random()<.7)burst(_m2.set(p.x+rand(-1,1),p.y+rand(-.2,.2),p.z+rand(-1,1)),Math.random()<.5?0x9a4cff:0x2a0a40,1,1,.35);
 for(const z of zombies.slice()){if(z.rise>0||w.hs.has(z))continue;const dd=Math.hypot(z.p.x-p.x,z.p.z-p.z);if(dd<1.5*w.m.scale.x+z.r&&Math.abs(z.p.y+z.s-p.y)<2){w.hs.add(z);
   const kk=hurtZ(z,w.dmg,_m1.copy(w.v).normalize(),false);P.hp=Math.min(P.mhp,P.hp+(kk?8:1)*P.hk);if(!kk){z.v.x+=w.v.x*.25;z.v.z+=w.v.z*.25}burst(_m2.set(z.p.x,z.p.y+z.s,z.p.z),0xb35bff,8,5,.4);hitT=.18}}
 for(const pr of props){if(pr.p.distanceTo(p)<1.8)pImpulse(pr,null,_m1.copy(w.v).multiplyScalar(pr.m*.25*dt*10))}
 {const rr=1.4*w.m.scale.x,dir=_m1.copy(w.v).normalize();for(const e of statics.slice()){if(w.hs.has(e))continue;const b=e.b;if(b.y0>p.y+.3||b.top<p.y-1.4)continue;const nx=clamp(p.x,b.x0,b.x1),nz=clamp(p.z,b.z0,b.z1);if(Math.hypot(nx-p.x,nz-p.z)>rr)continue;w.hs.add(e);cutStatic(e,p.y,dir,_m2.set(nx,clamp(p.y,b.y0,b.top),nz),true,w.vert?new V3(p.x,0,p.z):null)}}
 if(w.l<=0||solidAt(p)){burst(p,0xb35bff,10,5,.5);scene.remove(w.m);w.m.children.forEach(c=>{c.geometry.dispose();c.material.dispose()});voidW.splice(i,1)}}}
let hitStop=0,swCX=0,swCZ=0;const slashFx=[];
function trailGeo(rev){const g=new THREE.RingGeometry(.36,.62,40,2,0,1.5),pos=g.attributes.position,col=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){let a=Math.atan2(pos.getY(i),pos.getX(i));if(a<0)a+=Math.PI*2;let t=clamp(a/1.5,0,1);if(rev)t=1-t;const r=Math.hypot(pos.getX(i),pos.getY(i)),ed=Math.max(0,1-Math.abs((r-.49)/.13)),k=Math.pow(t,1.7)*(.3+.7*ed);
  col[i*3]=(.5+.5*t)*k;col[i*3+1]=(.15+.75*t*t)*k;col[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const trA=trailGeo(false),trB=trailGeo(true),trail=new THREE.Mesh(trA,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,side:THREE.DoubleSide}));
trail.renderOrder=20;trail.visible=false;gunCam.add(trail);
const _pa=[0,0,0,0,0,0],_pb=[0,0,0,0,0,0],_pc=[0,0,0,0,0,0];
const eo3=x=>1-Math.pow(1-x,3),eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,esl=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
function poseSet(o,a,b,c,d,e,f){o[0]=a;o[1]=b;o[2]=c;o[3]=d;o[4]=e;o[5]=f;return o}
const SWK={
 L:[[.16,.06,.1,.06,-.8,.9,-.7],[.28,.05,.05,-.03,-.45,.55,-.66],[.4,-.02,-.02,-.12,.15,.05,-.62],[.52,-.18,-.1,-.1,.85,-.35,-.6],[.64,-.22,-.12,-.07,1,-.45,-.56]],
 H:[[.2,-.08,.2,.1,.15,1.9,0],[.32,-.1,.24,.12,.12,2.1,0],[.42,-.14,.08,-.12,.05,.75,0],[.5,-.16,-.17,-.18,-.08,-.5,0],[.6,-.15,-.2,-.15,-.1,-.6,0],[.76,-.08,-.12,-.08,0,-.2,-.2]],
 U:[[.2,-.12,-.2,-.16,-.05,-.6,0],[.32,-.13,-.21,-.14,-.05,-.65,0],[.42,-.14,.04,-.14,.05,.6,0],[.52,-.1,.24,.1,.15,2,0],[.62,-.08,.2,.08,.12,1.85,0],[.78,-.06,-.08,-.06,.1,-.1,-.2]],
 TL:[[.15,.06,.08,.05,-.75,.85,-.7],[.28,.04,.04,-.04,-.4,.45,-.66],[.42,-.06,-.01,-.14,.3,0,-.62],[.55,-.16,-.06,-.1,.95,-.35,-.6],[.68,-.18,-.07,-.07,1.05,-.4,-.56]],
 TP:[[.35,.02,-.05,.07,.45,.6,-.4]],
 TH:[[.2,.1,.14,.08,-.7,1.3,-.7],[.32,.11,.16,.1,-.75,1.45,-.7],[.45,-.08,-.04,-.2,.4,-.1,-.7],[.58,-.14,-.12,-.16,.8,-.6,-.7],[.72,-.13,-.1,-.11,.75,-.55,-.6]]};
const _iu=[0,0,0,0,0,0],vmA=[0,0,0,0,0,0],vmB=[0,0,0,0,0,0],_ia=[0,0,0,0,0,0],_ib=[0,0,0,0,0,0],_rk=[0,0,0,0,0,0],_col=new THREE.Color();
let vmFor=null,swK=null,swKL=null,swHitP=.42,swTw=[.22,.62],swAct=0,swDur=.34,swSgn=1;
function mkKeys(cur0,list,ax,ay,az,d,mir){const K=[[0,...cur0]];
 for(const e of list){const v=[e[0],ax+d*e[1],ay+e[2],az+e[3],d*e[4],e[5],d*e[6]];if(mir){v[1]=-v[1];v[4]=-v[4];v[6]=-v[6]}K.push(v)}K.push([1,0,0,0,0,0,0]);return K}
function evalKeys(K,p,o){let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=clamp((p-a[0])/h,0,1),u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=3*u2-2*u3,h11=u3-u2,pa=K[i-1],pb=K[i+2];
 for(let j=1;j<7;j++){const m0=pa?(b[j]-pa[j])/(b[0]-pa[0]):0,m1=pb?(pb[j]-a[j])/(pb[0]-a[0]):0;o[j-1]=h00*a[j]+h10*h*m0+h01*b[j]+h11*h*m1}return o}
function idleOf(side,o){const br=Math.sin(T*1.8+(side===2?1.4:0)),bx=Math.sin(bobT+(side===2?.4:0))*.012,by=-Math.abs(Math.cos(bobT))*.01;
 if(side===0)poseSet(o,GP.x+.05+bx,GP.y+.07+by-.09*spB+br*.004,GP.z-.06-swapT,.22+.25*spB,.78-.45*spB+br*.015,-.42-.3*spB);
 else{poseSet(o,GP.x+bx*(side===2?-1:1),GP.y+.06+by-.08*spB+br*.005,GP.z-swapT,.32+.2*spB,.5-.35*spB+br*.02,-.3-.25*spB);if(side===2){o[0]=-o[0];o[3]=-o[3];o[5]=-o[5]}}
 o[0]+=swX*.6;o[1]+=swY*.6;o[4]-=swY*.5;o[3]+=swX*1.2;o[5]+=swX*.6;return o}
let slX=0,slY=0,mvX=0,mvZ=0,swAng=-Math.PI/2;
function blendKeys(A,B,w){const ts=[.12,.22,.32,.42,.52,.62,.74],o1=[0,0,0,0,0,0],o2=[0,0,0,0,0,0],K=[A[0].slice()];for(const t of ts){evalKeys(A,t,o1);evalKeys(B,t,o2);K.push([t,...o1.map((v,i)=>v+(o2[i]-v)*w)])}K.push(A[A.length-1].slice());return K}
const lerp1=(a,b,t)=>a+(b-a)*t;
function pickSlash(){let x=slX,y=slY;if(Math.hypot(x,y)<.035){x=mvX;y=mvZ;if(Math.hypot(x,y)<.3)return null}const n=Math.hypot(x,y);return[x/n,y/n]}
function meleeSwing(d,mult){swN++;swHeavy=swN%3===0;swDir=-swDir;swT=swDur=(swHeavy?.5:.34)*(d.swf||1);swHit=false;swMult=mult;fireCD=d.rate*(swHeavy?1.35:1)*(rageT>0?.7:1)*rateM();sfx.gun.v(swHeavy);if(swHeavy)kick=.5;
 const dv=pickSlash();let dx,dy;if(dv){dx=dv[0];dy=dv[1]}else if(swHeavy){dx=0;dy=-1}else{dx=-swDir;dy=-.2}
 let w=Math.abs(dy)/(Math.abs(dx)+Math.abs(dy)||1);w=swHeavy&&!G?.L?(w>.5?1:0):(w<.2?0:w>.8?1:w);swAng=Math.atan2(dy,dx);slX=slY=0;
 if(!G||vmFor!==cur)return;const ax=GP.x+.05,ay=GP.y+.07,az=GP.z-.06,vert=dy>=0?SWK.U:SWK.H,dd=dx>.05?-1:dx<-.05?1:swDir;
 if(G.L){const tx=GP.x,ty=GP.y+.06,tz=GP.z;
  if(swHeavy){swAct=3;swK=mkKeys(vmA,SWK.TH,tx,ty,tz,1,0);swKL=mkKeys(vmB,SWK.TH,tx,ty,tz,1,1);swHitP=.45;swTw=[.36,.66]}
  else{const rA=dx<=0;swAct=w>=.5?3:rA?1:2;
   const Rh=mkKeys(vmA,rA?SWK.TL:SWK.TP,tx,ty,tz,1,0),Lh=mkKeys(vmB,rA?SWK.TP:SWK.TL,tx,ty,tz,1,1);
   if(w>0){const Rv=mkKeys(vmA,vert,tx,ty,tz,1,0),Lv=mkKeys(vmB,vert,tx,ty,tz,1,1);swK=w>=1?Rv:blendKeys(Rh,Rv,w);swKL=w>=1?Lv:blendKeys(Lh,Lv,w)}else{swK=Rh;swKL=Lh}
   swHitP=lerp1(.42,.47,w);swTw=[lerp1(.24,.32,w),lerp1(.6,.62,w)];swSgn=rA?1:-1}}
 else{swAct=1;swKL=null;const Kh=mkKeys(vmA,SWK.L,ax,ay,az,dd,0);
  if(w<=0){swK=Kh;swHitP=swHeavy?.45:.4;swTw=[.2,.6]}
  else{const Kv=mkKeys(vmA,vert,ax,ay,az,1,0);swK=w>=1?Kv:blendKeys(Kh,Kv,w);swHitP=lerp1(.4,.47,w);swTw=[lerp1(.2,.32,w),lerp1(.6,.64,w)]}
  swSgn=dd}}
const RBN=26,_rm=new THREE.Matrix4(),_rq=new THREE.Quaternion(),_re=new THREE.Euler(),_rs=new V3(),_rp=new V3(),_rv=new V3();
function mkRib(){const g=new THREE.BufferGeometry(),idx=[];for(let i=0;i<RBN-1;i++)for(const o of[0,RBN*2]){const a=o+i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(idx);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(RBN*12),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(RBN*12),3));
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,side:THREE.DoubleSide}));m.frustumCulled=false;m.renderOrder=21;m.visible=false;gunCam.add(m);return m}
const ribR=mkRib(),ribL=mkRib(),_tip=new Float32Array(RBN*3),_rd=new V3(),_rn=new V3();
function ribbon(rb,K,p,sc,tr,col,boost){const a=swTw[0],b=swTw[1],p1=Math.min(p,b),p0=Math.max(a,p-.3);if(p1<=p0+.004){rb.visible=false;return}
 const P=rb.geometry.attributes.position,C=rb.geometry.attributes.color,c=_col.setHex(col),out=clamp((b+.25-p)/.25,0,1),o=RBN*2;
 for(let i=0;i<RBN;i++){const u=i/(RBN-1),pp=p0+(p1-p0)*u;evalKeys(K,pp,_rk);_rq.setFromEuler(_re.set(_rk[4],_rk[3],_rk[5],'YXZ'));_rm.compose(_rp.set(_rk[0],_rk[1],_rk[2]),_rq,_rs.setScalar(sc));
  const k=Math.pow(u,1.1)*out*boost;for(let e=0;e<2;e++){_rv.set(0,0,tr[e]).applyMatrix4(_rm);P.setXYZ(i*2+e,_rv.x,_rv.y,_rv.z);const w=e?k:k*.08;C.setXYZ(i*2+e,c.r*w+w*.35*u,c.g*w+w*.3*u,c.b*w+w*.3*u)}_tip[i*3]=_rv.x;_tip[i*3+1]=_rv.y;_tip[i*3+2]=_rv.z}
 for(let i=0;i<RBN;i++){const j=i?i:1;_rd.set(_tip[j*3]-_tip[j*3-3],_tip[j*3+1]-_tip[j*3-2],_tip[j*3+2]-_tip[j*3-1]);_rv.set(_tip[i*3],_tip[i*3+1],_tip[i*3+2]);_rn.crossVectors(_rd,_rv);const L=_rn.length();
  const u=i/(RBN-1),k=Math.pow(u,.8)*out*boost,hw=(.006+.02*u)*sc*(swHeavy?1.4:1);if(L>1e-7)_rn.multiplyScalar(hw/L);else _rn.set(0,hw,0);
  for(let e=0;e<2;e++){const sg=e?1:-1;P.setXYZ(o+i*2+e,_rv.x+_rn.x*sg,_rv.y+_rn.y*sg,_rv.z+_rn.z*sg);C.setXYZ(o+i*2+e,(c.r*.7+.3)*k,(c.g*.7+.3)*k,(c.b*.7+.3)*k)}}
 P.needsUpdate=C.needsUpdate=true;rb.visible=true}
function swordPose(dt=.016){const g=G.g,d=W[cur],dual=!!G.L,ps=d.ps||.74;trail.material.color.setHex(d.tc||0xffffff);
 idleOf(dual?1:0,_ia);if(dual)idleOf(2,_ib);
 if(vmFor!==cur){vmFor=cur;vmA.splice(0,6,..._ia);vmB.splice(0,6,..._ib);swK=null}
 swCX*=.8;swCZ*=.8;ribR.visible=ribL.visible=false;
 if(ultT>0&&!dual){g.scale.setScalar(ps);ultPose(g,poseSet(_iu,_ia[0],_ia[1],_ia[2],_ia[4],_ia[3],_ia[5]));vmA.splice(0,6,g.position.x,g.position.y,g.position.z,g.rotation.y,g.rotation.x,g.rotation.z);return}
 trail.visible=false;
 if(swT>0&&swK){const p=1-swT/swDur,K=swK;K[K.length-1].splice(1,6,..._ia);evalKeys(K,p,vmA);if(swKL){swKL[swKL.length-1].splice(1,6,..._ib);evalKeys(swKL,p,vmB)}
  const col=d.tc||d.glow||0xffffff,tr=G.tr||[-.3,-1],bo=swHeavy?1.25:1;
  if(swAct&1||swAct===3)ribbon(ribR,K,p,ps,tr,col,bo);if(swKL&&(swAct===2||swAct===3))ribbon(ribL,swKL,p,ps,tr,col,bo);
  const q=(p-swTw[0])/(swTw[1]-swTw[0]);if(q>0&&q<1){const sn=Math.sin(q*Math.PI);if(swHeavy)swCX=-sn*.05;else swCZ=-swSgn*sn*.045}}
 else{const k=1-Math.exp(-dt*16);for(let i=0;i<6;i++){vmA[i]+=(_ia[i]-vmA[i])*k;vmB[i]+=(_ib[i]-vmB[i])*k}}
 if(dual){g.position.set(0,0,0);g.rotation.set(0,0,0);g.scale.setScalar(1);G.R.scale.setScalar(ps);G.L.scale.setScalar(ps);G.R.position.set(vmA[0],vmA[1],vmA[2]);G.R.rotation.set(vmA[4],vmA[3],vmA[5]);G.L.position.set(vmB[0],vmB[1],vmB[2]);G.L.rotation.set(vmB[4],vmB[3],vmB[5])}
 else{g.scale.setScalar(ps);g.position.set(vmA[0],vmA[1],vmA[2]);g.rotation.set(vmA[4],vmA[3],vmA[5])}}
function slashLine(b,y){const w=b.x1-b.x0+.12,d=b.z1-b.z0+.12,o=new THREE.Mesh(new THREE.BoxGeometry(w,.05,d),new THREE.MeshBasicMaterial({color:0xd6a0ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 o.position.set((b.x0+b.x1)/2,y,(b.z0+b.z1)/2);scene.add(o);slashFx.push({o,l:.6,m:.6});for(let i=0;i<(TOUCH?4:10);i++){const t=Math.random()*4,x=t<2?b.x0+(b.x1-b.x0)*(t%1):(t<3?b.x0:b.x1),z=t<2?(t<1?b.z0:b.z1):b.z0+(b.z1-b.z0)*(t%1);burst(_m2.set(x,y,z),Math.random()<.5?0xb35bff:0xf0dcff,2,3,.4)}}
const slices=[];
function sliceStatic(e,y,dir){const b=e.b,w=b.x1-b.x0,d=b.z1-b.z0,h=b.top-y,u=e.u||8,geo=boxGeo(w,h,d,u),uv=geo.attributes.uv,off=(y-b.y0)/u;
 for(const f of[0,1,4,5])for(let k=0;k<4;k++){const q=f*4+k;uv.setY(q,uv.getY(q)+off)}
 const g=new THREE.Group(),cen=new V3((b.x0+b.x1)/2,(y+b.top)/2,(b.z0+b.z1)/2);g.position.copy(cen);scene.add(g);g.updateMatrixWorld();
 const m=new THREE.Mesh(geo,e.o.material);m.castShadow=!TOUCH;g.add(m);
 for(const o of statics.slice())if(o!==e&&o.b.y0>=b.top-.15&&o.b.y0<b.top+.15&&o.b.x0<b.x1&&o.b.x1>b.x0&&o.b.z0<b.z1&&o.b.z1>b.z0){statics.splice(statics.indexOf(o),1);const bi=boxes.indexOf(o.b);if(bi>=0)boxes.splice(bi,1);o.o.traverse(q=>{const k=solids.indexOf(q);if(k>=0)solids.splice(k,1)});g.attach(o.o)}
 for(const q of world.children.slice()){if(!q.isMesh||q.isInstancedMesh||q.userData.st)continue;const pp=q.position;if(pp.x>b.x0-.3&&pp.x<b.x1+.3&&pp.z>b.z0-.3&&pp.z<b.z1+.3&&pp.y>y&&pp.y<b.top+4){const k=solids.indexOf(q);if(k>=0)solids.splice(k,1);g.attach(q)}}
 e.o.geometry.dispose();e.o.geometry=boxGeo(w,y-b.y0,d,u);e.o.scale.y=1;e.o.position.y=b.y0+(y-b.y0)/2;e.h0=y-b.y0;const oldTop=b.top;b.top=y;
 hideHoles({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y0:y,top:oldTop+1});mapDamaged=true;if(y<1.9)gridDirty=true;slashLine(b,y);
 slices.push({g,t:0,dir:dir.clone(),ext:Math.abs(dir.x)*w/2+Math.abs(dir.z)*d/2,h,w,d,base:cen.clone(),cy:y,vy:0,ax:new V3(dir.z,0,-dir.x)});
 ripSnd();nz(.45,2600,.9,.18,'highpass');tone(1200,300,.35,.06,'sine');setTimeout(()=>state==='play'&&nz(1.2,180,.5,.25,'lowpass'),300)}
function updSlices(dt){for(let i=slices.length-1;i>=0;i--){const q=slices[i],g=q.g;q.t+=dt;
 if(q.t<.9){const k=q.t/.9;g.position.copy(q.base).addScaledVector(q.dir,k*k*(q.ext+.5));g.position.x+=rand(-.02,.02);
  if(Math.random()<(TOUCH?.3:.7))burst(_m2.set(g.position.x+rand(-q.w,q.w)*.5,q.cy,g.position.z+rand(-q.d,q.d)*.5),Math.random()<.4?0xb35bff:0x8a8078,1,2,.6)}
 else{q.vy-=20*dt;g.position.y+=q.vy*dt;g.position.addScaledVector(q.dir,(q.ext*.8+2)*dt);g.rotateOnWorldAxis(q.ax,Math.min(2.4,.8+(q.t-.9)*2.2)*dt);
  const gy=Math.max(0,groundAt(g.position.x,g.position.z,.5,g.position.y));
  if(g.position.y<=gy+Math.min(q.h,q.w,q.d)*.5||q.t>4){sliceImpact(q);scene.remove(g);g.traverse(o=>{if(o.geometry&&o.geometry!==pGeo)o.geometry.dispose()});slices.splice(i,1)}}}}
function sliceImpact(q){const c=q.g.position.clone(),R=Math.max(q.w,q.d,q.h)*.45+1.2,dmg=600*sc_();c.y=Math.max(0,groundAt(c.x,c.z,.5,c.y+1));
 debris(c,0x8a8078,TOUCH?8:18,10);debris(c,0x5a5048,TOUCH?4:10,7);puffs(c,R);puffs(new V3(c.x+rand(-2,2),c.y,c.z+rand(-2,2)),R);scorch(c.clone(),Math.min(8,R));sfx.boom();sfx.stomp();
 const pd=Math.hypot(P.pos.x-c.x,P.pos.z-c.z);shake=Math.max(shake,Math.min(1,1.2*(1-pd/45)));
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-c.x,dz=z.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R+z.r)continue;const k=1-d/(R+z.r);if(!hurtZ(z,dmg*(.4+.6*k),null,false)){z.v.x+=dx/d*12*k;z.v.z+=dz/d*12*k;if(z.type!=='tank'){z.vy=5*k;z.on=false}}}
 for(const pr of props){const dx=pr.p.x-c.x,dz=pr.p.z-c.z,d=Math.hypot(dx,dz)||.01;if(d>R*1.5)continue;pImpulse(pr,null,_m1.set(dx/d*8,6,dz/d*8).multiplyScalar(Math.sqrt(pr.m)))}
 if(pd<R+.5){P.vel.x+=(P.pos.x-c.x)/(pd||1)*9;P.vel.z+=(P.pos.z-c.z)/(pd||1)*9;P.vy=Math.max(P.vy,4);P.onGround=false}
 const mat=q.g.children[0]&&q.g.children[0].material;for(let k=0;k<(TOUCH?4:9);k++){const a=k/9*6.28+rand(-.3,.3),pr=spawnChunk(new V3(c.x+Math.cos(a)*R*.4,c.y+rand(.5,2),c.z+Math.sin(a)*R*.4),mat||mats.conc,null);if(pr){pr.v.set(Math.cos(a)*rand(4,9),rand(4,8),Math.sin(a)*rand(4,9));pr.life=18}}}
function gash(e,np,nrm){addHole(np,nrm,rand(1,1.5));spawnChunk(np.clone().addScaledVector(nrm,.5),e.o.material||mats.conc,null);debris(np,0x7a7068,TOUCH?3:6,5);sparks(np,nrm,0xd6a0ff,8,6);ripSnd()}
function cutStatic(e,y,dir,np,wave){const b=e.b,vol=(b.x1-b.x0)*(b.top-b.y0)*(b.z1-b.z0);
 if(arguments[5]&&vol>40&&e.h0&&e.o.isMesh&&splitStatic(e,dir.x,dir.z,arguments[5]))return;
 if(!e.h0||vol<=40){const pr=ripStatic(e,null);if(pr){pr.v.set(dir.x*(wave?14:9),4,dir.z*(wave?14:9));pr.w.set(rand(-4,4),rand(-4,4),rand(-4,4));slashLine(b,clamp(y,b.y0+.1,b.top-.05))}return}
 if(y>b.y0+.4&&y<b.top-.25)sliceStatic(e,y,dir);else{const n=new V3();const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;if(Math.abs(np.x-cx)/(b.x1-b.x0)>Math.abs(np.z-cz)/(b.z1-b.z0))n.x=Math.sign(np.x-cx);else n.z=Math.sign(np.z-cz);gash(e,np.clone(),n)}}
function swordCut(R,cone,heavy){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),cy=camera.position.y-.3,dir=new V3(fx,0,fz);let n=0;
 const cand=[];for(const e of statics){const b=e.b;if(b.y0>cy+.6||b.top<cy-1.4)continue;const nx=clamp(P.pos.x,b.x0,b.x1),nz=clamp(P.pos.z,b.z0,b.z1),dx=nx-P.pos.x,dz=nz-P.pos.z,dd=Math.hypot(dx,dz);if(dd>R+.2)continue;if(dd>.8&&(dx*fx+dz*fz)/dd<cone)continue;cand.push([e,dd,nx,nz])}
 const vert=Math.abs(Math.sin(swAng))>.6;cand.sort((a,b)=>a[1]-b[1]);for(const[e,dd,nx,nz]of cand.slice(0,3)){if(statics.indexOf(e)<0)continue;cutStatic(e,cy,dir,new V3(nx,clamp(cy,e.b.y0,e.b.top),nz),false,vert?new V3(P.pos.x+fx*(dd+1),0,P.pos.z+fz*(dd+1)):null);n++}return n}

