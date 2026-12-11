/* ---------- realism: aim sway, breathing, footsteps, hearing, zombie reactions ---------- */
const AUD={lp:null,cmp:null};
const RL={ax:0,ay:0,roll:0,rv:0,t:0,stam:0,br:1,hold:false,out:0,ch:false,stepI:0,hb:0,ring:0,hint:false,lp:20000,brT:0,map:null,echo:null,ob:false};
RL.chb=id=>{const w=W[id];return !!w&&!w.melee&&!w.pel&&!w.boom&&!['revolver','minigun','plasma','rocket','storm'].includes(id)};
RL.fo=(id,d)=>d.pel?[9,26,.35]:id==='pistol'||id==='smg'||id==='revolver'?[22,60,.6]:id==='ar'||id==='minigun'?[40,95,.75]:null;
RL.fall=b=>{const f=b.fo;if(!f)return 1;return 1-(1-f[2])*clamp((b.d-f[0])/(f[1]-f[0]),0,1)};
RL.kick=d=>{RL.rv+=rand(-1,1)*d.kick*9+(Math.random()<.5?-1:1)*d.kick*3};
RL.pan=p=>{const dx=p.x-P.pos.x,dz=p.z-P.pos.z,l=Math.hypot(dx,dz)||1;return clamp((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/l,-1,1)*.85};
/* footsteps by what is underfoot: sand, grass, asphalt, concrete, tile, wood, carpet, dock plates and metal */
const STEPRV={tile:.28,wood:.2,carpet:.06,metal:.18,stone:.12,asph:.12,dock:.14,sand:.04,grass:.03,void:.3};
function rlStep(v){if(!ac)return;const s=stepSurf();RL.surf=s;gs(mapId==='hospital'?.28:STEPRV[s]||.1,()=>stepSnd(s,v),.1)}
function stepSurf(x=P.pos.x,z=P.pos.z,f=P.pos.y){if(inVoid)return'void';const m=mapId;
 if(m==='metro'&&!CAR.on){if(CAS.x!=null&&Math.abs(x-CAS.x)<7.4&&Math.abs(z-CAS.z)<7.4)return'carpet';if(f<2.5)for(const q of BLD)if(x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1)return q.kind==='home'||q.kind==='books'||q.kind==='apartment'||q.kind==='cafe'?'wood':'tile'}
 let b=null;for(const q of boxes){if(q.top>f+.25||q.top<f-.6||x<q.x0-.2||x>q.x1+.2||z<q.z0-.2||z>q.z1+.2)continue;if(!b||q.top>b.top)b=q}
 if(b&&b.sf)return b.sf;
 for(let i=SURF.length-1;i>=0;i--){const r=SURF[i];if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1&&f<.8)return r.sf}
 if(b&&b.top>.3)return m==='port'?'metal':m==='hospital'?'tile':'stone';
 return{desert:'sand',colosseum:'sand',city:'asph',hospital:'tile',port:'dock',metro:'asph'}[m]||'stone'}
function stepSnd(s,v){
 if(s==='sand'){nzs(.14,2600,480,.6,.1*v,'lowpass');nz(.05,5200,.7,.03*v,'highpass');tone(80,48,.06,.06*v,'sine')}
 else if(s==='grass'){nzs(.13,5200,1800,.8,.05*v,'bandpass');nzs(.1,900,300,.6,.05*v,'lowpass');tone(75,45,.05,.04*v,'sine')}
 else if(s==='metal'||s==='dock'&&Math.random()<.3){nz(.03,2100,2,.08*v,'bandpass');tone(rand(560,860),rand(480,640),.12,.03*v,'triangle');tone(rand(1500,1900),rand(1400,1700),.08,.012*v,'triangle');tone(90,55,.06,.07*v,'sine')}
 else if(s==='tile'){nz(.025,3400,1.6,.1*v,'bandpass');nz(.012,6500,1,.03*v,'highpass');tone(140,90,.04,.06*v,'sine')}
 else if(s==='wood'){tone(rand(170,210),110,.06,.07*v,'triangle');nz(.04,900,1.8,.08*v,'bandpass');nzs(.06,1600,500,.7,.03*v,'lowpass');if(Math.random()<.12)tone(rand(320,420),rand(260,300),.14,.015*v,'sawtooth',.02,900)}
 else if(s==='carpet'){nzs(.09,700,250,.6,.08*v,'lowpass');tone(80,50,.05,.05*v,'sine')}
 else if(s==='stone'){nz(.03,2600,1.3,.09*v,'bandpass');nz(.015,5000,1,.025*v,'highpass');tone(120,80,.05,.065*v,'sine')}
 else{nz(.035,1800,1.1,.09*v,'bandpass');nzs(.08,3000,700,.6,.045*v,'lowpass');tone(110,70,.05,.07*v,'sine')}}
function rlPant(k){nzs(.32,1100,520,1.3,.05*k,'bandpass');nzs(.28,650,1150,1.3,.035*k,'bandpass',.42)}
function rlBreath(inh,k){if(inh)nzs(.45,500,1300,1.1,.05,'bandpass');else nzs(.6,1300,380,1.1,.06*k,'bandpass')}
function rlBeat(k){tone(58,40,.15,.26+.2*k,'sine');tone(52,38,.14,.18+.14*k,'sine',.19)}
function rlRing(k){if(!ac||!AUD.cmp)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),d=1.4+2.4*k;o.type='sine';o.frequency.value=rand(3600,4100);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035*k*(ST.sfx/100)*(ST.vol/100),t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AUD.cmp);o.start(t);o.stop(t+d+.05)}
/* map acoustics: a filtered slap-back echo on the reverb send (far mesas, street canyons, tiled corridors, container stacks) */
const ACU={desert:[.42,.3,1500,.5],colosseum:[.3,.32,1900,.45],city:[.17,.36,2400,.55],hospital:[.075,.3,3200,.35],port:[.23,.42,2000,.55],void:[.5,.45,900,.5]};
function rlAcoustics(){if(!ac||!rvIn)return;const m=inVoid?'void':mapId;if(RL.map===m)return;RL.map=m;
 if(!RL.echo){try{const dl=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter(),wet=ac.createGain();lp.type='lowpass';rvIn.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(AUD.cmp||master);RL.echo={dl,fb,lp,wet}}catch(e){RL.echo=null;return}}
 const a=ACU[m]||ACU.desert,e=RL.echo,t=ac.currentTime;e.dl.delayTime.setTargetAtTime(a[0],t,.05);e.fb.gain.setTargetAtTime(a[1],t,.05);e.lp.frequency.setTargetAtTime(a[2],t,.05);e.wet.gain.setTargetAtTime(a[3],t,.05)}
RL.tick=(dt,d,ads,sprint,moving)=>{RL.t+=dt;rlAcoustics();const scoped=ads&&!!d.scope&&adsB>.5;
 RL.stam=clamp(RL.stam+(sprint&&moving?dt*.13:-dt*(moving?.09:.2)),0,1);if(RL.stam>=1&&!RL.ob){RL.ob=true;sprintTog=false;msg('Out of breath','Walk for a moment to catch your breath',1.6)}else if(RL.ob&&RL.stam<.55)RL.ob=false;
 if(scoped&&!TOUCH&&(keys[KB.sprint]||keys.ShiftRight)&&RL.br>0&&RL.out<=0){if(!RL.hold){RL.hold=true;rlBreath(true)}RL.br=Math.max(0,RL.br-dt/4.5);if(RL.br<=0){RL.hold=false;RL.out=1.8;rlBreath(false,1.3)}}
 else{if(RL.hold){RL.hold=false;rlBreath(false,.6)}RL.out=Math.max(0,RL.out-dt);RL.br=Math.min(1,RL.br+dt/(RL.out>0?7:3))}
 if(scoped&&!RL.hint&&!TOUCH){RL.hint=true;msg('Steady your aim','Hold Shift while scoped to hold your breath',2.6)}
 let A=.0011+(ads?(d.scope?.0045:.0016):0);A*=1+RL.stam*1.8+(moving?.7:0)+(RL.out>0?1.6:0);if(RL.hold)A*=.1;if(TOUCH)A*=.5;
 const s=RL.t,tx=Math.sin(s*.83)*.9+Math.sin(s*2.1+1.3)*.25,ty=Math.sin(s*1.66+.4)*.55+Math.sin(s*.47)*.35+(RL.stam>.3?Math.sin(s*(2.6+RL.stam*2))*RL.stam*.7:0);
 RL.ax+=(ty*A-RL.ax)*Math.min(1,dt*6);RL.ay+=(tx*A-RL.ay)*Math.min(1,dt*6);
 RL.rv+=(-150*RL.roll-16*RL.rv)*dt;RL.roll=clamp(RL.roll+RL.rv*dt,-.06,.06);
 if(moving&&slideT<=0){const i=Math.floor(bobT/Math.PI);if(i!==RL.stepI){RL.stepI=i;rlStep(sprint?1:ads?.4:.7)}}
 if(RL.stam>.45){RL.brT-=dt;if(RL.brT<=0){RL.brT=rand(.85,1.05)-RL.stam*.25;rlPant(RL.stam)}}else RL.brT=0;
 const hr=P.hp/(P.mhp||100);if(hr<.3&&P.hp>0){RL.hb-=dt;if(RL.hb<=0){RL.hb=.5+hr*1.6;rlBeat(1-hr/.3)}}
 RL.ring=Math.max(0,RL.ring-dt*.4);RL.hear(RL.ring>0?350+(1-RL.ring)*(1-RL.ring)*9000:hr<.3&&P.hp>0?1600+hr*14000:20000,dt)};
RL.hear=(f,dt)=>{if(!ac||!AUD.lp)return;if(Math.abs(f-RL.lp)<30)return;RL.lp+=(f-RL.lp)*Math.min(1,dt*5);AUD.lp.frequency.setTargetAtTime(RL.lp,ac.currentTime,.04)};
RL.idle=dt=>{RL.ring=0;RL.stam=0;RL.hold=false;RL.br=1;RL.out=0;RL.ax=RL.ay=RL.roll=RL.rv=0;if(RL.lp<19900)RL.hear(20000,1);rlAcoustics()};
RL.blast=(pos,R)=>{if(state!=='play'||TR.on&&TR.god)return;const d=pos.distanceTo(camera.position),k=1-d/(R*1.7);if(k<.2)return;if(k>RL.ring+.15)rlRing(k);RL.ring=Math.max(RL.ring,Math.min(1,k*1.1))};
/* zombies: varied gait, weaving approach, trips, hit flinches, leg shots that cripple */
const blobGeo=new THREE.PlaneGeometry(1.5,1.5);blobGeo.isSphereShared=true;
const blobMat=new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(.55,'rgba(0,0,0,.32)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
RL.zInit=z=>{z.spd*=rand(.9,1.1);z.wv=z.t.ranged||z.t.boss||z.type==='tank'?0:rand(.25,.8)*(z.type==='runner'?.5:1);z.wph=rand(0,6.3);z.stb=0;z.rFl=0;z.flH=0;z.legD=0;z.legN=0;
 if(TOUCH||!renderer.shadowMap.enabled){const b=new THREE.Mesh(blobGeo,blobMat);b.rotation.x=-Math.PI/2;b.position.y=.04;b.scale.setScalar(z.s);z.g.add(b);z.blob=b}};
RL.flinch=(z,dmg,head)=>{if(z.t.boss||z.rFl==null)return;const k=Math.min(1,dmg/Math.max(1,(z.hp0||z.hp)*.3))*(z.type==='tank'?.35:1);z.rFl=Math.min(1,z.rFl+.2+k*.8);if(head)z.flH=Math.min(1,z.flH+.55+k)};
RL.leg=(z,dmg)=>{if(z.t.boss||z.legD==null)return;z.legD+=dmg;const hp0=z.hp0||z.hp;if(z.legN<2&&z.legD>hp0*(z.legN?.55:.28)){z.legN++;z.spd*=.75;z.limp=Math.min(z.limp,.3);z.stb=.9}else if(Math.random()<.35)z.stb=Math.max(z.stb,.45)};
RL.zSpd=z=>z.rFl==null?1:(z.stb>0?.3:1)*(1-z.rFl*.55);
RL.wv=(z,dist)=>z.wv&&dist>5?Math.sin(T*(1.1+z.wv*.4)+z.wph)*z.wv*Math.min(1,(dist-5)/6):0;
RL.zPose=(z,dt)=>{if(z.rFl==null)return;if(z.type==='walker'&&z.stb<=0&&Math.random()<dt*.02)z.stb=.7;
 if(z.stb>0){z.stb-=dt;const k=Math.sin(clamp(z.stb/.9,0,1)*Math.PI);z.spine.rotation.x+=k*.55;z.body.position.y-=k*.12;z.aL.s.rotation.x+=k*.6;z.aR.s.rotation.x+=k*.45}
 if(z.rFl>0){z.rFl=Math.max(0,z.rFl-dt*3.5);z.spine.rotation.x-=z.rFl*.5;z.spine.rotation.z+=z.rFl*.14*(z.wph>3.1?1:-1)}
 if(z.flH>0){z.flH=Math.max(0,z.flH-dt*4);z.headP.rotation.x-=z.flH*.7}};
{const o=explode;explode=function(pos,dmg,R){const r=o.apply(this,arguments);try{RL.blast(pos,R)}catch(e){}return r}}

