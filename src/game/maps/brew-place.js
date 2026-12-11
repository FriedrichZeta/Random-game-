function peaceKit(){znReset();/* unarmed: 'pistol' is only a hidden placeholder so the weapon code keeps a valid item; fire/reload/skills/chest/upgrades are blocked while PEACE() */inv=['pistol'];lv={pistol:1};ammoOf={pistol:12};resOf={pistol:36};

 if(mapId==='metro'){const sv=LSget('duskMetroCoins',null);coins=sv==null?BALANCE.metro.start:Math.max(0,Math.floor(+sv)||0);setTimeout(()=>state==='play'&&mapId==='metro'&&goalsCheck(),3000);JOB.coinSave=coins;JOB.streak=0}else coins=99999;
 wave=0;waveBreak=0;toSpawn=[];bhCharges=0;CUS=false;equip('pistol');document.body.classList.add('unarmed');$('bUp').textContent='BAG';if(G)G.g.visible=false;lastHud='';msg(MAPS[mapId].name,mapId==='metro'?'Earn coins with deliveries at the job board · your house is on your left · U = bag':'No weapons · your house is on your left · shops sell food, medicine & books · U = bag',4.5);gunArm(true)}
function brewPlace(M){const ST=M.start||[0,0];BM.length=0;buildGrid();const reach=()=>{const R=new Uint8Array(GN*GN),q=fq;let h=0,t=0,n=0;const s=gi(ST[0],ST[1]);if(s<0||grid[s])return{R,n:0};R[s]=1;q[t++]=s;
  while(h<t){const c=q[h++],ci=c%GN,cj=(c/GN)|0;n++;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GN||nj>=GN)continue;const m=nj*GN+ni;if(R[m]||grid[m])continue;R[m]=1;q[t++]=m}}return{R,n}};
 let base=reach();const cand=[],step=2;
 for(let x=-A+5;x<=A-5;x+=step)for(let z=-A+5;z<=A-5;z+=step){const c=gi(x,z);if(c<0||!base.R[c])continue;
  if(Math.hypot(x-ST[0],z-ST[1])<8||Math.hypot(x-M.chest[0],z-M.chest[1])<6||homeZone(x,z))continue;
  let free=0,tot=0;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const m=gi(x+di,z+dj);tot++;if(m>=0&&!grid[m])free++}
  if(free<tot-1)continue;cand.push([x,z])}
 const TG=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([a,b])=>[a*A,b*A]),used=[],off=(MAPS_ORDER.indexOf(mapId)+4)%4;
 for(let k=0;k<4;k++){const tg=TG[(k+off)%4],b=BREW[k];const list=cand.filter(c=>used.every(u=>Math.hypot(u[0]-c[0],u[1]-c[1])>12)).sort((p,q)=>Math.hypot(p[0]-tg[0],p[1]-tg[1])-Math.hypot(q[0]-tg[0],q[1]-tg[1]));
  for(let n=0;n<Math.min(list.length,14);n++){const[x,z]=list[n];
   let bestD=0,bestS=-1;for(const[dx,dz,yaw]of[[0,1,0],[1,0,Math.PI/2],[0,-1,Math.PI],[-1,0,-Math.PI/2]]){let run=0;for(let s=2;s<=7;s++){const m=gi(x+dx*s,z+dz*s);if(m<0||grid[m])break;run++}const sc=run+((-x*dx-z*dz)>0?.5:0);if(sc>bestS){bestS=sc;bestD=[dx,dz,yaw]}}
   const[dx,dz,yaw]=bestD,w=dz?1.2:.9,d=dz?.9:1.2;addCol(x,z,w,d,2.1);buildGrid();const r=reach(),blocked=Math.ceil(w+1)*Math.ceil(d+1)+4;
   if(base.n-r.n<=blocked){base=r;used.push([x,z]);BM.push({x,z,k,b,yaw,dx,dz,w,d});break}
   boxes.pop();buildGrid()}}
 for(const m of BM){const b=m.b,tex=brewTex(b,m.k),sd=new THREE.MeshLambertMaterial({color:0x2a2434}),top=new THREE.MeshBasicMaterial({color:b.c}),front=new THREE.MeshBasicMaterial({map:tex});
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.2,2.1,.9),[sd,sd,sd,sd,front,sd]);body.position.set(m.x,1.05,m.z);body.rotation.y=m.yaw;body.castShadow=!TOUCH;body.receiveShadow=true;world.add(body);solids.push(body);
  const bar=new THREE.Mesh(new THREE.BoxGeometry(1.2,.08,.9),top);bar.position.set(m.x,2.14,m.z);bar.rotation.y=m.yaw;world.add(bar);
  const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:new THREE.Color(b.c),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.4}));gs.position.set(m.x+m.dx*.75,1.2,m.z+m.dz*.75);gs.scale.set(3.2,3.6,1);world.add(gs)}}
const MAPS_ORDER=['desert','city','hospital','port','metro'];
function brewNear(){for(let i=0;i<BM.length;i++){const m=BM[i];if(Math.hypot(P.pos.x-m.x,P.pos.z-m.z)<2.5)return i}return-1}
function brewInfo(i){const m=BM[i],b=m.b,own=b.id==='rev'?BRW.rev:BRW[b.id],max=b.id==='rev'?3:1,p=b.price();return{b,own,max,p,full:b.id==='rev'?BRW.rb>=3:own>=max}}
function brewBuy(i){if(state!=='play'||i<0||!BM[i])return;const f=brewInfo(i),b=f.b;
 if(f.full){msg(b.n,b.id==='rev'?'All 3 revives bought this run':'Already drunk',1.4);sfx.empty();return}
 if(coins<f.p){msg('Not enough coins',`${b.n} costs ${f.p}, you have ${coins}`,1.6);sfx.empty();return}
 if(DRK.t>0)return;coins-=f.p;lastHud='';drkStart(b)}
function brewApply(b){BRW[b.id]++;if(b.id==='rev')BRW.rb++;sfx.fanfare(3);classFx(parseInt(b.c.slice(1),16),6);
 if(b.id==='iron'){recalcMhp();P.hp=Math.min(P.mhp,P.hp+250)}
 msg(b.n.toUpperCase(),b.id==='rev'?`Revives held: ${BRW.rev} · bought ${BRW.rb} / 3`:b.d,2.2);lastHud=''}
