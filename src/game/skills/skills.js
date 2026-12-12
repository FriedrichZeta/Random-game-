/* ---------- skills ---------- */
const SK=[{n:'Grenade',k:'F',key:'KeyF',cd:8,c:'#ff9a4a',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="11" cy="15" r="7"/><rect x="8" y="5" width="6" height="4" rx="1"/><path d="M14 5.5h3.2l3 4-1.6 1.1-2.4-3.1H14z"/></svg>'},
 {n:'Shockwave',k:'G',key:'KeyG',cd:15,c:'#5ff0ff',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11.3 11.3 0 0 0 0 16M20 4a11.3 11.3 0 0 1 0 16"/></svg>'},
 {n:'Heal',k:'V',key:'KeyV',cd:22,c:'#58e07e',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>'},
 {n:'Rage',k:'X',key:'KeyX',cd:30,c:'#ff5a3a',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2 4 14h7l-1.5 8L19 10h-7z"/></svg>'},
 {n:'Black Hole',k:'B',key:'KeyB',cd:2,c:'#c07bff',bh:1,svg:'<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10.5" ry="3.8" fill="none" stroke="currentColor" stroke-width="2" transform="rotate(-20 12 12)"/><circle cx="12" cy="12" r="5" fill="#0a0410" stroke="currentColor" stroke-width="2"/></svg>'},
 {n:'Summon Dragon',k:'T',key:'KeyT',cd:100,c:'#ff7a1a',ult:1,svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s1.2 3.2-1 6.2C9.3 10.5 7.3 12 7.3 15.4a4.7 4.7 0 009.4 0c0-2.1-1-3.5-1.7-4.6 1 1.8.6 3.4-.6 4.2.6-3 2.6-5.1 2-8.2C15.6 4 12 2 12 2z"/></svg>'},
 {n:'Dimension Rift',k:'Z',key:'KeyZ',cd:75,c:'#c07bff',vu:1,svg:'<svg viewBox="0 0 24 24"><path d="M12 1.2 14.2 7l-1.3 3.4 2 3.6-2.9 8.8-1.5-7.6 1.4-3.6-2-4.5z" fill="currentColor"/><path d="M4.5 5.5 8 8M19.5 5.5 16 8M3 12.5h4.2M21 12.5h-4.2M5 19l3.3-2.6M19 19l-3.3-2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'}];
SK.push({n:'Class skill',k:'H',key:'KeyH',cd:60,c:'#fff',cl:1,svg:''},{n:'Class skill 2',k:'J',key:'KeyJ',cd:50,c:'#fff',cl:1,svg:''});
/* index 9, after the class skills so they keep slots 7 and 8: the Storm Wyrm ultimate (eye-storm.js) */
SK.push({n:'Eye of the Storm',k:'Y',key:'KeyY',cd:90,c:'#7fe6ff',ult:1,sw:1,svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 14.5a4.5 4.5 0 01-.6-8.96A6 6 0 0117.4 6.1 4.2 4.2 0 0117.5 14.5z"/><path d="M12.6 13.2 9.4 18h2.5l-1.3 4.6 4.6-6.2h-2.6l1.6-3.2z"/></svg>'});
const skEls=SK.map(()=>[]);
{const mk=(par,touch)=>SK.forEach((k,i)=>{const e=document.createElement('div');e.className=(touch?'tb ':'')+'sk rdy'+(k.bh?' bh lock':'')+(k.ult||k.vu||k.cl?' ult hide':'');e.dataset.i=i;e.style.setProperty('--c',k.c);e.title=k.n;
  e.innerHTML=k.svg+'<em class="cd"></em><s></s><b class="n"></b><kbd>'+k.k+'</kbd>';(k.cl&&!touch?$('csk'):par).appendChild(e);skEls[i].push({e,cd:e.querySelector('.cd'),s:e.querySelector('s'),n:e.querySelector('b.n')})});
 mk($('skills'),false);mk($('tsk'),true)}
const sc_=()=>1+.12*Math.max(0,wave-1);
function useSkill(i){if(state!=='play')return;if(PEACE()){msg('No weapons in Metro City','You are unarmed here',1.2);sfx.empty();return}if(skCD[i]>0){sfx.empty();return}let ok=true;if(i===9){eyeCast();return}if(i===7||i===8){clsSkill(i-7);return}
 if(i===5){if(!inv.includes('dragon'))return;if(DR.g){if(!DR.dead)msg('Your dragon is already fighting',`${Math.ceil(DR.hp)} / ${DR.max} HP`,1.3);sfx.empty();return}if(skCD[5]>0){msg('Dragon resting',`Ready again in ${Math.ceil(skCD[5])}s`,1.3);sfx.empty();return}if(cur!=='dragon'){msg('Equip the Dragon Rifle','Only its rider can summon the dragon',1.4);sfx.empty();return}summonDragon();return}
 if(i===6){if(!inv.includes('void'))return;if(ultT>0)return;if(cur!=='void'){msg('Equip the Void Sword','Only its wielder can tear open a rift',1.4);sfx.empty();return}if(swapT>0)return;if(rifts.length>=2){msg('The void is unstable','Wait for a rift to close',1.2);sfx.empty();return}riftCast();skCD[6]=SK[6].cd;return}
 if(i===4){if(bhCharges<=0){msg('No black hole yet','1% chance on every zombie kill',1.6);sfx.empty();return}throwBH();if(!TR.on)bhCharges--;skCD[4]=SK[4].cd;return}
 if(i===0)throwGren();else if(i===1)shockwave();else if(i===2)ok=heal();else{rageT=7;sfx.rage();shake=Math.max(shake,.25);msg('RAGE!','Damage ×1.5 · faster fire & movement',1.5)}
 if(ok)skCD[i]=SK[i].cd}
let grenGeo,grenMat,pinGeo;
function throwGren(){if(!grenGeo){grenGeo=new THREE.SphereGeometry(.11,10,8);grenMat=std(0x3c4a2c,.2,.6);pinGeo=new THREE.CylinderGeometry(.035,.045,.09,8)}
 const dir=new V3();camera.getWorldDirection(dir);const m=new THREE.Group(),b=new THREE.Mesh(grenGeo,grenMat),t=new THREE.Mesh(pinGeo,GM.steel);t.position.y=.12;m.add(b,t);
 m.position.copy(camera.position).addScaledVector(dir,.6);m.position.y-=.15;scene.add(m);
 const v=dir.multiplyScalar(18);v.y+=4.5;v.x+=P.vel.x*.5;v.z+=P.vel.z*.5;grens.push({m,v,t:1.5,dmg:160*sc_()*(rageT>0?1.5:1)});sfx.throw();kick=Math.max(kick,.6)}
function shockwave(){const c=P.pos.clone();c.y+=.25;const R=7.5,dmg=45*sc_()*(rageT>0?1.5:1);let any=false;
 for(const z of zombies.slice()){if(z.rise>0)continue;const dx=z.p.x-P.pos.x,dz=z.p.z-P.pos.z,d=Math.hypot(dx,dz)||.01;if(d>R+z.r||Math.abs(z.p.y-P.pos.y)>3)continue;
  any=true;const k=1-.5*d/(R+z.r),tank=z.type==='tank';if(hurtZ(z,dmg*k,null,false))continue;const f=(tank?5:14)*k;z.v.x+=dx/d*f;z.v.z+=dz/d*f;if(!tank&&z.on){z.vy=5.5*k;z.on=false}z.sprint=0}
 for(const pr of props){const dx=pr.p.x-P.pos.x,dz=pr.p.z-P.pos.z,d=Math.hypot(dx,dz)||.01;if(d>R)continue;const k=1-.6*d/R;pImpulse(pr,null,_pv2.set(dx/d*12*k,5*k,dz/d*12*k).multiplyScalar(Math.sqrt(pr.m)));pr.w.set(rand(-6,6),rand(-6,6),rand(-6,6))}
 for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];if(o.position.distanceTo(c)<R+1){burst(o.position,0x8cff4a,4,3,.3);scene.remove(o);orbs.splice(i,1)}}
 const m=new THREE.Mesh(new THREE.RingGeometry(.8,1,48),new THREE.MeshBasicMaterial({color:0x5ff0ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
 m.rotation.x=-Math.PI/2;m.position.copy(c);scene.add(m);rings.push({m,t:0,R});glow(c,12,.4,0x5ff0ff);burst(c,0x9ff8ff,TOUCH?12:24,9,.5);shake=Math.max(shake,.35);sfx.shock();
 if(any){hitT=.18;$('hit').className=''}}
function heal(){if(P.hp>=P.mhp){msg('Health already full','',1);sfx.empty();return false}healT=2.5;sfx.heal();return true}
function updSkills(dt){
 nearBH=0;updBH(dt);updBurn(dt);if(!inVoid)updDragon(dt);updVoid(dt);updRift(dt);updRealm(dt);updClass(dt);updRogue(dt);updProg(dt);updWeather(dt);updAura(dt);if(gridDirty&&!bhs.length){gridDirty=false;buildGrid()}
 if(TR.on){if(TR.nocd)for(let i=0;i<SK.length;i++)skCD[i]=Math.min(skCD[i],.35);}
 {const cr=1+eleB('water',.003);for(let i=0;i<SK.length;i++)if(skCD[i]>0){skCD[i]-=dt*cr;if(skCD[i]<=0){skCD[i]=0;if(SK[i].cd>=15)sfx.ready()}}}
 fireTick(dt);
 {const rg=eleB('water',.00025);if(rg&&P.hp>0&&P.hp<P.mhp)P.hp=Math.min(P.mhp,P.hp+P.mhp*rg*dt)}
 if(healT>0){healT-=dt;P.hp=Math.min(P.mhp,P.hp+(18*dt)*P.hk);healFx-=dt;if(healFx<=0){healFx=.12;burst(new V3(P.pos.x+rand(-.6,.6),P.pos.y+rand(.3,1.3),P.pos.z+rand(-.6,.6)),0x58e07e,1,1.5,.5)}}
 if(rageT>0){rageT-=dt;if(rageT<=0)tone(300,150,.25,.08,'triangle')}
 if(mSpd.t>0){mSpd.t-=dt;if(mSpd.t<=0){mSpd.k=1;msg('Boost wore off','',1.4)}}
 for(let i=grens.length-1;i>=0;i--){const g=grens[i],p=g.m.position,ox=p.x,oy=p.y,oz=p.z;g.v.y-=20*dt;p.addScaledVector(g.v,dt);g.m.rotation.x+=dt*9;g.m.rotation.z+=dt*5;g.t-=dt;
  if(solidAt(p)){const ny=p.y;p.set(ox,ny,oz);if(solidAt(p)){p.y=oy;g.v.y=-g.v.y*.3;g.v.x*=.6;g.v.z*=.6}else{p.x=ox+g.v.x*dt;const bx=solidAt(p);p.x=ox;if(bx)g.v.x*=-.4;else g.v.z*=-.4}sfx.bounce(.6)}
  {const pp=propAt(p,.08);if(pp){p.set(ox,oy,oz);g.v.x*=-.4;g.v.z*=-.4;g.v.y*=.5;sfx.bounce(.5)}}
  if(p.y<.11){p.y=.11;if(g.v.y<-1.5)sfx.bounce(Math.min(1,-g.v.y/8));if(g.v.y<0)g.v.y=-g.v.y*.35;g.v.x*=.7;g.v.z*=.7}
  let hit=g.t<=0;if(!hit)for(const z of zombies){if(z.rise>0)continue;tv.set(z.p.x,z.p.y+z.s,z.p.z);if(tv.distanceTo(p)<.6*z.s+.25){hit=true;break}}
  if(hit){explode(p.clone(),g.dmg,5.5);scene.remove(g.m);grens.splice(i,1)}}
 for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;const k=r.t/.45;r.m.scale.setScalar(.5+k*r.R);r.m.material.opacity=1-k;if(k>=1){scene.remove(r.m);r.m.geometry.dispose();r.m.material.dispose();rings.splice(i,1)}}}
function hudDr(){const on=!!DR.g&&!DR.dead,k=on+'|'+Math.ceil(DR.hp)+'|'+DR.max+'|'+DR.lv+'|'+(DR.flash>.3);if(k===hudDr.k)return;hudDr.k=k;const b=$('drBar');b.classList.toggle('on',on);b.classList.toggle('hit',DR.flash>.3);if(on){$('drLv').textContent='Dragon guardian · Lv '+(DR.lv+1);$('drHp').textContent=Math.ceil(DR.hp)+' / '+DR.max;$('drFill').style.width=Math.max(0,DR.hp/DR.max*100)+'%'}}
function hudSkills(){hudDr();hudAl();for(let i=0;i<SK.length;i++){if(SK[i].sw){hudEye(i);continue}if(SK[i].cl){hudCls(i);continue}if(SK[i].ult){hudUlt(i);continue}if(SK[i].vu){hudRift(i);continue}const cd=skCD[i],act=(i===2&&healT>0)||(i===3&&rageT>0)||(i===4&&bhs.length>0),k=Math.ceil(cd)+'|'+act+'|'+Math.round(cd/SK[i].cd*40)+(i===4?'|'+bhCharges:'');if(k===skKey[i])continue;skKey[i]=k;
  for(const o of skEls[i]){o.cd.style.height=(cd/SK[i].cd*100)+'%';o.s.textContent=cd>0?Math.ceil(cd):'';o.e.classList.toggle('on',act);o.e.classList.toggle('rdy',cd<=0);if(i===4){o.n.textContent=bhCharges>0?'×'+bhCharges:'';o.e.classList.toggle('lock',bhCharges<=0)}}}
 const bf=orbT>0?'o':clT>0&&pCls!=='none'?(pCls==='tank'?'t':pCls==='fighter'?'f':'a'):FIRE.asc?'fa':FIRE.armor?'fb':rageT>0?'r':healT>0?'h':nearBH>.05||ultT>0||inVoid?'v':'';if(bf!==lastBf){lastBf=bf;$('buff').className=bf}}

