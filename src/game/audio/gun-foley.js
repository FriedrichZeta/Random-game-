/* ---------- weapon foley: reloads, dry fire, swaps, casings, ricochets, hit markers ----------
 Short one-shots rendered once into AudioBuffers: each the first time it is needed, the rest on idle time after that. 2 to 4 takes each (2 on phones).
 Built from a few physical pieces computed in JS: noise or an impulse ringing a bank of decaying modes (metal and polymer parts),
 band-passed friction with grit for slides, and pitch-dropping sines for the body thumps. Played as BufferSource > gain > OB||master, with a small room send. */
const FLY={b:{},t:{},j:0,ms:0,n:0,last:{},rl:[],sr:0,s:1,warm:0,
 v:{magRel:.16,magOut:.2,magIn:.26,magDrop:.06,slideBack:.24,slideFwd:.25,boltOpen:.26,boltClose:.26,cylOpen:.2,cylEject:.17,cylLoad:.22,cylSpin:.1,cylClose:.24,cock:.2,
  shellIn:.24,pumpBack:.26,pumpFwd:.26,cellOut:.2,cellIn:.26,charge:.11,rktSlide:.16,rktLock:.26,rus:.06,swap:.12,dry:.18,brass:.04,brassL:.045,hull:.05,ric:.09,hit:.15,hitH:.14,kill:.19,killH:.2}};
/* FLN: a table of noise, filled once; each take reads it from its own seeded offset (FLY.j) */
const FLN=new Float32Array(1<<15);
const FLD={
 r(){FLY.s=(FLY.s*16807)%2147483647;return FLY.s/2147483647},
 u(a,b){return a+(b-a)*FLD.r()},
 n(){return FLN[FLY.j=(FLY.j+1)&32767]},
 /* noise burst with exponential decay tau, optional one-pole high-pass / low-pass */
 burst(o,t,tau,amp,hp=0,lp=0){const sr=FLY.sr,i0=t*sr|0,N=Math.min(o.length-i0,tau*7*sr|0),k=Math.exp(-1/(tau*sr)),ah=Math.exp(-2*Math.PI*hp/sr),al=lp?1-Math.exp(-2*Math.PI*lp/sr):1;let e=amp,y=0,x1=0,yl=0,j=FLY.j;
  for(let i=0;i<N;i++){let x=FLN[j=(j+1)&32767]*e;e*=k;if(hp){y=ah*(y+x-x1);x1=x;x=y}if(lp){yl+=al*(x-yl);x=yl}o[i0+i]+=x}FLY.j=j},
 /* a bank of modes [freq, decay s, amp], struck by an impulse with a short noise tail of ex seconds (2-pole resonators, unit peak per mode); rings for 5 decay times */
 modes(o,t,ex,L,amp=1){const sr=FLY.sr,i0=t*sr|0,m=Math.max(1,ex*sr|0),E=new Float32Array(m),en=.6/Math.sqrt(m);for(let i=0;i<m;i++)E[i]=(i?FLD.n()*en:1)*Math.exp(-3*i/m);
  for(const q of L){const f=q[0];if(f>=sr*.45)continue;const w=2*Math.PI*f/sr,r=Math.exp(-1/(q[1]*sr)),c=2*r*Math.cos(w),r2=r*r,g=q[2]*amp*Math.sin(w),M=Math.min(m,o.length-i0),N=Math.min(o.length-i0,Math.ceil(q[1]*sr*5));let y1=0,y2=0,i=0;
   for(;i<M;i++){const y=c*y1-r2*y2+E[i]*g;y2=y1;y1=y;o[i0+i]+=y}for(;i<N;i++){const y=c*y1-r2*y2;y2=y1;y1=y;o[i0+i]+=y}}},
 /* small metal click: a tick of noise plus a few short modes around the given frequencies */
 clk(o,t,amp,fs,dec){FLD.burst(o,t,.0005,amp*.5,2500);FLD.modes(o,t,.0004,fs.map(f=>[f*FLD.u(.96,1.04),dec*FLD.u(.75,1.25),amp*FLD.u(.45,1)]))},
 /* body thump: sine falling from f0 to f1, d seconds */
 thump(o,t,f0,f1,d,amp){const sr=FLY.sr,i0=t*sr|0,N=Math.min(o.length-i0,d*sr|0),kf=Math.exp(-8/(d*.3*sr)),ka=Math.exp(-5/(d*sr)),at=sr*.0005;let ef=1,ea=amp,qc=1,qs=0,cw=1,sw=0;
  for(let i=0;i<N;i++){if(!(i&7)){const w=2*Math.PI*(f1+(f0-f1)*ef)/sr;cw=Math.cos(w);sw=Math.sin(w);ef*=kf}const nc=qc*cw-qs*sw;qs=qs*cw+qc*sw;qc=nc;o[i0+i]+=qs*ea*(i<at?i/at:1);ea*=ka}},
 /* friction: band-passed noise sweeping f0 > f1 with sparse grains (grit) and a rough level */
 scrape(o,t,d,f0,f1,q,amp,grit){const sr=FLY.sr,i0=t*sr|0,N=Math.min(o.length-i0,d*sr|0),A=.2*d*sr,G=amp*1.6*Math.sqrt(q),gn=1-grit,gg=grit*5;let b0=0,a1=0,a2=0,x1=0,x2=0,y1=0,y2=0,rg=1,e=0,j=FLY.j;
  for(let i=0;i<N;i++){if(!(i&15)){const s=i/sr,w=2*Math.PI*Math.min(f0*Math.pow(f1/f0,s/d),sr*.45)/sr,al=Math.sin(w)/(2*q),a0=1+al;b0=al/a0;a1=-2*Math.cos(w)/a0;a2=(1-al)/a0;rg+=(.4+FLD.r()*1.2-rg)*.5;
    const u=i<A?i/A:1-(i-A)/(N-A);e=(i<A?u:u*Math.sqrt(u))*rg*G}
   const z=FLN[j=(j+1)&32767],x=z*gn+(z>.96?FLN[(j*7)&32767]*gg:0),y=b0*(x-x2)-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;o[i0+i]+=y*e}FLY.j=j},
 /* ricochet whine: a falling whistle (sine plus noise ringing at the same pitch), fluttering as the bullet tumbles */
 whine(o,t,d,amp){const sr=FLY.sr,i0=t*sr|0,N=Math.min(o.length-i0,d*sr|0),f0=FLD.u(2600,3800),f1=FLD.u(650,1100),tau=FLD.u(.1,.2),fl=FLD.u(22,55),m=FLD.u(.35,.65),dk=FLD.u(.12,.18),vb=FLD.u(5,9),r=.996,r2=r*r,
   kf=Math.exp(-8/(tau*sr)),ke=Math.exp(-1/(dk*sr)),at=.004*sr,fp=FLD.u(0,6);let y1=0,y2=0,ef=1,ee=amp,c=0,gn=0,am=1,qc=1,qs=0,cw=1,sw=0,j=FLY.j;
  for(let i=0;i<N;i++){if(!(i&7)){const s=i/sr,f=(f1+(f0-f1)*ef)*(1+.015*Math.sin(2*Math.PI*vb*s)),w=2*Math.PI*f/sr;cw=Math.cos(w);sw=Math.sin(w);c=2*r*cw;ef*=kf;const vy=(1+r2)/((1-r2)*((1+r2)*(1+r2)-c*c));gn=.315*Math.sqrt(3/vy);am=1-m*(.5+.5*Math.sin(2*Math.PI*fl*s+fp))}
   const nc=qc*cw-qs*sw;qs=qs*cw+qc*sw;qc=nc;const y=c*y1-r2*y2+FLN[j=(j+1)&32767];y2=y1;y1=y;o[i0+i]+=(.55*qs+.2*qs*qc+y*gn)*am*ee*(i<at?i/at:1);ee*=ke}FLY.j=j},
 /* finish: DC block, 3 ms fade-out, normalise the peak to 1 */
 fin(o){const sr=FLY.sr,a=Math.exp(-2*Math.PI*30/sr),L=o.length;let y=0,x1=0,pk=0;for(let i=0;i<L;i++){const x=o[i];y=a*(y+x-x1);x1=x;o[i]=y;const v=y<0?-y:y;if(v>pk)pk=v}const fN=Math.min(L,sr*.003|0);for(let i=0;i<fN;i++)o[L-1-i]*=i/fN;
  if(pk>0){const g=1/pk;for(let i=0;i<L;i++)o[i]*=g}}};
/* recipes: [seconds, takes, fn(out, take)]; times inside are seconds from the start of the buffer */
const FLDEF={
 magRel:[.09,3,o=>{const D=FLD;D.clk(o,.002,1,[2900,4300,6100,8200],.012);D.modes(o,.002,.0003,[[D.u(5000,5400),.05,.06]]);D.thump(o,.002,420,300,.02,.2)}],
 magOut:[.26,3,o=>{const D=FLD;D.scrape(o,0,.15,D.u(1500,1900),D.u(1100,1300),2,.6,.5);D.clk(o,.15,.7,[1500,2600,3900],.02);D.thump(o,.15,260,190,.05,.45);D.modes(o,.15,.002,[[D.u(380,450),.035,.35],[D.u(900,1000),.025,.25]])}],
 magIn:[.3,3,o=>{const D=FLD,c=.055,s=c+D.u(.028,.045);D.scrape(o,0,c,D.u(1300,1500),D.u(2000,2400),2,.45,.6);D.thump(o,c,200,140,.07,.85);D.modes(o,c,.0015,[[D.u(400,450),.035,.5],[D.u(950,1050),.028,.45],[D.u(1700,1800),.02,.35]]);
  D.clk(o,c,.75,[2600,4100,5900],.02);D.burst(o,c,.004,.35,0,3000);D.clk(o,s,.55,[3300,5200,7400],.012);D.thump(o,s,320,240,.03,.25)}],
 magDrop:[.25,2,o=>{const D=FLD,b=D.u(.06,.09);D.thump(o,0,150,95,.12,.8);D.modes(o,0,.003,[[D.u(480,560),.04,.4],[D.u(1200,1400),.025,.25]]);D.burst(o,0,.008,.4,0,1200);D.thump(o,b,140,95,.08,.35);D.modes(o,b,.003,[[D.u(480,560),.03,.15]])}],
 slideBack:[.2,3,o=>{const D=FLD,e=.07;D.clk(o,.002,.4,[3500,5600],.008);D.scrape(o,.004,.065,D.u(2300,2700),D.u(3500,4000),3,.5,.6);
  D.modes(o,e,.0008,[[D.u(1200,1300),.05,.6],[D.u(2300,2400),.04,.7],[D.u(3600,3700),.03,.5],[D.u(5000,5200),.02,.4]]);D.thump(o,e,300,220,.04,.3);D.burst(o,e,.0015,.4,2000)}],
 slideFwd:[.24,3,o=>{const D=FLD,e=.026;D.scrape(o,0,e,D.u(3400,3800),D.u(2400,2800),3,.45,.5);
  D.modes(o,e,.0008,[[D.u(860,900),.07,.6],[D.u(1620,1680),.06,.7],[D.u(2700,2800),.05,.6],[D.u(4250,4400),.03,.5],[D.u(6100,6300),.015,.3]]);D.thump(o,e,150,90,.08,.75);D.burst(o,e,.002,.6,1500)}],
 boltOpen:[.24,3,o=>{const D=FLD;D.clk(o,.002,.6,[2200,3400,5200],.02);D.thump(o,.002,260,200,.03,.25);D.scrape(o,.04,.09,D.u(1900,2100),D.u(3000,3400),2.5,.5,.4);
  D.modes(o,.13,.0008,[[D.u(1050,1150),.05,.6],[D.u(1850,1950),.04,.6],[D.u(2950,3050),.03,.45]]);D.burst(o,.13,.0015,.35,2000)}],
 boltClose:[.26,3,o=>{const D=FLD,l=.065+D.u(.06,.075);D.scrape(o,0,.065,D.u(3000,3300),D.u(2100,2300),2.5,.5,.4);
  D.modes(o,.065,.0008,[[D.u(950,1000),.06,.65],[D.u(1750,1850),.05,.6],[D.u(2900,3000),.04,.5],[D.u(4500,4700),.02,.3]]);D.thump(o,.065,180,110,.06,.6);D.clk(o,l,.8,[2400,3800,5600],.02);D.thump(o,l,240,170,.04,.35)}],
 cylOpen:[.2,3,o=>{const D=FLD;D.clk(o,.002,.5,[3000,4700,6800],.012);D.scrape(o,.012,.05,D.u(1500,1700),D.u(2300,2500),2,.25,.5);D.clk(o,.065,.8,[1900,3100,4800],.03);D.thump(o,.065,300,220,.03,.3)}],
 cylEject:[.4,3,o=>{const D=FLD;D.scrape(o,0,.05,D.u(1200,1400),D.u(1900,2100),2,.35,.5);
  for(let i=0;i<9;i++){const t=i<6?D.u(.04,.14):D.u(.15,.3),f=D.u(3500,4800),a=(i<6?.35:.15)*D.u(.5,1);D.modes(o,t,.0004,[[f,D.u(.05,.1),a],[f*2.32,.04,a*.6],[f*2.74,.03,a*.4]])}}],
 cylLoad:[.2,3,o=>{const D=FLD,t2=D.u(.09,.12);let t=.01;for(let i=0;i<6;i++){D.modes(o,t,.0005,[[D.u(2600,3200),.02,.25],[D.u(4400,5200),.012,.15]]);t+=D.u(.0015,.004)}
  D.thump(o,.012,260,180,.05,.6);D.burst(o,.012,.004,.3,0,2500);D.clk(o,t2,.5,[3600,5400],.01)}],
 cylSpin:[.5,2,o=>{const D=FLD;D.scrape(o,0,.42,2000,1200,1.2,.08,.1);let t=.005,iv=D.u(.016,.02);while(t<.42){const a=Math.exp(-t*4.5);D.modes(o,t,.0003,[[D.u(4000,4400),.005,.5*a],[D.u(6200,6600),.004,.3*a],[D.u(2500,2700),.007,.2*a]]);t+=iv;iv*=D.u(1.08,1.13)}}],
 cylClose:[.26,3,o=>{const D=FLD;D.modes(o,.004,.0008,[[D.u(1300,1400),.06,.7],[D.u(2200,2300),.05,.7],[D.u(3750,3900),.035,.5],[D.u(5500,5700),.02,.3]]);D.thump(o,.004,220,150,.06,.7);D.burst(o,.004,.002,.5,1500);D.clk(o,.004+D.u(.02,.03),.5,[3200,5000],.012)}],
 cock:[.12,3,o=>{const D=FLD;D.clk(o,.002,.7,[2500,3900,6000],.014);D.scrape(o,.006,.025,4000,5000,3,.12,.3);D.clk(o,.002+D.u(.03,.04),.6,[3300,5300,7600],.01)}],
 shellIn:[.2,3,o=>{const D=FLD,c=.04;D.scrape(o,0,c,D.u(1000,1200),D.u(1600,1800),1.8,.45,.5);D.modes(o,c,.0015,[[D.u(600,650),.04,.6],[D.u(1400,1500),.03,.5],[D.u(2850,2950),.02,.35],[D.u(170,190),.06,.12]]);
  D.thump(o,c,240,170,.05,.6);D.clk(o,c+D.u(.008,.014),.45,[3800,5600],.01)}],
 pumpBack:[.22,3,o=>{const D=FLD,e=.085;D.scrape(o,0,e,D.u(1100,1300),D.u(1900,2100),1.6,.55,.6);D.modes(o,e,.001,[[D.u(680,720),.06,.7],[D.u(1280,1330),.05,.6],[D.u(2350,2450),.04,.5],[D.u(3650,3750),.03,.4]]);D.thump(o,e,160,110,.06,.6);D.burst(o,e,.002,.45,1200)}],
 pumpFwd:[.24,3,o=>{const D=FLD,e=.06;D.scrape(o,0,e,D.u(1900,2100),D.u(1250,1350),1.6,.5,.6);D.modes(o,e,.001,[[D.u(800,840),.07,.7],[D.u(1520,1580),.05,.6],[D.u(2750,2850),.04,.5],[D.u(4350,4450),.02,.4]]);D.thump(o,e,140,90,.07,.8);D.burst(o,e,.002,.5,1200);D.clk(o,e+.012,.4,[3000,4600],.01)}],
 cellOut:[.45,2,o=>{const D=FLD;D.clk(o,.002,.6,[2400,3700,5500],.015);D.scrape(o,.01,.32,D.u(4200,4800),D.u(1800,2400),.8,.5,0);for(let i=0;i<8;i++)D.burst(o,D.u(.02,.2),.0004,D.u(.1,.35),3000);
  D.scrape(o,.05,.12,1500,1100,2,.3,.5);D.clk(o,.18,.5,[1600,2500,3800],.025);D.thump(o,.18,240,170,.05,.35)}],
 cellIn:[.3,2,o=>{const D=FLD;D.scrape(o,0,.05,1300,2100,2,.4,.5);D.thump(o,.05,190,130,.07,.8);D.modes(o,.05,.0012,[[D.u(430,470),.035,.5],[D.u(1050,1150),.028,.4],[D.u(2300,2450),.02,.4]]);D.clk(o,.05,.6,[2800,4300,6200],.018);D.clk(o,.05+D.u(.03,.04),.5,[3500,5400],.012)}],
 charge:[.75,2,o=>{const D=FLD,sr=FLY.sr,h=D.u(90,105),w0=D.u(450,550),N=Math.min(o.length,.62*sr|0),at=.25*sr,en=.55*sr,ed=Math.exp(-1/(.02*sr));let k=0,e=0,ac1=1,as1=0,c1=1,s1=0,ac2=1,as2=0,c2=1,s2=0,j=FLY.j;
  for(let i=0;i<N;i++){if(!(i&7)){k=Math.min(1,i/sr/.55);const w1=2*Math.PI*h*(1+.9*k)/sr,w2=2*Math.PI*w0*Math.pow(4.5,k)/sr;c1=Math.cos(w1);s1=Math.sin(w1);c2=Math.cos(w2);s2=Math.sin(w2)}if(i<en)e=Math.min(1,i/at);else e*=ed;
   let n=ac1*c1-as1*s1;as1=as1*c1+ac1*s1;ac1=n;n=ac2*c2-as2*s2;as2=as2*c2+ac2*s2;ac2=n;
   o[i]+=(.5*as1+.2*as1*(3-4*as1*as1)+.35*k*as2*(1+.6*ac2)+FLN[j=(j+1)&32767]*.05)*e}FLY.j=j;
  D.modes(o,.55,.0004,[[D.u(2500,2700),.12,.4],[D.u(3800,4000),.08,.25]])}],
 rktSlide:[.5,2,o=>{const D=FLD;D.scrape(o,0,.45,D.u(650,750),D.u(1000,1150),1.4,.55,.35);D.scrape(o,0,.45,D.u(2400,2600),D.u(2900,3100),2,.15,.7);D.modes(o,.002,.003,[[D.u(300,330),.25,.15],[D.u(610,650),.2,.1]])}],
 rktLock:[.35,2,o=>{const D=FLD,l=D.u(.04,.055);D.thump(o,.002,120,75,.14,1);D.modes(o,.002,.0015,[[D.u(580,620),.06,.5],[D.u(1250,1350),.04,.4],[D.u(2350,2450),.03,.3]]);D.burst(o,.002,.004,.5,0,2500);D.clk(o,l,.7,[2200,3500,5200],.02);D.thump(o,l,230,160,.04,.3)}],
 rus:[.3,3,o=>{const D=FLD;D.scrape(o,0,.25,D.u(700,900),D.u(1500,1900),.7,.6,.15);D.scrape(o,.03,.18,D.u(2500,3000),D.u(3500,4200),.9,.25,.3)}],
 swap:[.34,3,o=>{const D=FLD,n=3+(D.r()*3|0),g=D.u(.17,.2);D.scrape(o,0,.2,D.u(800,1000),D.u(1700,2000),.7,.5,.15);
  for(let i=0;i<n;i++){const t=D.u(.04,.17),f=D.u(2500,5500);D.modes(o,t,.0003,[[f,D.u(.01,.03),D.u(.2,.4)],[f*D.u(1.4,1.7),.012,.15]])}
  D.thump(o,g,210,140,.045,.6);D.burst(o,g,.004,.45,0,2200);D.clk(o,g+.003,.35,[1800,2900,4400],.02)}],
 dry:[.09,3,o=>{const D=FLD,t=D.u(.012,.018);D.clk(o,.001,.25,[3800,6000],.006);D.burst(o,t,.0006,.8,3000);
  D.modes(o,t,.0004,[[D.u(2600,2800),.018,.7],[D.u(4200,4400),.012,.6],[D.u(6800,7000),.008,.4],[D.u(1450,1550),.025,.25]]);D.thump(o,t,380,300,.02,.25)}],
 brass:[.3,4,o=>{const D=FLD,f=D.u(3400,4600),hit=(t,a)=>D.modes(o,t,.0003,[[f,D.u(.15,.2),a],[f*2.31,D.u(.1,.13),.7*a],[f*2.74,.09,.5*a],[f*3.9,.05,.35*a],[f*5.1,.035,.2*a]]);
  hit(0,1);D.burst(o,0,.0004,.5,4000);let t=0;const k=D.r()<.6?2:1;for(let j=0;j<k;j++){t+=D.u(.018,.045);hit(t,.35/(j+1))}}],
 brassL:[.38,3,o=>{const D=FLD,f=D.u(2300,2900),hit=(t,a)=>D.modes(o,t,.0004,[[f,D.u(.2,.26),a],[f*2.31,D.u(.13,.17),.7*a],[f*2.74,.11,.5*a],[f*3.9,.07,.35*a]]);
  hit(0,1);D.burst(o,0,.0005,.5,3000);let t=0;const k=D.r()<.6?2:1;for(let j=0;j<k;j++){t+=D.u(.02,.05);hit(t,.35/(j+1))}}],
 hull:[.16,3,o=>{const D=FLD,b=D.u(.03,.05),L=[[D.u(420,520),.03,1],[D.u(1050,1150),.02,.6],[D.u(2200,2400),.012,.4],[D.u(2800,3300),.07,.25]];D.modes(o,0,.001,L);D.thump(o,0,300,200,.03,.4);D.modes(o,b,.001,L,.3)}],
 ric:[.5,4,o=>{const D=FLD;D.burst(o,0,.0008,.6,2500);D.modes(o,0,.0004,[[D.u(2400,3400),.02,.35]]);D.whine(o,.008,.45,1)}],
 hit:[.06,2,o=>{const D=FLD;D.burst(o,0,.0012,1,3000);D.modes(o,0,.0004,[[D.u(1950,2050),.012,.6],[D.u(3150,3250),.009,.5],[5200,.006,.4]]);D.thump(o,0,700,480,.018,.3)}],
 hitH:[.22,2,o=>{const D=FLD;D.burst(o,0,.0012,1,3000);D.modes(o,0,.0004,[[D.u(1950,2050),.012,.5],[D.u(3150,3250),.009,.4]]);D.modes(o,.003,.0003,[[D.u(2950,3050),.09,.6],[D.u(4650,4750),.06,.45],[D.u(7250,7350),.03,.3]]);D.thump(o,0,500,300,.03,.4)}],
 kill:[.36,2,o=>{const D=FLD;D.thump(o,0,170,55,.14,1);D.burst(o,0,.018,.5,0,2200);D.burst(o,0,.0012,.6,3000);D.modes(o,.01,.0006,[[D.u(1190,1210),.16,.3],[D.u(1790,1810),.12,.22],[D.u(2940,2960),.08,.15]])}],
 killH:[.45,2,o=>{const D=FLD;D.thump(o,0,180,55,.14,1);D.burst(o,0,.018,.5,0,2600);D.burst(o,0,.0015,.8,3000);D.modes(o,.01,.0006,[[D.u(1190,1210),.16,.28],[D.u(1790,1810),.12,.2]]);
  D.modes(o,.025,.0004,[[D.u(2380,2420),.2,.3],[D.u(3580,3620),.15,.25],[D.u(5880,5920),.08,.15]])}]};
/* render one sound's takes (once); phones render fewer takes at a lower rate */
function flBuf(k){let B=FLY.b[k];if(B||!ac)return B;const D=FLDEF[k];if(!D)return null;const t0=performance.now();if(!FLY.sr)FLY.sr=TOUCH?Math.min(ac.sampleRate,24000):ac.sampleRate;
 const n=TOUCH?Math.min(2,D[1]):D[1];B=[];let h=7;for(const c of k)h=(h*31+c.charCodeAt(0))%100003;
 if(!FLN[0]){FLY.s=12345;for(let i=0;i<FLN.length;i++)FLN[i]=FLD.r()*2-1}
 for(let v=0;v<n;v++){FLY.s=1+h*7+v*7919;FLY.j=(h*13+v*4099)&32767;const o=new Float32Array(D[0]*FLY.sr|0);D[2](o,v);FLD.fin(o);const b=ac.createBuffer(1,o.length,FLY.sr);if(b.copyToChannel)b.copyToChannel(o,0);else b.getChannelData(0).set(o);B.push(b)}
 FLY.b[k]=B;FLY.t[k]=performance.now()-t0;FLY.ms+=FLY.t[k];FLY.n+=n;flWarm();return B}
/* render the rest a little at a time when the page is idle */
function flWarm(){if(FLY.warm||!ac)return;FLY.warm=1;const ri=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:800}):f=>setTimeout(f,80);
 const step=()=>{const k=Object.keys(FLDEF).find(q=>!FLY.b[q]);if(!k||!ac)return;flBuf(k);ri(step)};ri(step)}
/* start that soon after the first click, key or touch (when the audio context is made) */
for(const e of ['pointerdown','keydown','touchstart'])addEventListener(e,()=>setTimeout(flWarm,400),{once:true,passive:true});
/* play a take: vol is the peak level (buffers are normalised), dl a delay in seconds; o.r playback rate, o.lp a low-pass, o.rl a reload part (cut on a weapon swap) */
function flPlay(k,vol,dl=0,o={}){if(!ac||vol<.005||!vOK(vol))return null;const B=flBuf(k);if(!B||!B.length)return null;let i=Math.random()*B.length|0;if(B.length>1&&i===FLY.last[k])i=(i+1)%B.length;FLY.last[k]=i;
 AV++;const t=ac.currentTime+Math.max(0,dl),s=ac.createBufferSource(),g=ac.createGain();s.buffer=B[i];s.playbackRate.value=(o.r||1)*PJ*(1+(Math.random()-.5)*.03);g.gain.value=vol*(1+(Math.random()-.5)*.12);
 if(o.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;s.connect(f);f.connect(g)}else s.connect(g);g.connect(OB||master);rvSend(g);
 s.__d=0;s.onended=()=>{if(!s.__d){s.__d=1;AV--}};s.start(t);if(o.rl)FLY.rl.push(s);return s}
function flCancel(){for(const s of FLY.rl){if(!s.__d){s.__d=1;AV--}try{s.stop()}catch(e){}}FLY.rl.length=0}
sfx.reload=function(rt){const k=W[cur]&&W[cur].snd,id=cur,V=FLY.v;FLY.rl=FLY.rl.filter(s=>!s.__d);const p=(n,f,o={},dt=0)=>{o.rl=1;flPlay(n,V[n]*(o.g||1),rt*f+dt,o)};
 gs(.08,()=>{p('rus',0);
  if(k==='k'){p('cylOpen',.12);p('cylEject',.27);p('cylLoad',.46);p('cylSpin',.5);p('cylClose',.77);p('cock',.91);for(let i=0;i<6;i++)setTimeout(()=>state==='play'&&cur===id&&reloading>0&&ejectShell('b'),rt*280+i*30);return}
  if(k==='g'){const n=Math.max(2,Math.min(6,Math.round(rt/.35)));for(let i=0;i<n;i++)p('shellIn',0,{},.15+i*(rt-.45)/n-.04);p('pumpBack',0,{},rt-.3);p('pumpFwd',0,{},rt-.16);return}
  if(k==='r'){p('rktSlide',.4);p('rktLock',.69);return}
  if(k==='l'){p('cellOut',.12);p('cellIn',.58,{},-.05);p('charge',.68);return}
  const r={p:1.12,s:1.04,a:1,d:.93,z:.93,n:.97,m:.74}[k]||1;
  p('magRel',.1,{r});p('magOut',.13,{r});if(k!=='m')p('magDrop',.4,{r:r*FLD.u(.9,1.1)});p('magIn',.6,{r},-.055/r);
  if(k==='n'){p('boltOpen',.68);p('boltClose',.785);return}
  if(k==='m'){p('slideFwd',.8,{r:.7},-.035);return}
  p('slideBack',.735,{r});p('slideFwd',.8,{r},-.026/r)},.03)};
/* shotgun: one shell pushed into the tube, and the pump after the last one (core/update.js) */
sfx.shellIn=()=>gs(.08,()=>flPlay('shellIn',FLY.v.shellIn,0,{rl:1}),.03);
sfx.pump=()=>gs(.08,()=>{flPlay('pumpBack',FLY.v.pumpBack,0,{rl:1});flPlay('pumpFwd',FLY.v.pumpFwd,.14,{rl:1})},.03);
sfx.empty=()=>gs(.04,()=>flPlay('dry',FLY.v.dry),.03);
sfx.swap=()=>{flCancel();gs(.06,()=>flPlay('swap',FLY.v.swap),.04)};
sfx.ric=p=>{const v=p?Math.max(0,1-p.distanceTo(camera.position)/40):1;gs(.15,()=>flPlay('ric',FLY.v.ric*v),.06)};
sfx.hit=()=>flPlay('hit',FLY.v.hit);
sfx.hitH=()=>flPlay('hitH',FLY.v.hitH);
sfx.kill=h=>gs(.05,()=>flPlay(h?'killH':'kill',FLY.v[h?'killH':'kill']),.02);
/* a casing landing: kind b (brass), n (rifle brass) or s (shotgun hull), b = how many bounces it already made; soft ground muffles it */
sfx.casing=(kind,b,p)=>{const k=kind==='s'?'hull':kind==='n'?'brassL':'brass';let soft=false;try{soft=/sand|grass|carpet|dirt|mud/.test(p?stepSurf(p.x,p.z,p.y):stepSurf())}catch(e){}
 gs(.04,()=>flPlay(k,FLY.v[k]/(b+1)*(soft?.5:1),0,soft?{lp:1400,r:.9}:{}),.05)};
window.__duskFoley={all(){if(!ac)return null;const t0=performance.now();for(const k in FLDEF)flBuf(k);return{ms:+FLY.ms.toFixed(2),each:Object.fromEntries(Object.entries(FLY.t).map(([k,v])=>[k,+v.toFixed(2)])),wall:+(performance.now()-t0).toFixed(2),takes:FLY.n,sr:FLY.sr}},
 stats(){const out={};for(const k in FLY.b){const B=FLY.b[k];out[k]=B.map(b=>{const d=b.getChannelData(0);let s=0,pk=0;for(let i=0;i<d.length;i++){s+=d[i]*d[i];pk=Math.max(pk,Math.abs(d[i]))}return{dur:+b.duration.toFixed(3),peak:+(pk*FLY.v[k]).toFixed(3),rms:+(Math.sqrt(s/d.length)*FLY.v[k]).toFixed(4)}})}return out},
 /* tests: carry and equip a gun with an empty magazine and a full reserve, then reload it */
 reload(id,ammo=0){if(!W[id])return null;if(!inv.includes(id))inv.push(id);equip(id);swapT=0;ammoOf[id]=ammo;resOf[id]=W[id].mx;reload();return{cur,snd:W[id].snd,rt:+reloading.toFixed(3),av:AV,pending:FLY.rl.filter(s=>!s.__d).length}},
 st:()=>({cur,reloading:+reloading.toFixed(3),ammo:ammoOf[cur],res:resOf[cur]}),b:FLY.b,v:FLY.v,av:()=>AV,pending:()=>FLY.rl.filter(s=>!s.__d).length};
