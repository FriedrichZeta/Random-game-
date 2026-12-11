/* ---------- mixer, ducking, 3D sound and voices (Phase 8) ---------- */
function mixInit(){if(!ac||MIX.ui||!AUD.cmp)return;const mk=to=>{const g=ac.createGain();g.connect(to);return g};
 MIX.ui=mk(AUD.cmp);MIX.dlg=mk(AUD.cmp);MIX.amb=mk(AUD.lp);MIX.duck=mk(AUD.cmp);try{mbus.disconnect()}catch(e){}mbus.connect(MIX.duck);stApply()}
{const o=initAudio;initAudio=function(){const r=o.apply(this,arguments);try{mixInit()}catch(e){}return r}}
/* hit markers, coins, pickups and alerts are interface sounds: their own bus, no reverb, not muffled when you are hurt */
for(const k of['hit','hitH','kill','coin','pick','wave','ready','swap','tick','rare','fanfare']){const f=sfx[k];if(f)sfx[k]=function(){const o=OB,r=RS;OB=MIX.ui;RS=0;try{return f.apply(this,arguments)}finally{OB=o;RS=r}}}
/* music ducking: the strongest active duck wins, the music comes back smoothly when it ends */
function duck(k,depth,sec){const now=performance.now(),e=MIX.dk[k],on=e&&e.u>now;MIX.dk[k]={d:on?Math.min(e.d,depth):depth,u:Math.max(now+sec*1000,on?e.u:0)}}
setInterval(()=>{if(!ac||!MIX.duck)return;const now=performance.now();let g=1;for(const k in MIX.dk){const e=MIX.dk[k];if(e.u<now)delete MIX.dk[k];else g=Math.min(g,e.d)}
 if(VO.cur&&!VO.cur.paused&&!VO.cur.ended)g=Math.min(g,.5);if(Math.abs(g-MIX.dg)>.01){MIX.dg=g;MIX.duck.gain.setTargetAtTime(g,ac.currentTime,g<1?.08:.5)}},100);
{const o=spawnBoss;spawnBoss=function(){const r=o.apply(this,arguments);duck('boss',.3,4.5);return r}}
{const o=spawnElemBoss;spawnElemBoss=function(){const r=o.apply(this,arguments);duck('boss',.3,4.5);return r}}
/* 3D sound: a panner at the source (HRTF on computers and on phones at High quality), at most S3.max at once; a new sound closer than the farthest one replaces it */
S3.model=()=>!TOUCH||QL.lv===0?'HRTF':'equalpower';
function lsnTick(){if(!ac)return;const L=ac.listener,p=camera.position;camera.getWorldDirection(_lf);
 if(L.positionX){L.positionX.value=p.x;L.positionY.value=p.y;L.positionZ.value=p.z;L.forwardX.value=_lf.x;L.forwardY.value=_lf.y;L.forwardZ.value=_lf.z;L.upX.value=0;L.upY.value=1;L.upZ.value=0}
 else if(L.setPosition){L.setPosition(p.x,p.y,p.z);L.setOrientation(_lf.x,_lf.y,_lf.z,0,1,0)}}
function s3(pos,fn,o={}){if(!ac||!pos||!ac.createPanner){fn();return}const t=ac.currentTime,x=pos.x,y=(pos.y||0)+(o.dy||0),z=pos.z,c=camera.position,d=Math.hypot(x-c.x,y-c.y,z-c.z);
 S3.on=S3.on.filter(v=>v.end>t);if(S3.on.length>=S3.max){let far=S3.on[0];for(const v of S3.on)if(v.d>far.d)far=v;if(far.d<=d){S3.drop++;return}far.g.gain.setTargetAtTime(0,t,.015);far.end=0;S3.on.splice(S3.on.indexOf(far),1);S3.steal++}
 const p=ac.createPanner(),g=ac.createGain();p.panningModel=S3.model();p.distanceModel='inverse';p.refDistance=o.ref||3;p.rolloffFactor=o.roll==null?1:o.roll;p.maxDistance=150;
 if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);p.connect(g);g.connect(o.bus||master);
 const pr=OB;OB=p;try{fn()}finally{OB=pr}const dur=o.dur||1.4;S3.on.push({g,d,end:t+dur});S3.n++;setTimeout(()=>{try{p.disconnect();g.disconnect()}catch(e){}},dur*1000+400)}
/* voices: a procedural mumble with vowel formants for townsfolk, and the same voice through a radio filter for broadcasts */
const VOW=[[730,1090],[530,1840],[270,2290],[570,840],[300,870],[660,1720]];
function vox(o){if(!ac)return;const out=o.out||OB||MIX.dlg||master,t0=ac.currentTime+(o.dl||0)+.02,os=ac.createOscillator(),f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain(),g2=ac.createGain();
 os.type='sawtooth';f1.type=f2.type='bandpass';f1.Q.value=5;f2.Q.value=8;g.gain.value=0;g2.gain.value=.55;os.connect(f1);os.connect(f2);f1.connect(g);f2.connect(g2);g2.connect(g);
 let t=t0;while(t<t0+o.dur){const sl=rand(.08,.17),vw=pick(VOW),f=o.f0*rand(.9,1.2);os.frequency.setValueAtTime(f,t);os.frequency.linearRampToValueAtTime(f*rand(.82,1.04),t+sl);f1.frequency.setValueAtTime(vw[0],t);f2.frequency.setValueAtTime(vw[1],t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.vol,t+.02);g.gain.linearRampToValueAtTime(o.vol*.55,t+sl*.7);g.gain.linearRampToValueAtTime(0,t+sl);t+=sl+(Math.random()<.18?rand(.08,.2):.01)}
 let n=g;if(o.radio){const hp=ac.createBiquadFilter(),lp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=420;lp.type='lowpass';lp.frequency.value=2600;g.connect(hp);hp.connect(lp);n=lp}n.connect(out);
 os.start(t0);os.stop(t+.05);os.onended=()=>{try{n.disconnect();g.disconnect()}catch(e){}}}
function npcVox(n,txt){if(!ac||state!=='play'||ST.dlg<=0)return;const d=Math.hypot(n.x-P.pos.x,n.z-P.pos.z);if(d>14||performance.now()-(npcVox.t||0)<700)return;npcVox.t=performance.now();
 const dur=clamp(txt.length*.045,.35,1.6);s3({x:n.x,y:1.6,z:n.z},()=>vox({dur,f0:n.vf||(n.vf=rand(140,260)),vol:.16}),{bus:MIX.dlg,ref:3,dur:dur+.3});duck('npc',.75,dur+.4)}
function radioCast(sec){if(!ac)return;duck('radio',.28,sec+1.5);const o=OB,r=RS;OB=MIX.dlg;RS=0;
 try{nz(.12,2400,.6,.1,'bandpass');tone(1250,1250,.07,.04,'square',.06);vox({dur:sec,f0:115,vol:.2,radio:true,dl:.25});nz(.25,2400,.5,.05,'bandpass',sec+.3);tone(1250,1250,.07,.04,'square',sec+.35)}finally{OB=o;RS=r}}
window.__duskAudio={init(){initAudio();if(ac&&ac.resume)ac.resume();return ac?ac.state:'none'},
 state(){const G=n=>n?+n.gain.value.toFixed(3):null;return{ac:ac?ac.state:'none',buses:{sfx:!!master,mus:!!mbus,ui:!!MIX.ui,amb:!!MIX.amb,dlg:!!MIX.dlg,duck:!!MIX.duck},gain:{sfx:G(master),mus:G(mbus),ui:G(MIX.ui),amb:G(MIX.amb),dlg:G(MIX.dlg),duck:G(MIX.duck)},duck:+MIX.dg.toFixed(2),dk:Object.keys(MIX.dk),
  s3:{on:ac?S3.on.filter(v=>v.end>ac.currentTime).length:0,max:S3.max,steal:S3.steal,drop:S3.drop,n:S3.n,model:S3.model()},av:AV}},
 set(k,v){ST[k]=v;stApply();return ST[k]},ping(){const o=OB;try{for(const b of[MIX.ui,MIX.amb,MIX.dlg,master]){OB=b;tone(440,440,.6,.006,'sine')}}finally{OB=o}return AV},radio(s=3){radioCast(s);return Object.keys(MIX.dk)},boss(){spawnBoss();return Object.keys(MIX.dk)},
 spam(n=40){for(let i=0;i<n;i++){const a=i/n*6.28,r=3+(i%6)*5;s3({x:P.pos.x+Math.cos(a)*r,y:1.5,z:P.pos.z+Math.sin(a)*r},()=>tone(260+i*7,200,.5,.03,'sine'),{roll:0,dur:2})}return this.state().s3},
 near(){const z=zombies[0];if(!z)return null;z.p.x=P.pos.x+8;z.p.z=P.pos.z;z.gr=0;return S3.n},/* tests: bring a zombie 8 m from you and let it groan next frame */
 surf:(x,z,y)=>stepSurf(x,z,y==null?0:y),step(){rlStep(.7);return RL.surf},
 boxTop(lo,hi){for(const b of boxes)if(b.top>=lo&&b.top<=hi&&b.x1-b.x0>1.5&&b.z1-b.z0>1.5)return[(b.x0+b.x1)/2,(b.z0+b.z1)/2,b.top];return null},
 bld(k){const q=BLD.find(q=>q.kind===k);return q?[(q.x0+q.x1)/2,(q.z0+q.z1)/2]:null},cas:()=>CAS.x!=null?[CAS.x,CAS.z]:null,
 ear(){lsnTick();const L=ac&&ac.listener;return L&&L.positionX?[+L.positionX.value.toFixed(2),+L.positionZ.value.toFixed(2),+camera.position.x.toFixed(2),+camera.position.z.toFixed(2)]:null}};
