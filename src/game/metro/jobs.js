/* ---------- Jobs and taxi: earn coins by delivering packages across Metro City · phone taxi in your bag ---------- */
const JOB={cur:null,offers:[],done:0,earned:0,streak:0,loaded:false,coinSave:-1};
const JN1=['Maple','Cedar','Harbor','Lantern','Copper','Willow'],JN2=['Court','Row','Walk','Yard','Terrace','Mews'],BCX=[-80,-48,-16,16,48,80];
const jobLoad=()=>{if(!JOB.loaded){const o=LSget('duskJobs',{})||{};JOB.done=+o.done||0;JOB.earned=+o.earned||0;JOB.loaded=true}},jobSave=()=>LSput('duskJobs',{done:JOB.done,earned:JOB.earned});
const jobClock=t=>{t=Math.max(0,Math.ceil(t));return (t/60|0)+':'+String(t%60).padStart(2,'0')};
function jobGen(){const out=[],sides=[[1,0],[-1,0],[0,1],[0,-1]],all=[];for(let i=0;i<6;i++)for(let j=0;j<6;j++)all.push([i,j]);
 const mk=(i,j)=>{const cx=BCX[i],cz=BCX[j],sd=sides[Math.random()*4|0],t=(Math.random()-.5)*6,x=cx+sd[0]*8.3+(sd[1]?t:0),z=cz+sd[1]*8.3+(sd[0]?t:0),d=Math.hypot(x-P.pos.x,z-P.pos.z);
  return{x,z,d,name:JN1[i]+' '+JN2[j]+' '+(2+(Math.random()*90|0))}};
 const cand=all.map(([i,j])=>mk(i,j)).filter(o=>o.d>22);
 for(const[lo,hi]of[[22,80],[80,150],[150,300]]){let c=cand.filter(o=>o.d>=lo&&o.d<hi&&!out.includes(o));if(!c.length)c=cand.filter(o=>!out.includes(o));const o=c[Math.random()*c.length|0];if(o)out.push(o)}
 for(const o of out){const jb=BALANCE.metro.job;o.pay=Math.round(jb.base+o.d*jb.perM);o.t=Math.round(jb.timeBase+o.d*jb.timePerM)}return out}
function jobOpen(){if(state!=='play')return;jobLoad();hideClsRoll();if(!JOB.cur)JOB.offers=jobGen();SHP.v='jb_board';SHP.note='';state='upg';freezeInput();shopRender();$('shop').classList.add('on');document.body.classList.add('shopOn')}
function jobStart(o){if(JOB.cur)return;const g=new THREE.Group(),bm=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,46,20,1,true),new THREE.MeshBasicMaterial({color:0x47e0ff,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})),ring=new THREE.Mesh(new THREE.RingGeometry(1.5,2.2,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x47e0ff,transparent:true,opacity:.7,depthWrite:false}));
 bm.position.y=23;ring.position.y=.2;g.add(bm,ring);g.position.set(o.x,0,o.z);world.add(g);JOB.cur={x:o.x,z:o.z,y:.15,name:o.name,pay:o.pay,t:o.t,t0:o.t,d0:o.d,g,bm,ring}}
function jobEnd(){const J=JOB.cur;if(J&&J.g){world.remove(J.g);J.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}JOB.cur=null}
function jobDone(){const J=JOB.cur;jobLoad();const f=Math.max(0,J.t/J.t0),jb=BALANCE.metro.job,streak=Math.min(jb.streakMax,JOB.streak),pay=Math.round(J.pay*(1+jb.fastBonus*f)*(1+jb.streakStep*streak));coins+=pay;JOB.done++;JOB.earned+=pay;JOB.streak++;jobSave();jobEnd();sfx.coin();sfx.fanfare(2);
 msg('Delivered! +'+pay+' coins',(f>.5?'Lightning fast · ':'')+(streak?'streak bonus +'+Math.round(streak*jb.streakStep*100)+'% · ':'')+JOB.done+(JOB.done===1?' delivery':' deliveries')+' so far',3.4);goalsCheck()}
/* City goals: long-term targets in Metro City (BALANCE.metro.goals), each reached and paid once; saved on this device */
let GDONE=null;const gdLoad=()=>{if(!GDONE)GDONE=new Set(LSget('duskGoals',[])||[])};
function goalStat(k){jobLoad();if(k==='jobs')return JOB.done;if(k==='earned')return JOB.earned;if(k==='nights')return Math.max(ZN.best,Math.floor(+LSget('duskZNights',0))||0);if(k==='guns'){gunLoad();return GOWN.size}if(k==='decor'){decLoad();return Object.keys(DEC.s||{}).length}return 0}
function goalsCheck(){if(mapId!=='metro')return;gdLoad();let add=0;for(const g of BALANCE.metro.goals){if(GDONE.has(g.id)||goalStat(g.k)<g.need)continue;GDONE.add(g.id);add+=g.r;toast('City goal · '+g.n,g.d+' · +'+csF(g.r)+' coins','#ffd24a')}if(add){coins+=add;LSput('duskGoals',[...GDONE]);LSput('duskMetroCoins',coins);sfx.fanfare&&sfx.fanfare(3)}}
function goalsHtml(){gdLoad();const G=BALANCE.metro.goals,n=G.filter(g=>GDONE.has(g.id)).length;return`<div class="shh">City goals · ${n} of ${G.length} reached · each pays once</div>`+G.map(g=>{const v=Math.min(g.need,goalStat(g.k)),ok=GDONE.has(g.id);return`<div class="ur"><div class="ui" style="font-size:30px;text-align:center">${ok?'🏆':'🎯'}</div><div class="un"><b>${g.n}</b><small>${g.d} · ${csF(v)} / ${csF(g.need)} · ${ok?'done':'reward '+csF(g.r)+' coins'}</small></div></div>`}).join('')}
function jobFail(){jobEnd();JOB.streak=0;msg('Too slow!','The customer cancelled the delivery',3)}
function jobTick(dt){const J=JOB.cur;if(!J)return;J.t-=dt;J.bm.material.opacity=.22+Math.sin(T*3)*.06;J.ring.scale.setScalar(1+Math.sin(T*3)*.08);
 if(Math.hypot(J.x-P.pos.x,J.z-P.pos.z)<2.6&&Math.abs(P.pos.y-J.y)<3)jobDone();else if(J.t<=0)jobFail()}
const TAXI=()=>{const L=[{n:'Your house',x:-6.9,z:16},{n:'Grand Casino',x:6.9,z:-16},{n:'Job board',x:JOBK.x!=null?JOBK.x-1.7:0,z:JOBK.z!=null?JOBK.z:14}];if(ARC.x!=null)L.push({n:'Arcade & Cinema',x:ARC.dx,z:ARC.dz});if(ARMS.x!=null)L.push({n:'Metro Arms',x:ARMS.dx,z:ARMS.dz});return L.map(o=>Object.assign(o,{p:Math.round(10+Math.hypot(o.x-P.pos.x,o.z-P.pos.z)*.25)}))};
function jobRender(L,T,S,nav,btn){const v=SHP.v;
 if(v==='jb_taxi'){T.textContent='Taxi';S.innerHTML=`Coins: <b>${csF(coins)}</b> · the driver takes you straight there`;
  L.innerHTML=TAXI().map((o,i)=>`<div class="ur"><div class="ui" style="font-size:38px;text-align:center">🚕</div><div class="un"><b>${o.n}</b><small>About ${Math.round(Math.hypot(o.x-P.pos.x,o.z-P.pos.z))} m away</small></div><div class="ub"><button class="upb" type="button" data-a="j_taxi" data-i="${i}" ${coins<o.p?'disabled':''}><span>Ride</span><em>${o.p} coins</em></button></div></div>`).join('');nav.innerHTML=btn('bag','Back to bag')+btn('close','Close');return}
 jobLoad();T.textContent='Job board';S.innerHTML=`Coins: <b>${csF(coins)}</b> · ${JOB.done} ${JOB.done===1?'delivery':'deliveries'} done · ${csF(JOB.earned)} coins earned`;const J=JOB.cur;
 if(J){L.innerHTML=`<div class="ur"><div class="ui" style="font-size:38px;text-align:center">📦</div><div class="un"><b>Delivering to ${J.name}</b><small>${Math.round(Math.hypot(J.x-P.pos.x,J.z-P.pos.z))} m away · ${jobClock(J.t)} left · pays up to ${Math.round(J.pay*1.5)} coins. Follow the blue light.</small></div><div class="ub"><button class="upb" type="button" data-a="j_cancel"><span>Cancel</span></button></div></div>`;nav.innerHTML=btn('close','Back to the street');return}
 L.innerHTML='<div class="shh">Pick a delivery · beat the clock for up to +50% · back-to-back deliveries add a streak bonus</div>'+JOB.offers.map((o,i)=>`<div class="ur"><div class="ui" style="font-size:38px;text-align:center">${['📦','📮','🎁'][i]}</div><div class="un"><b>${o.name}</b><small>${Math.round(o.d)} m · ${jobClock(o.t)} · pays ${o.pay}+ coins</small></div><div class="ub"><button class="upb" type="button" data-a="j_take" data-i="${i}"><span>Accept</span></button></div></div>`).join('');
 L.innerHTML+=goalsHtml();nav.innerHTML=btn('j_new','New offers')+btn('close','Leave')}
function jobAct(a,id){const n=+id;
 if(a==='j_take'){const o=JOB.offers[n];if(o){jobStart(o);closeUpg();msg('Delivery accepted','Head to '+o.name+' · '+jobClock(o.t)+' on the clock',3)}return}
 if(a==='j_cancel'){jobEnd();JOB.streak=0;SHP.note='Delivery cancelled.';JOB.offers=jobGen()}
 else if(a==='j_new')JOB.offers=jobGen();
 else if(a==='j_taxi'){const o=TAXI()[n];if(!o||coins<o.p)return;if(POL.stars>0){closeUpg();msg('The taxi will not stop','The police are after you',2.4);return}coins-=o.p;if(CAR.on)carExit();closeUpg();const f=$('sleepFade');f.classList.add('on');tone(520,520,.1,.06,'sine');
  setTimeout(()=>{P.pos.set(o.x,groundAt(o.x,o.z,.4,30),o.z);collide(P.pos,.4,P.pos.y,.45);P.pos.y=groundAt(P.pos.x,P.pos.z,.4,30);P.vel.set(0,0,0);P.vy=0;tone(880,880,.2,.08,'sine')},500);setTimeout(()=>{f.classList.remove('on');msg('You have arrived',o.n,2)},1100);return}
 shopRender()}
