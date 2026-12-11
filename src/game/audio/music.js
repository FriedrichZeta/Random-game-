/* ---------- dynamic music (generated with WebAudio) ---------- */
const MUS={on:true,tens:0,step:0,next:0,nodes:null,boss:false,pb:false,lv:0,bpm:88};
try{MUS.on=SV.get('duskMusic')!=='0'}catch(e){}
function musInit(){if(MUS.nodes||!ac)return;const g=ac.createGain();g.gain.value=0;g.connect(mbus||master);
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-20;comp.knee.value=14;comp.ratio.value=4;comp.attack.value=.006;comp.release.value=.22;comp.connect(g);
 const bus=ac.createGain();bus.connect(comp);
 const rv=ac.createConvolver(),L=Math.floor(ac.sampleRate*1.4),ir=ac.createBuffer(1,L,ac.sampleRate);{const d=ir.getChannelData(0);let lp=0;for(let i=0;i<L;i++){lp+=((Math.random()*2-1)-lp)*.35;d[i]=lp*Math.pow(1-i/L,2.6)}}rv.buffer=ir;
 const rvo=ac.createGain();rvo.gain.value=.55;rv.connect(rvo);rvo.connect(comp);const rs=ac.createGain();rs.gain.value=.4;rs.connect(rv);
 const dl=ac.createDelay(2),fb=ac.createGain(),df=ac.createBiquadFilter(),dout=ac.createGain();dl.delayTime.value=.47;fb.gain.value=.34;df.type='lowpass';df.frequency.value=2300;dl.connect(df);df.connect(fb);fb.connect(dl);dout.gain.value=.5;df.connect(dout);dout.connect(comp);dout.connect(rs);const ds=ac.createGain();ds.gain.value=.5;ds.connect(dl);
 const pf=ac.createBiquadFilter();pf.type='lowpass';pf.frequency.value=900;pf.Q.value=.6;pf.connect(bus);pf.connect(rs);
 const bfl=ac.createBiquadFilter();bfl.type='lowpass';bfl.frequency.value=420;bfl.Q.value=3;bfl.connect(bus);
 const hf=ac.createBiquadFilter();hf.type='bandpass';hf.frequency.value=9000;hf.Q.value=.8;hf.connect(bus);
 MUS.nodes={g,bus,rs,ds,dl,pf,bfl,hf};MUS.next=ac.currentTime+.2}
const mf=m=>440*Math.pow(2,(m-69)/12);
function mv(t,f,dur,o){const os=ac.createOscillator(),g=ac.createGain(),N=MUS.nodes;os.type=o.w||'triangle';os.frequency.setValueAtTime(f,t);if(o.det)os.detune.setValueAtTime(o.det,t);const a=Math.min(o.a||.006,dur*.8),v=o.v;let end;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);
 if(o.r){g.gain.setValueAtTime(v,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+o.r);end=t+dur+o.r+.05}else{g.gain.exponentialRampToValueAtTime(.0001,t+dur);end=t+dur+.05}
 os.connect(g);g.connect(o.to||N.bus);if(o.rv)g.connect(N.rs);if(o.dl)g.connect(N.ds);os.start(t);os.stop(end)}
function mnz(t,dur,v,to,bp,rv){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=nbuf;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 if(bp){const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=bp;f.Q.value=.9;s.connect(f);f.connect(g)}else s.connect(g);g.connect(to);if(rv)g.connect(MUS.nodes.rs);s.start(t,Math.random()*.4);s.stop(t+dur+.02)}
function mkick(t,v){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(44,t+.11);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.38);o.connect(g);g.connect(MUS.nodes.bus);o.start(t);o.stop(t+.4)}
/* Am - F - C - G (boss: Am - Bb - Am - E). p = pad voicing, b = bass note (MIDI) */
const MCH=[{p:[57,60,64],b:33},{p:[57,60,65],b:29},{p:[55,60,64],b:36},{p:[55,59,62],b:31}],
 MCHB=[{p:[57,60,64],b:33},{p:[58,62,65],b:34},{p:[57,60,64],b:33},{p:[56,59,64],b:28}],
 MMEL=[[[0,76,6],[6,74,2],[8,72,4],[12,69,4]],[[0,72,6],[6,74,2],[8,76,6],[14,77,2]],[[0,79,6],[6,76,2],[8,74,4],[12,72,4]],[[0,74,8],[8,71,4],[12,67,4]]],
 MMEL2=[[0,74,6],[6,72,2],[8,71,8]],MARP=[0,1,2,3,2,1,0,1],MBASS=[0,0,12,0,0,0,12,0];
function mstep(i,t,len){const pos=i&15,ci=(i>>4)&3,cyc=(i>>6)&1,N=MUS.nodes;
 if(pos===0){const tn=MUS.tens;MUS.lv=tn<.24?0:tn<.42?1:tn<.68?2:3;MUS.pb=MUS.boss;if(MUS.pb&&MUS.lv<2)MUS.lv=2}
 const lv=MUS.lv,C=(MUS.pb?MCHB:MCH)[ci],bar=len*16;
 if(pos===0)for(const m of C.p)for(const d of[-8,8])mv(t,mf(m),bar-.05,{w:'sawtooth',det:d,v:.018,a:.5,r:.7,to:N.pf});
 if(pos===0&&lv<2)mv(t,mf(C.p[0]-12),bar-.05,{w:'sine',v:.05,a:.4,r:.6,to:N.pf});
 const bm=C.b;
 if(lv===0){if(pos===0||pos===8)mv(t,mf(bm),len*7,{w:'sawtooth',v:.13,a:.02,r:.25,to:N.bfl})}
 else if(lv===1){if(pos===0||pos===3||pos===6||pos===8||pos===11||pos===14)mv(t,mf(bm),len*1.6,{w:'sawtooth',v:.13,a:.008,r:.08,to:N.bfl})}
 else if(lv===2){if(pos%2===0)mv(t,mf(bm+MBASS[pos>>1]),len*1.5,{w:'sawtooth',v:.13,a:.005,r:.06,to:N.bfl})}
 else mv(t,mf(bm+(pos%4===2?12:0)),len*.85,{w:'sawtooth',v:.12,a:.004,r:.04,to:N.bfl});
 if(lv>=1&&(pos===0||pos===8||(lv>=2&&pos%4===0)))mkick(t,lv===1?.35:.6);
 if(lv>=2&&(pos===4||pos===12)){mnz(t,.12,.07,N.bus,1700,true);mv(t,185,.13,{w:'triangle',v:.16})}
 
 if(lv>=2&&(lv===3?pos%2===0:pos%4===2))mnz(t,.035,.018,N.hf);
 
 if(lv>=1&&(lv>=2||pos%2===0)){const ar=[C.p[0]+12,C.p[1]+12,C.p[2]+12,C.p[0]+24];const n=ar[MARP[(lv>=2?pos:pos>>1)&7]];mv(t,mf(n),len*(lv>=2?.9:1.6),{w:'triangle',v:lv===3?.045:.04,a:.006,dl:true})}
 const mel=!MUS.pb&&(lv<=1||(lv===2&&cyc===1));
 if(mel){const ph=(cyc===1&&ci===3)?MMEL2:MMEL[ci];for(const[s,m,d]of ph)if(s===pos){const dur=len*d*.92;mv(t,mf(m),dur,{w:'sine',v:.075,a:.025,r:.22,rv:true,dl:true});mv(t,mf(m),dur,{w:'triangle',det:6,v:.02,a:.03,r:.2})}}
 if(MUS.pb&&(pos===0||pos===6||pos===10))mv(t,mf(C.b+12),len*2,{w:'square',v:.045,a:.005,r:.1,to:N.pf})}
function musTick(){if(!ac||ac.state==='closed')return;if(ac.state!=='running'){if(Date.now()-(MUS.rs||0)>1500){MUS.rs=Date.now();try{const r=ac.resume();r&&r.catch&&r.catch(()=>{})}catch(e){}}MUS.next=0;return}if(!MUS.nodes)musInit();if(!MUS.nodes)return;const st=state;let tv=0;MUS.boss=false;
 if(st==='play'){let near=0;for(const z of zombies){if(!z.dead&&Math.hypot(z.p.x-P.pos.x,z.p.z-P.pos.z)<20)near++}
  MUS.boss=!!(bossZ&&!bossZ.dead);let raw=.08+Math.min(8,near)*.06+clamp(1-P.hp/P.mhp,0,1)*.35+(MUS.boss?.4:0)+((zombies.length+toSpawn.length)>0?.08:0)+Math.min(.2,wave*.012);if(waveBreak>0&&!zombies.length)raw=.05;tv=clamp(raw,0,1)}
 MUS.tens+=(tv-MUS.tens)*(tv>MUS.tens?.25:.05);const tn=MUS.tens,now=ac.currentTime;
 const vol=!MUS.on?0:st==='play'?1:(st==='pause'||st==='perk'||st==='upg'||st==='gacha')?.3:st==='over'?.2:0;
 MUS.bpm+=(clamp([86,94,106,118][MUS.lv]+(MUS.pb?6:0),70,140)-MUS.bpm)*.08;if(now-(MUS.au||0)>.3){MUS.au=now;const N=MUS.nodes;N.g.gain.setTargetAtTime(vol*.62,now,.5);N.pf.frequency.setTargetAtTime(650+tn*1700,now,.6);N.bfl.frequency.setTargetAtTime(320+tn*600,now,.6)}
 if(vol<=0)return;const len=15/clamp(MUS.bpm,70,140);if(MUS.next<now-1||!MUS.next)MUS.next=now+.1;while(MUS.next<now+.3){mstep(MUS.step++,MUS.next,len);MUS.next+=len}}
setInterval(()=>{try{musTick()}catch(e){}},100);
function toggleMusic(){MUS.on=!MUS.on;try{SV.set('duskMusic',MUS.on?'1':'0')}catch(e){}const c=$('tMus');if(c)c.checked=MUS.on;toast('Music',MUS.on?'On':'Off','#ffd23f')}
{const c=$('tMus');c.checked=MUS.on;c.addEventListener('change',()=>{MUS.on=c.checked;try{SV.set('duskMusic',MUS.on?'1':'0')}catch(e){}})}
addEventListener('keydown',e=>{if(state==='play'&&e.code==='KeyM'&&!e.repeat)toggleMusic()},true);
