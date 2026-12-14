/* ---------- Metro City traffic: cars and buses on a lane grid, working lights, yielding, horns ---------- */
const TRL=[-95,-64,-32,0,32,64,95],TD=[[1,0],[0,1],[-1,0],[0,-1]],TLO=2.4,TRR=7,veh=[],trG=Object.assign(new THREE.Group(),{name:'traffic'}),_tp=[0,0],_trQ=new THREE.Quaternion(),_trP=new THREE.Vector3(),_trS=new THREE.Vector3(),_trM=new THREE.Matrix4(),_trY=new THREE.Vector3(0,1,0);
const TRO={x:new Float32Array(400),z:new Float32Array(400),r:new Float32Array(400),o:new Int16Array(400)},TRBR=new THREE.Color(0xff2418),TRDIM=new THREE.Color(0x6a1410);
const TR_CAR=[0xc8ccd0,0x1c1e22,0xf2f2ee,0x9e1f1c,0x2b4f86,0x6b6f74,0x2f5a3a,0xe0b020,0xf2c418,0xf2c418,0x7a3a8a,0xd8601c,0x3a7a9a],TR_BUS=[0x2b5f9a,0xc0392b,0x2f7a4a,0xe8e8e8];
let trSets=[],TRG=null,TRM=null;
const trHalf=c=>Math.abs(c)===95?5:6,trOk=(i,j)=>i>=0&&i<=6&&j>=0&&j<=6,trHin=(i,j,d)=>trHalf(d%2===0?TRL[i]:TRL[j]);
function trStopPt(i,j,d){const f=TD[d],H=trHin(i,j,d),sd=H+(H===5?3.5:6.5);return[TRL[i]-f[1]*TLO-f[0]*sd,TRL[j]+f[0]*TLO-f[1]*sd]}
function trPath(i,j,d1,d2){const X=TRL[i],Z=TRL[j],f1=TD[d1],f2=TD[d2],r1=[-f1[1],f1[0]],r2=[-f2[1],f2[0]];
 if(i===3&&j===3){const q=Math.sqrt(TRR*TRR-TLO*TLO),c1=[X+r1[0]*TLO-f1[0]*q,Z+r1[1]*TLO-f1[1]*q],c2=[X+r2[0]*TLO+f2[0]*q,Z+r2[1]*TLO+f2[1]*q],t1=Math.atan2(c1[1]-Z,c1[0]-X),t2=Math.atan2(c2[1]-Z,c2[0]-X),dl=(((t1-t2)%6.2832)+6.2832)%6.2832,n=Math.max(2,Math.ceil(dl/.22)),pts=[c1];
  for(let k=1;k<n;k++){const a=t1-dl*k/n;pts.push([X+Math.cos(a)*TRR,Z+Math.sin(a)*TRR])}pts.push(c2);return pts}
 const H1=trHin(i,j,d1),H2=trHin(i,j,d2),E=[X+r1[0]*TLO-f1[0]*H1,Z+r1[1]*TLO-f1[1]*H1],Ex=[X+r2[0]*TLO+f2[0]*H2,Z+r2[1]*TLO+f2[1]*H2];
 if(d1===d2)return[E,Ex];
 const a=TLO*(r2[0]*f1[0]+r2[1]*f1[1]),b=TLO*(r1[0]*f2[0]+r1[1]*f2[1]),Cx=X+f1[0]*a+f2[0]*b,Cz=Z+f1[1]*a+f2[1]*b,pts=[E];
 for(let k=1;k<=8;k++){const t=k/9,u=1-t;pts.push([u*u*E[0]+2*u*t*Cx+t*t*Ex[0],u*u*E[1]+2*u*t*Cz+t*t*Ex[1]])}pts.push(Ex);return pts}
function trSetPts(c,pts){c.pts=pts;const cm=[0];for(let k=1;k<pts.length;k++)cm.push(cm[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));c.cum=cm;c.len=cm[cm.length-1]}
function trLeg(c,i,j,d1,d2){const pts=[trStopPt(i,j,d1),...trPath(i,j,d1,d2)],ni=i+TD[d2][0],nj=j+TD[d2][1];pts.push(trStopPt(ni,nj,d2));trSetPts(c,pts);c.sEx=c.cum[pts.length-2];c.ni=ni;c.nj=nj;c.d=d2;c.turn=d1!==d2||(i===3&&j===3);c.rd=i===3&&j===3}
function trChoose(i,j,d,bus){let o=[[d,bus?.92:.56],[(d+1)%4,bus?.04:.22],[(d+3)%4,bus?.04:.22]].filter(([e])=>trOk(i+TD[e][0],j+TD[e][1]));
 if(bus){const o2=o.filter(([e])=>!(i+TD[e][0]===3&&j+TD[e][1]===3));if(o2.length)o=o2}
 if(!o.length)return(d+2)%4;let t=Math.random()*o.reduce((s,q)=>s+q[1],0);for(const[e,w]of o){t-=w;if(t<=0)return e}return o[0][0]}
function trPos(c,s){const p=c.pts,cm=c.cum,n=p.length;
 if(s>=cm[n-1]){const a=p[n-2],b=p[n-1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,e=s-cm[n-1];_tp[0]=b[0]+dx/l*e;_tp[1]=b[1]+dz/l*e;return}
 if(s<=0){const a=p[0],b=p[1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;_tp[0]=a[0]+dx/l*s;_tp[1]=a[1]+dz/l*s;return}
 let k=0;while(k<n-2&&cm[k+1]<s)k++;const l=cm[k+1]-cm[k]||1,f=(s-cm[k])/l,a=p[k],b=p[k+1];_tp[0]=a[0]+(b[0]-a[0])*f;_tp[1]=a[1]+(b[1]-a[1])*f}
function trMerge(parts){const pos=[],nor=[],idx=[];let off=0;for(const[g0,m]of parts){const g=g0.clone().applyMatrix4(m),p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++){pos.push(p[i]);nor.push(n[i])}for(const v of g.index.array)idx.push(v+off);off+=p.length/3}
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setIndex(idx);return r}
function trGeo(){if(TRG)return TRG;const K=carKit(),B=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),dk=[.06,.06,.07],
  bus={body:ckMrg([B(2.5,2.3,10.4,0,1.65,0)]),glass:ckMrg([B(2.56,.85,9.2,0,2.15,-.2),B(2.3,1.1,.06,0,2,5.2)]),
   wheel:ckMrg([[1.25,3.6],[-1.25,3.6],[1.25,-3.6],[-1.25,-3.6]].map(([x,z])=>new THREE.CylinderGeometry(.5,.5,.32,12).rotateZ(Math.PI/2).translate(x,.5,z)),[dk]),
   head:ckMrg([B(.34,.2,.06,.9,.85,5.21),B(.34,.2,.06,-.9,.85,5.21)]),tail:ckMrg([B(.34,.2,.06,.9,.95,-5.21),B(.34,.2,.06,-.9,.95,-5.21)])};
 return TRG={car:{body:K.body,glass:K.glass,wheel:K.wheel,head:K.head,tail:K.tail},bus}}
function trMats(){envBuild();return TRM={body:envReg(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.34,metalness:mm(.5)}),.85),glass:envReg(new THREE.MeshStandardMaterial({color:0x0b1015,roughness:.06,metalness:mm(.9)}),1.4),wheel:envReg(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:mm(.3)}),.5),head:new THREE.MeshBasicMaterial({color:0xfff2c0}),tail:new THREE.MeshBasicMaterial({color:0xffffff})}}
function trSet(kind,N){const g=trGeo()[kind],m=TRM||trMats(),
  mk=(geo,mat,sh)=>{const im=new THREE.InstancedMesh(geo,mat,N);im.frustumCulled=false;im.castShadow=!!sh;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);trG.add(im);return im},
  S={body:mk(g.body,m.body,1),glass:mk(g.glass,m.glass),wheel:mk(g.wheel,m.wheel),head:mk(g.head,m.head),tail:mk(g.tail,m.tail),list:[],bus:kind==='bus'};
 for(let i=0;i<N;i++){S.body.setColorAt(i,TRDIM);S.tail.setColorAt(i,TRDIM)}S.body.userData.vl=S.list;return S}
function trMake(S,i,bus){const c={S,idx:i,bus,x:0,z:0,yaw:0,v:0,vmax:bus?rand(6.5,8.5):rand(8,12),pts:null,cum:null,len:0,s:0,ni:0,nj:0,d:0,turn:false,sEx:0,rd:false,hl:bus?5.2:2.15,oc:bus?[-3.6,-1.2,1.2,3.6]:[-1.3,1.3],orad:bus?1.5:1.15,sc:bus?1:rand(.96,1.08),blockT:0,ghost:0,hornCD:rand(0,6),wait:0,panic:0,brake:false};
 S.body.setColorAt(i,new THREE.Color(bus?pick(TR_BUS):pick(TR_CAR)));return c}
function trClear(){for(const im of[...trG.children]){trG.remove(im);im.dispatchEvent({type:'dispose'})}veh.length=0;TRO.nv=0;trSets=[];if(trG.parent)trG.parent.remove(trG)}
function trSpawn(){trClear();scene.add(trG);const nc=Math.round((TOUCH?18:32)*QCROWD()),nb=TOUCH?2:4,Sc=trSet('car',nc),Sb=trSet('bus',nb);trSets=[Sc,Sb];let guard=0;
 const place=(S,bus)=>{const idx=S.list.length;for(let tries=0;tries<300;tries++){const i=Math.random()*7|0,j=Math.random()*7|0,d=Math.random()*4|0,bi=i+TD[d][0],bj=j+TD[d][1];if(!trOk(bi,bj)||(bus&&bi===3&&bj===3)||(i===3&&j===3))continue;
   const a=trPath(i,j,d,d)[1],b=trStopPt(bi,bj,d),f=.12+Math.random()*.78,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
   if(Math.hypot(x-P.pos.x,z-P.pos.z)<18||Math.hypot(b[0]-x,b[1]-z)<3)continue;let ok=true;for(const o of veh)if(Math.hypot(o.x-x,o.z-z)<(bus||o.bus?15:9)){ok=false;break}if(!ok)continue;
   const c=trMake(S,idx,bus);c.x=x;c.z=z;c.d=d;c.ni=bi;c.nj=bj;trSetPts(c,[[x,z],b]);c.yaw=Math.atan2(TD[d][0],TD[d][1]);c.v=0;veh.push(c);S.list.push(c);return true}return false};
 for(let k=0;k<nc;k++)place(Sc,false);for(let k=0;k<nb;k++)place(Sb,true);
 for(const S of trSets){for(const k of['body','glass','wheel','head','tail'])S[k].count=S.list.length;S.body.instanceColor.needsUpdate=true}}
function trYield(ni,nj,d){const rx=ni===0||ni===6,rz=nj===0||nj===6;if(rx&&!rz)return d%2===0;if(rz&&!rx)return d%2===1;return false}
function trClearNode(ni,nj,c){const X=TRL[ni],Z=TRL[nj];for(const o of veh){if(o===c||(o.d&1)===(c.d&1))continue;const dx=Math.abs(o.x-X),dz=Math.abs(o.z-Z);if(dx<9&&dz<9)return false;if(o.v>.5&&dx<17&&dz<17)return false}return true}
function trBusy(x,z){for(const o of veh)if(o.v>1&&Math.abs(o.x-x)<16&&Math.abs(o.z-z)<16)return true;return false}
function trHorn(x,z,short){const d=Math.hypot(x-camera.position.x,z-camera.position.z),v=.085*Math.max(0,1-d/80);if(v<.006)return;const dur=short?.24:.6;s3({x,y:1,z},()=>{tone(410,405,dur,v,'sawtooth',0,2200);tone(520,514,dur,v*.8,'sawtooth',0,2200)},{roll:0,dur:dur+.2})}
function trHit(c,pt){if(!c)return;c.panic=5;c.hornCD=9;trHorn(c.x,c.z,false);npcScare(pt.x,pt.z,12)}
function trTick(dt){if(inVoid||!veh.length)return;const n=veh.length,ox=TRO.x,oz=TRO.z,orr=TRO.r,oo=TRO.o;let k=0;
 for(let a=0;a<n;a++){const c=veh[a],sy=Math.sin(c.yaw),cy=Math.cos(c.yaw);for(const off of c.oc){ox[k]=c.x+sy*off;oz[k]=c.z+cy*off;orr[k]=c.orad;oo[k]=a;k++}}TRO.nv=k;
 for(const q of npcs){if(k>=398)break;ox[k]=q.x;oz[k]=q.z;orr[k]=.45;oo[k]=-2;k++}
 for(const q of POL.cops){if(k>=398)break;ox[k]=q.x;oz[k]=q.z;orr[k]=1.3;oo[k]=-4;k++}
 ox[k]=P.pos.x;oz[k]=P.pos.z;orr[k]=.5;oo[k]=-3;k++;const NO=k,dtT=dt;
 for(let a=0;a<n;a++){const c=veh[a];c.lod=(c.lod||0)+dtT;if((LOD.f+a)%3&&Math.abs(P.pos.x-c.x)+Math.abs(P.pos.z-c.z)>LOD.cfar)continue;const dt=Math.min(c.lod,.2);c.lod=0;c.panic-=dt;c.hornCD-=dt;if(c.ghost>0)c.ghost-=dt;
  const vmax=c.vmax*(c.panic>0?1.5:1),rem=c.len-c.s;let vl=vmax,blk=-9;
  for(let kk=1.5;kk<=24;kk+=1.5){trPos(c,c.s+c.hl+kk);const px=_tp[0],pz=_tp[1];let hit=false;
   for(let m=0;m<NO;m++){const o=oo[m];if(o===a||(c.ghost>0&&o>=0))continue;const rr=orr[m]+1.05,dx=ox[m]-px,dz=oz[m]-pz;if(dx*dx+dz*dz<rr*rr){hit=true;blk=o;break}}
   if(hit){vl=Math.min(vl,Math.sqrt(12*Math.max(0,kk-3.2)));break}}
  let stop=false;const nd=TLK[TRL[c.ni]+','+TRL[c.nj]];
  if(nd){const st=tlState(tlPhase(T+nd.off),c.d&1);if(st===2||(st===1&&rem>c.v*c.v/10+1))stop=true}
  else if(trYield(c.ni,c.nj,c.d)){if(rem<1.2&&c.v<.3)c.wait+=dt;else if(rem>=1.2)c.wait=0;stop=c.wait<1.2||!trClearNode(c.ni,c.nj,c)}
  if(stop)vl=Math.min(vl,Math.sqrt(10*Math.max(0,rem-.3)));
  if(c.turn&&c.s<c.sEx)vl=Math.min(vl,c.rd?6:5.5);if(c.ghost>0)vl=Math.min(vl,4);
  const dv=vl-c.v;if(dv>0)c.v=Math.min(vl,c.v+(c.v<3?4:3)*dt);else c.v=Math.max(vl,c.v-(blk===-2||blk===-3?34:11)*dt);c.brake=dv<-.25||c.v<.3;
  if(c.v<.2&&(blk!==-9||stop)){c.blockT+=dt;if(blk>=-3&&blk<0&&c.blockT>2.2&&c.hornCD<=0){c.hornCD=8;trHorn(c.x,c.z,true)}if(blk>=0&&c.turn&&c.s>1&&c.s<c.sEx+1&&c.blockT>6){c.ghost=3.5;c.blockT=0}}else c.blockT=0;
  c.s+=c.v*dt;
  if(c.s>=c.len){if(stop&&c.v<1.5){c.s=c.len;c.v=0}else{const carry=c.s-c.len;trLeg(c,c.ni,c.nj,c.d,trChoose(c.ni,c.nj,c.d,c.bus));c.s=carry}}
  trPos(c,c.s);c.x=_tp[0];c.z=_tp[1];trPos(c,c.s+2.5);c.yaw+=npcAng(Math.atan2(_tp[0]-c.x,_tp[1]-c.z)-c.yaw)*Math.min(1,dt*9);
  _trP.set(c.x,0,c.z);_trQ.setFromAxisAngle(_trY,c.yaw);_trS.setScalar(c.sc);_trM.compose(_trP,_trQ,_trS);const S=c.S,i=c.idx;
  S.body.setMatrixAt(i,_trM);S.glass.setMatrixAt(i,_trM);S.wheel.setMatrixAt(i,_trM);S.head.setMatrixAt(i,_trM);S.tail.setMatrixAt(i,_trM);S.tail.setColorAt(i,c.brake?TRBR:TRDIM)}
 trSolid(P.pos,.45,true);for(const q of npcs)if(!q.stay&&!q.dead)trSolid(q,.4,false);
 for(const S of trSets){if(!S.list.length)continue;for(const k of['body','glass','wheel','head','tail'])S[k].instanceMatrix.needsUpdate=true;S.tail.instanceColor.needsUpdate=true}}
/* vehicles are solid: anyone overlapping a car or bus body is pushed out along the shallowest side, and the vehicle stops dead */
function trSolid(o,rad,isP){for(const c of veh){const hl=c.hl*c.sc+rad,hw=(c.bus?1.3:1)*c.sc+rad,dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>(hl+hw)*(hl+hw))continue;
  if(isP&&o.y>(c.bus?2.7:1.5))continue;const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),lf=dx*sy+dz*cy,ls=dx*cy-dz*sy,pf=hl-Math.abs(lf),ps=hw-Math.abs(ls);if(pf<=0||ps<=0)continue;
  const m=ps<pf?[cy,-sy,ps*(ls<0?-1:1)]:[sy,cy,pf*(lf<0?-1:1)];o.x+=m[0]*m[2];o.z+=m[1]*m[2];c.v=0;c.brake=true}}
