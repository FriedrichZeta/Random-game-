/* ---------- Phase 10e: procedural humanoid bodies ----------
   Zombies and Metro City townsfolk are smooth humanoids made in code: capsule limbs, a shaped torso and head, hands, feet and a simple face.
   Each body type is one mesh bent by a small bone rig: zombies are one THREE.SkinnedMesh each (12 bones, named like the old groups, so every
   animation, flinch, boss pose and decapitation keeps working), the townsfolk are one instanced mesh for all of them, bent in the vertex shader.
   Geometry is built once per body type and level of detail and shared; phones get the low-poly level only. */

/* builder: rings of an elliptic tube, bottom to top. Each vertex gets two bones and a weight (bone b's share), a texture coordinate in the
   zombie atlas, and for townsfolk a colour region (r) and an optional part (q) that the shader can hide */
function hbNew(){return{p:[],n:[],uv:[],b:[],w:[],r:[],ix:[]}}
const hbS=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
function hbAdd(B,x,y,z,u,v,o){if(o.xf){const q=o.xf(x,y,z);x=q[0];y=q[1];z=q[2]}const U=o.U||[0,0,1,1],w=o.wf?o.wf(x,y,z):[o.bone||0,o.bone||0,0];
 B.p.push(x,y,z);B.n.push(0,0,0);B.uv.push(U[0]+u*U[2],1-(U[1]+(1-v)*U[3]));B.b.push(w[0],w[1]);B.w.push(w[2]);B.r.push(o.rf?o.rf(x,y,z):o.r||0,o.q||0);return B.p.length/3-1}
/* rings: [y, rx, rz, cx, cz] from bottom to top; o.pb / o.pt close the ends with a pole; o.keep(x,y,z) drops triangles (openings) */
function hbTube(B,rings,o){const S=o.seg,v0=B.p.length/3,i0=B.ix.length,ys=rings.map(r=>r[0]);let y0=Math.min(...ys),y1=Math.max(...ys);if(o.pb)y0=Math.min(y0,o.pb[1]);if(o.pt)y1=Math.max(y1,o.pt[1]);
 const vy=y=>(y-y0)/((y1-y0)||1),row=[];
 for(const[y,rx,rz,cx,cz]of rings){const a=[];for(let j=0;j<=S;j++){const f=-Math.PI+j/S*Math.PI*2;a.push(hbAdd(B,cx+rx*Math.sin(f),y,cz+rz*Math.cos(f),j/S,vy(y),o))}row.push(a)}
 const tri=(a,b,c)=>{if(o.keep){const p=B.p,cx=(p[a*3]+p[b*3]+p[c*3])/3,cy=(p[a*3+1]+p[b*3+1]+p[c*3+1])/3,cz=(p[a*3+2]+p[b*3+2]+p[c*3+2])/3;if(!o.keep(cx,cy,cz))return}B.ix.push(a,b,c)};
 for(let i=0;i+1<row.length;i++)for(let j=0;j<S;j++){const a=row[i][j],b=row[i][j+1],c=row[i+1][j+1],d=row[i+1][j];tri(a,b,c);tri(a,c,d)}
 if(o.pb){const P=hbAdd(B,o.pb[0],o.pb[1],o.pb[2],.5,0,o),r=row[0];for(let j=0;j<S;j++)tri(P,r[j+1],r[j])}
 if(o.pt){const P=hbAdd(B,o.pt[0],o.pt[1],o.pt[2],.5,1,o),r=row[row.length-1];for(let j=0;j<S;j++)tri(r[j],r[j+1],P)}
 hbNorm(B,v0,i0)}
/* an ellipsoid as a tube of latitude rings */
function hbEll(B,c,r,o){const n=o.lat||Math.max(4,o.seg>>1|0),R=[];for(let i=1;i<n;i++){const a=-Math.PI/2+Math.PI*i/n,k=Math.cos(a);R.push([c[1]+r[1]*Math.sin(a),r[0]*k,r[2]*k,c[0],c[2]])}
 hbTube(B,R,Object.assign({},o,{pb:[c[0],c[1]-r[1],c[2]],pt:[c[0],c[1]+r[1],c[2]]}))}
/* round both ends of a tube: rings at 35 and 70 degrees and a pole, h is the cap height */
function hbCaps(R,hb,ht){const f=R[0],l=R[R.length-1],o={},b=[],t=[];
 if(hb){for(const a of[1.22,.61]){const k=Math.cos(a);b.push([f[0]-hb*Math.sin(a),f[1]*k,f[2]*k,f[3],f[4]])}o.pb=[f[3],f[0]-hb,f[4]]}
 if(ht){for(const a of[.61,1.22]){const k=Math.cos(a);t.push([l[0]+ht*Math.sin(a),l[1]*k,l[2]*k,l[3],l[4]])}o.pt=[l[3],l[0]+ht,l[4]]}
 o.R=b.concat(R,t);return o}
/* smooth normals for one part: face normals summed per vertex, then vertices at the same spot (the seam and the poles) share them */
function hbNorm(B,v0,i0){const P=B.p,N=B.n,I=B.ix;for(let i=i0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,
  ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  for(const k of[a,b,c]){N[k]+=nx;N[k+1]+=ny;N[k+2]+=nz}}
 const m=new Map(),v1=P.length/3;for(let v=v0;v<v1;v++){const k=Math.round(P[v*3]*2e3)+','+Math.round(P[v*3+1]*2e3)+','+Math.round(P[v*3+2]*2e3);let g=m.get(k);if(!g)m.set(k,g=[]);g.push(v)}
 for(const g of m.values()){let x=0,y=0,z=0;for(const v of g){x+=N[v*3];y+=N[v*3+1];z+=N[v*3+2]}const l=Math.hypot(x,y,z)||1;for(const v of g){N[v*3]=x/l;N[v*3+1]=y/l;N[v*3+2]=z/l}}}

/* the body: one layout for zombies and townsfolk (townsfolk are the same shape at 86% and with their own bone numbers).
   Bones: 0 body (hips), 1 left hip, 2 left knee, 3 right hip, 4 right knee, 5 spine, 6 head, 7 jaw, 8 left shoulder, 9 left elbow, 10 right shoulder, 11 right elbow */
const HB_ATL=256,HBR={head:[0,0,128,64],torso:[128,0,128,96],up:[0,64,64,48],fore:[64,64,64,48],leg:[0,112,64,96],shoe:[64,112,32,32],skin:[96,112,32,32],hair:[64,144,64,32],hood:[128,96,128,64],dark:[64,176,16,16],metal:[80,176,16,16]};
const hbU=k=>{const r=HBR[k];return[r[0]/HB_ATL,r[1]/HB_ATL,r[2]/HB_ATL,r[3]/HB_ATL]};
/* the rest pose: where each bone sits, for a body of shoulder width tw */
function hbRig(tw){const sx=tw/2+.045;return[[0,0,0],[-.13,.92,0],[-.13,.47,0],[.13,.92,0],[.13,.47,0],[0,1,0],[0,1.68,.03],[0,1.72,-.11],[-sx,1.52,0],[-sx,1.2,0],[sx,1.52,0],[sx,1.2,0]]}
/* o: th (thin), tw (shoulder width), bulk, hood, hair, lo (low poly), npc (townsfolk parts and regions), fing (fingers) */
function hbBody(o){const B=hbNew(),th=o.th||1,hw=o.tw/2,lo=o.lo,S=lo?6:10,ST=lo?8:14,SH=lo?8:14,E=lo?5:8,bk=o.bulk?1:0,npc=o.npc,far=o.lo===2;
 const W=(a,b,y,lo2,hi2)=>[a,b,1-hbS(lo2,hi2,y)];
 /* legs and shoes */
 for(const s of[-1,1]){const x=s*.13,h=s<0?1:3,k=h+1,f=bk?1.15:th;
  const R=[[.1,.05,.055,x,0],[.2,.064,.07,x,-.006],[.32,.074,.084,x,-.012],[.42,.066,.074,x,-.004],[.48,.068,.074,x,.004],[.58,.084,.09,x,.006],[.72,.1,.104,x,.004],[.86,.112,.116,x,0],[.95,.11,.11,x*.92,0]].map(r=>[r[0],r[1]*f,r[2]*f,r[3],r[4]]);
  const c=hbCaps(R,.03,.04);
  hbTube(B,c.R,{seg:S,pb:c.pb,pt:c.pt,U:hbU('leg'),r:npc?12:0,wf:(X,y)=>y>.88?[0,h,.5+.5*hbS(.98,.88,y)]:W(h,k,y,.42,.52)});
  hbEll(B,[x,.065,.035],[.072*f+.012,.065,.14],{seg:E,lat:lo?4:6,U:hbU('shoe'),r:4,bone:k,xf:(X,y,z)=>[X,Math.max(.012,y),z]})}
 /* torso: hips and belly on the body bone, chest on the spine, a little of each shoulder on the shoulders */
 {const R=bk?[[.84,hw*.78,.15,0,.01],[.95,hw*.86,.2,0,.05],[1.07,hw*.9,.25,0,.1],[1.2,hw*.92,.26,0,.11],[1.34,hw*.96,.21,0,.07],[1.46,hw,.16,0,.02],[1.55,hw*.85,.12,0,0],[1.6,hw*.5,.09,0,0]]
   :[[.84,hw*.8,.13,0,0],[.95,hw*.82,.135,0,0],[1.05,hw*.74,.125,0,.005],[1.2,hw*.83,.14,0,.015],[1.34,hw*.93,.155,0,.02],[1.46,hw,.14,0,.01],[1.55,hw*.86,.11,0,0],[1.6,hw*.46,.08,0,0]];
  const c=hbCaps(R,.05,.03);
  hbTube(B,c.R,{seg:ST,pb:c.pb,pt:c.pt,U:hbU('torso'),rf:(x,y)=>npc?(y<.99?12:1):0,wf:(x,y)=>y>1.42&&Math.abs(x)>hw*.62?[5,x<0?8:10,.35*hbS(1.42,1.55,y)*hbS(hw*.62,hw,Math.abs(x))]:W(0,5,y,.98,1.1)})}
 /* neck, head, face */
 hbTube(B,[[1.5,.062,.062,0,0],[1.6,.056,.058,0,.01],[1.7,.055,.056,0,.02],[1.76,.05,.05,0,.03]],{seg:E,U:hbU('skin'),wf:(x,y)=>W(5,6,y,1.6,1.7)});
 {const R=[[1.725,.11,.125,0,.05],[1.77,.14,.16,0,.04],[1.82,.156,.178,0,.035],[1.87,.165,.188,0,.03],[1.93,.17,.19,0,.025],[1.99,.156,.176,0,.02],[2.03,.112,.13,0,.015]];
  hbTube(B,R,{seg:SH,pb:[0,1.69,.06],pt:[0,2.065,.015],U:hbU('head'),wf:(x,y,z)=>y<1.8&&z>-.02?[6,npc?6:7,hbS(1.8,1.765,y)*hbS(-.02,.06,z)]:[6,6,0]})}
 /* lo 2 (distant townsfolk on a computer, never closer than 24 m) has no face parts, ears or thumbs */
 if(!far){hbEll(B,[0,1.775,.14],[.068,.024,.062],{seg:E,lat:4,U:hbU('dark'),r:5,bone:6});
 hbEll(B,[0,1.842,.212],[.024,.036,.03],{seg:E,lat:4,U:hbU('skin'),bone:6});
 for(const s of[-1,1])hbEll(B,[s*.165,1.86,.02],[.02,.045,.034],{seg:E,lat:4,U:hbU('skin'),bone:6})}
 if(far);else if(npc){for(const s of[-1,1]){hbEll(B,[s*.062,1.885,.19],[.022,.02,.012],{seg:E,lat:4,r:5,bone:6});hbEll(B,[s*.064,1.925,.188],[.034,.008,.012],{seg:E,lat:3,r:13,bone:6})}
  hbEll(B,[0,1.78,.198],[.04,.01,.012],{seg:E,lat:3,r:9,bone:6})}
 else hbEll(B,[0,1.91,.186],[.125,.02,.03],{seg:E,lat:4,U:hbU('skin'),bone:6});
 /* arms: upper arm and forearm overlap at the elbow and share its weights, so the joint stays closed when it bends */
 for(const s of[-1,1]){const x=s*(hw+.045),sh=s<0?8:10,el=sh+1,f=bk?1.12:th,aw=(X,y)=>y>1.5?[5,sh,1-.3*hbS(1.5,1.6,y)]:W(sh,el,y,1.17,1.25);
  const U=[[1.18,.054,.058,x,0],[1.26,.058,.062,x,0],[1.38,.065,.07,x,0],[1.5,.07,.075,x,0],[1.57,.066,.07,x,0]].map(r=>[r[0],r[1]*f,r[2]*f,r[3],r[4]]),cu=hbCaps(U,0,.05);
  hbTube(B,cu.R,{seg:S,pt:cu.pt,U:hbU('up'),r:npc?8:0,wf:aw});
  /* the deltoid: half on the spine, half on the shoulder, so it bridges the chest and the arm in every pose */
  hbEll(B,[s*(hw+.012),1.49,0],[.078*f,.07,.082*f],{seg:E,lat:lo?4:5,U:hbU('up'),r:npc?8:0,wf:()=>[5,sh,.55]});
  const F=[[.86,.04,.042,x,.005],[.92,.043,.046,x,.004],[1.02,.05,.054,x,.002],[1.13,.055,.059,x,0],[1.21,.054,.058,x,0]].map(r=>[r[0],r[1]*f,r[2]*f,r[3],r[4]]);
  hbTube(B,F,{seg:S,U:hbU('fore'),r:npc?14:0,wf:aw});
  hbEll(B,[x,.795,.012],[.042*f+.004,.068,.03],{seg:E,lat:lo?4:5,U:hbU('skin'),bone:el});
  if(!far)hbEll(B,[x-s*.032,.825,.035],[.016,.034,.018],{seg:E,lat:3,U:hbU('skin'),bone:el});
  if(o.fing&&!lo)for(let i=0;i<3;i++)hbEll(B,[x+(i-1)*.024,.725,.018],[.012,.042,.014],{seg:5,lat:3,U:hbU('skin'),bone:el})}
 /* head gear */
 if(o.hood)hbEll(B,[0,1.9,0],[.205,.22,.215],{seg:SH,lat:lo?6:9,U:hbU('hood'),bone:6,keep:(x,y,z)=>y>1.73&&!(z>.04&&y<2.02&&Math.abs(x)<.17)});
 if(o.hair)hbEll(B,[0,1.9,.02],[.18,.178,.2],{seg:SH,lat:lo?6:9,U:hbU('hair'),r:3,q:npc?3:0,bone:6,keep:(x,y,z)=>y>1.97||(z<-.02&&y>1.8)||(Math.abs(x)>.13&&y>1.86&&z<.06)});
 if(bk){hbEll(B,[0,1.99,.02],[.2,.1,.215],{seg:SH,lat:lo?5:8,U:hbU('metal'),bone:6,keep:(x,y)=>y>1.965});hbEll(B,[0,1.3,-.2],[.13,.2,.09],{seg:E,lat:lo?4:6,U:hbU('metal'),bone:5})}
 /* townsfolk extras, hidden per person by the shader: dress, cap, hair on top, long hair, backpack */
 if(npc){hbTube(B,[[.5,.28,.24,0,0],[.7,.255,.21,0,0],[.86,.25,.18,0,0],[.95,.225,.16,0,0],[1.04,.205,.145,0,.005]],{seg:ST,r:1,q:1,bone:0});
  hbEll(B,[0,1.98,.015],[.185,.11,.205],{seg:SH,lat:lo?5:8,r:6,q:2,bone:6,keep:(x,y)=>y>1.955});hbEll(B,[0,1.965,.2],[.15,.012,.11],{seg:SH,lat:3,r:10,q:2,bone:6});
  hbEll(B,[0,1.92,.02],[.181,.15,.202],{seg:SH,lat:lo?5:8,r:3,q:6,bone:6,keep:(x,y)=>y>1.97});
  hbEll(B,[0,1.76,-.11],[.17,.22,.1],{seg:SH,lat:lo?5:7,r:3,q:4,bone:6,keep:(x,y,z)=>z<-.04});
  hbEll(B,[0,1.26,-.19],[.17,.22,.09],{seg:E,lat:lo?4:6,r:7,q:5,bone:5})}
 return B}
/* builder to buffer geometry. Zombies: skinIndex / skinWeight for THREE.SkinnedMesh. Townsfolk: aRB (region, part, bone a, bone b) and aW */
const HB_NPC=[0,1,2,3,4,0,9,9,5,6,7,8];
function hbGeo(B,npc,k=1){const g=new THREE.BufferGeometry(),n=B.p.length/3,P=new Float32Array(B.p);if(k!==1)for(let i=0;i<P.length;i++)P[i]*=k;
 g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));
 if(npc){const a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=B.r[i*2];a[i*4+1]=B.r[i*2+1];a[i*4+2]=HB_NPC[B.b[i*2]];a[i*4+3]=HB_NPC[B.b[i*2+1]]}g.setAttribute('aRB',new THREE.BufferAttribute(a,4));g.setAttribute('aW',new THREE.Float32BufferAttribute(B.w,1))}
 else{const si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=B.b[i*2];si[i*4+1]=B.b[i*2+1];sw[i*4]=1-B.w[i];sw[i*4+1]=B.w[i]}
  g.setAttribute('uv',new THREE.Float32BufferAttribute(B.uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4))}
 g.setIndex(n>65535?new THREE.Uint32BufferAttribute(B.ix,1):new THREE.Uint16BufferAttribute(B.ix,1));
 g.computeBoundingSphere();g.boundingSphere.radius*=1.35;g.boundingSphere.center.y+=.15;g.isSphereShared=true;return g}

/* ---- zombies ---- */
const ZB={geo:new Map(),eyeG:null,hornG:null,spikeG:null,gunG:null,sacG:null,dropG:null,
 /* the parts a bullet can hit, per bone: [bone, from, to, radius] in rest-pose coordinates; used to place wounds */
 caps:tw=>{const sx=tw/2+.045;return[[1,[-.13,.92,0],[-.13,.5,0],.11],[2,[-.13,.47,0],[-.13,.08,0],.08],[3,[.13,.92,0],[.13,.5,0],.11],[4,[.13,.47,0],[.13,.08,0],.08],
  [0,[0,.86,0],[0,1.02,0],tw*.4],[5,[0,1.05,.01],[0,1.52,.01],tw*.45],[6,[0,1.76,.04],[0,1.98,.03],.17],[8,[-sx,1.55,0],[-sx,1.22,0],.07],[9,[-sx,1.2,0],[-sx,.76,0],.055],
  [10,[sx,1.55,0],[sx,1.22,0],.07],[11,[sx,1.2,0],[sx,.76,0],.055]]}};
function zGeo(key,o){let g=ZB.geo.get(key);if(!g){g=hbGeo(hbBody(o),false);ZB.geo.set(key,g)}return g}
/* the texture of one zombie: skin, face, clothes and hair painted into one 256 px atlas (wounds are separate decals, see zWound) */
function zAtlas(sk,hair,eye,sh,pat,pa,hood,bulk,elite,band){const c=document.createElement('canvas');c.width=c.height=HB_ATL;const g=c.getContext('2d'),R=k=>HBR[k];
 const area=(k,fn)=>{const r=R(k);g.save();g.beginPath();g.rect(r[0],r[1],r[2],r[3]);g.clip();g.translate(r[0],r[1]);fn(r[2],r[3]);g.restore()};
 const mot=(w,h,base,n,s0=2,s1=6)=>{g.fillStyle=cs(base);g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=cs(base,rand(.74,1.12));const s=rand(s0,s1)|0;g.fillRect(rand(0,w)|0,rand(0,h)|0,s,s)}};
 const vein=(w,h)=>{g.fillStyle=cs(sk,.6);for(let k=0;k<4;k++){let x=rand(4,w-4),y=rand(0,h*.3);for(let i=0;i<26;i++){g.fillRect(x|0,y|0,1,2);x+=rand(-1.5,1.5);y+=2}}};
 const blot=(w,h,n)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(55,38,18,${rand(.22,.45)})`;g.beginPath();g.ellipse(rand(4,w-4),rand(6,h-4),rand(3,9),rand(3,9),rand(0,3),0,7);g.fill()}};
 const rip=(w,h,c,n)=>{for(let i=0;i<n;i++){const x=rand(4,w-16)|0,y=rand(10,h-12)|0,ww=rand(6,14)|0,hh=rand(5,10)|0;g.fillStyle=cs(c,.45);g.fillRect(x-1,y-1,ww+2,hh+2);g.fillStyle=cs(sk);g.fillRect(x,y,ww,hh);g.fillStyle=cs(sk,.65);g.fillRect(x,y+hh-2,ww,2)}};
 for(const k of['skin','up','fore'])area(k,(w,h)=>{mot(w,h,sk,w*h/14);vein(w,h);g.fillStyle='#5a3a44';g.fillRect(rand(4,w-10)|0,rand(4,h-8)|0,7,5)});
 /* head: the face sits in the middle (the front of the head), u = angle around it, v = height */
 area('head',(w,h)=>{mot(w,h,sk,420);const Y=y=>h*(1-(y-1.69)/(2.065-1.69)),X=a=>w*(.5+a/6.2832);
  if(hair!=null){g.fillStyle=cs(hair);g.fillRect(0,0,w,Y(1.97));for(let x=0;x<w;x+=3){g.fillStyle=cs(hair,rand(.7,1.2));g.fillRect(x,Y(1.97),3,rand(0,7)|0)}g.fillStyle=cs(hair);g.fillRect(0,0,X(-1.3),Y(1.82));g.fillRect(X(1.3),0,w,Y(1.82))}
  g.fillStyle=cs(sk,.52);g.fillRect(X(-.62),Y(1.915),X(-.08)-X(-.62),4);g.fillRect(X(.08),Y(1.915),X(.62)-X(.08),4);
  for(const s of[-1,1]){const cx=X(s*.34),cy=Y(1.88);g.fillStyle='#1a1414';g.beginPath();g.ellipse(cx,cy,7,5,0,0,7);g.fill();g.fillStyle=cs(sk,.6);g.fillRect(cx-7,cy+5,14,2)}
  g.fillStyle=cs(sk,.62);g.fillRect(X(-.08),Y(1.86),X(.08)-X(-.08),Y(1.82)-Y(1.86));
  g.fillStyle='#1a0f0f';g.beginPath();g.ellipse(X(0),Y(1.778),X(.34)-X(0),5,0,0,7);g.fill();g.fillStyle='#e6d9a8';for(let x=X(-.3);x<X(.3);x+=4)if(Math.random()<.8)g.fillRect(x|0,Y(1.785)|0,3,rand(3,6)|0);
  g.fillStyle=cs(sk,.7);g.fillRect(X(-.7),Y(1.8),8,6);g.fillStyle='#5a3040';g.fillRect(X(-.7)+2,Y(1.8)+2,4,3);
  for(let k=0;k<3;k++){let x=rand(0,w),y=rand(0,h*.3);g.fillStyle=cs(sk,.6);for(let i=0;i<20;i++){g.fillRect(x|0,y|0,1,2);x+=rand(-1.5,1.5);y+=2}}
  if(band){g.fillStyle=band;g.fillRect(0,Y(1.99),w,6);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,Y(1.99)+5,w,1)}});
 area('hair',(w,h)=>mot(w,h,hair==null?sk:hair,220,1,4));
 area('dark',(w,h)=>{g.fillStyle='#1a0c0c';g.fillRect(0,0,w,h)});area('metal',(w,h)=>mot(w,h,0x6a6e74,40,1,3));
 area('shoe',(w,h)=>mot(w,h,0x1d1a1c,40,1,3));
 /* torso: shirt (or the bloater's bib) above the waist, trousers below; front in the middle */
 area('torso',(w,h)=>{const Y=y=>h*(1-(y-.79)/(1.63-.79)),wa=Y(.99);
  if(bulk){mot(w,h,sk,500);vein(w,h);g.fillStyle=cs(pa);g.fillRect(w*.3,Y(1.3),w*.4,h-Y(1.3));g.fillRect(w*.32,0,w*.06,Y(1.3));g.fillRect(w*.62,0,w*.06,Y(1.3));g.fillStyle='#c0c4c8';g.fillRect(w*.33,Y(1.32),5,4);g.fillRect(w*.63,Y(1.32),5,4);blot(w,h,4)}
  else{mot(w,wa,sh,260);g.fillStyle=cs(sh,.86);for(let y=0;y<wa;y+=4)g.fillRect(0,y,w,1);
   if(pat===1){g.fillStyle=cs(sh,.62);for(let y=2;y<wa;y+=9)g.fillRect(0,y,w,3)}
   else if(pat===2){g.fillStyle='rgba(20,20,30,.28)';for(let x=4;x<w;x+=16)g.fillRect(x,0,5,wa);for(let y=4;y<wa;y+=16)g.fillRect(0,y,w,5)}
   else if(pat===3){g.fillStyle='#d8dcd8';g.fillRect(0,wa*.55,w,5);g.fillRect(0,wa*.75,w,5);g.fillRect(w*.38,0,5,wa*.55);g.fillRect(w*.6,0,5,wa*.55)}
   else if(pat===4&&!hood){g.fillStyle=pick(['#7a1a20','#1f2f5a','#2a2a2a']);g.beginPath();g.moveTo(w*.48,4);g.lineTo(w*.52,4);g.lineTo(w*.535,wa*.7);g.lineTo(w*.5,wa*.8);g.lineTo(w*.465,wa*.7);g.fill()}
   else if(pat===5){g.fillStyle=cs(sh,1.6);g.beginPath();g.arc(w*.5,wa*.45,9,0,7);g.fill();g.fillStyle=cs(sh,.55);g.fillRect(w*.5-5,wa*.45-2,10,4)}
   if(!hood){g.fillStyle=cs(sk);g.beginPath();g.moveTo(w*.42,0);g.lineTo(w*.58,0);g.lineTo(w*.5,14);g.fill();g.fillStyle='#d8d0c0';for(let y=20;y<wa-4;y+=11)g.fillRect(w*.5-2,y,4,3)}
   else{g.fillStyle=cs(sh,.7);g.fillRect(w*.36,wa*.6,w*.28,wa*.25)}
   blot(w,wa,5);rip(w,wa,sh,4);g.fillStyle=cs(sh,.55);for(let x=0;x<w;x+=4)g.fillRect(x,wa-4-((x*13)%5),3,6);
   g.fillStyle=cs(pa);g.fillRect(0,wa,w,h-wa);g.fillStyle='#2a2018';g.fillRect(0,wa,w,4)}
  if(elite){g.fillStyle='#9a1a1a';g.fillRect(0,Y(1.46),w,5)}});
 /* sleeves: shirt fabric, torn short on some */
 if(!bulk&&sh!=null){const torn=Math.random()<.4;area('up',(w,h)=>{const e=torn?h*.45:h;g.fillStyle=cs(sh);g.fillRect(0,0,w,e);g.fillStyle=cs(sh,.55);for(let x=0;x<w;x+=3)g.fillRect(x,e-2,2,rand(2,5)|0);blot(w,e,2)})}
 area('hood',(w,h)=>mot(w,h,sh==null?0x3a3a3a:sh,300,1,4));
 area('leg',(w,h)=>{mot(w,h,pa,360);g.fillStyle=cs(pa,.8);for(let x=0;x<w;x+=3)g.fillRect(x,0,1,h);blot(w,h,4);if(Math.random()<.6){const y=h*rand(.55,.7);g.fillStyle=cs(pa,.5);g.fillRect(w*.2,y,w*.5,14);g.fillStyle=cs(sk);g.fillRect(w*.22,y+2,w*.46,10)}});
 const t=new THREE.CanvasTexture(c);t.anisotropy=2;return t}
/* one zombie body: the bones (named like the old groups), the skinned mesh at two levels of detail, the eyes and the wound capsules */
function zBuild(z,t,o){const tw=o.tw,rig=hbRig(tw),bones=rig.map(()=>new THREE.Bone()),par=[-1,0,1,0,3,0,5,6,5,8,5,10];
 bones.forEach((b,i)=>{const p=rig[i],q=par[i]<0?[0,0,0]:rig[par[i]];b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(par[i]>=0)bones[par[i]].add(b)});
 const mat=new THREE.MeshLambertMaterial({map:o.atlas,skinning:true});PBK.set(mat,'skin');
 const key=[o.th,tw,o.bulk?1:0,o.hood?1:0,o.hair?1:0].join(),ms=[];
 for(const lo of TOUCH?[1]:[0,1]){const m=new THREE.SkinnedMesh(zGeo(key+'|'+lo,{th:o.th,tw,bulk:o.bulk,hood:o.hood,hair:o.hair,lo,fing:!TOUCH}),mat);m.castShadow=true;m.frustumCulled=true;ms.push(m)}
 /* the bind pose is read from the bones' world matrices: the new group is still at the origin, unscaled */
 const body=bones[0];z.g.add(body);for(const m of ms)z.g.add(m);z.g.updateMatrixWorld(true);const skel=new THREE.Skeleton(bones);for(const m of ms)m.bind(skel);if(ms.length>1)ms[1].visible=false;
 const N=(i,pi)=>bones[i];z.body=body;z.spine=bones[5];z.headP=bones[6];z.jawP=bones[7];z.L={hip:bones[1],knee:bones[2]};z.R={hip:bones[3],knee:bones[4]};z.aL={s:bones[8],e:bones[9]};z.aR={s:bones[10],e:bones[11]};
 z.skel=skel;z.sm=ms;z.bones=bones;z.caps=ZB.caps(tw);z.rig=rig;
 const head=new THREE.Object3D();head.position.set(0,.2,.02);z.headP.add(head);z.head=head;
 if(!ZB.eyeG){const a=new THREE.SphereGeometry(.023,8,6),g=new THREE.BufferGeometry(),P=a.attributes.position.array,n=P.length/3,p=new Float32Array(n*6),nm=new Float32Array(n*6);
  for(let i=0;i<n;i++)for(const s of[0,1]){const j=(i+s*n)*3;p[j]=P[i*3]+(s?.062:-.062);p[j+1]=P[i*3+1]*.8;p[j+2]=P[i*3+2]*.6;nm.set(a.attributes.normal.array.slice(i*3,i*3+3),j)}
  const ix=a.index.array,I=[];for(const s of[0,1])for(const v of ix)I.push(v+s*n);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nm,3));g.setIndex(I);g.isSphereShared=true;ZB.eyeG=g;a.dispose()}
 const eyes=new THREE.Mesh(ZB.eyeG,o.eyeM);eyes.position.set(0,.2,.172);z.headP.add(eyes);z.eyes=eyes;
 return mat}
/* shared shapes for the extras that stay separate meshes (boss horns, elite spikes, the gunner's gun, the spitter's sacs) */
const zShared=(k,mk)=>ZB[k]||(ZB[k]=Object.assign(mk(),{isSphereShared:true}));
/* level of detail and decapitation, every frame: the low-poly body past 22 m (desktop), and a shot-off head shrinks its bone away */
function zLod(z,eye){if(!z.sm)return;if(!z.headP.visible&&z.headP.scale.x>.01)z.headP.scale.setScalar(.001);if(z.sm.length<2)return;
 const far=Math.abs(eye.x-z.p.x)+Math.abs(eye.z-z.p.z)>(z.t.boss?40:22);if(far!==z.sm[1].visible){z.sm[1].visible=far;z.sm[0].visible=!far}}
/* death: the body goes limp while it falls. Knees fold, the arms trail, the head lolls, the jaw drops; blended from the last pose */
function zDeath(c,dt){const z=c.z;if(!z.sm)return;if(c.dp==null){c.dp=0;c.dv=[rand(.35,.9),rand(.35,.9),rand(-.4,.4),rand(-.4,.4),rand(-.5,.5),Math.random()<.5?-1:1]}
 if(c.dp>=1)return;c.dp=Math.min(1,c.dp+dt*1.4);const k=Math.min(1,dt*5),v=c.dv,L=(o,x,y,zz)=>{o.rotation.x+=(x-o.rotation.x)*k;if(y!=null)o.rotation.y+=(y-o.rotation.y)*k;if(zz!=null)o.rotation.z+=(zz-o.rotation.z)*k};
 L(z.L.hip,-.25-v[0]*.4,0,-.12);L(z.R.hip,-.2-v[1]*.4,0,.12);L(z.L.knee,v[0]);L(z.R.knee,v[1]);
 L(z.aL.s,-2.6+v[2],0,-.5);L(z.aR.s,-2.6+v[3],0,.5);L(z.aL.e,-.3);L(z.aR.e,-.45);L(z.spine,-.18,0,v[4]*.2);L(z.headP,-.35,v[4],v[5]*.35);L(z.jawP,.45);
 z.body.position.y+=(0-z.body.position.y)*k}
/* wounds land where the bullet meets the body: the ray is tested against the capsules of the posed bones */
const _zc=[new V3(),new V3(),new V3(),new V3(),new V3()];
function zCapHit(z,ray,far){let best=null,bt=far;const[A,Bv,d,w0]=_zc;
 for(const[bi,a,b,r]of z.caps){const bone=z.bones[bi],o=z.rig[bi];if(!bone.visible||(bi===6&&!z.headP.visible))continue;A.set(a[0]-o[0],a[1]-o[1],a[2]-o[2]).applyMatrix4(bone.matrixWorld);Bv.set(b[0]-o[0],b[1]-o[1],b[2]-o[2]).applyMatrix4(bone.matrixWorld);
  const R=r*(z.s||1)*1.05;d.subVectors(Bv,A);const dd=d.dot(d)||1e-6;
  for(let i=0;i<=12;i++){const tt=i/12;w0.copy(A).addScaledVector(d,tt);const t=ray.direction.dot(_zc[4].subVectors(w0,ray.origin));if(t<0||t>bt)continue;
   const px=ray.origin.x+ray.direction.x*t-w0.x,py=ray.origin.y+ray.direction.y*t-w0.y,pz=ray.origin.z+ray.direction.z*t-w0.z,q2=px*px+py*py+pz*pz;if(q2>R*R)continue;
   const tb=t-Math.sqrt(R*R-q2);if(tb<0||tb>bt)continue;bt=tb;const P=new V3().copy(ray.direction).multiplyScalar(tb).add(ray.origin),n=new V3().subVectors(P,w0).normalize();best={point:P,n,object:bone}}}
 return best}
/* test hooks: list the bodies, hold zombies in place (they keep animating), kill one, shoot one's head off */
window.__duskBody={zombies:()=>zombies.map(z=>({type:z.type,lod:z.sm?z.sm.findIndex(m=>m.visible):-1,verts:z.sm?z.sm.map(m=>m.geometry.attributes.position.count):[],bones:z.skel?z.skel.bones.length:0,parts:(()=>{let n=0;z.g.traverse(o=>{if(o.isMesh&&o!==z.hit&&o.visible)n++});return n})(),x:+z.p.x.toFixed(2),z:+z.p.z.toFixed(2)})),
 hold:b=>{for(const z of zombies){if(b){z.spd0=z.spd0||z.spd;z.spd=0;z.acd=z.cd=1e9}else if(z.spd0){z.spd=z.spd0;z.acd=0;z.cd=1}}return zombies.length},
 kill:i=>{const z=zombies[i|0];if(!z)return false;hurtZ(z,1e9,{x:0,z:1},false);return true},
 /* a bullet from the camera into zombie i at height h (metres above its feet) and x metres to its right: the wound decal and the bone it is stuck to */
 wound:(i,h,x)=>{const z=zombies[i|0];if(!z)return null;z.g.updateMatrixWorld(true);const o=camera.position.clone(),c=Math.cos(z.g.rotation.y),sn=Math.sin(z.g.rotation.y),dx=(x||0)*z.s,t=new V3(z.p.x+dx*c,z.p.y+(h||1.3)*z.s,z.p.z-dx*sn).sub(o);bray.set(o,t.normalize());bray.far=60;
  const n=(z.wd||[]).length;zWound(z,30);const w=z.wd||[];return{added:w.length-n,bone:w.length?z.bones.indexOf(w[w.length-1].parent):-1}},
 /* the pose of zombie i (or of corpse i with c), bone by bone: [x, y, z] rotation, and the height of the body bone */
 pose:(i,c)=>{const z=c?(corpses[i|0]||{}).z:zombies[i|0];if(!z||!z.bones)return null;return{r:z.bones.map(b=>[b.rotation.x,b.rotation.y,b.rotation.z].map(v=>+v.toFixed(3))),y:+z.body.position.y.toFixed(3),fl:+(z.rFl||0).toFixed(3),hs:+z.headP.scale.x.toFixed(3),mat:z.sm[0].material.type+(z.sm[0].material.skinning?'+skin':''),dp:c?corpses[i|0].dp:null}},
 /* a bullet hit from the player's side: damage dmg through the real path (wound, flinch, knockback, death) */
 hit:(i,dmg)=>{const z=zombies[i|0];if(!z)return null;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,l=Math.hypot(dx,dz)||1;return hurtZ(z,dmg,{x:dx/l,z:dz/l},false)},
 behead:i=>{const z=zombies[i|0];if(!z)return false;z.headP.visible=false;return true},
 npcs:()=>({n:npcs.length,vis:npcs.filter(n=>n.g.visible&&n.g.parent===npcG).length,ims:npcIM.map(im=>({name:im.name,count:im.count,verts:im.geometry.attributes.position.count}))}),
 /* move k townsfolk into a row d metres in front of the player, standing (st 'idle') or walking on the spot ('walk' with no target) */
 line:(k,d,st)=>{const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);let i=0;for(const n of npcs){if(n.stay||i>=k)continue;const o=(i-(k-1)/2)*.9;
  n.x=n.lx=P.pos.x+fx*d+rx*o;n.z=n.lz=P.pos.z+fz*d+rz*o;n.st=st||'idle';n.t=1e9;n.cool=1e9;n.yaw=Math.atan2(-fx,-fz);if(st==='wave'||st==='talk')n.t=1e9;i++}return i},
 geo:()=>[...ZB.geo].map(([k,g])=>[k,g.attributes.position.count,g.index.count/3]),corpses:()=>corpses.length};

/* ---- townsfolk: one instanced mesh for everyone (two on computers: full detail near, low-poly without face beyond 24 m), bent in the vertex shader ----
   Per person: the root transform (instanceMatrix), the pose (iP0: left leg, right leg, left arm, right arm swing; iP1: left and right arm
   raise, head turn), and colours and flags (iC0 skin + flags, iC1-iC3 shirt, trousers, hair with the backpack colour in their w, iC4 cap).
   Knees and elbows follow the swing. Flags: 1 dress, 2 cap, 4 hair, 8 long hair, 16 backpack, 32 bare upper arms, 64 bare forearms */
const NB={k:.86,tw:.5,th:.95,geo:[],
 piv(){const r=hbRig(this.tw).map(p=>p.map(v=>v*this.k));return{HX:-r[1][0],HY:r[1][1],KY:r[2][1],SX:-r[8][0],SY:r[8][1],EY:r[9][1],NY:r[6][1]-.04*this.k,NZ:r[6][2]}}};
function npcGeoLv(lo){return NB.geo[lo]||(NB.geo[lo]=hbGeo(hbBody({th:NB.th,tw:NB.tw,hair:true,npc:true,lo}),true,NB.k))}
const NPC_GL=(()=>{const P=NB.piv(),f=v=>v.toFixed(4);return`attribute vec4 aRB;attribute float aW;attribute vec4 iP0;attribute vec4 iP1;attribute vec4 iC0;
#ifndef NPC_DEPTH
attribute vec4 iC1;attribute vec4 iC2;attribute vec4 iC3;attribute vec4 iC4;varying vec3 vNc;
#endif
vec3 nRx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 nRy(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
vec3 nRz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
float nBit(float f,float k){return mod(floor(f/k+.01),2.);}
vec3 nB(float b,vec3 p,float t){
 if(b<.5)return p;
 if(b<4.5){float L=step(b,2.5),sx=mix(${f(P.HX)},${f(-P.HX)},L),lg=mix(iP0.y,iP0.x,L);vec3 H=vec3(sx,${f(P.HY)},0.)*t,K=vec3(sx,${f(P.KY)},0.)*t;
  if(abs(b-2.)<.5||abs(b-4.)<.5)p=K+nRx(p-K,clamp(lg*1.25,0.,1.3)+.05);return H+nRx(p-H,lg);}
 if(b<8.5){float L=step(b,6.5),sx=mix(${f(P.SX)},${f(-P.SX)},L),ax=mix(iP0.w,iP0.z,L),az=mix(iP1.y,iP1.x,L);vec3 S=vec3(sx,${f(P.SY)},0.)*t,E=vec3(sx,${f(P.EY)},0.)*t;
  if(abs(b-6.)<.5||abs(b-8.)<.5)p=E+nRx(p-E,-(.14+min(1.,max(0.,-ax)*.45)));return S+nRx(nRz(p-S,az),ax);}
 vec3 N=vec3(0.,${f(P.NY)},${f(P.NZ)})*t;return N+nRy(p-N,iP1.z);}
float nHide(){float q=aRB.y,f=iC0.w;if(q<.5)return 0.;if(q<1.5)return 1.-nBit(f,1.);if(q<2.5)return 1.-nBit(f,2.);if(q<3.5)return 1.-nBit(f,4.);
 if(q<4.5)return 1.-nBit(f,8.);if(q<5.5)return 1.-nBit(f,16.);return 1.-nBit(f,4.)*(1.-nBit(f,2.));}
vec3 nSkinP(vec3 p){return mix(nB(aRB.z,p,1.),nB(aRB.w,p,1.),aW)*(1.-nHide());}
vec3 nSkinN(vec3 n){return normalize(mix(nB(aRB.z,n,0.),nB(aRB.w,n,0.),aW));}
#ifndef NPC_DEPTH
vec3 nCol(){float r=aRB.x,f=iC0.w;vec3 sk=iC0.rgb;if(r<.5)return sk;if(r<1.5)return iC1.rgb;if(r<2.5)return iC2.rgb;if(r<3.5)return iC3.rgb;if(r<4.5)return vec3(.16,.13,.12);
 if(r<5.5)return vec3(.05,.04,.04);if(r<6.5)return iC4.rgb;if(r<7.5)return vec3(iC1.w,iC2.w,iC3.w);if(r<8.5)return mix(iC1.rgb,sk,nBit(f,32.));if(r<9.5)return sk*vec3(.78,.52,.5);
 if(r<10.5)return vec3(.13);if(r<12.5)return mix(iC2.rgb,sk,nBit(f,1.));if(r<13.5)return iC3.rgb*.7;return mix(iC1.rgb,sk,nBit(f,64.));}
#endif
`})();
function npcObc(s){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+NPC_GL).replace('#include <beginnormal_vertex>','vec3 objectNormal=nSkinN(normal);')
  .replace('#include <begin_vertex>','vec3 transformed=nSkinP(position);vNc=nCol();');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNc;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vNc;')}
function npcDepthMat(){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n#define NPC_DEPTH\n'+NPC_GL).replace('#include <begin_vertex>','vec3 transformed=nSkinP(position);')};m.customProgramCacheKey=()=>'npcDepth';return m}
/* one instanced mesh for n people from a level-of-detail geometry: it shares the vertex data, the per-person attributes are its own */
function npcIMake(lo,n,mat,dm){const b=npcGeoLv(lo),g=new THREE.BufferGeometry();for(const k of['position','normal','aRB','aW'])g.setAttribute(k,b.attributes[k]);g.setIndex(b.index);g.boundingSphere=b.boundingSphere;
 for(const k of['iP0','iP1','iC0','iC1','iC2','iC3','iC4'])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage));
 const im=new THREE.InstancedMesh(g,mat,n);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.castShadow=true;im.customDepthMaterial=dm;im.name='townsfolk '+(lo?'far':'near');im.count=0;return im}
