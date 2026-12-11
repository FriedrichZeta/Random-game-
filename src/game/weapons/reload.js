/* ---------- reload animations ---------- */
const RLC={pistol:{rk:[0,.07,.02]},smg:{rk:[-.04,.05,-.06]},ar:{rk:[-.05,.05,.03]},sniper:{bolt:1},plasma:{},dragon:{rk:[-.04,.08,.14]},storm:{rk:[-.04,.08,.14]},minigun:{},shotgun:{s:'shell'},revolver:{s:'cyl'},rocket:{s:'rkt'}};
const RA={x:0,y:0,z:0,rx:0,ry:0,rz:0},_rlv=new V3(),rlS=t=>t<=0?0:t>=1?1:t*t*(3-2*t),rlG=(u,a,b)=>rlS((u-a)/(b-a)),rlB=(u,a,b)=>{const t=(u-a)/(b-a);return t<=0||t>=1?0:Math.sin(t*Math.PI)};
let rlDur=1,rlKs=1,rlN=0,rlAdd=0,rlPump=false,rlPS=false;
function rlK(out,u,K){if(u<=K[0][0])return out.copy(K[0][1]);for(let i=1;i<K.length;i++)if(u<=K[i][0]){const a=K[i-1],b=K[i],t=rlS((u-a[0])/Math.max(1e-4,b[0]-a[0]));return out.copy(a[1]).lerp(b[1],t)}return out.copy(K[K.length-1][1])}
function mkRL(R,mbb,gc,hide){const v=(x,y,z)=>new V3(x,y,z),rel=(x,y,z)=>gc?v(x,y,z).sub(gc):v(0,0,0),rest=hide?v(0,-.42,.14):v(0,0,0),K={s:R.s||'mag',rest};
 if(K.s==='mag'&&mbb){const D=rel((mbb.min.x+mbb.max.x)/2,mbb.min.y+.02,(mbb.min.z+mbb.max.z)/2);K.D=D;K.drop=v(0,-.17,.04);
  const H=[[0,rest],[.1,rest],[.3,D.clone().add(v(0,-.3,.1))],[.38,D.clone().add(K.drop)],[.62,D.clone()],[.67,D.clone()]];
  if(R.rk){const Dr=rel(...R.rk);H.push([.74,Dr],[.8,Dr.clone().add(v(0,0,.06))],[.93,rest])}else if(R.bolt){const Db=rel(.068,.0,.07);K.Db=Db;H.push([.7,Db],[.86,Db],[.95,rest])}else H.push([.86,rest]);K.H=H}
 else if(K.s==='shell'){K.P=rel(0,-.062,.02);K.L=K.P.clone().add(v(0,-.13,.09))}
 else if(K.s==='rkt'){const Dk=rel(0,-.03,-.5);K.H=[[0,rest],[.12,rest],[.3,Dk.clone().add(v(0,-.16,-.32))],[.4,Dk.clone().add(v(0,0,-.34))],[.7,Dk],[.74,Dk],[.88,rest]]}
 return K}
function rlAnim(dt){RA.x=RA.y=RA.z=RA.rx=RA.ry=RA.rz=0;const g=G;if(!g||!g.rl)return;const K=g.rl,u=reloading>0?clamp(1-reloading/rlDur,0,1):-1,on=u>=0,H=g.lh;
 if(g.mg){g.mg.position.copy(g.mgP);g.mg.rotation.set(0,0,0);g.mg.visible=true}if(H){H.position.set(0,0,0);H.visible=!g.lhHide}if(g.shell)g.shell.visible=false;
 if(g.pump)g.pump.position.z=0;if(g.bolt){g.bolt.position.copy(g.boltP);g.bolt.rotation.set(0,0,0)}if(g.cylO)g.cyl.position.copy(g.cylO);if(g.rk){g.rk.position.set(0,0,0);g.rk.visible=ammoOf[cur]>0}
 if(!on)return;if(H&&g.lhHide)H.visible=u>.03&&u<.97;
 if(K.s==='mag'){const t=rlG(u,0,.16)*(1-rlG(u,.84,1));RA.x=-.08*t;RA.y=.1*t;RA.rx=.12*t;RA.ry=.28*t;RA.rz=-.6*t;RA.y+=.014*rlB(u,.6,.7);
  if(H)rlK(H.position,u,K.H);const m=g.mg;
  if(m){if(u<.3){const e=rlG(u,.12,.3);m.position.y-=.45*e*e;m.position.z+=.08*e;m.rotation.x=.8*e}else{_rlv.copy(H?H.position:K.D).sub(K.D);if(!H)_rlv.copy(K.drop).multiplyScalar(1-rlG(u,.38,.62));if(u<.62)m.position.add(_rlv);m.rotation.x=.35*(1-rlG(u,.38,.62))}}
  if(g.bolt){const lift=rlG(u,.68,.72)*(1-rlG(u,.84,.88)),back=rlG(u,.72,.77)*(1-rlG(u,.79,.84));g.bolt.rotation.z=1.1*lift;g.bolt.position.z+=.075*back;if(H){H.position.y+=.03*lift;H.position.z+=.075*back}RA.z+=.012*rlB(u,.78,.86)}
  else RA.z+=.016*rlB(u,.76,.86)}
 else if(K.s==='shell'){const k=rlKs,el=u*rlDur,tI=.3*k,tS=.34*k,tE=tI+rlN*tS,T2=rlDur,t=rlG(el,0,tI*.8)*(1-rlG(el,T2-.16*k,T2));RA.x=-.04*t;RA.y=.035*t;RA.rx=.12*t;RA.rz=-.6*t;RA.ry=.1*t;
  if(H){if(el<tI)H.position.lerpVectors(K.rest,K.L,rlG(el,.04*k,tI));else if(el<tE){const q=(el-tI)/tS,c=q-Math.floor(q);H.position.copy(K.L).lerp(K.P,rlG(c,0,.42));H.position.z-=.035*rlB(c,.4,.72);if(c>.62)H.position.lerpVectors(K.P,K.L,rlG(c,.62,1));if(g.shell)g.shell.visible=c<.58;RA.z+=.004*rlB(c,.42,.6)}else H.position.lerpVectors(K.L,K.rest,rlG(el,tE,tE+.14*k))}
  const pm=rlPump?.07*rlB(el,tE+.06*k,T2-.04*k):0;if(g.pump)g.pump.position.z=pm;if(H&&el>=tE+.06*k)H.position.z+=pm;if(rlPump)RA.z+=.012*rlB(el,tE+.1*k,T2)}
 else if(K.s==='cyl'){const t=rlG(u,0,.14)*(1-rlG(u,.86,1));RA.rz=.85*t;RA.x=-.06*t;RA.y=.04*t;RA.rx=.3*t+.5*rlB(u,.24,.42);RA.rz-=.18*rlB(u,.78,.88);
  const o=rlG(u,.12,.22)*(1-rlG(u,.74,.82));if(g.cyl){g.cyl.position.x-=.07*o;g.cyl.position.y-=.015*o}if(u>.46&&u<.72)g.cylT+=dt*9}
 else if(K.s==='rkt'){const t=rlG(u,0,.15)*(1-rlG(u,.85,1));RA.rx=.14*t;RA.y=-.05*t;RA.x=-.04*t;RA.rz=.25*t;if(H)rlK(H.position,u,K.H);
  if(g.rk&&ammoOf[cur]<=0){g.rk.visible=u>.3;if(H&&u<.7)g.rk.position.copy(H.position).sub(K.H[5][1])}RA.z+=.014*rlB(u,.68,.78)}}
const gunScene=new THREE.Scene(),gunCam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.01,10);
gunScene.add(new THREE.HemisphereLight(0xffe0c0,0x4a3a40,.85));{const rim=new THREE.DirectionalLight(0xffa860,.9);rim.position.set(1.5,.6,1.2);gunScene.add(rim)}const gl=new THREE.DirectionalLight(0xffc890,1.1);gl.position.set(-1,1.4,.6);gunScene.add(gl);const gl2=new THREE.DirectionalLight(0x9fb0ff,.5);gl2.position.set(1.2,.3,-1);gunScene.add(gl2);
const gunFlashL=new THREE.PointLight(0xffa040,0,3);gunFlashL.position.set(.25,-.15,-1);gunScene.add(gunFlashL);gunScene.add(gunCam);
const GP=new V3(.23,-.21,-.47),gunCache={};
let G=null;
function muzzleWorld(out){G.muzzle.getWorldPosition(out);return camera.localToWorld(out)}
function makeIcons(){const S=[512,256],rt=new THREE.WebGLRenderTarget(S[0],S[1]),sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x554433,.9));
 const dl=new THREE.DirectionalLight(0xffffff,1.3);dl.position.set(2,3,1);sc.add(dl);const cam=new THREE.OrthographicCamera(-1,1,.5,-.5,.01,20),buf=new Uint8Array(S[0]*S[1]*4);
 const cv=document.createElement('canvas');cv.width=S[0];cv.height=S[1];const cx=cv.getContext('2d'),out=document.createElement('canvas');out.width=240;out.height=120;const ox=out.getContext('2d');
 renderer.setClearColor(0x000000,0);
 for(const id in W){const m=buildGun(id,false).g;sc.add(m);const bb=new THREE.Box3().setFromObject(m),ctr=bb.getCenter(new V3()),sz=bb.getSize(new V3());
  cam.position.set(ctr.x+3,ctr.y+.9,ctr.z-.7);cam.lookAt(ctr);const h=Math.max(sz.z*.56,sz.y*1.25);cam.left=-h;cam.right=h;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix();
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(sc,cam);renderer.readRenderTargetPixels(rt,0,0,S[0],S[1],buf);renderer.setRenderTarget(null);
  const img=cx.createImageData(S[0],S[1]),row=S[0]*4;for(let y=0;y<S[1];y++)img.data.set(buf.subarray((S[1]-1-y)*row,(S[1]-y)*row),y*row);cx.putImageData(img,0,0);
  ox.clearRect(0,0,240,120);ox.drawImage(cv,0,0,240,120);W[id].img=out.toDataURL('image/png');sc.remove(m)}
 renderer.setClearColor(0x000000,1);rt.dispose()}
try{makeIcons()}catch(e){}
const icon=id=>W[id].img?`<img src="${W[id].img}" alt="">`:'';
