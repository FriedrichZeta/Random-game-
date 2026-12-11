/* ---------- Metro City day and night: the sun crosses the sky, the sky/fog/lights follow it, windows and street lamps glow after dark. 1 day = 10 real minutes ---------- */
const DN={h:10,len:600,nt:0,glow:null,lensOn:false,em:null,sv:new V3(0,1,0),hv:new V3(MSUN.x,0,MSUN.z).normalize(),
 K:{day:{t:[.18,.39,.71],m:[.77,.86,.94],b:[.86,.89,.91],f:[.78,.84,.89],hs:[.87,.91,1],hg:[.38,.37,.34],hi:.95,sc:[1,.94,.85],si:1.3},
    dusk:{t:[.22,.24,.48],m:[.95,.58,.33],b:[.9,.7,.52],f:[.84,.64,.5],hs:[1,.82,.69],hg:[.29,.23,.23],hi:.72,sc:[1,.6,.31],si:1},
    night:{t:[.015,.03,.08],m:[.05,.09,.2],b:[.08,.12,.2],f:[.04,.07,.14],hs:[.32,.43,.7],hg:[.1,.11,.17],hi:.5,sc:[.55,.68,1],si:.4}}};
const dnSm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},_dc=new THREE.Color();
const dnMix=(k,w)=>{const o=[];for(let i=0;i<3;i++)o.push(DN.K.day[k][i]*w[0]+DN.K.dusk[k][i]*w[1]+DN.K.night[k][i]*w[2]);return o};
function dnMats(){if(DN.mats)return DN.mats;const M=MC,set=new Set([M.glass[0],M.off[0],M.brick[0],M.white[0],...M.stuc.map(a=>a[0]),...M.sky,M.lobby]);DN.mats=[...set];DN.shops=M.shops;return DN.mats}
function dnEmap(tex,cw,ch,pOn,all){const im=tex.image,w=im.width,h=im.height,N=TOUCH?1:3,cs=[],ds=[];
 for(let k=0;k<N;k++){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0);cs.push([c,g]);ds.push(g.getImageData(0,0,w,h))}
 const a=ds[0].data,cut=[101,62,30];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,r=a[i],gg=a[i+1],b=a[i+2];let on=0,hs=0;
  if(b>r+14&&b>=gg-6){hs=(((x/cw|0)*73856093)^((y/ch|0)*19349663))>>>0;on=all||(hs%100)<pOn*100?1:0}
  const v=.6+.4*(gg/190),cool=!all&&(Math.imul(hs^0x5bd1e995,40503)>>>20)%100<16,rk=(Math.imul(hs,2654435761)>>>24)%100,R=(cool?150:255)*v,G=(cool?188:205)*v,B=(cool?255:130)*v;
  for(let k=0;k<N;k++){const q=ds[k].data;if(on&&(all||rk<cut[k])){q[i]=R;q[i+1]=G;q[i+2]=B}else{q[i]=q[i+1]=q[i+2]=0}}}
 return ds.map((d,k)=>{cs[k][1].putImageData(d,0,0);const t=new THREE.CanvasTexture(cs[k][0]);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.copy(tex.repeat);t.anisotropy=tex.anisotropy;return t})}
function dnWin(){if(DN.em)return;DN.em=new Map();DN.st=new Map();DN.stg=0;const M=MC,cells=new Map([[M.glass[0],[64,128,.55]],[M.off[0],[128,256,.5]],[M.brick[0],[128,256,.6]],[M.white[0],[256,256,.5]],[M.lobby,[512,256,1]],...M.stuc.map(a=>[a[0],[128,256,.55]]),...M.sky.map(m=>[m,[64,128,.5]])]);
 for(const[m,[cw,ch,p]]of cells)if(m.map)DN.st.set(m,dnEmap(m.map,cw,ch,p,p>=1));for(const m of M.shops)if(m.map)DN.st.set(m,dnEmap(m.map,48,48,1,true));for(const[m,r]of DN.st){DN.em.set(m,r[0]);m.emissiveMap=r[0];m.needsUpdate=true}}
/* Grand Casino windows: by day a gold frame, sky in the glass and red velvet curtains (two kinds, mixed per window);
   at night the same curtains lit from a warm room inside. Unlit materials, so they cost nothing to light */
function casWinMats(){const mk=(v,night)=>{const c=document.createElement('canvas');c.width=96;c.height=128;const g=c.getContext('2d'),W=96,H=128,f=7;
  g.fillStyle='#c9a043';g.fillRect(0,0,W,H);g.fillStyle='#8a6a22';g.fillRect(f-2,f-2,W-2*f+4,H-2*f+4);
  let gr=g.createLinearGradient(0,f,W*.4,H-f);if(night){gr.addColorStop(0,'#ffe9b0');gr.addColorStop(.6,'#f6b860');gr.addColorStop(1,'#c9782e')}else{gr.addColorStop(0,'#c4dcef');gr.addColorStop(.5,'#7d9fbe');gr.addColorStop(1,'#3f5874')}
  g.fillStyle=gr;g.fillRect(f,f,W-2*f,H-2*f);
  if(night){g.fillStyle='rgba(255,248,220,.9)';g.beginPath();g.arc(W/2,f+18,5,0,7);g.fill();g.fillStyle='rgba(255,240,200,.35)';g.beginPath();g.arc(W/2,f+18,14,0,7);g.fill()}
  else{g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(f,H*.7);g.lineTo(W*.55,f);g.lineTo(W*.75,f);g.lineTo(f,H*.95);g.fill();g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.ellipse(W*.62,H*.3,18,5,0,0,7);g.fill()}
  const cw=v?19:11,red=night?'#d23a52':'#8e1426',fold=night?'rgba(120,10,30,.45)':'rgba(0,0,0,.3)';
  for(const s of[0,1]){const x0=s?W-f-cw:f;g.fillStyle=red;g.beginPath();g.moveTo(x0,f+10);g.lineTo(x0+cw,f+10);if(v){g.lineTo(x0+cw+(s?-2:2),H-f)}else{g.quadraticCurveTo(x0+(s?cw*.2:cw*.8),H*.55,x0+cw,H-f)}g.lineTo(x0,H-f);g.closePath();g.fill();
   g.fillStyle=fold;for(let k=1;k<4;k++)g.fillRect(x0+cw*k/4,f+10,1.5,H-2*f-10);if(!v){g.fillStyle='#e0b850';g.fillRect(x0,H*.56,cw*.7,3)}}
  if(v){g.fillStyle=night?'rgba(255,240,210,.35)':'rgba(255,255,255,.18)';g.fillRect(f+cw,f+10,W-2*f-2*cw,H-2*f-10)}
  g.fillStyle=red;g.fillRect(f,f,W-2*f,12);g.fillStyle='#e0b850';for(let x=f;x<W-f;x+=10){g.beginPath();g.arc(x+5,f+12,4,0,Math.PI);g.fill()}
  const t=new THREE.CanvasTexture(c);t.anisotropy=2;return t};
 const ms=[0,1].map(v=>{const m=new THREE.MeshBasicMaterial({map:mk(v,false)});m.userData.day=m.map;m.userData.night=mk(v,true);return m});return ms}
function casWinDN(nt){const ms=MC&&MC.cwin;if(!ms)return;const n=nt>.35;for(const m of ms){const t=n?m.userData.night:m.userData.day;if(m.map!==t)m.map=t;m.color.setScalar(n?1:Math.max(.42,1-nt*1.6))}}
function dnApply(nt){const M=MC;if(!M)return;envLevel(1-nt*.85);if(nt>.02)dnWin();casWinDN(nt);
 if(DN.em)for(const[m]of DN.em)m.emissive.setRGB(nt,nt*.95,nt*.85);
 const L=CM.lensOff;L.emissive.setRGB(nt*1,nt*.75,nt*.4);
 if(DN.glow){DN.glow.material.opacity=nt*.9;DN.glow.visible=nt>.02}}
function dnReset(){DN.nt=0;envLevel(1);casWinDN(0);skyU.nt.value=0;if(DN.em)for(const[m]of DN.em)m.emissive.setRGB(0,0,0);if(typeof CM!=='undefined'&&CM&&CM.lensOff)CM.lensOff.emissive.setRGB(0,0,0);DN.glow=null;DN.mats=null;DN.stg=0;if(DN.st)for(const[m,r]of DN.st)m.emissiveMap=r[0];if(NL){NL.pool=NL.strk=null;NL.lights.length=0;NL.P=null;NL.on=false;NL.wet=0;nlWet(0)}}
function dnClock(){const h=DN.h|0,m=(DN.h%1*60)|0;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
function dnTick(dt){skyU.tm.value+=dt;DN.h=(DN.h+dt*24/DN.len)%24;const al=(DN.h-6)/24*6.2832,e=Math.sin(al);
 DN.sv.set(DN.hv.x*Math.cos(al),e,DN.hv.z*Math.cos(al));skyU.sun.value=DN.sv;
 if(e>.03)MSUN.copy(DN.sv);else MSUN.set(-DN.sv.x,Math.max(.25,-e),-DN.sv.z).normalize();
 const day=dnSm(.12,.5,e),night=dnSm(.06,-.22,e),dusk=Math.max(0,1-day-night),w=[day,dusk,night],sum=day+dusk+night||1;w[0]/=sum;w[1]/=sum;w[2]/=sum;
 const t=dnMix('t',w),m=dnMix('m',w),b=dnMix('b',w),f=dnMix('f',w),hs=dnMix('hs',w),hg=dnMix('hg',w),sc=dnMix('sc',w);
 skyU.top.value.setRGB(...t);skyU.mid.value.setRGB(...m);skyU.bot.value.setRGB(...b);scene.fog.color.setRGB(...f);
 hemi.color.setRGB(...hs);hemi.groundColor.setRGB(...hg);hemi.intensity=DN.K.day.hi*w[0]+DN.K.dusk.hi*w[1]+DN.K.night.hi*w[2];
 sunL.color.setRGB(...sc);sunL.intensity=(DN.K.day.si*w[0]+DN.K.dusk.si*w[1]+DN.K.night.si*w[2])*(e>.03?Math.min(1,.35+e*2.5):1);
 const nt=dnSm(.1,-.12,e);skyU.nt.value=nt;if(Math.abs(nt-DN.nt)>.004||(nt===0&&DN.nt!==0)||(nt===1&&DN.nt!==1)){DN.nt=nt;dnApply(nt)}}
function mapEffects(dt){if(mapId==='metro'&&!inVoid){dnTick(dt);metroReal(dt);metroNight(dt)}carSnd(dt);if(cityDec.length)cityDecTick();if(LODD.l.length||TRE.im)LODD.tick(camera.position.x,camera.position.z);if(mapId==='port')portTick(dt);if((mapId==='port'||mapId==='metro')&&!inVoid){const M=MAPS[mapId],q=M.shR>80?10:6,sx=Math.round(P.pos.x/q)*q,sz=Math.round(P.pos.z/q)*q;sunL.target.position.set(sx,0,sz);sunL.position.copy(M.sunDir||SUN).multiplyScalar(M.shD||60).add(sunL.target.position);sunL.target.updateMatrixWorld()}for(const f of mapFx){if(f.type==='fire'){const k=.8+Math.sin(T*17+f.ph)*.12+Math.sin(T*9.3+f.ph*2)*.1;f.sp.forEach((s,i)=>{s.scale.set(f.sz[i]*k,f.sz[i]*k*1.5,1);s.position.y=f.y+i*.25+Math.sin(T*6+i+f.ph)*.05});if(f.light)f.light.intensity=1.3*k}
  else if(f.type==='flick'){const q=Math.sin(T*23+f.ph)*Math.sin(T*7.3+f.ph*2),o=Math.sin(T*.9+f.ph)>.93?.15:1,k=(.85+.15*q)*o;f.light.intensity=f.base*k;f.gs.material.opacity=.5*k}
  else if(f.type==='alarm'){f.light.intensity=(Math.sin(T*3)>.55?2.2:0)*(waveBreak>0?0:1)}
  else if(f.type==='glow'){let k=1;if(f.bad){const q=Math.sin(T*19+f.ph)*Math.sin(T*5.3+f.ph);k=q>.5?.12:1}f.s.material.opacity=f.base*k*(.92+.08*Math.sin(T*7+f.ph))}
  else if(f.type==='pond'){f.m.material.emissiveIntensity=1;f.m.material.opacity=.82+Math.sin(T*1.3)*.05}else if(f.type==='sea'){f.t.offset.x+=dt*.004;f.t.offset.y+=dt*.0016}else if(f.type==='fount')fountTick(f);else if(f.type==='casino')casinoTick(f)
  else if(f.type==='blink'){f.m.emissiveIntensity=((T*f.rate+f.ph)%1)<.5?f.base:.04}
  else if(f.type==='neon'){f.m.emissiveIntensity=Math.sin(T*.7+f.ph)>.9?(Math.sin(T*40)>0?1:.12):1}
  else{f.acc+=dt;if(f.acc>f.rate&&smokes.length<(TOUCH?28:70)){f.acc=0;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeT,transparent:true,depthWrite:false,opacity:0}));s.position.set(f.x+rand(-.3,.3),f.y,f.z+rand(-.3,.3));s.userData={l:0,m:rand(5,8),b:f.big,v:rand(.8,1.6),dx:rand(.2,.6)};s.scale.setScalar(f.big);scene.add(s);smokes.push(s)}}}
 for(let i=smokes.length-1;i>=0;i--){const s=smokes[i],u=s.userData;u.l+=dt;const k=u.l/u.m;s.position.y+=u.v*dt;s.position.x+=u.dx*dt;s.scale.setScalar(u.b*(1+k*2.5));s.material.opacity=Math.min(1,u.l*1.5)*(1-k)*.7;s.material.rotation+=dt*.2;if(k>=1){scene.remove(s);s.material.dispose();smokes.splice(i,1)}}}

