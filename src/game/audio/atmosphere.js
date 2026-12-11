/* ---------- map atmosphere: drifting particles, ambient sound beds, distant events ---------- */
const atmT=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})();
function atmBuild(id){for(const L of ATM.layers){scene.remove(L.pts);L.pts.geometry.dispose();L.pts.material.dispose()}ATM.layers.length=0;ATM.devils.length=0;
 const C=ATMC[id];if(!C)return;const cx=camera.position.x,cz=camera.position.z,H=26;
 for(const d of C.p){const n=Math.round((TOUCH?d.n*.5:d.n)*QCROWD()),pos=new Float32Array(n*3),ph=new Float32Array(n);for(let i=0;i<n;i++){pos[i*3]=cx+rand(-H,H);pos[i*3+1]=rand(.2,d.h);pos[i*3+2]=cz+rand(-H,H);ph[i]=rand(0,6.28)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const mat=new THREE.PointsMaterial({color:d.c,size:d.s*(TOUCH?1.4:1),map:atmT,transparent:true,opacity:d.o,depthWrite:false,sizeAttenuation:true,blending:d.add?THREE.AdditiveBlending:THREE.NormalBlending});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);ATM.layers.push({pts,d,ph,H})}}
function atmTick(dt){const C=ATMC[mapId];if(!C)return;const cx=camera.position.x,cz=camera.position.z;
 for(const L of ATM.layers){const d=L.d,a=L.pts.geometry.attributes.position.array,H=L.H,n=a.length/3,sw=d.sw;
  for(let i=0;i<n;i++){const k=i*3,ph=L.ph[i];a[k]+=(d.v[0]+Math.sin(T*.9+ph)*sw)*dt;a[k+1]+=(d.v[1]+Math.cos(T*1.3+ph)*sw*.4)*dt;a[k+2]+=(d.v[2]+Math.cos(T*.7+ph*1.3)*sw)*dt;
   let dx=a[k]-cx;if(dx>H)a[k]-=2*H;else if(dx<-H)a[k]+=2*H;let dz=a[k+2]-cz;if(dz>H)a[k+2]-=2*H;else if(dz<-H)a[k+2]+=2*H;
   if(a[k+1]>d.h){a[k+1]=.2}else if(a[k+1]<.1){a[k+1]=d.h}}
  L.pts.geometry.attributes.position.needsUpdate=true;if(d.add)L.pts.material.opacity=d.o*(.75+.25*Math.sin(T*3))}
 if(state!=='play'||inVoid)return;
 if(C.devil){ATM.dvT-=dt;if(ATM.dvT<=0){ATM.dvT=rand(9,18);const a=rand(0,6.28),r=rand(14,30);let x=clamp(P.pos.x+Math.cos(a)*r,-A+4,A-4),z=clamp(P.pos.z+Math.sin(a)*r,-A+4,A-4);ATM.devils.push({x,z,t:0,l:rand(4,6.5),vx:rand(-2,2),vz:rand(-2,2),fq:0})}
  for(let i=ATM.devils.length-1;i>=0;i--){const v=ATM.devils[i];v.t+=dt;if(v.t>v.l){ATM.devils.splice(i,1);continue}v.x+=v.vx*dt;v.z+=v.vz*dt;const k=Math.sin(Math.PI*v.t/v.l);v.fq-=dt;let m=0;
   while(v.fq<=0&&m++<4){v.fq+=TOUCH?.06:.025;const h=rand(0,6),an=rand(0,6.28)+T*6,r=(.4+h*.35)*k,q=fx(v.x+Math.cos(an)*r,Math.max(ground(v.x,v.z),0)+h,v.z+Math.sin(an)*r,-Math.sin(an)*7,rand(.8,2.2),Math.cos(an)*7,rand(.6,1),rand(.4,.8)*k,.9,3);q.col=EBRN}}}
 ATM.evT-=dt;if(ATM.evT<=0){ATM.evT=rand(C.evT[0],C.evT[1]);atmEvent(pick(C.ev))}
 if(ATM.fl>0){ATM.fl-=dt}}
try{atmBuild(mapId)}catch(e){}
/* sound */
let atmNb=null;
function atmBed(){if(!ac||!master)return;const id=mapId;if(ATM.map===id&&ATM.nodes)return;atmStop();ATM.map=id;const C=ATMC[id];if(!C)return;
 if(!atmNb){atmNb=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);const d=atmNb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.6+(Math.random()*2-1)*.4;d[i]=b*1.6}}
 const g=ac.createGain();g.gain.value=0;g.connect(MIX.amb||master);const nodes=[];
 for(const L of C.bed){const lg=ac.createGain();lg.gain.value=L.g;let src;
  if(L.t==='n'){src=ac.createBufferSource();src.buffer=atmNb;src.loop=true;const f=ac.createBiquadFilter();f.type=L.ty||'bandpass';f.frequency.value=L.f;f.Q.value=L.q||.7;src.connect(f);f.connect(lg);src.start(0,rand(0,3))}
  else{src=ac.createOscillator();src.type=L.ty||'sine';src.frequency.value=L.f;if(L.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=L.lp;src.connect(f);f.connect(lg)}else src.connect(lg);src.start()}
  nodes.push(src);if(L.lf){const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=L.lf;og.gain.value=L.ld;o.connect(og);og.connect(lg.gain);o.start();nodes.push(o)}lg.connect(g)}
 ATM.nodes=nodes;ATM.g=g}
function atmStop(){if(!ATM.nodes)return;const t=ac.currentTime,g=ATM.g,n=ATM.nodes;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.2);setTimeout(()=>{for(const s of n){try{s.stop()}catch(e){}}g.disconnect()},900);ATM.nodes=null;ATM.g=null;ATM.map=null}
setInterval(()=>{if(!ac||ac.state!=='running')return;atmBed();if(ATM.g)ATM.g.gain.setTargetAtTime(state==='play'&&!inVoid?1:state==='pause'||state==='upg'||state==='perk'||state==='gacha'?.35:.6,ac.currentTime,.6)},250);
function atmPan(v){const A=MIX.amb||master;if(!ac)return A;const p=ac.createStereoPanner?ac.createStereoPanner():null;if(!p)return A;p.pan.value=v;p.connect(A);setTimeout(()=>p.disconnect(),6000);return p}
function aT(out,f0,f1,dur,vol,type,dl=0,lp=0,bp=0){const t=ac.currentTime+dl,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.08,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 let n=o;if(lp||bp){const f=ac.createBiquadFilter();f.type=bp?'bandpass':'lowpass';f.frequency.value=bp||lp;if(bp)f.Q.value=2;o.connect(f);n=f}n.connect(g);g.connect(out);if(rvIn){const s=ac.createGain();s.gain.value=.6;g.connect(s);s.connect(rvIn)}o.start(t);o.stop(t+dur+.05)}
function aN(out,dur,f0,f1,q,vol,type='bandpass',dl=0,att=.05){const t=ac.currentTime+dl,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=atmNb||nbuf;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);f.Q.value=q;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(out);if(rvIn){const sg=ac.createGain();sg.gain.value=.5;g.connect(sg);sg.connect(rvIn)}s.start(t,rand(0,2));s.stop(t+dur+.05)}
function atmEvent(k){if(!ac||ac.state!=='running'||!atmNb)return;const o=atmPan(rand(-.8,.8));
 if(k==='howl'){aN(o,3.2,300,900,6,.06,'bandpass',0,1.2);aN(o,3,500,1300,8,.03,'bandpass',.4,1.2)}
 else if(k==='hawk'){aT(o,2600,1700,.55,.025,'sine',0,0,2200);aT(o,2500,1600,.7,.02,'sine',.7,0,2100)}
 else if(k==='siren'){const t=ac.currentTime,os=ac.createOscillator(),lf=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain(),f=ac.createBiquadFilter();os.type='triangle';os.frequency.value=720;lf.frequency.value=.45;lg.gain.value=170;lf.connect(lg);lg.connect(os.frequency);f.type='lowpass';f.frequency.value=1400;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.02,t+1.2);g.gain.linearRampToValueAtTime(.02,t+3.5);g.gain.linearRampToValueAtTime(0,t+5.5);os.connect(f);f.connect(g);g.connect(o);if(rvIn){const s=ac.createGain();s.gain.value=.8;g.connect(s);s.connect(rvIn)}os.start(t);lf.start(t);os.stop(t+5.6);lf.stop(t+5.6)}
 else if(k==='pops'){const n=2+Math.random()*4|0;for(let i=0;i<n;i++){const dl=i*rand(.12,.3);aN(o,.25,900,300,.8,.05,'lowpass',dl,.003)}}
 else if(k==='rumble'){aN(o,2.6,260,60,.6,.14,'lowpass',0,.04);aT(o,60,28,2,.06,'sine');const a=rand(0,6.28);glow(new V3(P.pos.x+Math.cos(a)*90,6,P.pos.z+Math.sin(a)*90),70,.9,0xff8a40)}
 else if(k==='creak'){aT(o,140,95,1.2,.03,'sawtooth',0,600);aT(o,190,150,.9,.015,'sawtooth',.4,500)}
 else if(k==='drip'){for(let i=0;i<3;i++)aT(o,1700,900,.09,.025,'sine',i*rand(.5,1.1))}
 else if(k==='scream'){aT(o,760,420,1.6,.012,'sawtooth',0,0,1100);aT(o,980,560,1.4,.006,'sawtooth',.1,0,1500)}
 else if(k==='slam'){aN(o,.6,400,80,.7,.12,'lowpass',0,.004);aT(o,90,40,.5,.05,'sine')}
 else if(k==='gull'){const n=2+Math.random()*3|0;for(let i=0;i<n;i++){const dl=i*rand(.25,.4);aT(o,1500,2300,.12,.022,'sawtooth',dl,0,2000);aT(o,2300,1300,.22,.02,'sawtooth',dl+.11,0,1800)}}
 else if(k==='horn'){aT(o,110,108,3,.05,'sawtooth',0,420);aT(o,165,162,3,.03,'sawtooth',0,420)}
 else if(k==='bell'){for(let i=0;i<2;i++){aT(o,880,872,1.8,.02,'sine',i*1.1);aT(o,1320,1310,1.2,.01,'sine',i*1.1)}}
 else if(k==='roar'||k==='cheer'){const v=k==='cheer'?.22:.08,d=k==='cheer'?4:2.6;aN(o,d,600,900,.6,v,'bandpass',0,.6);aN(o,d*.9,1400,2000,.8,v*.5,'bandpass',.1,.5);aN(atmPan(rand(-.8,.8)),d,500,800,.6,v*.7,'bandpass',.2,.7)}
 else if(k==='drum'){for(let i=0;i<6;i++){const dl=i*.45+(i%2?.0:0);aT(o,110,50,.35,i%3===2?.09:.06,'sine',dl);aN(o,.15,300,120,.7,.05,'lowpass',dl,.003)}}
 else if(k==='horn2'){aT(o,220,222,1.4,.03,'sawtooth',0,900);aT(o,277,279,1.4,.02,'sawtooth',.0,900);aT(o,330,332,1.8,.025,'sawtooth',1.3,900)}}
