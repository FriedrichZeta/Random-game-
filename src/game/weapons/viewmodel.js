/* ---------- viewmodel materials & geometry helpers ---------- */
const ENV=(()=>{try{const es=new THREE.Scene(),sg=new THREE.SphereGeometry(10,24,12),cl=[],p=sg.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i)/10,c=y>0?new THREE.Color(1.05,.72,.48).lerp(new THREE.Color(.42,.5,.78),Math.pow(y,.6)):new THREE.Color(1.05,.72,.48).lerp(new THREE.Color(.16,.11,.1),Math.min(1,-y*3));cl.push(c.r,c.g,c.b)}
 sg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));es.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 const pl=(c,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(...c),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
 pl([4,3.4,2.8],-4,6,3,5,3);pl([3.2,1.9,1.1],6,1.2,-3,3,5);pl([1.2,1.5,2.6],2,3,6,4,2);pl([2.2,1.4,.9],-6,.5,-4,4,1.5);
 const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(es,.02).texture;pm.dispose();return t}catch(e){return null}})();
const vm=(c,m,r,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:Math.min(1,m*1.05),roughness:Math.max(.06,r*.9+.04),envMap:ENV,envMapIntensity:ENV?.22+m*.95:0},o));
const _rbC={};
function rbox(w,h,d){const k=w.toFixed(4)+','+h.toFixed(4)+','+d.toFixed(4);if(_rbC[k])return _rbC[k];const m=Math.min(w,h,d);if(m<.012)return _rbC[k]=new THREE.BoxGeometry(w,h,d);
 const b=Math.min(m*.2,.009),hw=w/2-b,hh=h/2-b,cr=Math.min(hw,hh)*.35,s=new THREE.Shape();s.moveTo(-hw+cr,-hh);s.lineTo(hw-cr,-hh);s.quadraticCurveTo(hw,-hh,hw,-hh+cr);s.lineTo(hw,hh-cr);s.quadraticCurveTo(hw,hh,hw-cr,hh);s.lineTo(-hw+cr,hh);s.quadraticCurveTo(-hw,hh,-hw,hh-cr);s.lineTo(-hw,-hh+cr);s.quadraticCurveTo(-hw,-hh,-hw+cr,-hh);
 const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.0005,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:2});g.translate(0,0,-(d-2*b)/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,uv.getY(i)*6);return _rbC[k]=g}
const shp=pts=>{const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)pts[i].length>2?s.quadraticCurveTo(pts[i][2],pts[i][3],pts[i][0],pts[i][1]):s.lineTo(pts[i][0],pts[i][1]);return s};
/* profile in (forward,up) extruded across x: forward → -z */
function prof(pts,th,bv){const g=new THREE.ExtrudeGeometry(shp(pts),{depth:th,bevelEnabled:bv>0,bevelThickness:bv*1.15,bevelSize:bv,bevelSegments:1,curveSegments:5});g.translate(0,0,-th/2);g.rotateY(Math.PI/2);return g}
const GM={metal:vm(0x2b2e34,.85,.32),dark:vm(0x141518,.6,.5),poly:vm(0x25272c,.05,.75),steel:vm(0xa4aab2,.95,.2),brass:vm(0xd0a040,.95,.28),
 wood:vm(0xffffff,0,.55,{map:woodT}),glass:vm(0x1a3a60,1,.04,{emissive:0x061428}),white:vm(0xe9e9ee,.25,.3),olive:vm(0x4b5638,.2,.7),
 glove:vm(0x1e1f22,0,.85),sleeve:vm(0x3a4230,0,.95),cuff:vm(0x2e3324,0,.9),red:vm(0xb02a20,.3,.45),dot:new THREE.MeshBasicMaterial({color:0xff2a2a})};
function limb(p,a,b,r,m){const dir=new V3().subVectors(b,a),len=dir.length(),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.12,len,12),m);o.position.copy(a).addScaledVector(dir,.5);o.quaternion.setFromUnitVectors(new V3(0,1,0),dir.normalize());p.add(o);return o}
const SPH1=new THREE.SphereGeometry(1,12,9);
/* gloved hand wrapped around a grip: gc grip centre, A grip axis (pinky→index), Bk palm side, s=1 right / -1 left, r grip radius, F forearm direction */
function hand(p,gc,A,Bk,s,r,F,o={}){A=new V3(...A).normalize();Bk=new V3(...Bk);Bk.addScaledVector(A,-Bk.dot(A)).normalize();F=new V3(...F).normalize();gc=new V3(...gc);
 const X=new V3().crossVectors(A,Bk).multiplyScalar(s),gm=o.gm||GM.glove,rr=r+.0105,
  pt=(ph,rad,ax)=>new V3().copy(gc).addScaledVector(X,Math.sin(ph)*rad).addScaledVector(Bk,Math.cos(ph)*rad).addScaledVector(A,ax),
  J=(v,k,m=gm)=>{const e=new THREE.Mesh(SPH1,m);e.position.copy(v);e.scale.setScalar(k);p.add(e);return e},
  orient=(e,ph)=>{const N=new V3().addScaledVector(X,Math.sin(ph)).addScaledVector(Bk,Math.cos(ph)).normalize(),T=new V3().crossVectors(A,N);e.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T,A,N));return e};
 const fa=[.029,.0095,-.0095,-.0275],fl=[[.027,.021,.017],[.029,.022,.018],[.027,.021,.017],[.022,.017,.014]],fw=[.0098,.0103,.0098,.0088];
 for(let f=0;f<4;f++){let ph=1.42,prev=pt(ph,rr+.009,fa[f]);J(prev,fw[f]*1.22);
  for(let k=0;k<3;k++){ph+=fl[f][k]/rr;const w=fw[f]*(1-k*.07),nx=pt(ph,rr-.001*k,fa[f]);limb(p,prev,nx,w,gm);J(nx,w*1.04);prev=nx}}
 const pc=pt(.7,rr+.011,-.001),pm=orient(new THREE.Mesh(SPH1,gm),.7);pm.position.copy(pc);pm.scale.set(.037,.047,.02);p.add(pm);
 const pl=orient(new THREE.Mesh(rbox(.044,.05,.009),o.pm||GM.metal),.7);pl.position.copy(pt(.72,rr+.03,.002));p.add(pl);
 for(let f=0;f<4;f++){const kn=orient(new THREE.Mesh(rbox(.016,.014,.008),o.pm||GM.metal),1.3);kn.position.copy(pt(1.32,rr+.019,fa[f]));p.add(kn)}
 const t0=pt(.32,rr+.012,.026),t1=pt(-.3,rr+.006,.042),t2=pt(-.82,rr+.001,.04);J(t0,.015);limb(p,t0,t1,.0118,gm);J(t1,.0118);limb(p,t1,t2,.0105,gm);J(t2,.0108);
 const w0=pt(.55,rr+.008,-.014),fp=k=>new V3().copy(w0).addScaledVector(F,k);J(w0,.027);
 limb(p,fp(.15),w0,.026,gm);limb(p,fp(.2),fp(.13),.033,GM.cuff);J(fp(.2),.036,GM.cuff);limb(p,fp(.62),fp(.19),.041,GM.sleeve);
 if(o.strap){const sp=orient(new THREE.Mesh(rbox(.052,.012,.03),GM.metal),.4);sp.position.copy(fp(.165));p.add(sp)}}
/* merge static meshes that share a material (fewer draw calls) */
function bake(root){const by=new Map(),push=(m,g,a,n)=>{if(!by.has(m))by.set(m,[]);by.get(m).push([g,a,n])};
 for(const o of root.children.slice()){if(!o.isMesh||o.userData.keep||o.geometry.isInstancedBufferGeometry)continue;o.updateMatrix();
  let g=o.geometry.index?o.geometry.toNonIndexed():THREE.BufferGeometry.prototype.copy.call(new THREE.BufferGeometry(),o.geometry);
  if(o.matrix.determinant()<0)continue;g.applyMatrix4(o.matrix);
  if(Array.isArray(o.material)){for(const gr of o.geometry.groups)push(o.material[gr.materialIndex],g,gr.start,gr.count)}else push(o.material,g,0,g.attributes.position.count);root.remove(o)}
 for(const[m,arr]of by){let n=0;for(const e of arr)n+=e[2];const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let i=0;
  for(const[g,a,c]of arr){P.set(g.attributes.position.array.subarray(a*3,(a+c)*3),i*3);N.set(g.attributes.normal.array.subarray(a*3,(a+c)*3),i*3);if(g.attributes.uv)U.set(g.attributes.uv.array.subarray(a*2,(a+c)*2),i*2);i+=c}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.computeBoundingSphere();root.add(new THREE.Mesh(G,m))}}
const dragonT=tex(64,(g,sz)=>{g.fillStyle='#4a0a08';g.fillRect(0,0,sz,sz);for(let y=0;y<9;y++)for(let x=0;x<9;x++){const cx=x*8+(y%2?4:0),cy=y*8;g.fillStyle=`rgb(${150+rand(-30,30)|0},${28+rand(-10,18)|0},18)`;g.beginPath();g.arc(cx,cy,5.6,0,Math.PI);g.fill();g.strokeStyle='rgba(25,0,0,.75)';g.lineWidth=1.2;g.stroke();g.fillStyle='rgba(255,190,90,.25)';g.fillRect(cx-1,cy+1,2,2)}},2);
const stormT=tex(64,(g,sz)=>{g.fillStyle='#06122a';g.fillRect(0,0,sz,sz);for(let y=0;y<9;y++)for(let x=0;x<9;x++){const cx=x*8+(y%2?4:0),cy=y*8;g.fillStyle=`rgb(${22+rand(-8,10)|0},${70+rand(-15,25)|0},${150+rand(-25,40)|0})`;g.beginPath();g.arc(cx,cy,5.6,0,Math.PI);g.fill();g.strokeStyle='rgba(0,6,20,.8)';g.lineWidth=1.2;g.stroke();g.fillStyle='rgba(150,235,255,.35)';g.fillRect(cx-1,cy+1,2,2)}},2);
const BUILD={
 great(c){const{B,C,add,glowM}=c;c.pulse.push(glowM);
  const bl=vm(0xc4ccd8,.95,.2),ed=vm(0xf4f7fb,1,.07),dk=vm(0x262c36,.85,.4),gd=vm(0xd9a43a,1,.24),lt=vm(0x3a2216,0,.85),wr=vm(0x6a4424,.1,.7);
  const bg=prof([[0,-.072],[.07,-.072],[.1,-.1],[.92,-.088],[1.2,0],[.92,.088],[.1,.1],[.07,.072],[0,.072]],.014,.012);add(bg,[bl,ed],0,0,-.04);
  B(.046,.034,.78,dk,0,0,-.53);for(let i=0;i<6;i++)B(.048,.014,.05,glowM,0,0,-.22-i*.115);
  B(.044,.15,.07,gd,0,0,-.075);for(const s of[-1,1])add(new THREE.OctahedronGeometry(.018),gd,0,s*.06,-.11);
  add(prof([[-.03,-.05],[-.025,-.13],[.0,-.2],[.055,-.245],[.03,-.19],[.03,-.1],[.035,-.05],[.035,.05],[.03,.1],[.03,.19],[.055,.245],[.0,.2],[-.025,.13],[-.03,.05]],.05,.008),gd,0,0,-.01);
  add(new THREE.OctahedronGeometry(.03),glowM,.024,0,-.01).scale.set(.6,1,1);add(new THREE.OctahedronGeometry(.03),glowM,-.024,0,-.01).scale.set(.6,1,1);
  C(.021,.25,lt,0,0,.115);for(let i=0;i<9;i++)add(new THREE.TorusGeometry(.022,.0042,6,18),wr,0,0,.005+i*.026,i%2?.22:-.22);
  C(.025,.018,gd,0,0,.0);C(.026,.02,gd,0,0,.245);add(new THREE.SphereGeometry(.036,16,12),gd,0,0,.28).scale.set(1,1,.8);add(new THREE.SphereGeometry(.016,10,8),glowM,0,0,.306);
  add(new THREE.ConeGeometry(.014,.05,8),gd,0,0,.33,Math.PI/2);
  return{mz:-1.3,tr:[-.35,-1.22],hands:[{gc:[0,0,.035],A:[0,0,-1],Bk:[1,-.25,0],s:1,r:.021,F:[.36,-.5,.79]},{gc:[0,0,.125],A:[0,0,-1],Bk:[-1,-.25,0],s:-1,r:.021,F:[-.4,-.48,.78]}]}},
 twin(c){const{add,glowM,B,C}=c;c.pulse.push(glowM);
  const bl=vm(0x2a2436,.95,.18),ed=vm(0xd8d0ff,1,.06),dk=vm(0x15111c,.7,.35),wr=vm(0x3a1630,.1,.75),gm=vm(0x8a7aa8,1,.25);
  const blade=prof([[0,-.03],[.12,-.033],[.27,-.03],[.38,-.012],[.47,.04],[.4,.034],[.3,.036],[.19,.034],[.17,.022],[.15,.034],[.13,.022],[.11,.034],[0,.032]],.01,.008);
  const mk=s=>{const g=new THREE.Group(),bm=new THREE.Mesh(blade,[bl,ed]);bm.position.z=-.025;g.add(bm);
   const L=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o};
   L(rbox(.03,.028,.34),glowM,0,.002,-.2).scale.set(1.15,.14,1);
   L(prof([[-.015,-.035],[.006,-.062],[.022,-.052],[.012,-.025],[.014,0],[.012,.025],[.022,.052],[.006,.062],[-.015,.035]],.034,.006),dk,0,0,-.008);
   L(new THREE.OctahedronGeometry(.014),glowM,.02,0,-.01);L(new THREE.OctahedronGeometry(.014),glowM,-.02,0,-.01);
   const cg=new THREE.CylinderGeometry(.017,.016,.13,14);L(cg,wr,0,0,.07,Math.PI/2);for(let i=0;i<5;i++)L(new THREE.TorusGeometry(.0175,.0035,5,16),dk,0,0,.018+i*.026,i%2?.25:-.25);
   L(new THREE.TorusGeometry(.024,.0065,8,18),gm,0,0,.16,0,Math.PI/2);L(new THREE.SphereGeometry(.01,8,6),glowM,0,0,.16);
   if(c.wh)hand(g,[0,0,.07],[0,0,-1],[s,-.25,0],s,.017,[.36*s,-.5,.79]);bake(g);return g};
  const R=mk(1),Lh=mk(-1);R.position.x=.075;Lh.position.x=-.075;c.g.add(R,Lh);
  return{mz:-.5,tr:[-.12,-.48],dual:{R,L:Lh}}},
 void(c){const{B,C,add,glowM}=c;c.pulse.push(glowM);
  const bl=vm(0x120a1c,.85,.16),st=vm(0x3a3448,.95,.28),wr=vm(0x24162e,.05,.8);
  add(prof([[0,-.034],[.5,-.036],[.84,-.028],[1.0,0],[.86,.024],[.62,.034],[.36,.038],[.33,.022],[.3,.038],[.2,.038],[.17,.024],[.14,.038],[0,.036]],.009,.006),[bl,glowM],0,0,-.04);
  B(.022,.012,.7,glowM,0,-.004,-.42).scale.x=1;for(let i=0;i<5;i++)add(new THREE.OctahedronGeometry(.012),glowM,0,.012,-.2-i*.14);
  add(prof([[-.02,-.03],[-.045,-.11],[-.005,-.15],[.012,-.09],[.03,-.04],[.03,.04],[.012,.09],[-.005,.15],[-.045,.11],[-.02,.03]],.034,.007),st,0,0,-.02);
  add(new THREE.OctahedronGeometry(.026),glowM,0,0,-.02).scale.set(1.4,1,1);
  C(.018,.17,wr,0,0,.07);for(let i=0;i<6;i++)add(new THREE.TorusGeometry(.0185,.0036,6,16),st,0,0,.0+i*.028,i%2?.22:-.22);
  add(new THREE.OctahedronGeometry(.03),st,0,0,.175).scale.set(.8,.8,1.3);add(new THREE.SphereGeometry(.016,10,8),glowM,0,0,.2);
  return{mz:-1.02,tr:[-.3,-1.02],hands:[{gc:[0,0,.065],A:[0,0,-1],Bk:[1,-.25,0],s:1,r:.018,F:[.36,-.5,.79]}]}},
 storm(c){const{B,C,add,acc,glowM,tg}=c;c.pulse.push(glowM);
  const sc=vm(0xffffff,.5,.32,{map:stormT}),ob=vm(0x0b1120,.75,.28),gd=GM.brass,sv=vm(0xdbe8ff,.9,.18),hn=vm(0x141a28,.3,.6),cone=(r,h,m,x,y,z,rx,rz=0)=>add(new THREE.ConeGeometry(r,h,7),m,x,y,z,rx,0,rz);
  B(.076,.1,.3,sc,0,0,.03);B(.079,.012,.22,glowM,0,-.02,.05);B(.08,.03,.28,ob,0,.058,.03);
  for(let i=0;i<6;i++)cone(.009,.042,i%2?gd:sv,0,.092,-.06+i*.055,.55);
  for(const s of[-1,1]){B(.004,.07,.18,sc,s*.047,.035,.06,0,0,s*.4);B(.005,.008,.18,glowM,s*.055,.068,.06,0,0,s*.4);for(let k=0;k<3;k++)cone(.006,.045,sv,s*.066,.078,-.01+k*.065,1.25,-s*.7)}
  C(.02,.36,ob,0,.01,-.28);C(.031,.022,gd,0,.01,-.1);C(.031,.022,gd,0,.01,-.45);
  const sp=new THREE.Group();sp.position.set(0,.01,-.28);c.g.add(sp);
  for(let i=0;i<4;i++)add(new THREE.TorusGeometry(.042-i*.002,.007,6,20),i%2?sv:glowM,0,0,-.12+i*.08,0,0,0,sp);
  for(let k=0;k<3;k++){const a=k*2.094;add(new THREE.SphereGeometry(.009,6,5),glowM,Math.cos(a)*.05,Math.sin(a)*.05,.0,0,0,0,sp);add(rbox(.006,.006,.24),glowM,Math.cos(a)*.03,Math.sin(a)*.03,0,0,0,0,sp)}
  c.spin=sp;
  B(.084,.072,.11,sc,0,.012,-.51);B(.07,.028,.11,sc,0,.037,-.585);B(.062,.02,.095,sc,0,-.022,-.575,.3);
  for(let i=0;i<3;i++)for(const s of[-1,1]){cone(.006,.022,sv,s*.024,.016,-.55-i*.025,Math.PI);cone(.005,.018,sv,s*.022,-.008,-.545-i*.025,0)}
  for(const s of[-1,1]){cone(.014,.12,gd,s*.033,.085,-.47,1.0,-s*.3);cone(.009,.07,sv,s*.047,.06,-.48,1.25,-s*.65);add(new THREE.SphereGeometry(.012,8,6),glowM,s*.043,.036,-.525);
   B(.003,.05,.012,glowM,s*.052,.0,-.5,.5,0,s*.3);B(.003,.04,.012,glowM,s*.054,-.02,-.47,-.5,0,s*.3)}
  add(new THREE.SphereGeometry(.026,12,10),glowM,0,.008,-.615);
  {const mg=c.grp('mg');B(.042,.12,.06,ob,0,-.11,-.03,-.25,0,0,mg);B(.044,.014,.062,gd,0,-.16,-.017,-.25,0,0,mg)}tg(-.05,.07);B(.045,.12,.06,hn,0,-.1,.14,-.3);
  B(.05,.07,.13,sc,0,-.015,.24);B(.036,.045,.07,sc,0,-.03,.32);cone(.016,.07,gd,0,-.03,.38,1.45);
  for(const s of[-1,1])for(let i=0;i<3;i++)B(.004,.006,.034,glowM,s*.026,-.01+(i%2?.012:-.004),.2+i*.028,(i%2?.6:-.6));
  return{mz:-.64,grip:[0,-.09,.13],fore:[0,-.045,-.21]}},
 dragon(c){const{B,C,add,acc,glowM,tg}=c;c.pulse.push(glowM);
  const sc=vm(0xffffff,.45,.4,{map:dragonT}),ob=vm(0x1c0d0c,.7,.3),gd=GM.brass,bn=vm(0xefe4c6,.05,.55),hn=vm(0x2a1410,.3,.6),cone=(r,h,m,x,y,z,rx,rz=0)=>add(new THREE.ConeGeometry(r,h,7),m,x,y,z,rx,0,rz);
  B(.074,.1,.32,sc,0,0,.02);B(.077,.014,.2,glowM,0,-.018,.05);B(.078,.03,.3,ob,0,.058,.02);
  for(let i=0;i<7;i++)B(.06,.016,.045,gd,0,.077,-.1+i*.042,.35);
  for(let i=0;i<5;i++)cone(.011,.055,acc,0,.1,-.07+i*.06,.55);
  for(const s of[-1,1]){B(.004,.065,.17,sc,s*.046,.04,.06,0,0,s*.38);B(.005,.009,.18,gd,s*.054,.07,.06,0,0,s*.38);for(let k=0;k<3;k++)cone(.005,.03,gd,s*.062,.078,.0+k*.06,1.3,-s*.6)}
  C(.046,.2,sc,0,.005,-.22,.036);C(.049,.018,gd,0,.005,-.13);C(.041,.018,gd,0,.005,-.31);C(.016,.1,ob,0,.01,-.36);
  B(.08,.066,.1,sc,0,.012,-.43);B(.066,.026,.1,sc,0,.034,-.5);B(.058,.018,.085,sc,0,-.017,-.49,.22);
  for(let i=0;i<3;i++)for(const s of[-1,1]){cone(.006,.022,bn,s*.022,.014,-.475-i*.024,Math.PI);cone(.005,.018,bn,s*.02,-.004,-.47-i*.024,0)}
  for(const s of[-1,1]){cone(.013,.1,gd,s*.03,.075,-.39,1.05,-s*.25);cone(.008,.05,gd,s*.044,.05,-.4,1.3,-s*.6);add(new THREE.SphereGeometry(.011,8,6),glowM,s*.041,.03,-.445);add(new THREE.SphereGeometry(.006,6,5),glowM,s*.016,.045,-.551)}
  add(new THREE.SphereGeometry(.02,10,8),glowM,0,.01,-.52);
  {const mg=c.grp('mg');B(.042,.12,.06,ob,0,-.11,-.04,-.25,0,0,mg);B(.044,.014,.062,gd,0,-.16,-.027,-.25,0,0,mg);for(const s of[-1,0,1])add(new THREE.ConeGeometry(.007,.035,7),bn,s*.014,-.19,-.03,Math.PI-.35,0,0,mg)}
  B(.045,.12,.06,hn,0,-.1,.13,-.3);tg(-.05,.07);
  B(.05,.07,.12,sc,0,-.015,.23);B(.036,.045,.07,sc,0,-.03,.31);cone(.016,.07,gd,0,-.03,.37,1.45);for(let i=0;i<2;i++)cone(.008,.032,acc,0,.025,.2+i*.05,.6);
  return{mz:-.56,grip:[0,-.09,.13],fore:[0,-.045,-.22]}},
 pistol(c){const{B,C,tg}=c;
  B(.052,.05,.23,GM.metal,0,.03,-.045);for(let i=0;i<6;i++)B(.054,.036,.004,GM.dark,0,.03,.03+i*.01);
  B(.006,.022,.05,GM.steel,.026,.04,-.06);B(.046,.03,.2,GM.poly,0,-.005,-.05);B(.03,.012,.05,GM.dark,0,-.024,-.12);
  C(.011,.02,GM.steel,0,.035,-.165);B(.046,.13,.064,GM.poly,0,-.08,.045,-.22);for(let i=0;i<4;i++)B(.05,.006,.05,GM.dark,0,-.05-i*.022,.05-i*.005,-.22);
  tg(-.02,-.02);B(.01,.012,.012,GM.dark,0,.06,-.15);B(.036,.012,.01,GM.dark,0,.06,.06);B(.004,.004,.003,GM.dot,0,.062,-.157);
  {const mg=c.grp('mg');B(.032,.11,.044,GM.dark,0,-.085,.05,-.22,0,0,mg);B(.042,.012,.06,GM.dark,0,-.152,.066,-.22,0,0,mg)}
  return{mz:-.18,grip:[0,-.07,.05],fore:[-.025,-.12,.035]}},
 smg(c){const{B,C,rail,tg,acc,add}=c;
  B(.066,.075,.26,GM.poly,0,0,-.01);B(.068,.02,.25,GM.metal,0,.045,-.01);rail(.06,-.12,.1);B(.07,.045,.06,acc,0,-.005,-.12);
  C(.024,.13,GM.metal,0,.012,-.2);for(let i=0;i<4;i++)B(.052,.008,.016,GM.dark,0,.012,-.16-i*.025);C(.012,.06,GM.steel,0,.012,-.29);
  {const mg=c.grp('mg');B(.038,.2,.052,GM.dark,0,-.13,-.07,.1,0,0,mg);B(.041,.022,.055,acc,0,-.23,-.08,.1,0,0,mg)}B(.044,.12,.058,GM.poly,0,-.085,.07,-.22);tg(-.03,.035);
  C(.005,.22,GM.steel,.028,0,.2);C(.005,.22,GM.steel,-.028,0,.2);B(.07,.07,.014,GM.poly,0,-.005,.31);
  B(.032,.035,.05,GM.dark,0,.085,0);B(.026,.026,.003,GM.glass,0,.087,-.026);B(.004,.004,.002,GM.dot,0,.087,-.028);
  return{mz:-.32,grip:[0,-.075,.075],fore:[0,-.06,-.19]}},
 ar(c){const{B,C,rail,tg,acc}=c;
  B(.066,.07,.3,GM.metal,0,.015,0);B(.056,.06,.18,GM.poly,0,-.04,.04);B(.072,.072,.26,GM.poly,0,.012,-.28);
  for(const s of[-1,1])for(let i=0;i<3;i++)B(.004,.016,.04,GM.dark,s*.037,.012,-.21-i*.065);B(.074,.014,.22,acc,0,-.018,-.28);rail(.052,-.41,.14);
  C(.011,.12,GM.steel,0,.012,-.47);C(.018,.06,GM.dark,0,.012,-.555);for(let i=0;i<3;i++)B(.04,.005,.01,GM.metal,0,.012,-.54-i*.014);
  B(.01,.04,.012,GM.dark,0,.07,-.38);B(.04,.02,.07,GM.dark,0,.07,0);B(.05,.05,.01,GM.dark,0,.105,-.03);B(.05,.01,.06,GM.dark,0,.13,-.005);
  B(.04,.035,.003,GM.glass,0,.1,-.024);B(.005,.005,.002,GM.dot,0,.1,-.027);
  {const mg=c.grp('mg');B(.038,.075,.068,GM.dark,0,-.085,-.06,0,0,0,mg);B(.038,.07,.066,GM.dark,0,-.145,-.072,.22,0,0,mg);B(.038,.06,.064,GM.dark,0,-.2,-.095,.4,0,0,mg)}
  B(.044,.12,.058,GM.poly,0,-.1,.1,-.3);tg(-.06,.06);C(.02,.12,GM.metal,0,.005,.2);B(.048,.08,.14,GM.poly,0,-.012,.29);B(.052,.1,.02,GM.dark,0,-.02,.365);
  B(.05,.02,.1,acc,0,.034,.29);B(.028,.012,.02,GM.dark,0,.052,.15);B(.008,.018,.03,GM.steel,.036,.02,-.02);
  return{mz:-.59,grip:[0,-.09,.11],fore:[0,-.04,-.29]}},
 shotgun(c){const{B,C,V,add,tg,acc}=c;
  B(.068,.088,.24,GM.metal,0,0,0);B(.02,.006,.08,acc,0,.047,-.04);C(.019,.5,GM.steel,0,.03,-.37);C(.017,.4,GM.metal,0,-.015,-.33);
  B(.008,.006,.48,GM.dark,0,.052,-.37);add(new THREE.SphereGeometry(.006,8,6),GM.brass,0,.058,-.6);
  {const pm=c.grp('pump');B(.074,.06,.17,GM.wood,0,-.015,-.31,0,0,0,pm);for(let i=0;i<5;i++)B(.077,.006,.008,GM.dark,0,-.015,-.37+i*.028,0,0,0,pm);B(.076,.064,.012,acc,0,-.015,-.4,0,0,0,pm);B(.076,.064,.012,acc,0,-.015,-.22,0,0,0,pm)}
  B(.05,.1,.07,GM.wood,0,-.07,.12,-.5);B(.06,.1,.2,GM.wood,0,-.045,.24,-.12);B(.064,.12,.022,GM.dark,0,-.055,.345,-.12);tg(-.045,.07);
  B(.006,.05,.11,GM.dark,.037,0,-.01);for(let i=0;i<4;i++){V(.009,.04,GM.red,.046,.008,-.05+i*.026);V(.0095,.012,GM.brass,.046,-.02,-.05+i*.026)}
  return{mz:-.62,grip:[0,-.075,.115],fore:[0,-.06,-.31]}},
 sniper(c){const{B,C,V,add,tg,acc}=c;
  C(.026,.26,GM.metal,0,.012,0);{const bt=c.grp('bolt');B(.058,.012,.012,GM.steel,.035,.02,.07,0,0,0,bt);add(new THREE.SphereGeometry(.013,10,8),GM.steel,.068,.02,.07,0,0,0,bt)}
  B(.056,.06,.3,GM.poly,0,-.03,0);B(.056,.055,.3,GM.poly,0,-.025,-.3);for(let i=0;i<4;i++)B(.058,.01,.03,GM.dark,0,-.025,-.2-i*.06);
  B(.052,.11,.2,GM.poly,0,-.045,.25);B(.048,.026,.12,GM.poly,0,.022,.25);B(.05,.006,.12,acc,0,.0,.25);B(.056,.13,.02,GM.dark,0,-.045,.36);
  C(.013,.5,GM.steel,0,.012,-.52,.017);B(.042,.036,.08,GM.dark,0,.012,-.8);for(let i=0;i<3;i++)B(.046,.01,.012,GM.metal,0,.012,-.775-i*.02);
  C(.02,.32,GM.dark,0,.1,-.02);C(.02,.08,GM.dark,0,.1,-.22,.031);C(.031,.02,GM.dark,0,.1,-.27);C(.027,.004,GM.glass,0,.1,-.281);C(.024,.06,GM.dark,0,.1,.17,.02);
  V(.013,.025,acc,0,.13,-.02);add(new THREE.CylinderGeometry(.013,.013,.025,12),acc,.032,.1,-.02,0,0,Math.PI/2);
  B(.046,.036,.022,GM.metal,0,.066,-.11);B(.046,.036,.022,GM.metal,0,.066,.07);C(.005,.18,GM.dark,.018,-.06,-.36);C(.005,.18,GM.dark,-.018,-.06,-.36);
  B(.044,.06,.08,GM.dark,0,-.075,-.05,0,0,0,c.grp('mg'));B(.044,.11,.056,GM.poly,0,-.1,.12,-.35);tg(-.05,.07);
  return{mz:-.84,grip:[0,-.09,.13],fore:[0,-.065,-.3]}},
 minigun(c){const{B,C,acc,glowM}=c;c.pulse.push(glowM);
  C(.065,.28,GM.metal,0,0,.05);B(.12,.12,.1,GM.dark,0,0,.24);B(.124,.008,.07,glowM,0,.03,.24);B(.124,.008,.07,glowM,0,-.03,.24);
  const sp=new THREE.Group();sp.position.z=-.09;c.g.add(sp);c.spin=sp;
  for(let i=0;i<6;i++){const a=i*Math.PI/3;C(.011,.55,GM.steel,Math.cos(a)*.042,Math.sin(a)*.042,-.28,undefined,10,sp)}
  C(.012,.55,GM.dark,0,0,-.28,undefined,8,sp);C(.062,.02,GM.dark,0,0,-.16,undefined,18,sp);C(.062,.02,GM.dark,0,0,-.5,undefined,18,sp);C(.068,.025,acc,0,0,-.02);
  B(.02,.06,.02,GM.dark,0,.09,-.04);B(.02,.02,.24,GM.dark,0,.12,.05);B(.02,.06,.02,GM.dark,0,.09,.15);B(.035,.11,.045,GM.poly,0,-.11,.13);
  {const mg=c.grp('mg');B(.14,.14,.17,acc,0,-.13,0,0,0,0,mg);B(.145,.015,.175,GM.dark,0,-.09,0,0,0,0,mg);B(.145,.015,.175,GM.dark,0,-.17,0,0,0,0,mg)}
  for(let i=0;i<7;i++)B(.03,.012,.02,GM.brass,.078,-.075+i*.013,-.02+i*.006,0,0,.3);
  return{mz:-.66,grip:[0,-.1,.13],fore:null}},
 plasma(c){const{B,C,add,acc,glowM,tg}=c;c.pulse.push(glowM);
  B(.078,.095,.34,GM.white,0,0,0);B(.06,.02,.3,GM.dark,0,.055,0);B(.006,.018,.22,acc,0,.072,-.02);
  C(.05,.17,vm(0x60e0ff,.2,.05,{transparent:true,opacity:.35}),0,0,-.11);C(.018,.16,glowM,0,0,-.11);for(let i=0;i<3;i++)C(.054,.012,acc,0,0,-.04-i*.07);
  C(.02,.18,GM.steel,0,0,-.28);for(let i=0;i<3;i++){const a=i*2.094+Math.PI/2;B(.012,.012,.09,GM.white,Math.cos(a)*.03,Math.sin(a)*.03,-.35)}
  add(new THREE.SphereGeometry(.016,12,10),glowM,0,0,-.37);B(.082,.006,.26,glowM,0,-.025,.01);
  B(.044,.115,.058,GM.dark,0,-.095,.1,-.3);tg(-.05,.06);{const mg=c.grp('mg');B(.07,.08,.1,GM.dark,0,-.005,.22,0,0,0,mg);B(.072,.012,.08,glowM,0,.005,.22,0,0,0,mg)}
  return{mz:-.39,grip:[0,-.085,.105],fore:[0,-.05,-.27]}},
 revolver(c){const{B,C,add,tg,acc,glowM}=c;c.pulse.push(glowM);
  const cyl=new THREE.Group();cyl.position.set(0,0,-.02);c.g.add(cyl);c.cyl=cyl;
  C(.034,.07,GM.steel,0,0,0,undefined,18,cyl);for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/2,x=Math.cos(a)*.021,y=Math.sin(a)*.021;C(.0085,.072,GM.dark,x,y,0,undefined,8,cyl);C(.009,.004,GM.brass,x,y,.036,undefined,8,cyl);
   const fa=a+Math.PI/6;B(.006,.006,.05,GM.dark,Math.cos(fa)*.033,Math.sin(fa)*.033,0,0,0,fa,cyl)}
  C(.014,.25,GM.steel,0,.021,-.18);C(.016,.012,GM.dark,0,.021,-.3);B(.012,.012,.25,GM.dark,0,.04,-.18);B(.004,.018,.012,GM.dark,0,.052,-.29);
  B(.024,.022,.2,GM.metal,0,-.003,-.16);for(let i=0;i<4;i++)B(.026,.003,.016,glowM,0,-.003,-.1-i*.04);
  B(.03,.012,.1,GM.metal,0,.039,-.01);B(.042,.075,.045,GM.metal,0,-.004,.065);B(.042,.03,.03,GM.metal,0,-.03,-.065);
  B(.01,.018,.016,GM.dark,0,.046,.084,-.6);B(.006,.004,.05,glowM,.022,.012,.06);B(.006,.004,.05,glowM,-.022,.012,.06);tg(-.03,.05);
  B(.036,.125,.052,GM.wood,0,-.088,.098,-.35);B(.038,.012,.054,GM.metal,0,-.15,.12,-.35);B(.039,.01,.054,acc,0,-.055,.087,-.35);
  return{mz:-.31,grip:[0,-.085,.1],fore:null}},
 rocket(c){const{B,C,add,acc,glowM}=c;
  C(.062,.78,GM.olive,0,.02,-.08);C(.062,.06,GM.dark,0,.02,-.5,.075);C(.075,.06,GM.dark,0,.02,.33,.062);
  {const rk=c.grp('rk');add(new THREE.ConeGeometry(.05,.13,16),GM.red,0,.02,-.585,-Math.PI/2,0,0,rk);C(.05,.03,GM.olive,0,.02,-.51,undefined,16,rk)}
  C(.065,.03,acc,0,.02,-.38);C(.065,.03,acc,0,.02,.2);B(.03,.06,.06,GM.dark,-.08,.07,-.12);B(.026,.045,.003,GM.glass,-.08,.075,-.151);B(.01,.03,.04,GM.dark,-.065,.04,-.12);
  add(new THREE.SphereGeometry(.008,8,6),glowM,-.08,.104,-.12);
  B(.04,.11,.05,GM.poly,0,-.1,.08,-.2);B(.04,.045,.1,GM.dark,0,-.05,.06);B(.035,.1,.04,GM.poly,0,-.1,-.18);B(.06,.05,.18,GM.poly,0,-.06,.22);
  return{mz:-.6,grip:[0,-.11,.085],fore:[0,-.13,-.18]}}
};
function buildGun(id,withHands=true){const d=W[id],g=new THREE.Group(),acc=vm(new THREE.Color(RAR[d.r].c).getHex(),.55,.35),glowM=new THREE.MeshBasicMaterial({color:d.glow||0xffffff});
 const add=(geo,m,x,y,z,rx=0,ry=0,rz=0,p=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o};
 const B=(w,h,dd,m,x,y,z,rx,ry,rz,p)=>add(rbox(w,h,dd),m,x,y,z,rx,ry,rz,p);
 const C=(r,l,m,x,y,z,r2,seg=16,p)=>add(new THREE.CylinderGeometry(r,r2??r,l,seg),m,x,y,z,Math.PI/2,0,0,p);
 const V=(r,l,m,x,y,z)=>add(new THREE.CylinderGeometry(r,r,l,12),m,x,y,z);
 const rail=(y,z0,z1)=>{B(.03,.008,z1-z0,GM.dark,0,y,(z0+z1)/2);for(let z=z0+.01;z<z1;z+=.02)B(.034,.008,.01,GM.dark,0,y+.008,z)};
 const tg=(y,z)=>{B(.01,.006,.06,GM.dark,0,y-.03,z-.01);B(.01,.035,.006,GM.dark,0,y-.012,z-.04);B(.006,.025,.008,GM.steel,0,y-.012,z,.35)};
 const c={g,add,B,C,V,rail,tg,acc,glowM,spin:null,cyl:null,pulse:[],wh:withHands};c.grp=k=>{const m=new THREE.Group();g.add(m);c[k]=m;return m};const sp=BUILD[id](c);
 /* reload parts: each moving part gets its own pivot and merged mesh */
 const piv=(o,pv)=>{if(!o)return null;o.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(o);pv=pv||new V3((bb.min.x+bb.max.x)/2,bb.max.y,(bb.min.z+bb.max.z)/2);for(const ch of o.children)ch.position.sub(pv);o.position.copy(pv);bake(o);return bb};
 const mbb=piv(c.mg),rlc=!d.melee&&RLC[id];piv(c.bolt,new V3(0,.012,.07));if(c.pump)bake(c.pump);if(c.rk)bake(c.rk);if(withHands)attBuild(c,sp,id);
 let lh=null,gcL=null,lhHide=false,shell=null;
 if(withHands){if(sp.hands)for(const h of sp.hands)hand(g,h.gc,h.A,h.Bk,h.s,h.r,h.F,{strap:1});
  else if(!sp.dual){const[x,y,z]=sp.grip;hand(g,[x,y,z],[0,1,-.28],[0,0,1],1,.026,[.3,-.55,.78],{strap:1});
   if(sp.fore&&id!=='pistol'){const[a,b,f]=sp.fore;gcL=new V3(a,b+.036,f)}else if(rlc&&mbb){gcL=new V3((mbb.min.x+mbb.max.x)/2,mbb.min.y+.02,(mbb.min.z+mbb.max.z)/2);lhHide=true}
   if(gcL){lh=new THREE.Group();g.add(lh);hand(lh,gcL.toArray(),[0,0,-1],[0,-1,0],-1,.03,[-.45,-.5,.74]);bake(lh);lh.visible=!lhHide;
    if(id==='shotgun'){shell=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.058,10),GM.red);sh.rotation.x=Math.PI/2;shell.add(sh);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.0118,.0118,.014,10),GM.brass);cap.rotation.x=Math.PI/2;cap.position.z=.026;shell.add(cap);shell.position.copy(gcL);shell.visible=false;lh.add(shell)}}}}
 bake(g);if(d.melee){g.rotation.order='YXZ';if(sp.dual){sp.dual.R.rotation.order=sp.dual.L.rotation.order='YXZ'}}
 const muzzle=new THREE.Object3D();muzzle.position.set(0,.02,sp.mz-(sp.silX||0));g.add(muzzle);
 const flash=new THREE.Mesh(new THREE.PlaneGeometry(.36,.36),new THREE.MeshBasicMaterial({map:flashT,color:id==='plasma'?0x80f8ff:id==='dragon'?0xff9a40:id==='storm'?0x9fe8ff:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));flash.position.copy(muzzle.position);flash.visible=false;g.add(flash);
 const o={g,muzzle,flash,spin:c.spin,cyl:c.cyl,cylT:0,tr:sp.tr,R:sp.dual&&sp.dual.R,L:sp.dual&&sp.dual.L,pulse:c.pulse.map(m=>({m,c:m.color.clone()})),
  mg:c.mg,mgP:c.mg&&c.mg.position.clone(),bolt:c.bolt,boltP:c.bolt&&c.bolt.position.clone(),pump:c.pump,rk:c.rk,cylO:c.cyl&&c.cyl.position.clone(),lh,lhHide,shell};
 o.rl=rlc&&withHands?mkRL(rlc,mbb,gcL,lhHide):null;return o}
