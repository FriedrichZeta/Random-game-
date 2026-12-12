/* ---------- settings ---------- */
const GFX={auto:0,high:0,medium:2,low:3};
function gfxApply(){QL.auto=ST.gfx==='auto';QL.lv=GFX[ST.gfx]||0;QL.a.length=0;QL.at=0;QL.skip=90;qApply()}
const STD={vol:100,mus:100,sfx:100,ui:100,amb:100,dlg:100,ms:100,ts:100,fx:100,shk:100,aa:50,gfx:'auto',fov:75,hud:100,inv:false,cb:'off',sub:true,ao:true,dof:true,mb:true};
const ST=Object.assign({},STD),CBM={off:'Off',deut:'Red-green (deuteranopia)',prot:'Red-green (protanopia)',trit:'Blue-yellow (tritanopia)'};
try{const o=JSON.parse(SV.get('duskSet')||'{}');for(const k in STD)if(k!=='gfx'&&k!=='cb'&&typeof o[k]===typeof STD[k]&&(typeof o[k]!=='number'||isFinite(o[k])))ST[k]=o[k];if(GFX[o.gfx]!=null)ST.gfx=o.gfx;if(CBM[o.cb])ST.cb=o.cb;ST.fov=clamp(ST.fov,60,100);ST.hud=clamp(ST.hud,80,140);for(const k of['ui','amb','dlg'])if(typeof o[k]!=='number'&&typeof o.sfx==='number'&&isFinite(o.sfx))ST[k]=clamp(o.sfx,0,100)}catch(e){}
const STR=[['vol','Master volume','',0,100],['mus','Music volume','',0,100],['sfx','Sound effects','guns, zombies, footsteps, explosions',0,100],['ui','Interface sounds','hit markers, coins, pickups and alerts',0,100],['amb','Ambience','wind, birds, sea and city in the background',0,100],['dlg','Voices','announcer, radio and townsfolk',0,100],['ms','Mouse sensitivity','how fast you look with mouse',20,300],['ts','Touch sensitivity','how fast you look with finger',20,300],['fx','Cinematic effects','filmic lighting, bloom, sun glare · 0 turns them off',0,100],['shk','Screen shake','camera shake from explosions and big hits · 0 turns it off',0,100],['fov','Field of view','how wide you see · aiming still zooms in from here',60,100,'°'],['hud','HUD and text size','numbers, prompts, subtitles and the tutorial',80,140],['aa','Aim assist (touch)','aiming slows down over zombies on touch screens · 0 turns it off',0,100]];
function stApply(){const v=ST.vol/100;if(ac){const t=ac.currentTime,G=(n,x)=>{if(n)n.gain.setTargetAtTime(.45*v*x/100,t,.03)};G(master,ST.sfx);G(mbus,ST.mus);G(MIX.ui,ST.ui);G(MIX.amb,ST.amb);G(MIX.dlg,ST.dlg)}uiApply()}
/* HUD size and colour-blind palette: a CSS variable and a body class, so nothing is redrawn per frame */
const CBP={off:{foe:'#ff4a2a',spit:'#8cff4a',heal:'#45d66b',ally:'#5ff0ff',hp:['#e9edf0','#f2b631','#ff3b1f']},
 deut:{foe:'#ff8a1a',spit:'#3f7dff',heal:'#ffffff',ally:'#5ff0ff',hp:['#e9edf0','#f0e442','#ff8a1a']},
 prot:{foe:'#ffb01a',spit:'#3f7dff',heal:'#ffffff',ally:'#5ff0ff',hp:['#e9edf0','#f0e442','#ffb01a']},
 trit:{foe:'#ff3a6a',spit:'#ffffff',heal:'#45d66b',ally:'#ff9de2',hp:['#e9edf0','#ff9de2','#ff3a3a']}},PAL=()=>CBP[ST.cb]||CBP.off;
function uiApply(){const r=document.documentElement.style;r.setProperty('--hud',(ST.hud/100).toFixed(2));const b=document.body;for(const k in CBM)b.classList.toggle('cb-'+k,ST.cb===k&&k!=='off');lastHud=''}
function stSave(){try{SV.set('duskSet',JSON.stringify(ST))}catch(e){}}
function stBuild(){const b=$('setBody');b.innerHTML='';for(const[k,n,h,mn,mx,u='%']of STR){const r=document.createElement('div');r.className='srow';r.innerHTML=`<label for="st_${k}">${n}</label><output id="so_${k}">${ST[k]}${u}</output><input type="range" id="st_${k}" min="${mn}" max="${mx}" step="5" value="${ST[k]}">${h?`<small>${h}</small>`:''}`;b.appendChild(r);
  const i=r.querySelector('input'),o=r.querySelector('output');i.addEventListener('input',()=>{ST[k]=+i.value;o.textContent=ST[k]+u;stApply();stSave();if(k==='sfx'||k==='vol'||k==='ui'||k==='dlg'){clearTimeout(stBuild.t);stBuild.t=setTimeout(()=>{try{initAudio();if(k==='dlg')vox({dur:.9,f0:170,vol:.2});else if(k==='ui')sfx.coin();else sfx.rare&&sfx.rare()}catch(e){}},120)}})}
 {const r=document.createElement('div');r.className='srow gsel';r.innerHTML='<label for="stGfx">Graphics</label><select id="stGfx">'+[['auto','Auto'],['high','High'],['medium','Medium'],['low','Low']].map(([v,n])=>'<option value="'+v+'"'+(ST.gfx===v?' selected':'')+'>'+n+'</option>').join('')+'</select><small>Auto starts on High and lowers detail if the game runs slowly. Fewer townsfolk and cars on Low apply from the next map or run.</small>';b.appendChild(r);
  r.querySelector('select').addEventListener('change',e=>{ST.gfx=e.target.value;stSave();gfxApply()})}
 if(PP.aoOk()){const t=document.createElement('div');t.className='tgs';t.style.marginTop='6px';t.innerHTML='<label class="tgl"><input type="checkbox" id="stAo"'+(ST.ao?' checked':'')+'>Ambient occlusion</label>';b.appendChild(t);
  const n=document.createElement('small');n.className='aoHint';n.textContent='Soft shadows where things meet: corners, kerbs, under cars, between containers. On High graphics only; Medium and Low keep the simple shading at the foot of walls.';b.appendChild(n);
  $('stAo').addEventListener('change',e=>{ST.ao=e.target.checked;stSave()})}
 /* Phase 10d lens effects: same place, same rules (computers only, High graphics only) */
 if(PP.cap()){const t=document.createElement('div');t.className='tgs';t.style.marginTop='6px';t.innerHTML='<label class="tgl"><input type="checkbox" id="stDof"'+(ST.dof?' checked':'')+'>Depth of field when scoped</label><label class="tgl"><input type="checkbox" id="stMb"'+(ST.mb?' checked':'')+'>Motion blur when sprinting or driving fast</label>';b.appendChild(t);
  const n=document.createElement('small');n.className='aoHint';n.textContent='Through a scope, what is nearer or farther than your target goes soft. Sprinting and fast driving get a light blur from your own movement. On High graphics only.';b.appendChild(n);
  $('stDof').addEventListener('change',e=>{ST.dof=e.target.checked;stSave()});$('stMb').addEventListener('change',e=>{ST.mb=e.target.checked;stSave()})}
 {const r=document.createElement('div');r.className='srow gsel';r.innerHTML='<label for="stCb">Colour-blind mode</label><select id="stCb">'+Object.entries(CBM).map(([v,n])=>'<option value="'+v+'"'+(ST.cb===v?' selected':'')+'>'+n+'</option>').join('')+'</select><small>Changes the colours of the map dots, the health bar and danger warnings.</small>';b.appendChild(r);
  r.querySelector('select').addEventListener('change',e=>{ST.cb=CBM[e.target.value]?e.target.value:'off';stSave();stApply()})}
 {const t=document.createElement('div');t.className='tgs';t.style.marginTop='6px';t.innerHTML='<label class="tgl"><input type="checkbox" id="stInv"'+(ST.inv?' checked':'')+'>Invert look up and down</label><label class="tgl"><input type="checkbox" id="stSub"'+(ST.sub?' checked':'')+'>Subtitles for the announcer, radio and townsfolk</label>';b.appendChild(t);
  $('stInv').addEventListener('change',e=>{ST.inv=e.target.checked;stSave()});$('stSub').addEventListener('change',e=>{ST.sub=e.target.checked;stSave();if(!ST.sub)subHide()})}
 if(!TOUCH||matchMedia('(any-pointer:fine)').matches){const c=document.createElement('div');c.className='kbset';c.innerHTML='<h3>Controls</h3><small>Click an action, then press the new key. Esc cancels. Skill keys and 1 to 8 stay fixed.</small><div id="kbList"></div>';b.appendChild(c);kbList()}
 {const t=document.createElement('div');t.className='acts';t.style.marginTop='8px';t.innerHTML='<button class="btn alt" id="stTut" type="button">Replay tutorial</button>';b.appendChild(t);
  $('stTut').addEventListener('click',e=>{try{SV.set('duskTut','0')}catch(x){}e.target.textContent='The tutorial runs in your next arena game';e.target.disabled=true})}
 const t=document.createElement('div');t.className='tgs';t.style.marginTop='6px';t.innerHTML='<label class="tgl"><input type="checkbox" id="tMus2"'+(MUS.on?' checked':'')+'>Dynamic music</label>';b.appendChild(t);
 t.querySelector('input').addEventListener('change',e=>{MUS.on=e.target.checked;const c=$('tMus');if(c)c.checked=MUS.on;try{SV.set('duskMusic',MUS.on?'1':'0')}catch(e){}})}
let kbWait=null;
function kbList(){const L=$('kbList');if(!L)return;L.innerHTML=Object.keys(KBD_DEF).map(a=>'<button type="button" class="kbr'+(kbWait===a?' wait':'')+'" data-a="'+a+'"><span>'+KBN[a]+'</span><kbd>'+(kbWait===a?'Press a key…':keyName(KB[a]))+'</kbd></button>').join('');
 L.querySelectorAll('.kbr').forEach(x=>x.addEventListener('click',()=>{kbWait=kbWait===x.dataset.a?null:x.dataset.a;kbList()}))}
addEventListener('keydown',e=>{if(!kbWait)return;e.preventDefault();e.stopImmediatePropagation();const a=kbWait,c=e.code;kbWait=null;
 if(c==='Escape'||!c){kbList();return}
 if(KB_RES.has(c)){kbList();const m=$('kbList');if(m)m.insertAdjacentHTML('beforeend','<small class="kbmsg">'+keyName(c)+' is already used by a skill or menu key.</small>');return}
 const o=Object.keys(KB).find(k=>k!==a&&KB[k]===c);if(o)KB[o]=KB[a];KB[a]=c;LSput('duskKeys',KB);lastHud='';kbList()},true);
let stFrom='title';
function stOpen(from){stFrom=from;stBuild();showStep('set')}
$('setBtn').addEventListener('click',()=>stOpen('title'));$('setBack').addEventListener('click',()=>showStep(stFrom));
uiApply();
$('setReset').addEventListener('click',()=>{Object.assign(ST,STD);Object.assign(KB,KBD_DEF);kbWait=null;LSput('duskKeys',KB);stSave();stApply();gfxApply();stBuild()});
gfxApply();
{const box=$('svText'),msg=t=>$('svMsg').textContent=t;
 $('svExport').addEventListener('click',()=>{try{flushProg()}catch(e){}box.value=SV.exportText();box.focus();box.select();
  let ok=false;try{ok=document.execCommand('copy')}catch(e){}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(box.value).then(()=>msg('Copied. Keep this text somewhere safe.'),()=>msg('Select the text above and copy it.'));
  else msg(ok?'Copied. Keep this text somewhere safe.':'Select the text above and copy it.')});
 $('svImport').addEventListener('click',()=>{const t=box.value.trim();if(!t){msg('Paste a save text first.');return}
  if(!confirm('Replace all your progress and settings with this save? The game will reload.'))return;
  try{SV.importText(t);msg('Save loaded. Reloading…');setTimeout(()=>location.reload(),300)}catch(e){msg(e.message)}})}
{const o=initAudio;initAudio=function(){o.apply(this,arguments);stApply()}}
addEventListener('keydown',e=>{if($('menu').dataset.step==='ele'&&!document.body.classList.contains('playing')&&e.code==='Escape')showStep(elFrom)});
$('pgBtn').addEventListener('click',()=>pgOpen('title'));$('pgBack').addEventListener('click',()=>showStep(pgFrom));
addEventListener('keydown',e=>{if($('menu').dataset.step==='prog'&&!document.body.classList.contains('playing')&&e.code==='Escape')showStep(pgFrom)});
addEventListener('beforeunload',flushProg);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushProg()});
/* weather */
const C_=h=>new THREE.Color(h);
const WXT={fog:{n:'Dense fog',fc:C_(0x8e9096),st:C_(0x5a5e6a),sm:C_(0x8e9096),sb:C_(0x8e9096),fnm:.22,ffm:.36,hi:.9,si:.55,hc:C_(0xd0d4dc),sc:C_(0xe0e0e8)},
 night:{n:'Night wave',fc:C_(0x0a0e1c),st:C_(0x02040a),sm:C_(0x0b1226),sb:C_(0x0a0e1c),fnm:.5,ffm:.58,hi:.3,si:.1,hc:C_(0x6a7ab0),sc:C_(0x7a90d0)},
 meteor:{n:'Meteor shower',fc:C_(0x6a2a18),st:C_(0x1a0a0a),sm:C_(0xb03a14),sb:C_(0x6a2a18),fnm:.75,ffm:.8,hi:.9,si:.8,hc:C_(0xffa070),sc:C_(0xff7a40)}};
const WX={type:null,k:0,tg:0,b:null,mt:2,age:0,last:null};
const mets=[],metGeo=new THREE.SphereGeometry(.55,10,8),metMat=new THREE.MeshBasicMaterial({color:0xff7a2a}),metRG=new THREE.RingGeometry(.88,1,40);
function wxBase(){WX.b={fc:scene.fog.color.clone(),fn:scene.fog.near,ff:scene.fog.far,st:skyU.top.value.clone(),sm:skyU.mid.value.clone(),sb:skyU.bot.value.clone(),hi:hemi.intensity,si:sunL.intensity,hc:hemi.color.clone(),sc:sunL.color.clone()}}
function rollWeather(){if(inVoid)return'';if(WX.type&&WX.tg===1){if(++WX.age>=3||MD()!=='horde'){endWeather()}return''}
 if(wave<3||Math.random()>.3)return'';const av=Object.keys(WXT).filter(t=>t!==WX.last);const t=pick(av);WX.type=t;WX.last=t;WX.tg=1;WX.age=0;WX.mt=3;if(!WX.b)wxBase();return WXT[t].n}
function endWeather(now){WX.tg=0;if(now){WX.k=0;applyWx();WX.type=null;WX.b=null;clearMets()}}
function clearMets(){for(const m of mets.splice(0)){scene.remove(m.m);scene.remove(m.ring);m.m.traverse(o=>{if(o.isSprite)o.material.dispose()});m.ring.material.dispose()}}
function applyWx(){const b=WX.b,t=WX.type&&WXT[WX.type];if(!b||!t)return;const k=WX.k;
 scene.fog.color.lerpColors(b.fc,t.fc,k);scene.fog.near=b.fn*(1+(t.fnm-1)*k);scene.fog.far=b.ff*(1+(t.ffm-1)*k);
 skyU.top.value.lerpColors(b.st,t.st,k);skyU.mid.value.lerpColors(b.sm,t.sm,k);skyU.bot.value.lerpColors(b.sb,t.sb,k);
 hemi.intensity=b.hi*(1+(t.hi-1)*k);sunL.intensity=b.si*(1+(t.si-1)*k);hemi.color.lerpColors(b.hc,t.hc,k);sunL.color.lerpColors(b.sc,t.sc,k);
 wxLight.intensity=WX.type==='night'?2.4*k:0;wxLight.visible=WX.type==='night'&&k>.001}
function spawnMeteor(){const a=Math.random()*6.28,r=Math.random()<.4?rand(0,4):rand(5,22);let x=P.pos.x+Math.cos(a)*r+(Math.random()<.4?P.vel.x*1.1:0),z=P.pos.z+Math.sin(a)*r;
 const to=new V3(x,groundAt(x,z,.3,60),z),from=to.clone().add(new V3(16,52,-12)),m=new THREE.Group();m.add(new THREE.Mesh(metGeo,metMat));
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xff9a40,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));gl.scale.setScalar(4.5);m.add(gl);m.position.copy(from);scene.add(m);
 const ring=new THREE.Mesh(metRG,new THREE.MeshBasicMaterial({color:0xff4a1a,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(x,to.y+.08,z);ring.scale.setScalar(5.5);scene.add(ring);
 mets.push({m,ring,from,to,t:0,dur:1.4})}
function updWeather(dt){if(inVoid)return;
 if(WX.type){const d=WX.tg-WX.k;if(Math.abs(d)>1e-4){WX.k+=Math.sign(d)*Math.min(Math.abs(d),dt/3);applyWx()}else if(WX.tg===0){WX.type=null;WX.b=null;WX.k=0;wxLight.visible=false}}
 const tag=$('wxTag'),on=WX.type&&WX.tg===1;if(!!on!==tag.classList.contains('on')||(on&&tag.textContent!==WXT[WX.type].n)){tag.classList.toggle('on',!!on);if(on)tag.textContent=WXT[WX.type].n}
 if(WX.type==='meteor'&&WX.tg===1&&WX.k>.8&&state==='play'){if((WX.mt-=dt)<=0){spawnMeteor();WX.mt=rand(1.3,2.4)/Math.min(1.8,1+wave*.04)}}
 for(let i=mets.length-1;i>=0;i--){const q=mets[i];if(state!=='play')continue;q.t+=dt;const k=Math.min(1,q.t/q.dur);q.m.position.lerpVectors(q.from,q.to,k*k);q.ring.material.opacity=.25+.55*k;q.ring.scale.setScalar(5.5*(1+Math.sin(q.t*14)*.04));burst(q.m.position,0xff7a2a,1,1.5,.4);
  if(q.t>=q.dur){explode(q.to.clone(),110,5.5,{hurt:34*DF.dmg});scene.remove(q.m);scene.remove(q.ring);q.m.traverse(o=>{if(o.isSprite)o.material.dispose()});q.ring.material.dispose();mets.splice(i,1)}}}

