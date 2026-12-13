/* ---------- gunshot voices ----------
   Each gunshot is synthesized once, in plain JS, into a few AudioBuffer variations, then every shot plays one of them
   through a single BufferSource + gain (and the reverb send). Layers per shot: a supersonic crack (N-wave plus a
   1-5 ms high-passed snap), the body (a pitch-dropping sine thump through soft-clip saturation plus band-limited
   noise), the action (bolt, slide or pump clicks as damped metal resonances) and a low tail; the shared reverb adds
   the room. Buffers render lazily: a warm-up after the audio context exists renders one gun per tick, and a gun
   fired before its turn renders on the spot. On phones there are fewer variations and shorter tails.
   sfx.gun.v (melee whoosh) and sfx.gun.z (Storm Wyrm lightning, set in skills/storm-wyrm.js) keep their synth voices. */
const GV={b:{},ms:{},tot:0,last:{},old:{...sfx.gun},err:0,
 /* play level (after each buffer is normalized to a peak of 1) and reverb send, per voice */
 V:{p:.26,s:.125,a:.28,d:.26,g:.32,n:.32,m:.28,l:.12,k:.37,kT:.4,r:.34,sil:.22,droneShot:.09},
 RS:{p:.2,s:.12,a:.24,d:.25,g:.33,n:.42,m:.08,l:.3,k:.45,kT:.4,r:.45,sil:.05,droneShot:.05}};
let gvS=1;
const gvR=()=>{gvS^=gvS<<13;gvS^=gvS>>>17;gvS^=gvS<<5;return(gvS>>>0)/2147483648-1},gvU=(a,b)=>a+(gvR()*.5+.5)*(b-a),
 gvFt=x=>x<-3?-1:x>3?1:x*(27+x*x)/(27+9*x*x),GVSIN=new Float32Array(4097);
for(let i=0;i<=4096;i++)GVSIN[i]=Math.sin(i/4096*6.283185);
/* noise through a state-variable filter whose cutoff glides from f0 to f1 (time constant fT). ty: 0 low, 1 band, 2 high.
   fl > 0 flickers the level in 3 ms steps (fire crackle, sparks) */
function gvN(o,sr,t0,a,att,dec,f0,f1,fT,q,ty,fl=0){const n=o.length,i0=Math.max(0,t0*sr|0),aS=Math.max(1,att*sr|0);let i1=i0+aS+(dec*6*sr|0);if(i1>n)i1=n;
 const k=1/q,dk=Math.exp(-1/(dec*sr)),nyq=sr*.45;let e=0,c1=0,c2=0,a1=0,a2=0,a3=0,m=1;
 for(let i=i0;i<i1;i++){const j=i-i0;if((j&31)===0){const f=Math.min(nyq,f1+(f0-f1)*Math.exp(-j/(fT*sr))),g=Math.tan(Math.PI*f/sr);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2;
   if(fl&&(j&127)===0){const r=gvR()*.5+.5;m=1-fl+fl*r*r*2.6}}
  e=j<aS?j/aS:e*dk;const v0=gvR(),v3=v0-c2,v1=a1*c1+a2*v3,v2=c2+a2*c1+a3*v3;c1=2*v1-c1;c2=2*v2-c2;
  o[i]+=a*e*m*(ty===0?v2:ty===1?k*v1:v0-k*v1-v2)}}
/* thump: an oscillator (0 sine, 1 triangle, 2 saw) gliding f0 -> f1, enveloped, then soft-clipped with drive dr */
function gvT(o,sr,t0,a,att,dec,f0,f1,fT,dr,w=0){const n=o.length,i0=Math.max(0,t0*sr|0),aS=Math.max(1,att*sr|0);let i1=i0+aS+(dec*6*sr|0);if(i1>n)i1=n;
 const dk=Math.exp(-1/(dec*sr)),fk=Math.exp(-1/(fT*sr)),nd=a/gvFt(dr);let e=0,df=f0-f1,ph=0;
 for(let i=i0;i<i1;i++){const j=i-i0;e=j<aS?j/aS:e*dk;ph+=(f1+df)/sr;df*=fk;if(ph>=1)ph-=1;
  const x=w===0?GVSIN[ph*4096|0]:w===1?(ph<.5?4*ph-1:3-4*ph):2*ph-1;o[i]+=nd*gvFt(dr*x*e)}}
/* metal: damped resonances (bolt, slide, pump, cylinder), one per frequency, with a 10% random detune */
function gvM(o,sr,t0,a,fs,tau){const n=o.length,i0=Math.max(0,t0*sr|0);
 fs.forEach((f,q)=>{const w=6.283185*f*gvU(.92,1.08)/sr,r=Math.exp(-1/(tau*gvU(.7,1.3)*sr)),c=2*r*Math.cos(w),r2=r*r,am=a*(q?.7/q:1);let y1=0,y2=0,i1=i0+(tau*9*sr|0);if(i1>n)i1=n;
  for(let i=i0;i<i1;i++){const y=c*y1-r2*y2+(i===i0?am*Math.sin(w):0);o[i]+=y;y2=y1;y1=y}})}
/* crack: an N-wave (instant rise, linear fall through zero, instant return), width w seconds */
function gvC(o,sr,t0,a,w){const i0=t0*sr|0,W=Math.max(2,w*sr|0);for(let j=0;j<W&&i0+j<o.length;j++)o[i0+j]+=a*(1-2*j/W)}
/* recipes: f(buffer, sample rate, tail scale: 1 on desktop, shorter on phones) draws the head of each variation (every random
   draw differs between them); t() draws the long tail once per gun, shared by its variations, which keeps the render cheap */
const GVR={
 p:{L:.45,f(o,sr,T){gvC(o,sr,0,.9,gvU(.0004,.0006));gvN(o,sr,0,.8,.0003,gvU(.004,.007),7000,3500,.01,.7,2);
  gvN(o,sr,0,.95,.0008,gvU(.024,.034),gvU(1600,2000),500,.03,1,1);gvT(o,sr,0,.95,.001,gvU(.03,.04),gvU(180,205),60,.025,2.6);
  gvM(o,sr,gvU(.012,.02),.13,[2300,3700,5900],.006)},t(o,sr,T){gvN(o,sr,.005,.22,.004,.09*T,2500,300,.12,.6,0);gvT(o,sr,.004,.16,.01,.12*T,75,45,.1,1)},gl:1.6},
 s:{L:.3,f(o,sr,T){gvC(o,sr,0,.75,.0004);gvN(o,sr,0,.75,.0003,gvU(.003,.005),8000,4000,.01,.7,2);
  gvN(o,sr,0,.85,.0006,gvU(.017,.023),gvU(2000,2500),700,.02,1.1,1);gvT(o,sr,0,.75,.001,gvU(.02,.025),gvU(230,260),90,.018,3);
  gvM(o,sr,gvU(.007,.011),.1,[3100,4800],.0035)},t(o,sr,T){gvN(o,sr,.004,.15,.003,.05*T,2200,400,.07,.6,0)},gl:1.7},
 a:{L:.6,f(o,sr,T){gvC(o,sr,0,.95,gvU(.0005,.0007));gvN(o,sr,0,.8,.0003,gvU(.005,.007),7000,3000,.01,.7,2);
  gvN(o,sr,0,1,.0008,gvU(.035,.045),gvU(1300,1600),400,.035,.9,1);gvT(o,sr,0,1,.001,gvU(.045,.055),gvU(140,160),50,.03,3);
  gvT(o,sr,0,.3,.001,.03,220,80,.03,2,1);gvM(o,sr,gvU(.013,.018),.12,[1900,3100,4600],.006)},
 t(o,sr,T){gvN(o,sr,.006,.3,.005,.16*T,2000,250,.2,.6,0);gvT(o,sr,.006,.2,.015,.2*T,62,40,.15,1)},gl:1.8},
 d:{L:.7,f(o,sr,T){gvC(o,sr,0,.95,gvU(.0006,.0008));gvN(o,sr,0,.75,.0003,gvU(.005,.008),6500,3000,.01,.7,2);
  gvN(o,sr,0,1,.001,gvU(.04,.05),gvU(1100,1400),350,.04,.9,1);gvT(o,sr,0,1.05,.001,gvU(.055,.065),gvU(125,140),45,.035,3.2);
  gvT(o,sr,0,.3,.001,.04,200,70,.035,2,1);gvN(o,sr,.01,.35,.015,.08,600,200,.06,.8,0);
  gvN(o,sr,.004,.26,.01,.12*T+.04,gvU(4200,5000),2500,.15,1.2,1,.8);gvM(o,sr,gvU(.014,.02),.1,[1700,2900,4300],.006)},
 t(o,sr,T){gvN(o,sr,.008,.18,.006,.18*T,1800,220,.2,.6,0);gvT(o,sr,.008,.16,.015,.22*T,58,38,.15,1)},gl:1.8},
 g:{L:1.05,f(o,sr,T){gvC(o,sr,0,1,gvU(.0008,.001));gvN(o,sr,0,.9,.0004,gvU(.008,.011),6000,2500,.012,.7,2);
  gvN(o,sr,0,1.2,.001,gvU(.06,.075),gvU(900,1100),250,.05,.8,1);gvN(o,sr,0,.8,.002,.09,900,150,.08,.7,0);
  gvT(o,sr,0,1.3,.0015,gvU(.08,.1),gvU(100,120),38,.045,3.5);gvT(o,sr,0,.35,.001,.05,240,80,.04,2,1);
  /* pump rack: back, then forward */
  const pb=gvU(.35,.37),pf=pb+gvU(.11,.13);gvN(o,sr,pb,.25,.002,.012,2200,1800,.05,1.4,1);gvM(o,sr,pb,.2,[1500,2600,3900],.01);gvN(o,sr,pb+.005,.1,.01,.03,1200,900,.05,1,1);
  gvN(o,sr,pf,.28,.001,.015,1400,1100,.05,1.2,1);gvM(o,sr,pf,.25,[900,1800,2900],.01);gvT(o,sr,pf,.15,.001,.012,300,200,.02,1.5,1)},
 t(o,sr,T){gvN(o,sr,.01,.22,.008,.25*T,1600,180,.3,.6,0);gvT(o,sr,.01,.2,.02,.3*T,55,32,.25,1)},gl:1.8},
 n:{L:1.6,f(o,sr,T){gvC(o,sr,0,1,gvU(.0006,.0008));gvN(o,sr,0,1,.0002,gvU(.003,.005),9000,5000,.01,.7,2);gvN(o,sr,0,.7,.0005,.012,4000,2000,.02,.8,2);
  gvN(o,sr,0,1,.001,gvU(.055,.065),gvU(850,1000),250,.05,.8,1);gvT(o,sr,0,1.3,.0015,gvU(.09,.11),gvU(95,110),32,.05,4);
  /* bolt: up, back, forward, lock */
  const b=gvU(.54,.57);gvM(o,sr,b,.18,[2600,4100],.008);gvN(o,sr,b,.15,.001,.01,3000,2500,.05,1.2,1);gvN(o,sr,b+.06,.08,.02,.04,1800,1400,.05,1,1);
  gvN(o,sr,b+.17,.2,.001,.012,1800,1500,.05,1.2,1);gvM(o,sr,b+.17,.2,[1700,2900,4300],.009);gvM(o,sr,b+.25,.12,[2200,3500],.006)},
 t(o,sr,T){gvN(o,sr,.006,.18,.006,.45*T,2200,150,.5,.6,0);gvN(o,sr,gvU(.17,.21),.1,.03,.3*T,1400,200,.4,.6,0);if(T>.8)gvN(o,sr,gvU(.42,.48),.08,.04,.3,900,180,.3,.6,0);gvT(o,sr,.01,.16,.03,.5*T,46,30,.4,1)},gl:2},
 m:{L:.12,f(o,sr,T){gvC(o,sr,0,.6,.0003);gvN(o,sr,0,.5,.0002,.003,8000,4000,.01,.7,2);gvN(o,sr,0,.7,.0005,gvU(.01,.014),gvU(2200,2700),900,.015,1.1,1);
  gvT(o,sr,0,.6,.001,gvU(.013,.017),gvU(240,280),120,.015,3);gvN(o,sr,.003,.15,.003,.025*T,2000,600,.04,.6,0)},gl:1.7},
 l:{L:.35,f(o,sr,T){gvT(o,sr,0,.35,.002,.07,gvU(2000,2400),320,.05,1.5);gvT(o,sr,0,.25,.002,.09,gvU(1400,1600),280,.06,2,2);
  gvT(o,sr,.004,.1,.002,.06,2200,900,.04,1.5,1);gvN(o,sr,0,.22,.001,.03,3500,1200,.04,3,1);gvT(o,sr,0,.3,.002,.04,130,60,.04,2);
  gvT(o,sr,.06,.08,.003,.05*T,900,240,.05,2,2);gvT(o,sr,.12,.05,.003,.05*T,700,200,.05,2,2)},gl:1.4},
 k:{L:1.1,f(o,sr,T){gvC(o,sr,0,1,gvU(.0007,.0009));gvM(o,sr,0,.15,[2600,5200],.006);gvN(o,sr,0,.9,.0003,gvU(.006,.009),7000,3000,.012,.7,2);
  gvN(o,sr,0,1.1,.001,gvU(.05,.06),gvU(1000,1200),280,.045,.85,1);gvN(o,sr,0,.6,.002,.07,800,150,.07,.7,0);
  gvT(o,sr,0,1.3,.0015,gvU(.085,.1),gvU(108,122),34,.05,4);gvT(o,sr,0,.3,.001,.05,220,70,.04,2,1)},
 t(o,sr,T){gvN(o,sr,.006,.19,.006,.38*T,2600,200,.4,.6,0);gvN(o,sr,gvU(.22,.26),.08,.03,.25*T,1600,250,.3,.6,0);gvT(o,sr,.01,.16,.03,.4*T,48,30,.3,1)},gl:2},
 kT:{L:.7,f(o,sr,T){gvN(o,sr,0,.55,.002,.25*T,7000,3000,.3,.9,2,1);gvN(o,sr,0,.3,.002,.12,3500,1500,.15,2,1,.9);
  gvT(o,sr,0,.12,.002,.15,1900,180,.12,2,2)},t(o,sr,T){gvN(o,sr,.03,.5,.04,.25*T,300,80,.3,.7,0);gvT(o,sr,.03,.4,.02,.35*T,60,30,.3,1.2)},gl:1.5},
 r:{L:1,f(o,sr,T){gvC(o,sr,0,.6,.001);gvN(o,sr,0,.5,.0005,.01,5000,2000,.02,.7,2);gvT(o,sr,0,1,.002,.06,gvU(85,95),40,.05,2.5);
  gvN(o,sr,0,.6,.03,.35*T,gvU(550,650),2400,.25,1.2,1)},
 t(o,sr,T){gvN(o,sr,0,.35,.02,.3*T,1200,300,.3,.6,0,.5);
  gvT(o,sr,0,.35,.01,.3*T,70,35,.3,1);gvT(o,sr,0,.2,.005,.2*T,300,90,.2,2,1)},gl:1.6},
 sil:{L:.25,f(o,sr,T){gvT(o,sr,0,.7,.0015,.02,gvU(150,170),70,.02,2);gvN(o,sr,0,.6,.001,gvU(.02,.03),1200,400,.03,.7,0);gvN(o,sr,0,.25,.0002,.002,6000,4000,.01,.7,2);
  const c=gvU(.01,.014);gvM(o,sr,c,.3,[2900,4600,6800],.004);gvN(o,sr,c,.2,.0003,.006,3500,3000,.05,1.2,1);gvM(o,sr,c+gvU(.022,.028),.15,[1800,3100],.005)},gl:1.4},
 droneShot:{L:.15,f(o,sr,T){gvT(o,sr,0,.3,.001,.03,1600,700,.03,2,2);gvN(o,sr,0,.25,.0005,.015,3500,2500,.02,.8,2);gvT(o,sr,0,.3,.001,.015,200,100,.015,2)},gl:1.4}};
const GVN=TOUCH?{m:2,s:2,a:2,d:2,p:2,l:2}:{m:4,s:4,a:4,d:4,p:4,l:3};
function gvMake(k){const r=GVR[k];if(!r||!ac)return false;const t0=performance.now(),sr=ac.sampleRate,T=TOUCH?.55:1,L=r.L*(TOUCH?Math.max(.6,T+.15):1),n=Math.ceil(L*sr),out=[];
 try{let tl=null;if(r.t){gvS=k.charCodeAt(0)*31337+7;tl=new Float32Array(n);r.t(tl,sr,T)}
  for(let v=0;v<(GVN[k]||(TOUCH?1:3));v++){gvS=(k.charCodeAt(0)*7919+v*104729+(k.length<<20))>>>0||1;const b=ac.createBuffer(1,n,sr),o=b.getChannelData(0);if(tl)o.set(tl);r.f(o,sr,T);
   /* 25 Hz DC block, glue saturation, normalize to a peak of 1, 4 ms fade at the end */
   const R=1-6.283185*25/sr;let x1=0,y1=0,pk=0;for(let i=0;i<n;i++){const x=o[i],y=x-x1+R*y1;x1=x;y1=y;const z=gvFt(y*r.gl);o[i]=z;const az=z<0?-z:z;if(az>pk)pk=az}
   const s=pk>0?1/pk:1,fd=Math.min(n,sr*.004|0);for(let i=0;i<n;i++)o[i]*=s;for(let i=0;i<fd;i++)o[n-1-i]*=i/fd;
   out.push(b)}}catch(e){GV.err++;return false}
 GV.b[k]=out;GV.ms[k]=performance.now()-t0;GV.tot+=GV.ms[k];return true}
function gvPlay(k){if(!ac)return;if(!GV.b[k]&&!gvMake(k)){const f=GV.old[k];if(f)f();return}const v=GV.V[k];if(!vOK(k==='droneShot'?v:.3))return;
 const L=GV.b[k];let i=L.length>1?Math.random()*L.length|0:0;if(L.length>1&&i===GV.last[k])i=(i+1)%L.length;GV.last[k]=i;
 AV++;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=L[i];s.playbackRate.value=rand(.96,1.04);g.gain.value=v;s.connect(g);g.connect(OB||master);
 const o=RS;RS=GV.RS[k];try{rvSend(g)}finally{RS=o}s.onended=()=>{AV--;try{g.disconnect()}catch(e){}};s.start()}
for(const k of Object.keys(GVR))sfx.gun[k]=()=>gvPlay(k);
/* warm-up: once the audio context exists, render one gun per tick so the first shot of each gun does not stall a frame */
{const q=Object.keys(GVR),id=setInterval(()=>{if(!ac)return;const k=q.find(k=>!GV.b[k]);if(!k||GV.err>3){clearInterval(id);return}gvMake(k)},150)}
/* tests: render stats, timing of a full rebuild, raw samples, a level check through an offline context, and firing a given gun */
window.__duskGun={stats:()=>({tot:+GV.tot.toFixed(1),ms:Object.fromEntries(Object.entries(GV.ms).map(([k,v])=>[k,+v.toFixed(2)])),err:GV.err,
  b:Object.fromEntries(Object.entries(GV.b).map(([k,L])=>[k,L.map(b=>{const d=b.getChannelData(0);let p=0,s=0;for(const x of d){const a=Math.abs(x);if(a>p)p=a;s+=x*x}return{dur:+b.duration.toFixed(3),peak:+p.toFixed(3),rms:+Math.sqrt(s/d.length).toFixed(4)}})]))}),
 rebuild(){if(!ac)initAudio();GV.b={};GV.ms={};GV.tot=0;const t=performance.now();for(const k of Object.keys(GVR))gvMake(k);return{wall:+(performance.now()-t).toFixed(1),keys:Object.keys(GV.b).length}},
 data:(k,i)=>GV.b[k]&&GV.b[k][i]?{sr:GV.b[k][i].sampleRate,d:Array.from(GV.b[k][i].getChannelData(0))}:null,
 /* plays one voice (old synth or new buffer) into an offline context and measures what reaches the effects bus */
 async level(k,old){if(!ac)initAudio();if(!old&&!GV.b[k])gvMake(k);const sr=ac.sampleRate,off=new OfflineAudioContext(1,sr*2|0,sr),m=off.createGain();m.connect(off.destination);
  const s={ac,master,rvIn,OB,rnd:Math.random},a0=AV;ac=off;master=m;rvIn=null;OB=null;if(!old)Math.random=()=>.5;try{(old?GV.old[k]:sfx.gun[k])()}finally{ac=s.ac;master=s.master;rvIn=s.rvIn;OB=s.OB;Math.random=s.rnd}
  /* the offline voices end later and run AV-- on the live counter: take them off now and give the decrements back after */
  const nv=AV-a0;AV-=nv;const d=(await off.startRendering()).getChannelData(0);await new Promise(r=>setTimeout(r,100));AV+=nv;const W=(a,b)=>{let q=0;b=Math.min(d.length,b*sr|0);for(let i=a*sr|0;i<b;i++)q+=d[i]*d[i];return Math.sqrt(q/((b-(a*sr|0))||1))};let p=0;for(const x of d)p=Math.max(p,Math.abs(x));
  return{peak:+p.toFixed(3),rms50:+W(0,.05).toFixed(4),rms300:+W(0,.3).toFixed(4)}},
 fire(id){if(!W[id])return null;if(!inv.includes(id))inv.push(id);equip(id);swapT=0;fireCD=0;reloading=0;ammoOf[id]=W[id].mag;const e0=GV.err;fire();return{cur,snd:W[cur].snd,err:GV.err-e0,av:AV}}};
