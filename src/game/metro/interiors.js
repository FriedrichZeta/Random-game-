/* ---------- Metro City interiors: main buildings have a door, a hollow furnished ground floor and an occupant ---------- */
let INT=[],BLD=[],curBld=null,INM=null,nearHome=null;const HOME={x:null,z:null,spots:[]},HOMEB=[-16,16],CASB=[16,-16],ARCB=[-16,-16],ARMB=[-48,16],ARMS={x:null,z:null,dx:0,dz:0},RNG={t:[],n:0},JOBK={x:null,z:null},ARC={x:null,z:null,dx:0,dz:0,spots:[],fr:null},CASL=[.15,5.15,10.15],CAS={x:null,z:null,spots:[],fl:-1,rw:null,ww:null,rv:.3,w3:null},homeZone=(x,z)=>mapId==='metro'&&((Math.abs(x-HOMEB[0])<9.6&&Math.abs(z-HOMEB[1])<9.6)||(Math.abs(x-CASB[0])<10.6&&Math.abs(z-CASB[1])<10.6)||(Math.abs(x-ARCB[0])<10.6&&Math.abs(z-ARCB[1])<10.6)||(Math.abs(x-ARMB[0])<10.6&&Math.abs(z-ARMB[1])<10.6));
const REDS=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]),ROUL_ORD=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],WSEG=BALANCE.metro.casino.wheel,WCOL={0:'#20161e',.5:'#e86a20',1:'#e8b020',2:'#2a8ad0',10:'#d01a3a'};
const IN_T=.5,IN_DW=1.3,IN_DH=2.8,IN_SH=[.82,.7,1,.72,.92,.6],SIDES=[[1,0],[-1,0],[0,1],[0,-1]],inSignM={},inSignG=new THREE.PlaneGeometry(2.4,.6);
const hc3=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],INN=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const IN_FV=[(a,b,c,d,e,f)=>[[b,c,f],[b,c,e],[b,d,e],[b,d,f]],(a,b,c,d,e,f)=>[[a,c,e],[a,c,f],[a,d,f],[a,d,e]],(a,b,c,d,e,f)=>[[a,d,f],[b,d,f],[b,d,e],[a,d,e]],(a,b,c,d,e,f)=>[[a,c,e],[b,c,e],[b,c,f],[a,c,f]],(a,b,c,d,e,f)=>[[a,c,f],[b,c,f],[b,d,f],[a,d,f]],(a,b,c,d,e,f)=>[[b,c,e],[a,c,e],[a,d,e],[b,d,e]]];
const inAcc=()=>({p:[],c:[],n:[],u:[],i:[]});
function inQuadI(A,f,x0,x1,y0,y1,z0,z1,rgb){const v=IN_FV[f](x0,x1,y0,y1,z0,z1),b=A.p.length/3,s=IN_SH[f];for(const q of v){A.p.push(q[0],q[1],q[2]);A.c.push(rgb[0]*s,rgb[1]*s,rgb[2]*s)}A.i.push(b,b+1,b+2,b,b+2,b+3)}
function inQuadF(A,f,x0,x1,y0,y1,z0,z1,B,u){const v=IN_FV[f](x0,x1,y0,y1,z0,z1),b=A.p.length/3,n=INN[f];for(const q of v){A.p.push(q[0],q[1],q[2]);A.n.push(n[0],n[1],n[2]);let U,V=q[1]/u;if(f===4)U=(q[0]-B.x0)/u;else if(f===5)U=(B.x1-q[0])/u;else if(f===0)U=(B.z1-q[2])/u;else if(f===1)U=(q[2]-B.z0)/u;else{U=(q[0]-B.x0)/u;V=(q[2]-B.z0)/u}A.u.push(U,V)}A.i.push(b,b+1,b+2,b,b+2,b+3)}
function inGeo(A,col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));else{g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2))}g.setIndex(A.i);return g}
/* facade geometry grouped by face so it works with the per-face material arrays the buildings use */
function inGeoG(L){const g=new THREE.BufferGeometry(),p=[],n=[],uv=[],ix=[];let off=0,st=0;for(let f=0;f<6;f++){const A=L[f];if(!A.i.length)continue;for(const v of A.p)p.push(v);for(const v of A.n)n.push(v);for(const v of A.u)uv.push(v);for(const k of A.i)ix.push(k+off);g.addGroup(st,A.i.length,f);st+=A.i.length;off+=A.p.length/3}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
function inSign(label,x,z,nx,nz,E){let m=inSignM[label];if(!m){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='#1d2430';g.fillRect(0,0,256,64);g.strokeStyle='#e8c070';g.lineWidth=4;g.strokeRect(3,3,250,58);g.fillStyle='#f4e6c0';let fs=32;g.font='bold '+fs+'px system-ui,Arial,sans-serif';while(g.measureText(label).width>232&&fs>12){fs-=2;g.font='bold '+fs+'px system-ui,Arial,sans-serif'}g.textAlign='center';g.textBaseline='middle';g.fillText(label,128,34);m=inSignM[label]=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)})}
 const o=new THREE.Mesh(inSignG,m);o.position.set(x+nx*(E/2+.04),3.4,z+nz*(E/2+.04));o.rotation.y=Math.atan2(nx,nz);world.add(o)}
const IN_NAMES={home:['HOME'],guns:['GUN SHOP','ARMS & AMMO','THE ARMORY'],armory:['METRO ARMS'],books:['BOOKSHOP','BOOK NOOK','BOOKS'],pharmacy:['PHARMACY','CHEMIST','DRUG STORE'],cafe:['CAFE','COFFEE HOUSE','BISTRO'],store:['MARKET','GROCERY','CORNER STORE'],lobby:['OFFICES','CITY TOWER','BUSINESS CENTRE'],apartment:['APARTMENTS','RESIDENCE'],arcade:['ARCADE & CINEMA']};
const IN_LINES={guns:{hi:['Welcome to the gun shop.','Looking for protection?'],talk:['Everything you buy here is yours to carry, day and night.','Running low? We sell ammo too.','The police hand out a pistol and a shotgun on Zombie Night. The rest you buy here.','Metro Arms, by your house, has the big guns.','Stay safe out there tonight.']},armory:{hi:['Welcome to Metro Arms!','Biggest gun store in the city. Have a look around.'],talk:['Everything on the wall is for sale. Guns, ammo, the lot.','The range is through the door at the back. Knock the targets down!','The rocket launcher? Please keep it pointed at zombies.','Ammo for every gun you own, right here at the counter.','Bullets do not hurt the townsfolk, but the police do not like it when you shoot at people.']},arcade:{hi:['Welcome to the Arcade and Cinema!','Hi! Games up front, movies in the back.'],talk:['Every game costs 10 chips. Buy chips at the casino cashier.','Tickets are 30 coins. We have three films.','Try Snake. It pays 4 chips for every apple!','The cinema is at the back of the hall.','Shh, the film is starting.']},books:{hi:['Welcome! Browse as long as you like.','Hello! Looking for a good read?'],talk:['Step up to the counter to see what is on the shelves.','A good book is the best company.','Try the lighthouse story. Everyone loves it.','We have poems, recipes and star charts.','Shh... people are reading.']},
 pharmacy:{hi:['Welcome to the pharmacy.','Hello! How can I help?'],talk:['Feeling unwell? We have bandages and painkillers.','Take painkillers only when you need them.','A first-aid kit is always a good idea.','Vitamins are on special today.','Drink plenty of water.']},
 cafe:{hi:['Welcome in!','Fresh coffee, just brewed!'],talk:['What can I get you?','The espresso is the best in Metro City.','Sorry, the croissants sold out.','Sit anywhere you like.','No zombies here. Just good coffee.']},
 store:{hi:['Welcome to the store!','Hello! Need a hand?'],talk:['We are out of ammo. Sorry!','Everything is half price. Not really.','Need a bag?','Fresh bread comes in at six.','Nice day to shop, isn\'t it?']},
 lobby:{hi:['Good morning!','Welcome to the building.'],talk:['Do you have an appointment?','The elevators are out of service today.','Please sign in at the desk.','The roof has a lovely view, I hear.','Mind the wet floor.']},
 apartment:{hi:['Oh! Hello there.','Come in, make yourself at home.'],talk:['I was just about to make tea.','Nice neighbourhood, isn\'t it?','Mind the cat.','The walls are thin. Keep it down.','I love the quiet in this city.']}};
function inBuild(x,z,w,d,h,fm,kind,sd,u){
 const[nx,nz]=sd,T=IN_T,B={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2},E=nz?d:w,LAT=nz?w:d,Hf=E/2-T,W=LAT-2*T,D=E-2*T,lx=nz,lz=-nx,hw=W/2,
  pal={home:[0xf3ece0,0xb08a5e,0xa58055],guns:[0x4a4e55,0x2e3137,0x26292e],armory:[0x55504a,0x2a2c30,0x34363b],books:[0xf0e6d6,0x9a7a52,0x86663f],pharmacy:[0xf2f6f6,0xdfeae8,0xcfe0dc],cafe:[0xf0e4d0,0x8a6a4a,0x7a5a3c],store:[0xeceff2,0xd8dce0,0xc4c8ce],lobby:[0xe4e6ea,0xd2d5db,0xb4b8c0],apartment:[0xf2ead8,0xa88a64,0x98794f],arcade:[0x5a4a92,0x241f3c,0x2f2850]}[kind],
  wallC=hc3(pal[0]),FA=[0,1,2,3,4,5].map(inAcc),IA=inAcc(),rgb=hc3;
 const P=(a,b)=>[x+nx*(Hf-b)+lx*a,z+nz*(Hf-b)+lz*a];
 const I=(a0,a1,b0,b1,y0,y1,col,solid=true)=>{const p=P(a0,b0),q=P(a1,b1),X0=Math.min(p[0],q[0]),X1=Math.max(p[0],q[0]),Z0=Math.min(p[1],q[1]),Z1=Math.max(p[1],q[1]),c=rgb(col);
  for(const f of[0,1,2,4,5])inQuadI(IA,f,X0,X1,y0,y1,Z0,Z1,c);if(y0>.3)inQuadI(IA,3,X0,X1,y0,y1,Z0,Z1,c);if(solid&&y0<1.8)boxes.push({x0:X0,x1:X1,z0:Z0,z1:Z1,y0,top:y1})};
 /* walls: 4 slabs, the door side split around the opening */
 const full=[[B.x0,B.x0+T,B.z0,B.z1],[B.x1-T,B.x1,B.z0,B.z1],[B.x0+T,B.x1-T,B.z0,B.z0+T],[B.x0+T,B.x1-T,B.z1-T,B.z1]],di=nx===-1?0:nx===1?1:nz===-1?2:3,walls=[];let lintel;
 full.forEach((s,i)=>{if(i!==di){walls.push(s);return}
  if(nz){walls.push([s[0],x-IN_DW,s[2],s[3]],[x+IN_DW,s[1],s[2],s[3]]);lintel=[x-IN_DW,x+IN_DW,s[2],s[3]]}else{walls.push([s[0],s[1],s[2],z-IN_DW],[s[0],s[1],z+IN_DW,s[3]]);lintel=[s[0],s[1],z-IN_DW,z+IN_DW]}});
 const slab=(s,y0,y1,top)=>{const out=[s[1]===B.x1,s[0]===B.x0,0,0,s[3]===B.z1,s[2]===B.z0];for(const f of[0,1,4,5]){if(out[f])inQuadF(FA[f],f,s[0],s[1],y0,y1,s[2],s[3],B,u);else inQuadI(IA,f,s[0],s[1],y0,y1,s[2],s[3],wallC)}};
 for(const s of walls){slab(s,0,4);boxes.push({x0:s[0],x1:s[1],z0:s[2],z1:s[3],y0:0,top:4})}
 slab(lintel,IN_DH,4);inQuadI(IA,3,lintel[0],lintel[1],IN_DH,4,lintel[2],lintel[3],rgb(0x2c3036));
 /* upper floors stay solid */
 for(const f of[0,1,2,4,5])inQuadF(FA[f],f,B.x0,B.x1,4,h,B.z0,B.z1,B,u);boxes.push({x0:B.x0,x1:B.x1,z0:B.z0,z1:B.z1,y0:4,top:h});
 /* floor tiles, ceiling */
 {const t1=rgb(pal[1]),t2=rgb(pal[2]),X0=B.x0+T,Z0=B.z0+T,X1=B.x1-T,Z1=B.z1-T,ts=2;let i=0;for(let a=X0;a<X1-.01;a+=ts,i++){let j=0;for(let b=Z0;b<Z1-.01;b+=ts,j++)inQuadI(IA,2,a,Math.min(a+ts,X1),.14,.16,b,Math.min(b+ts,Z1),(i+j)&1?t1:t2)}
  inQuadI(IA,3,X0,X1,3.55,4,Z0,Z1,rgb(0xf4f1ea))}
 /* door frame, mat */
 I(-IN_DW-.12,-IN_DW,-T-.05,.05,0,IN_DH+.1,0x2c3036,false);I(IN_DW,IN_DW+.12,-T-.05,.05,0,IN_DH+.1,0x2c3036,false);I(-IN_DW-.12,IN_DW+.12,-T-.05,.05,IN_DH,IN_DH+.1,0x2c3036,false);I(-1.1,1.1,-T-.9,-T-.1,.15,.18,0x3a3a40,false);
 /* ceiling lights and fake windows on the side walls */
 for(let a=-hw+2;a<hw-1;a+=4)for(let b=2;b<D-1;b+=4){const p=P(a-.6,b-.6),q=P(a+.6,b+.6);inQuadI(IA,3,Math.min(p[0],q[0]),Math.max(p[0],q[0]),3.53,3.55,Math.min(p[1],q[1]),Math.max(p[1],q[1]),[2.3,2.2,1.8])}
 if(kind!=='apartment'&&kind!=='arcade'&&kind!=='armory')for(const s of[-1,1])for(const b of[D*.3,D*.7])I(s>0?hw-.05:-hw,s>0?hw:-hw+.05,b-1,b+1,1.1,2.5,0x9fd0f2,false);
 const plant=(a,b)=>{I(a-.28,a+.28,b-.28,b+.28,0,.45,0x8a5a3a);I(a-.4,a+.4,b-.4,b+.4,.45,1.35,0x3f8a3a)},chair=(a,b,c)=>I(a-.22,a+.22,b-.22,b+.22,0,.5,c),occ=(a,b)=>{const q=P(a,b);INT.push({x:q[0],z:q[1],yaw:Math.atan2(nx,nz),lines:IN_LINES[kind].talk,hi:IN_LINES[kind].hi,kind})};
 const tbl=(a,b)=>{I(a-.5,a+.5,b-.5,b+.5,0,.75,0xb08050);chair(a-1,b,0x4a6a8a);chair(a+1,b,0x4a6a8a)};
 if(kind==='cafe'){
  I(-hw+1,hw-1,D-2.9,D-2.1,0,1.05,0x6b4a2e);I(-hw+.9,hw-.9,D-3,D-2,1.05,1.12,0xe8e0d0);I(-hw+.6,hw-.6,D-.9,D-.2,0,2.3,0x4a3626);
  for(let a=-hw+1.2;a<hw-1;a+=.9)I(a,a+.3,D-.85,D-.5,1.4,1.78,[0x3a8a5a,0x8a4a3a,0x4a6a9a,0xc8a050][(a*7|0)&3&3],false);
  for(const a of[-hw/2,hw/2,0])I(a-.3,a+.3,D-2.7,D-2.3,1.12,1.6,0x8a8e96,false);
  for(let a=-hw+2;a<hw-1.5;a+=1.7)I(a-.2,a+.2,D-3.5,D-3.1,0,.7,0x303030);
  const rows=Math.floor((D-4.6)/2.8),cols=Math.max(1,Math.floor((W-2)/3.6));
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const a=-hw+1.8+k*((W-3.6)/Math.max(1,cols-1)),b=3.4+r*2.8;if(Math.abs(a)<1.9&&b<4.6)continue;tbl(a,b)}
  plant(-hw+.5,.8);plant(hw-.5,.8);occ(0,D-1.5)}
 else if(kind==='store'||kind==='pharmacy'||kind==='books'||kind==='guns'){
  const SC=kind==='guns'?0x2e3136:kind==='books'?0x6a4a2e:kind==='pharmacy'?0xe8ecef:0x9a9ea6,GA=kind==='guns'?[0x1e1e1e,0x5a646e,0x8a6a3a,0x3a4a3a]:kind==='books'?[0x8a2a2a,0x2a4a7a,0x3a6a3a,0x7a5a2a]:kind==='pharmacy'?[0xffffff,0x3aa86a,0xe8eef2,0x4a90d0]:[0xd04a3a,0x3a8ad0,0xe0b030,0x4aa05a],GB=GA.slice().reverse();
  I(-hw+.4,hw-.4,D-.9,D-.2,0,2.1,kind==='guns'?0x3a3d42:kind==='books'?0x7a5a3a:kind==='pharmacy'?0xf4f8f8:0xcfe6f2);for(let a=-hw+1;a<hw-.6;a+=1.2)I(a,a+.05,D-.93,D-.9,.2,1.9,0x5a7a8a,false);
  for(let b=2.9;b<D-2.2;b+=2.3)for(const[s0,s1]of[[-hw+.8,-1.5],[1.5,hw-.8]]){I(s0,s1,b,b+.55,0,1.7,SC);for(const y of[.45,.95,1.4]){I(s0+.05,s1-.05,b-.04,b,y,y+.3,GA[(y*10|0)&3],false);I(s0+.05,s1-.05,b+.55,b+.59,y,y+.3,GB[(y*10|0)&3],false)}}
  I(hw-3.6,hw-1.4,1.7,2.3,0,1,0x4a5058);I(hw-3.7,hw-1.3,1.65,2.35,1,1.06,0xd8d8d8);I(hw-2.8,hw-2.2,1.85,2.15,1.06,1.35,0x222222,false);
  plant(-hw+.5,.8);occ(hw-2.5,.9)}
 else if(kind==='armory'){
  /* Metro Arms: showroom at the front (gun racks on both side walls, two glass display cases, a long counter with the clerk),
     a wall with a doorway on the right, and a four-lane shooting range at the back with knock-down steel targets */
  const rack=(s,b0,b1)=>{const a0=s*(hw-.05),a1=s*(hw-.18);I(a0,a1,b0,b1,.9,2.9,0x2a2d33,false);I(a1,a1-s*.03,b0,b1,2.9,3.05,0xc8a040,false);
   for(let b=b0+.25;b<b1-.6;b+=1.05)for(const[y,c,l]of[[1.25,0x1c1c1e,.8],[1.75,0x3a3f46,.95],[2.25,0x5a4630,.7],[2.65,0x2a2a2a,.9]]){const L=Math.min(l,b1-.2-b);I(a1,a1-s*.07,b,b+L,y,y+.12,c,false);I(a1,a1-s*.07,b+L*.55,b+L*.62,y-.16,y,c,false)}};
  rack(-1,.6,6.6);rack(1,.6,6.6);
  for(const a of[-2.2,2.2]){I(a-1.1,a+1.1,2.4,3.3,0,.9,0x30333a);I(a-1.05,a+1.05,2.45,3.25,.9,.93,0x6a8a9a,false);I(a-1.1,a+1.1,2.4,2.45,.93,.99,0xc8a040,false);I(a-1.1,a+1.1,3.25,3.3,.93,.99,0xc8a040,false);I(a-1.1,a-1.05,2.45,3.25,.93,.99,0xc8a040,false);I(a+1.05,a+1.1,2.45,3.25,.93,.99,0xc8a040,false);
   I(a-.8,a+.3,2.6,2.75,.93,1.01,0x1c1c1e,false);I(a-.45,a-.35,2.75,2.9,.93,1.01,0x1c1c1e,false);I(a-.2,a+.8,2.95,3.1,.93,1.01,0x5a4630,false);I(a+.05,a+.15,3.1,3.2,.93,1.01,0x5a4630,false)}
  I(-hw+.4,1.6,5.1,5.8,0,1.05,0x3a3d42);I(-hw+.3,1.7,5.05,5.85,1.05,1.12,0xd8d8d8);I(-1.6,-1.1,5.2,5.5,1.12,1.4,0x222222,false);
  /* back wall of the showroom: ammo shelves, and the doorway to the range at the right */
  const pb=7.4;I(-hw,hw-2.6,pb,pb+.2,0,3.55,0x55504a);I(hw-.6,hw,pb,pb+.2,0,3.55,0x55504a);I(hw-2.6,hw-.6,pb,pb+.2,2.6,3.55,0x55504a);
  for(let a=-hw+.6;a<hw-3.2;a+=1.25)for(const y of[.5,1.1,1.7])I(a,a+1,pb-.45,pb,y,y+.08,0x6a6e74,false),I(a+.1,a+.9,pb-.4,pb-.05,y+.08,y+.34,[0x3a5a2a,0x8a6a2a,0x5a2a2a][(y*10|0)%3],false);
  I(hw-2.7,hw-2.6,pb-.02,pb+.22,0,2.6,0xc8a040,false);I(hw-.6,hw-.5,pb-.02,pb+.22,0,2.6,0xc8a040,false);
  /* range: firing line (a solid bench), lane dividers, stripes on the floor, a dark rubber backstop and the targets */
  const fl=pb+1.9;I(-hw,hw,fl,fl+.5,0,1.02,0x5a5e66);I(-hw,hw,fl-.05,fl+.55,1.02,1.08,0x8a6a3a,false);
  for(const a of[-3.75,0,3.75]){I(a-.04,a+.04,fl-.9,fl,0,2.2,0x6a6e74);I(a-.04,a+.04,fl+.55,D-1.4,.16,.2,0xffd24a,false)}
  I(-hw,hw,D-.7,D,0,3.55,0x1a1a1c,false);for(let i=0;i<3;i++)I(-hw,hw,fl+1.6+i*.9,fl+1.65+i*.9,.16,.18,0xd8d8d8,false);
  for(let i=0;i<4;i++)for(const k of[-.9,.9]){const a=-5.6+i*3.75+k;if(Math.abs(a)>hw-.5)continue;const q=P(a,D-1.3);rngTarget(q[0],q[1],Math.atan2(nx,nz))}
  plant(-hw+.5,.8);plant(hw-.5,.8);occ(-2,6.5)}
 else if(kind==='lobby'){
  I(-2.7,2.7,D-4.7,D-3.8,0,1.15,0x3a3f48);I(-2.8,2.8,D-4.8,D-3.7,1.15,1.22,0xd8d8d8);I(-2.4,2.4,D-.12,D,1.6,2.8,0x2b5f9a,false);
  for(const a of[-hw+2.4,-hw+4.4,hw-4.4,hw-2.4]){I(a-.7,a+.7,D-.14,D,0,2.5,0xb0b6be,false);I(a-.03,a+.03,D-.16,D-.1,0,2.5,0x6a7078,false)}
  for(const a of[-hw/2,hw/2])I(a-.45,a+.45,D/2-.45,D/2+.45,0,3.55,0xd8d4cc);
  for(const s of[-1,1]){const a0=s>0?hw-3.7:-hw+.9,a1=s>0?hw-.9:-hw+3.7;I(a0,a1,2.4,3.3,0,.5,s>0?0x3a5a8a:0x8a3030);I(a0,a1,3.2,3.5,.5,1,s>0?0x3a5a8a:0x8a3030);I(a0+.5,a1-.5,4.3,5,0,.42,0xa07850)}
  plant(-hw+.5,.8);plant(hw-.5,.8);plant(-hw+.5,D-.8);plant(hw-.5,D-.8);occ(0,D-3.3)}
 else if(kind==='home'){
  /* open-plan house: living room front-left, kitchen front-right, bedroom, bookshelf and storage chest at the back */
  I(-1,1,.3,1.5,.16,.18,0x7a4a3a,false);I(-3.7,-.6,2,4.8,.16,.175,0xc8a878,false);
  I(-hw+.1,-hw+1,2,4.6,0,.45,0x3f6a8a);I(-hw+.1,-hw+.35,2,4.6,.45,1.05,0x3f6a8a);I(-hw+.1,-hw+1,1.8,2,0,.75,0x355a75);I(-hw+.1,-hw+1,4.6,4.8,0,.75,0x355a75);
  I(-2.9,-2.1,2.8,3.8,0,.42,0x8a5a3a);I(-1.25,-.85,2.4,4.2,0,.55,0x3a2a20);I(-1.12,-.98,2.55,4.05,.55,1.45,0x111418,false);
  I(hw-.7,hw,1.2,4.4,0,.95,0xe8e4dc);I(hw-.72,hw,1.2,4.4,.95,1.02,0x3a3a3a,false);I(hw-.6,hw-.1,2.4,3,1.02,1.06,0xb8c0c8,false);
  I(hw-.8,hw,4.5,5.3,0,2.05,0xeef0f2);I(hw-.83,hw-.8,4.65,5.15,1.15,1.22,0x888c90,false);tbl(1.6,3);
  I(-hw+.2,-hw+2.2,D-2.3,D-.1,0,.5,0x5a3a24);I(-hw+.25,-hw+2.15,D-2.25,D-.15,.5,.68,0xf4f0e8,false);I(-hw+.25,-hw+2.15,D-2.25,D-.95,.68,.74,0x4a7ab0,false);
  I(-hw+.4,-hw+2,D-.8,D-.25,.68,.86,0xffffff,false);I(-hw+.2,-hw+2.2,D-.15,D-.05,0,1.25,0x5a3a24);I(-hw+2.4,-hw+2.9,D-.6,D-.1,0,.55,0x8a5a3a);I(-hw+2.5,-hw+2.8,D-.5,D-.2,.55,.88,0xffe8a0,false);
  I(-.9,.9,D-.45,D-.05,0,2.1,0x6a4a2e);{const bc=[0x8a2a2a,0x2a4a7a,0x3a6a3a,0xc8a040,0x7a3a8a];for(let r=0;r<4;r++)for(let k=0;k<8;k++){const y=.22+r*.48;I(-.8+k*.2,-.62+k*.2,D-.5,D-.45,y,y+.3+((k*7+r)%3)*.03,bc[(k+r*2)%5],false)}}
  I(2.2,3.6,D-1,D-.2,0,.6,0x7a4a24);I(2.15,3.65,D-1.05,D-.15,.6,.72,0x5a3418);I(2.8,3,D-1.08,D-1.04,.38,.6,0xd8b040,false);
  plant(-hw+.5,.8);plant(hw-.5,.8);plant(hw-.5,D-.5);
  const sp=(k,a,b)=>{const q=P(a,b);HOME.spots.push({k,x:q[0],z:q[1]})};sp('bed',-hw+2.7,D-1.9);sp('shelf',0,D-1.2);sp('stash',2.9,D-1.8);DSLOT.forEach((d,i)=>sp('dc'+i,d.sa,d.sb));HOME.x=x;HOME.z=z;decBuildAll({P,nx,nz})}
 else if(kind==='arcade'){
  /* arcade hall at the front (four playable cabinets) and a small cinema at the back with a ticket counter */
  cinInit();ARC.fr={P,nx,nz,hw,D};const sp=(k,a,b)=>{const q=P(a,b);ARC.spots.push({k,x:q[0],z:q[1]})};
  const cab=(s,b,col,glow,k)=>{const a0=s*(hw-.05),a1=s*(hw-.95);I(a0,a1,b-.55,b+.55,0,1.9,0x201a30);I(a1,a1+s*.02,b-.4,b+.4,1.0,1.65,glow,false);I(a1,a1+s*.04,b-.5,b+.5,1.75,1.9,col,false);I(a1,a1+s*.4,b-.45,b+.45,.85,.95,0x39324f,false);I(a1+s*.15,a1+s*.21,b-.05,b+.05,.95,1.18,0xe03030,false);I(a1+s*.15,a1+s*.4,b-.3,b-.2,.95,1.0,col,false);I(a1+s*.3,a1+s*.36,b+.15,b+.25,.95,1.0,0xffe040,false);
   if(k)sp(k,s*(hw-1.9),b)};
  cab(-1,2.4,0x35ff7a,0x0e3a1c,'ak_snake');cab(-1,4.6,0xffa23a,0x3a2410,'ak_mole');cab(1,2.4,0x35d8ff,0x0e2c3a,'ak_mem');cab(1,4.6,0xff4fd0,0x3a1030,'ak_brk');cab(-1,6.8,0x9a9aa8,0x1a1a22);cab(1,6.8,0x9a9aa8,0x1a1a22);
  for(const s of[-1,1]){I(s*hw,s*(hw-.05),.4,7.6,2.2,2.4,s<0?0xff4fd0:0x35d8ff,false);I(s*hw,s*(hw-.05),.4,7.6,2.7,2.8,s<0?0x35d8ff:0xff4fd0,false)}
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)I(-1.5+i,-.5+i,2+j*.9,2.9+j*.9,.16,.19,(i+j)&1?0x3a2a8a:0x7a2ab0,false);
  I(-.3,.3,5.5,6.1,0,.45,0x4a3a7a);I(-1.9,-1.3,5.5,6.1,0,.45,0x4a3a7a);I(1.3,1.9,5.5,6.1,0,.45,0x4a3a7a);
  /* cinema */
  I(-hw+.4,hw-.4,8.5,D-.5,.16,.18,0x7a1426,false);I(-hw+.3,hw-.3,7.55,7.65,.16,.5,0xd8b048,false);I(-.9,.9,7.55,7.65,.16,.2,0x7a1426,false);
  I(-4.3,4.3,D-.06,D,.4,3.5,0x0a0a0e,false);I(-hw+.2,-4.4,D-.4,D-.02,0,3.5,0x7a1420,false);I(4.4,hw-.2,D-.4,D-.02,0,3.5,0x7a1420,false);
  for(let r=0;r<3;r++){const b=10.2+r*1.4;for(const sg of[-1,1])for(let k=0;k<4;k++){const a=sg*(1.5+k*1.05);I(a-.42,a+.42,b-.3,b+.3,0,.5,0x8a1a2a);I(a-.42,a+.42,b-.4,b-.26,.5,1.1,0x7a1424)}}
  I(-6.6,-3.8,8.1,8.9,0,1.05,0x5a3a24);I(-6.7,-3.7,8.05,8.95,1.05,1.12,0xd8d0c0,false);I(-6.2,-5.9,8.2,8.5,1.12,1.3,0x3affc8,false);I(-6.6,-6.2,8.3,8.7,0,1.4,0xffd24a,false);
  occ(-5.2,9.5);occ(hw-2.2,.9);sp('ak_cin',-5.2,7.0);
  plant(-hw+.5,.8);plant(hw-.5,.8);
  const sw=new THREE.Mesh(new THREE.PlaneGeometry(8,3),new THREE.MeshBasicMaterial({map:CIN.tex}));const q=P(0,D-.1);sw.position.set(q[0],1.95,q[1]);sw.rotation.y=Math.atan2(nx,nz);world.add(sw);CIN.mesh=sw}
 else{
  const pb=D*.6,wc=0xf2ead8;I(-hw,-1,pb,pb+.2,0,3.55,wc);I(1,hw,pb,pb+.2,0,3.55,wc);
  I(-3.4,-.6,pb-1.8,pb-1,0,.5,0x4a6a8a);I(-3.4,-.6,pb-1,pb-.6,.5,1,0x4a6a8a);I(-3,-1,pb-3.4,pb-2.6,0,.45,0xa07850);I(-hw+.2,-hw+.8,pb-3.4,pb-1.2,0,.6,0x2a2a30);I(-hw+.3,-hw+.45,pb-3.2,pb-1.4,.6,1.3,0x101418,false);
  I(hw-1.1,hw-.2,1.8,pb-1.4,0,.95,0xd8d0c0);I(hw-1.1,hw-.2,1.8,pb-1.4,.95,1.02,0x333333,false);I(hw-1.1,hw-.2,pb-1.3,pb-.4,0,2,0xe8e8ec);tbl(hw-4.2,3);
  I(-hw+.7,-hw+2.9,D-3.2,D-.6,0,.55,0x7a8aa8);I(-hw+.9,-hw+2.7,D-1.2,D-.7,.55,.7,0xf0f0f0,false);I(-hw+3.1,-hw+3.7,D-1.1,D-.5,0,.5,0x7a5a3a);I(1,hw-.7,D-.9,D-.3,0,2.3,0x7a5a3a);I(-hw+1,-hw+3,pb+.8,pb+1.4,.02,.04,0x9a4a4a,false);
  plant(-hw+.5,.8);plant(hw-.5,.8);occ(hw-3.2,pb-2.6)}
 /* meshes */
 const m=new THREE.Mesh(inGeoG(FA),fm);m.castShadow=m.receiveShadow=true;world.add(m);solids.push(m);
 INM=INM||new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});const im=new THREE.Mesh(inGeo(IA,true),INM);im.name='interior';m.name='shell';world.add(im);solids.push(im);LODD.add(im,x,z,Math.max(w,d)/2+(TOUCH?30:44));
 inSign(pick(IN_NAMES[kind]),x,z,nx,nz,E);BLD.push({nx,nz,cx:x,cz:z,E,kind,x0:B.x0+T,x1:B.x1-T,z0:B.z0+T,z1:B.z1-T,name:{home:'Your house',guns:'Gun Shop',armory:'Metro Arms',cafe:'Café',store:'Market',books:'Bookshop',pharmacy:'Pharmacy',lobby:'Office lobby',apartment:'Apartment',arcade:'Arcade & Cinema'}[kind]})}
/* one knock-down steel target of the Metro Arms range: a post and a white plate with a red bullseye, hinged at the foot so a hit tips it back */
let RNGM=null;function rngTarget(x,z,yaw){RNGM=RNGM||[0xe8e8e8,0xd8282a,0x2a2a2e].map(c=>new THREE.MeshBasicMaterial({color:c}));
 const p=new THREE.Group(),t=new THREE.Group(),post=new THREE.Mesh(new THREE.BoxGeometry(.08,1.05,.08),RNGM[2]),plate=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.05,20).rotateX(Math.PI/2),RNGM[0]),eye=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.06,16).rotateX(Math.PI/2),RNGM[1]);
 p.position.set(x,.16,z);p.rotation.y=yaw;post.position.y=.52;plate.position.y=eye.position.y=1.32;eye.position.z=.01;t.add(post,plate,eye);p.add(t);world.add(p);
 const q={t,down:0,a:0,hm:[plate,eye]};plate.userData.rng=eye.userData.rng=q;RNG.t.push(q)}
function bldTick(){nearHome=null;if(curBld&&curBld.kind==='home'){let bd=1.5;for(const q of HOME.spots){const dd=Math.hypot(P.pos.x-q.x,P.pos.z-q.z);if(dd<bd){bd=dd;nearHome=q.k}}}
  if(curBld&&curBld.kind==='arcade'){let bd=1.5;for(const q of ARC.spots){const dd=Math.hypot(P.pos.x-q.x,P.pos.z-q.z);if(dd<bd){bd=dd;nearHome=q.k}}}
 if(JOBK.x!=null&&P.pos.y<2&&Math.hypot(P.pos.x-(JOBK.x-1),P.pos.z-JOBK.z)<2.3)nearHome='jobs';
 if(CAR.on)nearHome='carx';else if(carNear())nearHome='car';
 if(CAS.x!=null){const inC=Math.abs(P.pos.x-CAS.x)<7.4&&Math.abs(P.pos.z-CAS.z)<7.4,f=inC?(P.pos.y>9.4?2:P.pos.y>4.4?1:0):-1;if(inC){let bd=1.25;for(const q of CAS.spots){if(Math.abs(P.pos.y-q.y)>1.2)continue;const dd=Math.hypot(P.pos.x-q.x,P.pos.z-q.z);if(dd<bd){bd=dd;nearHome=q.k}}}
  if(f!==CAS.fl){const was=CAS.fl;CAS.fl=f;if(f>=0)msg(['Grand Casino','Grand Casino · 1st floor','Grand Casino · VIP lounge'][f],['Slot machines and the bar · tables upstairs · elevator in the corner','Roulette and blackjack','Wheel of Fortune, high-stakes slots and the VIP bar'][f],2.6);else if(was>=0)msg('Thanks for visiting!','Come back soon',1.6)}}let b=null;if(P.pos.y<2.5)for(const q of BLD)if(P.pos.x>q.x0&&P.pos.x<q.x1&&P.pos.z>q.z0&&P.pos.z<q.z1){b=q;break}
 if(b!==curBld){curBld=b;if(b)msg(b.name,b.kind==='home'?'Welcome home! Sleep, read your books or store your things':MSHOPS[b.kind]?(TOUCH?'Tap the gold button at the counter to shop':'Press '+KN('use')+' at the counter to shop · '+KN('bag')+' opens your bag')+(b.kind==='armory'?' · shooting range at the back':''):(TOUCH?'Talk to the person inside with the gold button':'Talk to the person inside · press '+KN('use')),2.6)}}
/* traffic lights: one shared cycle, each crossing has its own offset. Lamps are one instanced mesh recoloured on phase change */
let TLM=null,TLN=[],TLK={};
const TLC=[new THREE.Color(0xff3a2a),new THREE.Color(0xffc030),new THREE.Color(0x35ff80)],TLOFF=new THREE.Color(0x1c1c1c);
const tlPhase=t=>{t=(t%26+26)%26;return t<10?0:t<12?1:t<13.5?2:t<23.5?3:t<25.5?4:5};
/* 0 green · 1 yellow · 2 red. ax: 0 = travelling along x, 1 = along z */
const tlState=(ph,ax)=>ax===0?(ph===0?0:ph===1?1:2):(ph===3?0:ph===4?1:2);
function tlApply(nd,ph){nd.ph=ph;for(const l of nd.lamps){const st=tlState(ph,l.ax),on=l.k===0?st===2:l.k===1?st===1:st===0;TLM.setColorAt(l.i,on?TLC[l.k]:TLOFF)}TLM.instanceColor.needsUpdate=true}
function tlTick(){if(!TLM)return;for(const nd of TLN){const ph=tlPhase(T+nd.off);if(ph!==nd.ph)tlApply(nd,ph)}}
