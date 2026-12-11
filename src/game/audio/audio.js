/* ---------- audio ---------- */
let ac=null,nbuf,master;
let mbus=null;
/* mixer (Phase 8): effects go to master; interface, ambience, voices and music have their own buses. OB sends the next sounds to another bus or to a 3D panner */
let OB=null;
const MIX={ui:null,amb:null,dlg:null,duck:null,dk:{},dg:1},S3={on:[],max:TOUCH?6:12,steal:0,drop:0,n:0},SURF=[],_lf=new THREE.Vector3();
function initAudio(){if(ac){ac.resume&&ac.resume();return}try{try{ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:.04})}catch(e){ac=new(window.AudioContext||window.webkitAudioContext)()}nbuf=ac.createBuffer(1,ac.sampleRate*.9,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;master=ac.createGain();master.gain.value=.45;const cmp=ac.createDynamicsCompressor();cmp.threshold.value=-14;cmp.knee.value=6;cmp.ratio.value=6;cmp.attack.value=.002;cmp.release.value=.15;const lim=ac.createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=2;lim.ratio.value=16;lim.attack.value=.002;lim.release.value=.12;AUD.lp=ac.createBiquadFilter();AUD.lp.type='lowpass';AUD.lp.frequency.value=20000;AUD.lp.Q.value=.5;master.connect(AUD.lp);AUD.lp.connect(cmp);AUD.cmp=cmp;mbus=ac.createGain();mbus.connect(cmp);cmp.connect(lim);lim.connect(ac.destination);
 try{const len=ac.sampleRate*1.4|0,ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}const cv=ac.createConvolver();cv.buffer=ir;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;const rg=ac.createGain();rg.gain.value=.55;rvIn=ac.createGain();rvIn.connect(cv);cv.connect(lp);lp.connect(rg);rg.connect(cmp)}catch(e){rvIn=null}}catch(e){ac=null}}
let rvIn=null,RS=0,PJ=1,mot=null,motT=0;
function rvSend(g){if(RS>0&&rvIn){const sg=ac.createGain();sg.gain.value=RS;g.connect(sg);sg.connect(rvIn)}}
function gs(send,fn,jit=.04){const o=RS,p=PJ;RS=send;PJ=1+rand(-jit,jit);try{fn()}finally{RS=o;PJ=p}}
function nzs(dur,f0,f1,q,vol,type='lowpass',dl=0){if(!ac||vol<.005||!vOK(vol))return;AV++;const t=ac.currentTime+dl,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;fl.type=type;fl.frequency.setValueAtTime(f0*PJ,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1*PJ),t+dur);fl.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.onended=()=>{AV--};s.connect(fl);fl.connect(g);g.connect(OB||master);rvSend(g);s.start(t,Math.random()*.3);s.stop(t+dur+.03)}
function motorTick(on){if(!ac)return;const t=ac.currentTime;if(on){motT=T;if(!mot){const o1=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o1.type=o2.type='sawtooth';o1.frequency.setValueAtTime(20,t);o1.frequency.linearRampToValueAtTime(55,t+.4);o2.frequency.setValueAtTime(40,t);o2.frequency.linearRampToValueAtTime(110,t+.4);f.type='lowpass';f.frequency.value=420;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.15);o1.connect(f);o2.connect(f);f.connect(g);g.connect(master);o1.start(t);o2.start(t);mot={o1,o2,g}}}
 else if(mot){const m=mot;mot=null;m.g.gain.cancelScheduledValues(t);m.g.gain.setValueAtTime(m.g.gain.value,t);m.g.gain.linearRampToValueAtTime(.0001,t+.3);m.o1.frequency.linearRampToValueAtTime(18,t+.3);m.o2.frequency.linearRampToValueAtTime(36,t+.3);m.o1.stop(t+.35);m.o2.stop(t+.35)}}
setInterval(()=>{if(mot&&(state!=='play'||T-motT>.12))motorTick(false)},100);
let AV=0;const AVMAX=24,vOK=v=>AV<AVMAX||(v>=.25&&AV<AVMAX+8);
function nz(dur,f,q,vol,type='bandpass',dl=0){if(!ac||vol<.005||!vOK(vol))return;AV++;const t=ac.currentTime+dl,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;fl.type=type;fl.frequency.value=f*PJ;fl.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.onended=()=>{AV--};s.connect(fl);fl.connect(g);g.connect(OB||master);rvSend(g);s.start(t,Math.random()*.3);s.stop(t+dur+.03)}
function tone(f0,f1,dur,vol,type='square',dl=0,lp=0){if(!ac||vol<.005||!vOK(vol))return;AV++;const t=ac.currentTime+dl,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0*PJ,t);o.frequency.exponentialRampToValueAtTime(f1*PJ,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);f.connect(g)}else o.connect(g);o.onended=()=>{AV--};g.connect(OB||master);rvSend(g);o.start(t);o.stop(t+dur+.03)}
const sfx={
 gun:{
  p(){gs(.2,()=>{nz(.02,2500,.8,.5);nz(.1,1100,.7,.65);tone(150,55,.08,.45,'sine');nzs(.18,7000,1200,.5,.3,'lowpass')})},
  s(){gs(.12,()=>{nz(.012,2500,.8,.38);nz(.07,1400,.7,.45);tone(380,110,.06,.17,'square',0,2400);nzs(.12,5000,1000,.5,.16,'lowpass')},.05)},
  a(){gs(.25,()=>{nz(.015,3000,.7,.5,'highpass');nz(.13,900,.9,.62);tone(120,45,.11,.5,'sine');tone(170,60,.08,.16,'sawtooth',0,700);nzs(.26,5000,800,.5,.3,'lowpass')})},
  d(){gs(.25,()=>{nz(.015,3000,.7,.45,'highpass');nz(.14,1100,.7,.55);tone(130,48,.12,.45,'sine');tone(200,70,.12,.18,'sawtooth',0,900);nzs(.3,4500,700,.5,.26,'lowpass');nz(.25,3500,.8,.07,'highpass',.03)})},
  g(){gs(.35,()=>{nz(.025,1800,.7,.6,'highpass');nz(.2,600,.7,.72);nz(.12,1500,.7,.42);tone(90,38,.18,.75,'sine');nzs(.45,3500,500,.5,.4,'lowpass')});
   gs(.1,()=>{nz(.03,2200,1.4,.16,'bandpass',.36);tone(520,380,.03,.08,'square',.36);nz(.04,1400,1.2,.18,'bandpass',.48);tone(300,220,.04,.1,'square',.48)},.02)},
  n(){gs(.45,()=>{nz(.01,4000,.7,.6,'highpass');nz(.18,700,.8,.7);tone(100,35,.22,.75,'sine');nzs(.9,4000,300,.5,.36,'lowpass');nzs(.55,2400,300,.5,.13,'lowpass',.19)});
   gs(.1,()=>{nz(.03,3000,1.2,.14,'bandpass',.55);tone(700,500,.03,.08,'square',.55);nz(.04,1800,1.2,.15,'bandpass',.72);tone(420,320,.03,.08,'square',.72)},.02)},
  m(){gs(.1,()=>{nzs(.035,3200,1400,1,.3,'bandpass');tone(430,120,.07,.32,'square',0,2600);if(Math.random()<.5)nz(.02,4200,.9,.1,'highpass')},.05)},
  l(){gs(.3,()=>{tone(1800,300,.09,.12,'sine');tone(1400,300,.12,.11,'sawtooth',0,3000);tone(2200,900,.08,.06,'sine');tone(900,240,.1,.05,'sawtooth',.06,1600);tone(700,200,.1,.03,'sawtooth',.12,1300)},.05)},
  k(){gs(.5,()=>{tone(2600,2400,.006,.12,'square');nz(.012,5200,.7,.75,'highpass');nz(.04,2200,.8,.6);nz(.17,800,.7,.75);tone(110,36,.22,.8,'sine');tone(220,70,.1,.25,'sawtooth',0,900);nzs(.85,5000,380,.5,.42,'lowpass');nzs(.5,2000,300,.6,.16,'lowpass',.24)})},
  sil(){gs(.06,()=>{nz(.008,3800,1,.3,'highpass');nz(.05,900,1.2,.32);tone(140,60,.07,.3,'sine');nz(.03,5500,1,.08,'highpass',.01);tone(1800,1500,.01,.05,'square',.03)},.05)},
  droneShot(){gs(.05,()=>{tone(1600,700,.05,.07,'square',0,3500);nz(.03,3500,1,.06,'highpass')},.08)},
  kT(){gs(.45,()=>{nzs(.55,7000,1400,.8,.3,'highpass');tone(1900,180,.3,.1,'sawtooth',0,4200);tone(60,30,.5,.3,'sine',.03)},.06)},
  r(){gs(.5,()=>{nz(.03,2000,.7,.45,'highpass');nz(.3,400,.6,.55);tone(300,90,.4,.22,'sawtooth',0,800);nzs(.7,1600,300,.7,.35,'bandpass');tone(70,35,.3,.35,'sine')})},
  v(h){gs(.12,()=>{nzs(.16,h?700:1000,h?2000:3200,1.3,.4,'bandpass');tone(h?320:520,h?90:170,.2,.08,'sine');nz(.1,4000,.8,.05,'highpass')},.06)}},
 hit(){tone(1300,1700,.05,.1)},leapW(v){tone(260,820,.5,.07*v,'sawtooth',0,1800);nz(.45,2600,1,.05*v,'bandpass')},warn(d){tone(150,480,d,.09,'sawtooth',0,1200);tone(300,960,d,.04,'square',0,2400)},hitH(){tone(2300,2700,.05,.12,'triangle');tone(3400,3100,.07,.06,'sine',.03)},kill(h){tone(h?1500:900,h?700:420,.1,.13,'square');nz(.09,700,1,.14,'lowpass');if(h)tone(3000,3300,.08,.06,'sine',.05)},die(s){nz(.35,300,.6,.35*s,'lowpass');tone(160/s,60/s,.5,.18,'sawtooth',0,500)},hurt(){tone(150,70,.2,.28,'sawtooth')},
 reload(rt){const k=W[cur]&&W[cur].snd;if(k==='k'){gs(.08,()=>{nz(.02,3000,1.4,.22,'bandpass',.12);tone(900,700,.02,.12,'square',.12);for(let i=0;i<6;i++){const t0=rt*.28+i*.03+rand(0,.02);tone(rand(3200,4200),rand(2900,3800),.12,.05,'triangle',t0+.08)}nz(.06,1500,1.2,.2,'bandpass',rt*.58);tone(500,380,.03,.12,'square',rt*.6);nz(.03,2400,1.4,.25,'bandpass',rt*.82);tone(1100,800,.025,.15,'square',rt*.82);tone(2200,1800,.012,.1,'square',rt*.95);nz(.015,4500,1,.14,'highpass',rt*.95)},.03);for(let i=0;i<6;i++)setTimeout(()=>state==='play'&&ejectShell('b'),rt*280+i*30);return}gs(.08,()=>{if(k==='g'){const n=Math.max(2,Math.min(6,Math.round(rt/.35)));for(let i=0;i<n;i++){const t0=.15+i*(rt-.45)/n;nz(.03,1600,1.2,.18,'bandpass',t0);tone(340,260,.03,.1,'square',t0+.01)}nz(.03,2200,1.4,.2,'bandpass',rt-.22);tone(520,380,.03,.1,'square',rt-.22);nz(.04,1400,1.2,.2,'bandpass',rt-.1);tone(300,220,.04,.11,'square',rt-.1);return}
  nz(.015,5000,1,.16,'highpass',.04);tone(1800,1700,.012,.09,'square',.04);tone(260,170,.06,.13,'triangle',.16);nz(.05,700,1,.12,'lowpass',.17);
  nz(.03,1500,1.5,.22,'bandpass',rt*.6);tone(420,300,.03,.15,'square',rt*.6);if(k==='l'){tone(400,1600,.25,.07,'sine',rt*.7);return}
  nz(.02,4000,1,.2,'highpass',rt*.82);tone(1200,1000,.015,.08,'square',rt*.82);nz(.03,2200,1.2,.2,'bandpass',rt*.82+.08);tone(900,700,.02,.1,'square',rt*.82+.08)},.03)},orb(v){nz(.25,700,.8,.25*v)},pick(){tone(500,1100,.22,.15,'sine')},
 wave(){tone(300,600,.35,.15,'triangle');tone(450,900,.35,.12,'triangle',.18)},empty(){nz(.006,5000,1,.14,'highpass');tone(2400,2300,.008,.06,'square');tone(900,850,.02,.04)},
 coin(){tone(988,1318,.09,.07,'triangle');tone(1318,1760,.1,.05,'triangle',.06)},boom(pos){let k=1,cut=6000;if(pos){const d=pos.distanceTo(camera.position);k=Math.max(.2,1-d/80);cut=Math.max(300,18000/(1+d*.15))}gs(.5,()=>{nz(.06,Math.min(cut,9000),.5,.8*k,'lowpass');tone(70,25,.6,.6*k,'sine');nzs(1.2,Math.min(1200,cut),150,.4,.9*k,'lowpass');nz(.05,Math.min(cut,2500),.7,.35*k,'bandpass',.025);nz(.05,Math.min(cut,1800),.7,.3*k,'bandpass',.06)})},
 throw(){nz(.18,1400,.7,.2);tone(300,180,.08,.05,'triangle')},bounce(v){tone(500,380,.04,.05*v,'square')},
 shock(){tone(110,32,.6,.45,'sine');nz(.7,500,.5,.6,'lowpass');nz(.3,3200,.6,.12,'highpass')},
 heal(){[523,659,784,1046].forEach((f,i)=>tone(f,f*1.01,.24,.08,'sine',i*.08))},
 rage(){tone(80,170,.5,.32,'sawtooth',0,900);nz(.5,700,.6,.3);tone(160,340,.4,.12,'square',.1,1200)},
 ready(){tone(880,1320,.08,.05,'triangle')},
 ric(p){const v=p?Math.max(0,1-p.distanceTo(camera.position)/40):1;tone(rand(1900,2700),rand(600,1000),.2,.05*v,'sine');nz(.06,4000,1,.06*v,'highpass')},
 land(k){nz(.14,320,.8,.3*k,'lowpass');tone(95,50,.12,.16*k,'sine');try{stepSnd(stepSurf(),Math.min(1.6,.6+k))}catch(e){}},
 rare(){[392,523,659,784,1046].forEach((f,i)=>tone(f,f,.35,.07,'sine',i*.07));tone(1568,1568,.6,.04,'triangle',.35)},
 bhThrow(){tone(200,60,.4,.15,'sine');nz(.4,500,.6,.15,'lowpass')},bhOpen(){tone(30,90,.6,.35,'sine');nz(.8,250,.6,.45,'lowpass')},bhCollapse(){tone(50,700,.45,.25,'sine');nz(.45,1500,.4,.22)},
 slide(){nz(.7,900,.4,.28,'lowpass');nz(.5,3200,.5,.07,'highpass',.05)},
 swap(){tone(600,500,.04,.08,'square');tone(400,420,.05,.08,'square',.12)},tick(dl){tone(1500,1400,.02,.05,'square',dl)},
 scream(v,s){if(!ac||AV>AVMAX-6)return;const f=rand(600,900)/s;tone(f,f*.45,.55,.09*v,'sawtooth',0,1800);tone(f*1.5,f*.6,.45,.05*v,'square',.02,1400);nz(.4,1200,.6,.12*v)},
 groan(v,s,pan){if(!ac||v<.02||AV>AVMAX-8)return;const t=ac.currentTime,o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter(),g=ac.createGain(),f0=rand(85,120)/s;
  o.type='sawtooth';o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f0*.7,t+1);l.frequency.value=rand(5,8);lg.gain.value=8;l.connect(lg);lg.connect(o.frequency);f.type='lowpass';f.frequency.value=450;
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.13*v,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+1.05);o.connect(f);f.connect(g);g.connect(OB||(pan!=null?atmPan(pan):master));o.start(t);l.start(t);o.stop(t+1.1);l.stop(t+1.1)},
 bite(){nz(.12,900,.8,.35);tone(320,110,.1,.2,'square');nz(.08,3000,.9,.08,'highpass')},stomp(){nz(.18,160,.6,.4,'lowpass');tone(70,40,.15,.25,'sine')},
 riftCharge(){tone(70,620,.62,.13,'sawtooth',0,1100);nz(.62,2400,.7,.1,'bandpass');tone(1400,2600,.6,.03,'sine')},riftSlash(){nz(.5,3200,.8,.3,'highpass');tone(1800,90,.5,.12,'sawtooth',0,2400);tone(55,28,1.2,.4,'sine');nz(1.1,160,.6,.45,'lowpass',.05)},riftClose(){tone(40,900,.4,.25,'sine');nz(.35,2200,.5,.25,'bandpass');tone(70,30,1.2,.4,'sine',.35);nz(1,200,.5,.45,'lowpass',.35)},
 voidw(){tone(240,55,.55,.2,'sawtooth',0,800);nz(.5,500,.5,.28,'lowpass');tone(880,220,.4,.05,'sine')},
 roar(){tone(150,55,.65,.26,'sawtooth',0,700);tone(98,40,.75,.2,'square',0,500);nz(.75,600,.5,.42,'lowpass')},
 fanfare(r){if(r>=6){tone(55,110,1.4,.3,'sawtooth',0,500);tone(82,165,1.4,.2,'square',.1,700);nz(1.2,300,.5,.35,'lowpass')}else if(r>=5)sfx.roar();const ns=[[523,659],[523,659,784],[523,659,784,1046],[523,659,784,1046,1318],[392,523,659,784,1046,1318,1568],[262,330,392,523,659,784,1046,1318,1568]][Math.max(0,r-1)]||[523];ns.forEach((f,i)=>tone(f,f,.25,.12,'triangle',i*.1));if(r>=3)nz(.8,3000,.5,.15,'highpass',.3)}
};

