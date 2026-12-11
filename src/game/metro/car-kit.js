/* ---------- car kit shared by parked, traffic, player and police cars: shaped body with wheel arches, glass, rims and lights (forward = +z) ---------- */
let CKIT=null;
function ckMrg(parts,col){let n=0;const gs=parts.map(g=>g.index?g.toNonIndexed():g);for(const g of gs)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),cl=col?new Float32Array(n*3):null;let o=0;
 gs.forEach((g,i)=>{const P=g.attributes.position.array,N=g.attributes.normal.array;pos.set(P,o*3);nor.set(N,o*3);if(cl){const c=col[i]||col[0];for(let k=0;k<g.attributes.position.count;k++){cl[(o+k)*3]=c[0];cl[(o+k)*3+1]=c[1];cl[(o+k)*3+2]=c[2]}}o+=g.attributes.position.count});
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(pos,3));r.setAttribute('normal',new THREE.BufferAttribute(nor,3));if(cl)r.setAttribute('color',new THREE.BufferAttribute(cl,3));r.computeBoundingSphere();return r}
function carKit(){if(CKIT)return CKIT;const lo=TOUCH,AN=lo?6:10,TS=lo?10:18,
  bx=(w,h,d,x,y,z,rx=0,ry=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);return g.translate(x,y,z)},
  arch=(cz,y0,r)=>{const o=[];for(let i=0;i<=AN;i++){const t=Math.PI-i/AN*Math.PI;o.push([cz+r*Math.cos(t),y0+r*Math.sin(t)])}return o},
  ext=(pts,w,bt,bs)=>{const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(sh,{depth:w-2*bt,bevelEnabled:true,bevelThickness:bt,bevelSize:bs,bevelOffset:-bs,bevelSegments:lo?1:3,curveSegments:1,steps:1});g.translate(0,0,-(w-2*bt)/2);g.rotateY(-Math.PI/2);return g},
  hull=[[-2.12,.34]].concat(arch(-1.35,.34,.52),arch(1.35,.34,.52),[[2.1,.34],[2.16,.5],[2.14,.72],[1.98,.84],[1.25,.91],[-1.8,.93],[-2.08,.85],[-2.17,.62],[-2.15,.42]]),
  cab=[[1.05,.9],[.55,1.4],[.35,1.46],[-.8,1.46],[-1,1.42],[-1.5,.9]],roof=[[.58,1.38],[.42,1.495],[-.82,1.495],[-1,1.4]],
  body=[ext(hull,1.86,.12,.1),ext(roof,1.52,.06,.05),bx(.07,.72,.07,.75,1.15,.8,-.78),bx(.07,.72,.07,-.75,1.15,.8,-.78),bx(.07,.74,.07,.75,1.17,-1.25,.72),bx(.07,.74,.07,-.75,1.17,-1.25,.72),bx(.08,.5,.1,.76,1.16,-.2),bx(-.08,.5,.1,-.76,1.16,-.2),bx(.16,.1,.2,1.0,1.0,.85),bx(.16,.1,.2,-1.0,1.0,.85)],
  glass=[ext(cab,1.5,.08,.07)],trim=[bx(1.76,.2,.1,0,.43,2.15),bx(1.76,.2,.1,0,.43,-2.15),bx(.9,.16,.06,0,.64,2.18),bx(1.7,.08,3.9,0,.33,0),bx(.02,.46,.02,.935,.66,-.28),bx(.02,.46,.02,-.935,.66,-.28),bx(.02,.46,.02,.935,.66,.62),bx(.02,.46,.02,-.935,.66,.62)],
  head=[bx(.4,.13,.08,.62,.76,2.17),bx(.4,.13,.08,-.62,.76,2.17)],tail=[bx(.42,.13,.08,.62,.78,-2.17),bx(.42,.13,.08,-.62,.78,-2.17)],tire=[],rim=[];
 for(const sx of[-1,1])for(const sz of[-1.35,1.35]){const x=sx*.88;trim.push(bx(.5,.46,1.12,sx*.62,.5,sz));
  tire.push(new THREE.CylinderGeometry(.37,.37,.25,TS).rotateZ(Math.PI/2).translate(x,.36,sz));rim.push(new THREE.CylinderGeometry(.25,.25,.27,lo?8:12).rotateZ(Math.PI/2).translate(x,.36,sz),new THREE.CylinderGeometry(.09,.09,.29,8).rotateZ(Math.PI/2).translate(x+sx*.01,.36,sz))}
 const dk=[.06,.06,.07],si=[.78,.8,.84],gd=[.1,.1,.11],rimA=rim.filter((g,i)=>i%2===0),rimB=rim.filter((g,i)=>i%2===1);
 return CKIT={body:ckMrg(body),glass:ckMrg(glass),trim:ckMrg(trim),head:ckMrg(head),tail:ckMrg(tail),tire:ckMrg(tire),rim:ckMrg(rim),
  wheel:ckMrg([...tire,...rimA,...rimB,...trim],[...tire.map(()=>dk),...rimA.map(()=>si),...rimB.map(()=>gd),...trim.map(()=>gd)])}}
/* a ready-to-use car (forward = -z like the player's car) for the player and the police */
function carMesh(paint,o={}){envBuild();const K=carKit(),g=new THREE.Group(),inner=new THREE.Group();inner.rotation.y=Math.PI;g.add(inner);
 const mk=(geo,mat,sh)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=sh&&!TOUCH;inner.add(m);return m};
 const body=envReg(new THREE.MeshStandardMaterial({color:paint,roughness:o.rough==null?.3:o.rough,metalness:mm(o.metal==null?.55:o.metal)}),.85),
  glass=envReg(new THREE.MeshStandardMaterial({color:0x0c1218,roughness:.06,metalness:mm(.9)}),1.4),
  tire=new THREE.MeshLambertMaterial({color:0x111214}),rim=envReg(new THREE.MeshStandardMaterial({color:0xc4c9d0,roughness:.28,metalness:mm(1)}),.9),trim=new THREE.MeshStandardMaterial({color:0x17191d,roughness:.6,metalness:mm(.3)}),
  head=new THREE.MeshBasicMaterial({color:0xfff2c8}),tail=new THREE.MeshBasicMaterial({color:0xff2a22});
 mk(K.body,body,true);mk(K.glass,glass,false);mk(K.trim,trim,false);mk(K.tire,tire,false);mk(K.rim,rim,false);mk(K.head,head,false);mk(K.tail,tail,false);return{g,inner,body,glass}}
