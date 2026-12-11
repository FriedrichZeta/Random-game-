/* ---------- collision ---------- */
const VC=new V3(1000,0,0),VR=20.5;
function collide(p,r,feet,step){for(const b of boxes){if(b.top<=feet+step||b.y0>=feet+1.8)continue;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1),dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;if(d2>=r*r)continue;
 if(d2>1e-8){const d=Math.sqrt(d2);p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else{const m=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],k=m.indexOf(Math.min(...m));if(k==0)p.x=b.x0-r;else if(k==1)p.x=b.x1+r;else if(k==2)p.z=b.z0-r;else p.z=b.z1+r}}
 if(p.x>500){const dx=p.x-VC.x,dz=p.z-VC.z,d=Math.hypot(dx,dz),m=VR-r;if(d>m){p.x=VC.x+dx/d*m;p.z=VC.z+dz/d*m}return}
 p.x=clamp(p.x,-A+r,A-r);p.z=clamp(p.z,-A+r,A-r)}
function groundAt(x,z,r,feet){let g=0;for(const b of boxes){if(b.top>feet+.45||b.top<=g)continue;const cx=clamp(x,b.x0,b.x1),cz=clamp(z,b.z0,b.z1);if((x-cx)**2+(z-cz)**2<r*r*.6)g=b.top}return g}
const solidAt=p=>boxes.some(b=>p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1&&p.y>b.y0&&p.y<b.top);
let GN=80;const GMX=202,grid=new Uint8Array(GMX*GMX),flow=new Int16Array(GMX*GMX),fq=new Int32Array(GMX*GMX),fdir=new V3();let flowT=0;
const gi=(x,z)=>{const i=Math.floor(x+A),j=Math.floor(z+A);return i<0||j<0||i>=GN||j>=GN?-1:j*GN+i};
function buildGrid(){grid.fill(0);flow.fill(-1);for(const b of boxes){if(b.top<=.9||b.y0>1.8)continue;const i0=Math.max(0,Math.floor(b.x0-.4+A)),i1=Math.min(GN-1,Math.floor(b.x1+.4+A)),j0=Math.max(0,Math.floor(b.z0-.4+A)),j1=Math.min(GN-1,Math.floor(b.z1+.4+A));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=i-A+.5,cz=j-A+.5;if(cx>b.x0-.4&&cx<b.x1+.4&&cz>b.z0-.4&&cz<b.z1+.4)grid[j*GN+i]=1}}}
function computeFlow(){flow.fill(-1);const s=gi(P.pos.x,P.pos.z);if(s<0)return;let h=0,t=0;fq[t++]=s;flow[s]=0;
 while(h<t){const c=fq[h++],ci=c%GN,cj=(c/GN)|0,d=flow[c]+1;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GN||nj>=GN)continue;const n=nj*GN+ni;
  if(flow[n]>=0||grid[n])continue;if(di&&dj&&(grid[cj*GN+ni]||grid[nj*GN+ci]))continue;flow[n]=d;fq[t++]=n}}}
function flowDir(p,tx,tz){const c=gi(p.x,p.z);if(c<0)return false;const ci=c%GN,cj=(c/GN)|0;let best=flow[c]>=0?flow[c]:1e9,bd=-2,bi=-1;
 for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GN||nj>=GN)continue;const n=nj*GN+ni,f=flow[n];if(f<0)continue;
  if(di&&dj&&(grid[cj*GN+ni]||grid[nj*GN+ci]))continue;const dot=(di*tx+dj*tz)/Math.hypot(di,dj);if(f<best||(f===best&&bi>=0&&dot>bd)){best=f;bd=dot;bi=n}}
 if(bi<0)return false;fdir.set((bi%GN)-A+.5-p.x,0,((bi/GN)|0)-A+.5-p.z);const l=Math.hypot(fdir.x,fdir.z)||1;fdir.x/=l;fdir.z/=l;return true}
/* pathing: a straight walk when the grid line is clear, otherwise the farthest flow-field cell in sight (no zig-zag along grid cells) */
function gLine(x0,z0,x1,z1,r=.4){const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);if(L<.01)return true;const n=Math.ceil(L*3),px=-dz/L*r,pz=dx/L*r;for(let i=1;i<=n;i++){const x=x0+dx*i/n,z=z0+dz*i/n;for(let s=-1;s<=1;s++){const c=gi(x+px*s,z+pz*s);if(c<0||grid[c])return false}}return true}
function flowNext(c,tx,tz){const ci=c%GN,cj=(c/GN)|0;let best=flow[c]>=0?flow[c]:1e9,bd=-2,bi=-1;
 for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GN||nj>=GN)continue;const n=nj*GN+ni,f=flow[n];if(f<0)continue;
  if(di&&dj&&(grid[cj*GN+ni]||grid[nj*GN+ci]))continue;const dot=(di*tx+dj*tz)/Math.hypot(di,dj);if(f<best||(f===best&&bi>=0&&dot>bd)){best=f;bd=dot;bi=n}}return bi}
function flowLook(p,tx,tz){let c=gi(p.x,p.z);if(c<0)return false;let far=-1;for(let k=0;k<10;k++){const n=flowNext(c,tx,tz);if(n<0)break;const cx=(n%GN)-A+.5,cz=((n/GN)|0)-A+.5;if(k&&!gLine(p.x,p.z,cx,cz))break;far=n;c=n;if(!flow[n])break}
 if(far<0)return flowDir(p,tx,tz);fdir.set((far%GN)-A+.5-p.x,0,((far/GN)|0)-A+.5-p.z);const l=Math.hypot(fdir.x,fdir.z)||1;fdir.x/=l;fdir.z/=l;return true}
const _zw={x:0,z:0},_zr={x:0,z:0},AI={classic:false,st:{stuck:0,spawn:0,near:0,seen:0,minD:1e9}};
/* Metro City traffic: zombies steer round moving cars and are pushed out of them (cars are not walls on the grid) */
function zCars(z,w){if(mapId!=='metro'||AI.classic||!TRO.nv)return;const ox=TRO.x,oz=TRO.z,orr=TRO.r;for(let m=0;m<TRO.nv;m++){const dx=z.p.x-ox[m],dz=z.p.z-oz[m],rr=orr[m]+z.r,d2=dx*dx+dz*dz;if(d2>(rr+1.6)*(rr+1.6))continue;const d=Math.sqrt(d2)||.01;
 if(w){const k=(rr+1.6-d)/1.6,wl=Math.hypot(w.x,w.z)||1,ux=w.x/wl,uz=w.z/wl;if(-(dx*ux+dz*uz)>0){const sd=dx*uz-dz*ux>=0?1:-1;w.x+=uz*sd*k*2;w.z-=ux*sd*k*2}if(d<rr+.3){w.x+=dx/d*k;w.z+=dz/d*k}}else if(d<rr){z.p.x+=dx/d*(rr-d);z.p.z+=dz/d*(rr-d)}}}
/* AI director: more pressure while the player is doing well, a breather when health is low, spawns out of sight */
const DIR={st:0,kr:0,relax:0,cd:0,mode:'build',
 reset(){this.st=0;this.kr=0;this.relax=0;this.cd=0;this.mode='build'},
 hurt(d){this.st=Math.min(1.5,this.st+d/Math.max(1,P.mhp)*1.6)},
 tick(dt){this.st=Math.max(0,this.st-dt*(this.relax>0?.2:.07));this.kr*=Math.exp(-dt/8);if(this.cd>0)this.cd-=dt;const hp=P.hp/P.mhp;
  if(this.relax>0){this.relax-=dt;this.mode='relax';if(hp>.7&&this.st<.2)this.relax=Math.min(this.relax,1);return}
  if((hp<.35||this.st>.9)&&this.cd<=0&&zombies.length){this.relax=hp<.2?9:6;this.cd=this.relax+14;this.mode='relax';return}
  this.mode=hp>.7&&this.st<.25&&this.kr>3?'peak':'build'},
 hold(){return this.mode==='relax'},rate(){return this.mode==='peak'?.7:1},cap(){return this.mode==='peak'?1.25:1}};
const seenAt=(x,z)=>{if(AI.classic||!onScreen(x,1.2,z,1.2))return false;tv.set(x,1.2,z);return los(camera.position,tv)};
const ray=new THREE.Raycaster(),ray2=new THREE.Raycaster(),tv=new V3(),tv2=new V3();
function los(a,b){tv2.subVectors(b,a);const d=tv2.length();ray2.set(a,tv2.normalize());ray2.far=d;return!ray2.intersectObjects(solids,false).length}

const lam=c=>new THREE.MeshLambertMaterial({color:c});
