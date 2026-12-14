/* ---------- Metro City police: reckless driving raises a wanted level (1-5 stars) · cop cars chase, ram and arrest you · lose them by getting away or hiding indoors ---------- */
const POL={heat:0,stars:0,cops:[],g:new THREE.Group(),spawnT:0,bust:0,sirT:0,hi:false,flash:0,cd:{},tl:null,ramT:-9,seen:-99,cooling:false,busted:+(LSget('duskBusted',0))||0};
const POL_H=[12,45,100,180,280],POL_MAX=340,polIdx=v=>{let b=0,bd=1e9;for(let k=0;k<7;k++){const d=Math.abs(TRL[k]-v);if(d<bd){bd=d;b=k}}return b};
let POLM=null;const polGeos={},polBG=(w,h,d)=>polGeos[w+','+h+','+d]||(polGeos[w+','+h+','+d]=new THREE.BoxGeometry(w,h,d));
function polMats(){if(POLM)return POLM;const L=o=>new THREE.MeshLambertMaterial(o),cv=document.createElement('canvas');cv.width=256;cv.height=56;const x=cv.getContext('2d');x.fillStyle='#10161f';x.fillRect(0,0,256,56);x.fillStyle='#fff';x.font='bold 40px system-ui,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('POLICE',128,30);
 const t=new THREE.CanvasTexture(cv);return POLM={white:L({color:0xe9ecf2}),blk:L({color:0x14171c}),glass:L({color:0x1d2a3a}),wheel:L({color:0x0e1012}),head:new THREE.MeshBasicMaterial({color:0xfff2c8}),tail:new THREE.MeshBasicMaterial({color:0xff2a22}),red:new THREE.MeshBasicMaterial({color:0xff2a2a}),blue:new THREE.MeshBasicMaterial({color:0x2a6aff}),txt:new THREE.MeshBasicMaterial({map:t})}}
function polNew(x,z){const M=polMats(),k=carMesh(0xeceef2,{rough:.35,metal:.35}),g=k.g,I=k.inner,B=(m,w,h,d,px,py,pz)=>{const o=new THREE.Mesh(polBG(w,h,d),m);o.position.set(px,py,pz);I.add(o);return o};
 for(const s of[-1,1]){B(M.blk,.02,.22,2.5,s*.945,.66,-.1);const p=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.33),M.txt);p.position.set(s*.948,.67,-.1);p.rotation.y=s*Math.PI/2;I.add(p)}
 B(M.blk,1.3,.08,.4,0,1.53,-.15);B(M.red,.55,.15,.34,-.35,1.62,-.15);B(M.blue,.55,.15,.34,.35,1.62,-.15);
 g.position.set(x,.15,z);POL.g.add(g);return{g,x,z,yaw:0,v:0,route:[],rt:0,lt:0,los:false,rev:0,sk:0,hitT:0,mode:'chase',life:0,fx:0,fz:0}}
function polRoute(ax,az,bx,bz){let si=polIdx(ax),sj=polIdx(az),ti=polIdx(bx),tj=polIdx(bz);
 if(ti===3&&tj===3){let bd=1e9;for(const[i,j]of[[2,3],[4,3],[3,2],[3,4]]){const d=Math.hypot(TRL[i]-bx,TRL[j]-bz);if(d<bd){bd=d;ti=i;tj=j}}}
 const prev=new Int16Array(49).fill(-2),q=[si*7+sj];prev[si*7+sj]=-1;
 for(let h=0;h<q.length;h++){const n=q[h],i=(n/7)|0,j=n%7;if(i===ti&&j===tj)break;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||a>6||b<0||b>6||(a===3&&b===3)||prev[a*7+b]!==-2)continue;prev[a*7+b]=n;q.push(a*7+b)}}
 const out=[];let n=ti*7+tj;if(prev[n]===-2)return out;while(n>=0){out.push([TRL[(n/7)|0],TRL[n%7]]);n=prev[n]}out.reverse();
 if(out.length>1){const a=out[0],b=out[1];if((ax-a[0])*(b[0]-a[0])+(az-a[1])*(b[1]-a[1])>0)out.shift()}return out}
function polLOS(ax,az,bx,bz){const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)/2.2);for(let i=1;i<n;i++){const x=ax+dx*i/n,z=az+dz*i/n;for(const b of boxes){if(b.top<1.2||b.y0>1.5)continue;if(x>b.x0-.9&&x<b.x1+.9&&z>b.z0-.9&&z<b.z1+.9)return false}}return true}
/* push o out of an oriented box (same maths as trSolid); returns how far it was pushed */
function polPush(o,rad,cx,cz,yaw,hl,hw){const dx=o.x-cx,dz=o.z-cz,R=hl+hw+rad*2;if(dx*dx+dz*dz>R*R)return 0;const sy=Math.sin(yaw),cy=Math.cos(yaw),lf=dx*sy+dz*cy,ls=dx*cy-dz*sy,pf=hl+rad-Math.abs(lf),ps=hw+rad-Math.abs(ls);if(pf<=0||ps<=0)return 0;
 const m=ps<pf?[cy,-sy,ps*(ls<0?-1:1)]:[sy,cy,pf*(lf<0?-1:1)];o.x+=m[0]*m[2];o.z+=m[1]*m[2];return Math.abs(m[2])}
/* the player's car sample point q is pushed out of any police car */
function polCarPush(q){for(const c of POL.cops){if(polPush(q,.95,c.x,c.z,c.yaw,2.15,.95)>0&&Math.abs(CAR.v)>4)polHeat(6,'Hit a police car',2.5)}}
function polStars(){const was=POL.stars;let s=0;for(const h of POL_H)if(POL.heat>=h)s++;POL.stars=s;
 if(was>0&&s===0){msg('You lost the police','Wanted level cleared',2.6);tone(520,780,.18,.07,'sine')}else if(was>s&&s>0)msg('Wanted level down','★'.repeat(s)+' · keep your distance',1.8)}
function polHeat(h,why,cd=1.5){if(mapId!=='metro'||!PEACE()||inVoid||state!=='play')return;if(T-(POL.cd[why]||-99)<cd)return;POL.cd[why]=T;POL.seen=T;const was=POL.stars;POL.heat=Math.min(POL_MAX,POL.heat+h);let s=0;for(const q of POL_H)if(POL.heat>=q)s++;POL.stars=s;
 if(s>was){msg(was?'Wanted level '+s+' ★':'The police are after you!',why+' · '+'★'.repeat(s),2.6);tone(300,600,.3,.08,'sawtooth');tone(600,300,.3,.08,'sawtooth',.3)}}
/* red lights: crossing a junction against the light while driving */
function polLight(){if(Math.abs(CAR.v)<4){POL.tl=null;return}const fx=-Math.sin(CAR.yaw),fz=-Math.cos(CAR.yaw),ax=Math.abs(fx)>Math.abs(fz)?0:1;let on=null;
 for(const nd of TLN)if(Math.abs(CAR.x-nd.x)<3.5&&Math.abs(CAR.z-nd.z)<3.5){on=nd;break}
 if(on&&on!==POL.tl&&tlState(tlPhase(T+on.off),ax)===2)polHeat(9,'You ran a red light',2);POL.tl=on}
function polSpawn(){const px=P.pos.x,pz=P.pos.z;
 for(let t=0;t<40;t++){const i=Math.random()*7|0,j=Math.random()*7|0;if(i===3&&j===3)continue;const x=TRL[i],z=TRL[j],d=Math.hypot(x-px,z-pz);if(d<62||d>130)continue;let ok=true;
  for(const o of POL.cops)if(Math.hypot(o.x-x,o.z-z)<28){ok=false;break}if(ok)for(const o of veh)if(Math.hypot(o.x-x,o.z-z)<6){ok=false;break}if(!ok)continue;
  if(!POL.g.parent)scene.add(POL.g);const c=polNew(x,z);POL.cops.push(c);c.route=polRoute(x,z,px,pz);const w=c.route.find(p=>Math.hypot(p[0]-x,p[1]-z)>8)||[px,pz];c.yaw=Math.atan2(-(w[0]-x),-(w[1]-z));c.v=8;return}}
function polLeave(c){c.mode='leave';c.life=0;c.rt=0;let bd=-1;for(const[i,j]of[[0,0],[0,6],[6,0],[6,6]]){const d=Math.hypot(TRL[i]-P.pos.x,TRL[j]-P.pos.z);if(d>bd){bd=d;c.fx=TRL[i];c.fz=TRL[j]}}}
function polCop(c,dt){const px=P.pos.x,pz=P.pos.z,d=Math.hypot(px-c.x,pz-c.z),leave=c.mode==='leave';c.rt-=dt;c.lt-=dt;c.rev-=dt;c.sk-=dt;
 let tx,tz,vmax=leave?13:19+POL.stars*1.3+(d>70?7:d>40?3:0),direct=false;const dx0=leave?c.fx:px,dz0=leave?c.fz:pz;
 if(c.rt<=0){c.rt=.9;c.route=polRoute(c.x,c.z,dx0,dz0)}
 while(c.route.length&&Math.hypot(c.route[0][0]-c.x,c.route[0][1]-c.z)<8)c.route.shift();
 if(!leave&&c.lt<=0){c.lt=.3;c.los=d<48&&polLOS(c.x,c.z,px,pz)}
 if(!leave&&c.los&&c.sk<=0){tx=px;tz=pz;direct=true}else if(c.route.length){tx=c.route[0][0];tz=c.route[0][1]}else{tx=dx0;tz=dz0}
 const pv=CAR.on?Math.abs(CAR.v):0;
 if(direct&&d<26)vmax=Math.min(vmax,5+Math.max(0,d-3)*1.1+pv);if(direct&&d<4.4&&!CAR.on)vmax=0;
 const err=npcAng(Math.atan2(-(tx-c.x),-(tz-c.z))-c.yaw);let vt=vmax*Math.max(.3,1-Math.abs(err)/1.9);if(Math.abs(err)>2.3)vt=Math.min(vt,5);if(c.rev>0)vt=-6;
 c.v+=clamp(vt-c.v,-24*dt,(c.v<0?18:13)*dt);const sp=Math.abs(c.v),tr=2.2*Math.min(1,sp/4)/(1+sp/16);c.yaw+=clamp(err*3.2,-tr,tr)*dt*(c.v<0?-1:1);
 const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw);let nx=c.x+fx*c.v*dt,nz=c.z+fz*c.v*dt,hit=0,ram=0;
 for(const off of[-1.45,0,1.45]){const q={x:nx+fx*off,z:nz+fz*off,y:.15},ox=q.x,oz=q.z;collide(q,.95,.15,.32);trSolid(q,.95,false);
  ram+=CAR.on?polPush(q,.95,CAR.x,CAR.z,CAR.yaw,2.15,.95):polPush(q,.95,px,pz,0,.1,.1);
  for(const o of POL.cops)if(o!==c)polPush(q,.95,o.x,o.z,o.yaw,2.15,.95);
  const ddx=q.x-ox,ddz=q.z-oz;nx+=ddx;nz+=ddz;hit+=Math.hypot(ddx,ddz)}
 c.x=nx;c.z=nz;
 if(ram>.02&&CAR.on){CAR.v*=Math.max(0,1-dt*2.4);c.v*=Math.max(0,1-dt*1.2);if(T-POL.ramT>.45){POL.ramT=T;tone(120,48,.16,.14,'sawtooth');shake=Math.max(shake,.35)}}
 if(hit>.02&&Math.abs(c.v)>1){c.v*=Math.max(0,1-dt*5);c.hitT+=dt;if(c.hitT>.9){c.sk=3;c.rev=.8;c.hitT=0}}else c.hitT=Math.max(0,c.hitT-dt);
 if(sp>2)for(const n of npcs){if(n.stay||n.dead)continue;const ex=n.x-c.x,ez=n.z-c.z,e=Math.hypot(ex,ez);if(e<2.1){const k=(2.4-e)/(e||1);n.x+=ex*k;n.z+=ez*k;if(n.st!=='flee')npcScare(c.x,c.z,6)}}
 c.g.position.set(c.x,.15,c.z);c.g.rotation.y=c.yaw;c.g.rotation.z=-err*Math.min(1,sp/20)*.07}
function polBusted(){const fine=Math.min(coins,POL.stars*BALANCE.metro.police.perStar+BALANCE.metro.police.flat),stars=POL.stars;coins-=fine;LSput('duskMetroCoins',coins);POL.busted++;LSput('duskBusted',POL.busted);
 if(CAR.on)carExit();if(JOB.cur){jobEnd();JOB.streak=0}polReset();crPilesClear();const st=MAPS.metro.start||[0,14];P.pos.set(st[0],.15,st[1]);P.vel.set(0,0,0);P.vy=0;P.onGround=true;P.yaw=MAPS.metro.yaw||0;
 const f=$('sleepFade');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),900);tone(180,90,.5,.1,'sawtooth');
 msg('BUSTED!','Fine: '+csF(fine)+' coins · you were released in the city centre'+(stars>=4?' · what a chase!':''),4)}
function polReset(){for(const c of POL.cops)POL.g.remove(c.g);POL.cops.length=0;if(POL.g.parent)POL.g.parent.remove(POL.g);POL.heat=POL.stars=0;POL.bust=POL.spawnT=0;POL.tl=null;POL.cd={};const el=$('wantHud');if(el){el.classList.remove('on');el.innerHTML='';el._k=''}}
const polClear=polReset;
function polHud(){const el=$('wantHud');if(!el)return;const s=POL.stars,b=POL.bust>.15?Math.min(1,POL.bust/2.2):0,k=s+'|'+(b*25|0)+'|'+(POL.cooling?1:0);if(el._k===k)return;el._k=k;el.classList.toggle('on',s>0);if(s<=0){el.innerHTML='';return}
 let h='<div class="ws">';for(let i=0;i<5;i++)h+='<i class="'+(i<s?'f':'')+'">★</i>';h+='</div>';
 h+=b>0?'<div class="wl w2">STOP · YOU ARE BEING ARRESTED</div><div class="wb"><b style="width:'+(b*100)+'%"></b></div>':'<div class="wl">'+(POL.cooling?'LOSING THEM…':'POLICE ARE CHASING YOU')+'</div>';el.innerHTML=h}
