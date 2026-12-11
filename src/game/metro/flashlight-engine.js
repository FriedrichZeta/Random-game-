/* Metro City realism: a flashlight that comes on by itself after dark (not while driving), and a car engine whose pitch follows speed and gears, with tyre squeal on hard turns and hard braking. */
function metroReal(dt){if(WX.type)return;const want=state==='play'&&!CAR.on?Math.min(1,Math.max(0,(DN.nt-.35)/.45)):0;if(!wxLight.visible){wxLight.visible=true;wxLight.intensity=0}wxLight.intensity+=(2.2*want-wxLight.intensity)*Math.min(1,dt*4)}
const CSND={o1:null,o2:null,f:null,g:null,off:0,sq:0};
function carSnd(dt){if(!ac)return;const on=CAR.on&&state==='play'&&mapId==='metro'&&!inVoid,t=ac.currentTime;
 if(on&&!CSND.g){const o1=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o1.type='sawtooth';o2.type='square';o1.frequency.value=34;o2.frequency.value=17;f.type='lowpass';f.frequency.value=380;f.Q.value=2.5;g.gain.value=0;o1.connect(f);o2.connect(f);f.connect(g);g.connect(master);o1.start();o2.start();Object.assign(CSND,{o1,o2,f,g,off:0})}
 if(!CSND.g)return;
 if(!on){CSND.g.gain.setTargetAtTime(0,t,.1);CSND.off+=dt;if(CSND.off>.8){try{CSND.o1.stop();CSND.o2.stop()}catch(e){}CSND.g.disconnect();CSND.g=null}return}
 CSND.off=0;const v=Math.abs(CAR.v),thr=Math.abs(CAR.iz)>.05?1:0,span=6.5,gear=Math.min(4,Math.floor(v/span)),r=gear>=4?Math.min(1,(v-4*span)/9):(v-gear*span)/span,rpm=.18+r*.62+thr*.12,f0=28+rpm*82;
 CSND.o1.frequency.setTargetAtTime(f0,t,.06);CSND.o2.frequency.setTargetAtTime(f0*.5,t,.06);CSND.f.frequency.setTargetAtTime(260+rpm*1100+thr*300,t,.08);CSND.g.gain.setTargetAtTime(.045+thr*.04+Math.min(v,25)*.0016,t,.08);
 const turn=Math.abs(CAR.ix)>.6&&v>12,brake=CAR.iz<-.05&&CAR.v>9;if((turn||brake)&&(CSND.sq-=dt)<=0){CSND.sq=.11;nz(.16,rand(1900,2500),6,.05*Math.min(1,v/20),'bandpass')}}
