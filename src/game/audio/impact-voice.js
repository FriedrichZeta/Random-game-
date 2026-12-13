/* ---------- impact voice: explosions, bullet impacts, ground pound, stomps, landings, zombie deaths and bites ----------
   Each sound is rendered once into a few AudioBuffers (2-4 variations; 2 on phones, with shorter tails) by small DSP in JS:
   filtered noise layers, swept sines, damped resonators (modes and debris grains) and soft saturation. Rendering starts in
   small pieces after the audio context exists; a sound asked for before its turn is rendered on the spot. One buffer plays as
   one voice (AV), so a heavier sound costs fewer voices than the old stacks of oscillators and noise. */
const IV={b:{},ms:{},lv:{},lt:{f:-1,s:-1},n:{f:0,s:0,drop:0},sch:0,old:{},
 /* rendered at the context rate divided by D: the explosion, ground pound, stomp and death have little above 11 kHz */
 D:{boom:2,shock:2,stomp:2,die:2},
 N:{boom:3,flesh:4,concrete:3,metal:3,wood:3,sand:3,dirt:3,water:2,shock:2,stomp:3,land:3,die:3,bite:3},
 /* playback gain per sound: matched to the old sounds' level (tests: __duskImpact.level) */
 G:{boom:.9,flesh:.34,surf:.26,shock:.31,stomp:.13,land:.15,die:.22,bite:.39},
 /* surface hits by material, so concrete, metal and sand sit at a similar loudness */
 M:{concrete:1.4,metal:.75,wood:1,sand:1.1,dirt:1.1,water:1}};
/* what a bullet hits, from the footstep surfaces */
const IVSF={stone:'concrete',asph:'concrete',tile:'concrete',void:'concrete',metal:'metal',dock:'metal',wood:'wood',sand:'sand',grass:'dirt',carpet:'dirt',water:'water'};
let ivS=1;const ivU=()=>{ivS^=ivS<<13;ivS^=ivS>>>17;ivS^=ivS<<5;return(ivS>>>0)/4294967296},ivN=()=>ivU()*2-1,ivR=(a,b)=>a+(b-a)*ivU();
/* a state-variable filter (TPT) with cutoff sweeps; .c keeps filtered white noise near the same loudness whatever the band */
function ivF(){return{a:0,b:0,g1:0,g2:0,g3:0,k:1,c:1,lp:0,bp:0,hp:0}}
function ivFs(f,fc,q,sr,ty){fc=Math.min(Math.max(fc,20),sr*.45);const g=Math.tan(Math.PI*fc/sr),k=1/q;f.g1=1/(1+g*(g+k));f.g2=g*f.g1;f.g3=g*f.g2;f.k=k;
 const bw=ty===0?fc:ty===1?fc/q:sr*.5-fc;f.c=.87*Math.sqrt(sr*.5/Math.max(bw,40))}
function ivFt(f,x){const v3=x-f.b,v1=f.g1*f.a+f.g2*v3,v2=f.b+f.g2*f.a+f.g3*v3;f.a=2*v1-f.a;f.b=2*v2-f.b;f.lp=v2;f.bp=f.k*v1;f.hp=x-f.k*v1-v2}
/* filtered noise: type 0 lowpass, 1 bandpass, 2 highpass; cutoff sweeps from f0 to f1 over dur; attack, exponential decay;
   am [seconds, depth, smoothing]: a slow random swell (a rolling rumble) or a fast rough one (tearing) */
function ivNz(o,sr,t0,dur,ty,f0,f1,q,amp,atk,dec,am){const i0=t0*sr|0,n=Math.min(o.length-i0,dur*sr|0,(atk+dec*9)*sr|0),lr=Math.log(f1/f0),ai=Math.max(1,atk*sr|0),dk=Math.exp(-1/(dec*sr)),k=1/q,cm=.87*Math.sqrt(sr*.5);
 let m=1,mt=0,mv=1,e=0,ga=0,s1=0,s2=0,g1=0,g2=0,g3=0,r=ivS;
 for(let i=0;i<n;i++){if((i&31)===0){const fc=Math.min(Math.max(f0*Math.exp(lr*i/n),20),sr*.45),g=Math.tan(Math.PI*fc/sr);g1=1/(1+g*(g+k));g2=g*g1;g3=g*g2;
   ga=cm/Math.sqrt(Math.max(ty===0?fc:ty===1?fc*k:sr*.5-fc,40))*amp;if(am){if(--mt<=0){ivS=r;mt=(am[0]*sr*ivR(.5,1.5))>>5;mv=1-am[1]*ivU();r=ivS}m+=(mv-m)*am[2]}}
  r^=r<<13;r^=r>>>17;r^=r<<5;const x=(r>>>0)*4.656612873e-10-1,v3=x-s2,v1=g1*s1+g2*v3,v2=s2+g2*s1+g3*v3;s1=2*v1-s1;s2=2*v2-s2;
  e=i<ai?i/ai:i===ai?1:e*dk;o[i0+i]+=(ty===0?v2:ty===1?k*v1:x-k*v1-v2)*ga*e*m}ivS=r}
/* a sine (or saw with w=1) whose pitch falls from f0 toward f1 with time constant tau */
function ivSn(o,sr,t0,dur,f0,f1,tau,amp,atk,dec,w){const i0=t0*sr|0,n=Math.min(o.length-i0,dur*sr|0,(atk+dec*9)*sr|0),ai=Math.max(1,atk*sr|0),dk=Math.exp(-1/(dec*sr)),kx=Math.exp(-1/(tau*sr)),df=(f0-f1)/sr,b=f1/sr;let ph=ivU(),x=1,e=0;
 for(let i=0;i<n;i++){ph+=b+df*x;x*=kx;if(ph>1)ph-=1;e=i<ai?i/ai:i===ai?1:e*dk;o[i0+i]+=(w?2*ph-1:Math.sin(6.2832*ph))*amp*e}}
/* a damped resonator struck once: modes of metal and wood, debris grains, clods */
function ivRg(o,sr,t0,f,amp,dec){const i0=t0*sr|0;if(i0>=o.length)return;const w=6.2832*Math.min(f,sr*.45)/sr,r=Math.exp(-1/(dec*sr)),c=2*r*Math.cos(w),r2=r*r,n=Math.min(o.length-i0,dec*sr*5.5|0);
 let y1=amp*Math.sin(w),y2=0;for(let i=1;i<n;i++){o[i0+i]+=y1;const y=c*y1-r2*y2;y2=y1;y1=y}}
/* crackle: grains at `rate` per second that thin out with time constant tau, pitched between fl and fh */
function ivCk(o,sr,t0,dur,rate,tau,fl,fh,amp,d0,d1){let t=t0;const e=t0+dur;for(let k=0;k<600;k++){const r=rate*Math.exp(-(t-t0)/tau);if(r<.5)break;t+=-Math.log(1-ivU()*.999)/r;if(t>=e)break;
 ivRg(o,sr,t,fl*Math.pow(fh/fl,ivU()),amp*Math.exp(-(t-t0)/tau)*ivR(.25,1)*(ivU()<.5?-1:1),ivR(d0,d1))}}
/* a short click: highpassed noise a few ms long */
function ivCl(o,sr,t0,amp,dec,f){ivNz(o,sr,t0,dec*9,2,f||3000,f||3000,.7,amp,.0002,dec)}
function ivPk(o,a=0,b=o.length){let p=0;for(let i=a;i<b;i++){const v=o[i]<0?-o[i]:o[i];if(v>p)p=v}return p}
/* soft saturation of a layer normalised to 1 (a rational tanh): more weight and harmonics in the low end without a hard edge */
const ivTh=x=>x>3?1:x<-3?-1:x*(27+x*x)/(27+9*x*x);
function ivSat(o,d){const p=ivPk(o)||1,g=d/p,k=1/ivTh(d);for(let i=0;i<o.length;i++)o[i]=ivTh(o[i]*g)*k}
/* the low layers (under ~500 Hz) are rendered at a quarter of the rate, saturated, then mixed in with linear interpolation: 4x cheaper */
function ivLo(o,sr,dur,fn,d,a){const ls=sr/4,l=ivA(ls,dur);fn(l,ls);if(d)ivSat(l,d);const n=Math.min(o.length,(l.length-1)*4);for(let i=0;i<n;i++){const j=i>>2,u=(i&3)*.25;o[i]+=(l[j]+(l[j+1]-l[j])*u)*a}}
/* end: peak to .9, the last 12% faded out */
function ivFin(o,sr){const p=ivPk(o)||1,g=.9/p,fd=Math.min(o.length,Math.max(sr*.012,o.length*.12)|0);for(let i=0;i<o.length;i++)o[i]*=g;for(let i=0;i<fd;i++){const u=i/fd;o[o.length-1-i]*=u*u}return o}
const ivA=(sr,s)=>new Float32Array(Math.max(1,s*sr|0));
/* ---------- the sounds. v: variation, L: tail length (1 desktop, .6 phones) ---------- */
const IVD={
 /* explosion: pressure crack, saturated low boom, crack of the blast body, a ground slap, debris crackle and falling chunks, then a long rolling rumble */
 boom(v,sr,L){const o=ivA(sr,.6+2.3*L),fb=ivR(.85,1.15);
  for(let i=0;i<sr*.0016;i++)o[i]+=Math.sin(Math.PI*i/(sr*.0016));for(let i=0;i<sr*.004;i++)o[(sr*.0016|0)+i]-=.55*Math.sin(Math.PI*i/(sr*.004));
  ivCl(o,sr,0,1.1,.004,1800);ivNz(o,sr,0,.6,1,2400*fb,500,.6,.9,.0008,.06);ivNz(o,sr,.004,.4,0,5000,900,.7,.35,.001,.03);
  ivLo(o,sr,1.5,(l,s)=>{ivSn(l,s,0,1.5,92*fb,29*fb,.11,1,.0015,.42);ivNz(l,s,0,1.4,0,420,85,.8,1.3,.002,.3)},2.6,.95);
  ivNz(o,sr,ivR(.07,.11),.5,1,700*fb,250,.9,.35,.004,.07);
  ivCk(o,sr,.05,1.5*L,ivR(220,300),.28*L,900,5200,.28,.0015,.006);ivCk(o,sr,.03,.4,500,.06,2500,8000,.18,.0008,.002);
  for(let k=0,m=4+(ivU()*4|0);k<m;k++){const t=ivR(.3,1.7*L);ivRg(o,sr,t,ivR(140,420),ivR(.08,.2),ivR(.012,.03));ivCk(o,sr,t,.15,300,.03,1500,4500,.08,.001,.004)}
  ivLo(o,sr,2.55*L,(l,s)=>ivNz(l,s,.02,2.5*L,0,280,65,.6,.5,.09,.75*L,[.16,.6,.12]),0,1);return ivFin(o,sr)},
 /* bullet into a body: a low thump, a wet splat and a couple of squelches */
 flesh(v,sr){const o=ivA(sr,.26),fb=ivR(.85,1.2);
  ivLo(o,sr,.2,(l,s)=>{ivSn(l,s,0,.2,155*fb,58*fb,.025,1,.0006,.05);ivNz(l,s,0,.15,0,700,250,.8,.8,.0008,.03)},1.8,.85);
  ivNz(o,sr,0,.18,1,1500*fb,480,1.1,.8,.0006,.03);ivNz(o,sr,.001,.05,1,2600,2200,2,.25,.0004,.008);
  for(let k=0,m=2+(ivU()*2|0);k<m;k++)ivNz(o,sr,ivR(.012,.07),.08,0,ivR(700,1300),300,1.4,ivR(.15,.3),.002,.014);return ivFin(o,sr)},
 /* concrete and stone: a hard crack, a gritty body, crumbs falling and a breath of dust */
 concrete(v,sr,L){const o=ivA(sr,.25+.12*L),fb=ivR(.85,1.2);ivCl(o,sr,0,1,.0018,3600);ivNz(o,sr,0,.15,1,2700*fb,1100,1,.7,.0004,.022);
  ivSn(o,sr,0,.1,190*fb,90,.02,.3,.0005,.022);ivCk(o,sr,.012,.25*L+.05,ivR(110,170),.08,2000,7000,.22,.0007,.003);ivNz(o,sr,.004,.3*L,2,4200,4200,.7,.07,.012,.07);return ivFin(o,sr)},
 /* metal: a sharp tick, inharmonic ringing modes (two of them beating) and a low clank */
 metal(v,sr,L){const o=ivA(sr,.25+.45*L),f=ivR(900,1700);ivCl(o,sr,0,.9,.0015,5000);ivNz(o,sr,0,.05,1,3200,2400,1.2,.3,.0003,.008);
  const md=[[1,.5,.26],[1.013,.3,.3],[2.76,.35,.17],[5.4,.2,.09],[8.93,.12,.05]];for(const m of md)ivRg(o,sr,0,f*m[0]*ivR(.98,1.02),m[1],m[2]*L+.03);
  ivRg(o,sr,0,ivR(360,480),.3,.05);return ivFin(o,sr)},
 /* wood: a hollow thock, a few short modes and splinters */
 wood(v,sr,L){const o=ivA(sr,.3),f=ivR(260,420);ivNz(o,sr,0,.04,1,2500,2000,1,.5,.0003,.003);
  for(const m of[[1,.6,.045],[2.3,.32,.026],[4.1,.16,.016]])ivRg(o,sr,0,f*m[0]*ivR(.97,1.03),m[1],m[2]);ivNz(o,sr,0,.15,0,1500,700,.8,.4,.0005,.02);
  ivCk(o,sr,.008,.12*L+.04,ivR(70,110),.04,1500,4500,.22,.0008,.003);return ivFin(o,sr)},
 /* sand: a soft puff without a hard edge, then fine grains trickling down */
 sand(v,sr,L){const o=ivA(sr,.2+.18*L);ivNz(o,sr,0,.22,0,2300,600,.7,.65,.003,.04);ivSn(o,sr,0,.1,95,50,.03,.25,.002,.03);
  ivCk(o,sr,.02,.3*L,ivR(260,360),.1*L+.02,3000,8000,.06,.0004,.0012);ivNz(o,sr,.01,.3*L,2,5000,5000,.7,.1,.012,.09*L);return ivFin(o,sr)},
 /* earth, grass and carpet: a dull thud and a few clods */
 dirt(v,sr,L){const o=ivA(sr,.18+.1*L);ivNz(o,sr,0,.2,0,1200,400,.8,.6,.0008,.03);ivSn(o,sr,0,.12,115,60,.025,.4,.0008,.03);
  for(let k=0;k<3;k++)ivRg(o,sr,ivR(.02,.12*L+.02),ivR(300,700),ivR(.08,.16),.008);ivCk(o,sr,.01,.15,ivR(50,80),.05,1200,3500,.1,.001,.004);return ivFin(o,sr)},
 /* water: a slap, a rising bubble plop, spray and droplets */
 water(v,sr,L){const o=ivA(sr,.2+.3*L);ivCl(o,sr,0,.4,.006,2500);
  {const n=sr*.05|0;let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=(300*Math.pow(3.6,t/.04))/sr;o[i]+=Math.sin(6.2832*ph)*.5*Math.min(1,t/.001)*Math.exp(-t/.022)}}
  ivNz(o,sr,.002,.45*L,1,4200,3000,.6,.32,.005,.09*L);
  for(let k=0,m=5+(ivU()*4|0);k<m;k++){const t0=ivR(.04,.4*L),f0=ivR(900,2800),n=sr*.03|0,i0=t0*sr|0,a=ivR(.05,.15);let ph=0;
   for(let i=0;i<n&&i0+i<o.length;i++){const t=i/sr;ph+=f0*(1+.6*t/.015)/sr;o[i0+i]+=Math.sin(6.2832*ph)*a*Math.min(1,t/.0008)*Math.exp(-t/.008)}}return ivFin(o,sr)},
 /* ground pound: a crack, a saturated sub drop, a shockwave whoosh outward, the ground breaking, a sizzle and a rumble */
 shock(v,sr,L){const o=ivA(sr,.6+1.2*L);ivCl(o,sr,0,.8,.003,2200);ivNz(o,sr,0,.2,1,1300,700,.8,.6,.0006,.022);
  ivLo(o,sr,1.2,(l,s)=>{ivSn(l,s,0,1.2,112,29,.15,1,.002,.45);ivNz(l,s,0,1.1,0,320,60,.8,1.1,.003,.3)},2.3,1);
  ivNz(o,sr,.01,.8,1,2600,350,1.2,.28,.03,.22);ivCk(o,sr,.02,.6*L+.1,ivR(140,190),.16*L,800,3500,.22,.0015,.006);
  ivNz(o,sr,.01,.5,2,3500,3500,.6,.12,.01,.18);ivLo(o,sr,1.55*L,(l,s)=>ivNz(l,s,.05,1.5*L,0,170,50,.6,.4,.12,.55*L,[.2,.5,.12]),0,1);return ivFin(o,sr)},
 /* a giant's footfall: a heavy saturated low thud, a slap and loose debris */
 stomp(v,sr,L){const o=ivA(sr,.35+.25*L),fb=ivR(.9,1.12);ivLo(o,sr,.6,(l,s)=>{ivSn(l,s,0,.6,76*fb,33*fb,.08,1,.002,.17);ivNz(l,s,0,.5,0,270,80,.8,1,.003,.11)},2.1,1);
  ivNz(o,sr,0,.1,1,720,500,.8,.32,.001,.02);ivCk(o,sr,.03,.35*L,ivR(50,80),.1*L,1000,3200,.12,.001,.005);return ivFin(o,sr)},
 /* landing: body weight into the legs, the gear rattling and a bit of cloth */
 land(v,sr,L){const o=ivA(sr,.25+.1*L);ivLo(o,sr,.25,(l,s)=>{ivSn(l,s,0,.25,122,55,.04,1,.001,.06);ivNz(l,s,0,.2,0,500,150,.8,.75,.0015,.05)},1.6,1);
  ivCk(o,sr,.005,.12,ivR(100,150),.04,2000,5000,.09,.0008,.003);ivNz(o,sr,.004,.12,1,1800,1500,.8,.12,.01,.05);return ivFin(o,sr)},
 /* a zombie's death: a gurgling groan through falling vowel formants that chokes off, and the body dropping */
 die(v,sr,L){const o=ivA(sr,.7+.3*L),gd=Math.min(o.length/sr,.62+.18*L),fa=ivR(.9,1.15),f0=ivR(118,150),ar=ivR(18,30),vr=ivR(6,10),td=ivR(.3,.42);
  ivLo(o,sr,gd+.01,(l,s)=>{const n=gd*s|0,F1=ivF(),F2=ivF();let ph=0,ap=0;for(let i=0;i<n;i++){const t=i/s,u=t/gd;if((i&7)===0){ivFs(F1,(640-260*u)*fa,6,s,1);ivFs(F2,(1120-360*u)*fa,8,s,1)}
   const f=f0*(1-.55*u)*(1+.04*Math.sin(6.2832*vr*t)+.03*ivN());ph+=f/s;if(ph>1)ph-=1;ap+=(ar*(1+u))/s;
   const x=(2*ph-1)*.8+ivN()*.25,env=Math.min(1,t/.03)*(u<.75?1-.4*u:(1-u)/.25*.7),am=.6+.4*Math.sin(6.2832*ap);
   ivFt(F1,x);ivFt(F2,x);l[i]+=(F1.bp+.6*F2.bp+.08*x)*env*am*.9}
   ivSn(l,s,td,.25,110,48,.04,.55,.001,.07);ivNz(l,s,td,.2,0,650,250,.8,.4,.001,.05)},0,1);
  ivNz(o,sr,0,gd,1,1200,800,.8,.12,.05,.3);ivNz(o,sr,td+.004,.08,1,1100,800,1,.22,.0006,.025);return ivFin(o,sr)},
 /* a bite: teeth snapping twice, a wet tear, crunching and a short growl */
 bite(v,sr,L){const o=ivA(sr,.3+.05*L);ivCl(o,sr,0,.8,.003,3500);ivNz(o,sr,.012,.03,1,2800,2800,2,.5,.0003,.004);
  ivNz(o,sr,.006,.25,1,1300,700,1.2,.5,.004,.06,[.012,.8,.5]);ivCk(o,sr,.01,.16,ivR(220,300),.05,1500,5000,.2,.0006,.003);
  ivSn(o,sr,.005,.2,ivR(100,125),80,.1,.22,.01,.08,1);ivSn(o,sr,0,.1,200,80,.02,.3,.0008,.03);return ivFin(o,sr)}};
/* render a sound's variations into AudioBuffers (once) */
function ivGet(k){if(IV.b[k])return IV.b[k];if(!ac||!IVD[k])return null;const t0=performance.now(),sr=ac.sampleRate/(IV.D[k]||1),L=TOUCH?.6:1,n=TOUCH?Math.min(2,IV.N[k]):IV.N[k],out=[],ds=[];
 try{for(let v=0;v<n;v++){ivS=(k.length*7919+v*104729+13)|0;for(let j=0;j<4;j++)ivU();ds.push(IVD[k](v,sr,L))}
  /* the variations at the same loudness (RMS of their first 400 ms), not just the same peak */
  const rm=ds.map(d=>{const m=Math.min(d.length,sr*.4|0);let e=0;for(let i=0;i<m;i++)e+=d[i]*d[i];return Math.sqrt(e/m)||1}),av=rm.reduce((a,b)=>a+b,0)/rm.length;
  ds.forEach((d,v)=>{const g=Math.min(av/rm[v],.98/(ivPk(d)||1));for(let i=0;i<d.length;i++)d[i]*=g;const b=ac.createBuffer(1,d.length,sr);if(b.copyToChannel)b.copyToChannel(d,0);else b.getChannelData(0).set(d);out.push(b)})}
 catch(e){IV.ms[k]=-1;return IV.b[k]=null}
 IV.ms[k]=performance.now()-t0;return IV.b[k]=out}
/* pre-render after the audio context exists, one sound per task so no frame takes the whole cost (water waits until it is needed) */
function ivSched(){if(IV.sch||!ac)return;IV.sch=1;const q=['flesh','concrete','land','metal','sand','dirt','wood','bite','stomp','die','boom','shock'];
 const step=()=>{const k=q.shift();if(!k)return;ivGet(k);setTimeout(step,30)};setTimeout(step,50)}
{const o=initAudio;initAudio=function(){const r=o.apply(this,arguments);try{ivSched()}catch(e){}return r}}
/* play one buffer as one voice into the current output (OB or master) with the current reverb send; o.lp: a lowpass for distance */
function ivPlay(k,vol,o={}){if(!ac)return null;const set=ivGet(k);if(!set||!set.length)return null;if(vol<.005||!vOK(vol))return 0;
 let i=o.i!=null?o.i%set.length:Math.random()*set.length|0;if(set.length>1&&i===IV.lv[k])i=(i+1)%set.length;IV.lv[k]=i;
 AV++;const t=ac.currentTime+(o.dl||0),s=ac.createBufferSource(),g=ac.createGain();s.buffer=set[i];s.playbackRate.value=(o.rate||1)*PJ;g.gain.value=vol;
 let n=s;if(o.lp&&o.lp<16000){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;f.Q.value=.5;s.connect(f);n=f}
 n.connect(g);g.connect(OB||master);rvSend(g);s.onended=()=>{AV--;try{g.disconnect()}catch(e){}};s.start(t);return s}
/* ---------- the sfx entries (same signatures; the old ones stay as a fallback if a buffer cannot be made) ---------- */
for(const k of['boom','shock','stomp','land','die','bite'])IV.old[k]=sfx[k];
sfx.boom=function(pos){let k=1,cut=14000,d=0;if(pos){d=pos.distanceTo(camera.position);k=Math.max(.2,1-d/80);cut=Math.max(300,18000/(1+d*.15))}
 /* far away: quieter, duller and a little slower (the low end carries, the crack does not) */
 gs(.5,()=>{if(ivPlay('boom',IV.G.boom*k,{lp:cut,rate:1-Math.min(.1,d/400)})===null)IV.old.boom(pos)},.05)};
sfx.shock=function(){gs(.35,()=>{if(ivPlay('shock',IV.G.shock)===null)IV.old.shock()},.03)};
sfx.stomp=function(){gs(.25,()=>{if(ivPlay('stomp',IV.G.stomp)===null)IV.old.stomp()},.06)};
sfx.land=function(k){k=k||0;if(ivPlay('land',IV.G.land*k,{rate:1.06-.12*k})===null)return IV.old.land(k);try{stepSnd(stepSurf(),Math.min(1.6,.6+k))}catch(e){}};
sfx.die=function(s){s=s||1;if(ivPlay('die',IV.G.die*clamp(1-.33*(s-1),.7,1.15),{rate:clamp(1/s,.55,1.3)})===null)IV.old.die(s)};
sfx.bite=function(){gs(.1,()=>{if(ivPlay('bite',IV.G.bite)===null)IV.old.bite()},.08)};
/* ---------- bullet impacts: at most one flesh and one surface sound per 30 ms, only within 40 m, placed in 3D ---------- */
function ivNear(p,ch){if(!ac||state!=='play')return -1;const now=performance.now();if(now-IV.lt[ch]<30||AV>AVMAX-4){IV.n.drop++;return -1}
 const c=camera.position,d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(d>40)return -1;IV.lt[ch]=now;IV.n[ch]++;return d}
function ivAt(p,fn){const q={x:p.x,y:p.y,z:p.z};if(typeof s3==='function')s3(q,fn,{ref:3,roll:1,dur:.7});else fn()}
/* which material a bullet hit: the floor by the footstep surfaces, a wall by the box it is in (crates are wood, port containers metal) */
function ivMat(p,n){if(inVoid)return'concrete';if(!n||n.y>.6)return IVSF[stepSurf(p.x,p.z,p.y+.02)]||'concrete';let b=null;
 for(const q of boxes)if(p.x>=q.x0-.08&&p.x<=q.x1+.08&&p.z>=q.z0-.08&&p.z<=q.z1+.08&&p.y<=q.top+.08&&p.y>=(q.y0||0)-.08){b=q;break}
 if(b&&b.sf)return IVSF[b.sf]||'concrete';if(mapId==='port'&&b&&Math.max(b.x1-b.x0,b.z1-b.z0)<14)return'metal';return'concrete'}
function ivSurf(p,n,dmg,mat){const d=ivNear(p,'s');if(d<0)return;const m=mat||ivMat(p,n),v=IV.G.surf*(IV.M[m]||1)*clamp(.55+(dmg||20)/90,.55,1.25);
 const rate=m==='concrete'&&mapId==='desert'?.86:m==='concrete'&&mapId==='hospital'?1.1:1;ivAt(p,()=>gs(.12,()=>ivPlay(m,v,{rate}),.07))}
{const o=bulletHole;bulletHole=function(p,n,dmg){try{ivSurf(p,n,dmg)}catch(e){}return o.apply(this,arguments)}}
{const o=propHole;propHole=function(pr,p,n,sz){try{const s=pr&&pr.k&&pr.k.snd;ivSurf(p,n,30,s==='metal'?'metal':s==='wood'?'wood':s==='conc'?'concrete':'dirt')}catch(e){}return o.apply(this,arguments)}}
/* a bullet's wound (zWound with a damage number; the old wound call from hurtZ passes a flag) gets the flesh hit */
{const o=zWound;zWound=function(z,dmg){if(typeof dmg==='number')try{const p={x:z.p.x,y:z.p.y+1.1*(z.s||1),z:z.p.z},d=ivNear(p,'f');
 if(d>=0)ivAt(p,()=>gs(.1,()=>ivPlay('flesh',IV.G.flesh*clamp(.6+dmg/120,.6,1.3),{rate:clamp(1.1/(z.s||1),.7,1.2)}),.08))}catch(e){}return o.apply(this,arguments)}}
/* for developers (tests): render times and levels, play one, a weapon to hold, aim at the nearest zombie */
window.__duskImpact={
 render(){const t0=performance.now();for(const k in IVD)ivGet(k);const tot=performance.now()-t0,per={};
  for(const k in IVD){const s=IV.b[k]||[];per[k]={n:s.length,ms:+(IV.ms[k]||0).toFixed(2),dur:s.map(b=>+b.duration.toFixed(2)),peak:s.map(b=>+ivPk(b.getChannelData(0)).toFixed(3)),
   rms:s.map(b=>{const d=b.getChannelData(0);let e=0;for(let i=0;i<d.length;i++)e+=d[i]*d[i];return+Math.sqrt(e/d.length).toFixed(4)})}}
  return{ms:+Object.values(IV.ms).reduce((a,b)=>a+Math.max(0,b),0).toFixed(1),call:+tot.toFixed(1),sr:ac&&ac.sampleRate,touch:TOUCH,per}},
 stats:()=>({ready:Object.keys(IV.b).filter(k=>IV.b[k]),n:{...IV.n},av:AV}),
 play(k,...a){return sfx[k]&&sfx[k](...a)},
 /* the level of an old and a new sfx entry, rendered offline before the master bus: peak and RMS over the loudest 400 ms */
 async level(k,...a){if(!ac)return null;const sr=ac.sampleRate,meas=async f=>{const oc=new OfflineAudioContext(1,sr*3|0,sr),sv={ac,master,OB,RS,AV,rvIn};
   ac=oc;master=oc.createGain();master.connect(oc.destination);OB=null;RS=0;rvIn=null;AV=0;try{f()}finally{ac=sv.ac;master=sv.master;OB=sv.OB;RS=sv.RS;AV=sv.AV;rvIn=sv.rvIn}
   /* the offline voices are not counted: AV is put back, and kept from going below 0 if a browser does end them */
   const d=(await oc.startRendering()).getChannelData(0);await new Promise(r=>setTimeout(r,100));AV=Math.max(0,AV);const w=sr*.4|0;let p=0,best=0,e=0;for(let i=0;i<d.length;i++){const x=d[i]*d[i];if(x>p)p=x;e+=x;if(i>=w)e-=d[i-w]*d[i-w];if(e>best)best=e}
   return{peak:+Math.sqrt(p).toFixed(3),rms:+Math.sqrt(best/w).toFixed(4)}};
  return{old:await meas(()=>IV.old[k]?IV.old[k](...a):0),now:await meas(()=>k==='flesh'||IVD[k]&&!sfx[k]?ivPlay(k,k==='flesh'?IV.G.flesh:IV.G.surf*IV.M[k]):sfx[k](...a))}},
 give(id){if(!W[id])return null;if(!inv.includes(id))inv.push(id);equip(id);ammoOf[id]=W[id].mag;resOf[id]=W[id].mx;swapT=0;return cur},
 aim(){let b=null,bd=1e9;const c=camera.position;for(const z of zombies){if(z.dead||z.rise>0)continue;const d=Math.hypot(z.p.x-c.x,z.p.z-c.z);if(d<bd){bd=d;b=z}}if(!b)return null;
  const dx=b.p.x-c.x,dy=b.p.y+1.1*b.s-c.y,dz=b.p.z-c.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(dy,Math.hypot(dx,dz));return+bd.toFixed(1)}};
