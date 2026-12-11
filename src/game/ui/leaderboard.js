/* ---------- leaderboard ---------- */
const LBK='duskArenaLB',LB_MAX=25;
let pName='';try{pName=SV.get('duskArenaName')||''}catch(e){}
const cleanName=v=>String(v==null?'':v).replace(/[<>&"'`\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,14);
pName=cleanName(pName);if(!pName){pName='Player'+(100+Math.floor(Math.random()*900));try{SV.set('duskArenaName',pName)}catch(e){}}
const lbLocal={get(){try{return JSON.parse(SV.get(LBK))||{}}catch(e){return{}}},set(o){try{SV.set(LBK,JSON.stringify(o))}catch(e){}}};
const lbRow=r=>({n:cleanName(r&&r.n)||'Player',s:Math.max(0,+(r&&r.s)||0),w:Math.max(0,+(r&&r.w)||0),k:Math.max(0,+(r&&r.k)||0),c:r&&CL[r.c]?r.c:'none',m:r&&MAPS[r.m]?r.m:'desert',t:+(r&&r.t)||0,me:!!(r&&r.me)});
/* Online source: only your own backend via window.DUSK_LB_API = {submit(diff,entry), top(diff,n)} (both may return promises).
   The shared Claude artifact database is switched off for now, so scores are kept on this device. */
const lbOnline={
 ready(){return this.p||(this.p=Promise.resolve(!!(window.DUSK_LB_API&&window.DUSK_LB_API.top)))},
 async submit(diff,e){if(!await this.ready()||!window.DUSK_LB_API.submit)return'off';await window.DUSK_LB_API.submit(diff,e);return'ok'},
 async top(diff,n){if(!await this.ready())return[];return(await window.DUSK_LB_API.top(diff,n)||[]).map(lbRow)}};
const lbBoard=(md,d)=>md==='survival'?d:md+'_'+d;
let lbMd='survival',lbDiff='medium',lbScope='',lbFrom='title',lbTok=0,lbLast=0;
function lbAdd(diff,e){const all=lbLocal.get(),a=(all[diff]||[]).map(lbRow);a.push(e);a.sort((x,y)=>y.s-x.s||x.t-y.t);const i=a.findIndex(r=>r.t===e.t&&r.s===e.s);all[diff]=a.slice(0,LB_MAX);lbLocal.set(all);return i<LB_MAX?i+1:0}
function lbSubmitRun(){if(TR.on||CUS||MD()==='elem'||score<=0)return null;const e={n:cleanName(pName)||'Player',s:score,w:wave,k:kills,c:pCls,m:selMap,t:Date.now()},bd=lbBoard(MODE,selDiff);lbLast=e.t;const rank=lbAdd(bd,e);
 const say=t=>{if(t&&state==='over')$('eSub').textContent+=' '+t};
 lbOnline.submit(bd,e).then(r=>say(r==='ok'?'Posted to the online leaderboard.':r==='low'?'Online board keeps your best run only.':r==='nowrite'?'This account cannot post online scores.':'')).catch(err=>say('Could not post to the online leaderboard'+(err&&err.code?' ('+err.code+')':'')+'.'));return rank}
const lbTabs=$('lbTabs');Object.keys(DIFF).forEach(id=>{const b=document.createElement('button');b.type='button';b.className='lbt';b.dataset.d=id;b.setAttribute('role','tab');b.style.setProperty('--c',DIFF[id].c);b.textContent=DIFF[id].n;lbTabs.appendChild(b)});
async function lbRender(){const my=++lbTok,list=$('lbList'),note=$('lbNote');
 document.querySelectorAll('#lbTabs .lbt').forEach(b=>b.setAttribute('aria-selected',b.dataset.d===lbDiff));document.querySelectorAll('#lbMode .lbt').forEach(b=>b.setAttribute('aria-selected',b.dataset.md===lbMd));const bd=lbBoard(lbMd,lbDiff);document.querySelectorAll('#lbScope .lbt').forEach(b=>b.setAttribute('aria-selected',b.dataset.s===lbScope));
 list.textContent='Loading…';note.textContent='';let rows=[],msg='';
 if(lbScope==='online'){if(!await lbOnline.ready())msg='The online leaderboard is not available here. Scores are saved on this device.';
  else try{rows=await lbOnline.top(bd,20);if(!rows.length)msg='No scores yet. Be the first!'}catch(e){msg='Could not reach the online leaderboard.'}}
 else{rows=(lbLocal.get()[bd]||[]).slice(0,20).map(r=>{r=lbRow(r);r.me=!!lbLast&&r.t===lbLast;return r});if(!rows.length)msg='No scores on this device yet. Finish a run to get on the board.'}
 if(my!==lbTok)return;list.textContent='';
 rows.forEach((r,i)=>{const d=document.createElement('div'),rk=document.createElement('span'),nm=document.createElement('span'),cl=document.createElement('i'),sc=document.createElement('b'),sm=document.createElement('small');d.className='lbr'+(r.me?' me':'');rk.className='rk';rk.textContent=i+1;nm.className='nm';nm.textContent=r.n;
  cl.textContent=CL[r.c].n;cl.style.color=CL[r.c].c;nm.appendChild(cl);sc.textContent=r.s.toLocaleString('en-US');sm.textContent=(lbMd==='horde'?'Stage ':'Wave ')+r.w+' · '+r.k+' kills';d.append(rk,nm,sm,sc);list.appendChild(d)});
 note.textContent=msg}
function lbOpen(from){lbFrom=from;$('lbScope').style.display=window.DUSK_LB_API&&window.DUSK_LB_API.top?'':'none';lbDiff=selDiff;lbMd=MODE;showStep('lb');const go=()=>lbRender();if(from==='end')lbScope='device';if(!lbScope){lbScope='device';lbOnline.ready().then(ok=>{if(ok&&$('menu').dataset.step==='lb'&&lbScope==='device'){lbScope='online';lbRender()}})}go()}
$('lbMode').addEventListener('click',e=>{const b=e.target.closest('.lbt');if(b){lbMd=b.dataset.md;lbRender()}});
$('lbTabs').addEventListener('click',e=>{const b=e.target.closest('.lbt');if(b){lbDiff=b.dataset.d;lbRender()}});
$('lbScope').addEventListener('click',e=>{const b=e.target.closest('.lbt');if(b){lbScope=b.dataset.s;lbRender()}});
$('lbBack').addEventListener('click',()=>showStep(lbFrom));$('lbBtn').addEventListener('click',()=>lbOpen('title'));$('bLb').addEventListener('click',()=>lbOpen('setup'));
{const pn=$('pName');pn.value=pName;pn.addEventListener('input',()=>{const v=cleanName(pn.value);if(v){pName=v;try{SV.set('duskArenaName',v)}catch(e){}}});pn.addEventListener('blur',()=>{pn.value=pName});pn.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')pn.blur()})}
function gameOver(){state='over';finishRun();try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}
 const nb=!TR.on&&MD()!=='elem'&&score>best;if(nb){best=score;try{SV.set(bKey(selDiff),best)}catch(e){}}
 const rk=lbSubmitRun();endMenu(TR.on?'Training over':nb?'New record!':'You fell',`${TR.on?'Training · ':''}${DF.n} · ${MD()==='elem'?'fought '+(bossZ?bossZ.name:'the boss'):'survived to wave '+wave}, took down ${kills} zombies, and collected ${inv.length} weapons.${rk?` Rank #${rk} on this device.`:''}`,[['Score',score],[MD()==='horde'?'Stage':'Wave',wave],['Zombies',kills],['Coins earned',coinTotal]].concat(TR.on?[]:[['Credits','+'+RUN.cr]],powStats()),TR.on?[['Change mode','alt',()=>goSetup('end')],['Play again','',play]]:[['Change mode','alt',()=>goSetup('end')],['Leaderboard','alt',()=>lbOpen('end')],['Play again','',play]])}
let selMap='desert';try{selMap=SV.get('arenaSenjaMap')||'desert'}catch(e){}
function setMap(id){if(id)selMap=MAPS[id]&&id!=='colosseum'?id:'desert';document.querySelectorAll('.mapc').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===selMap));try{SV.set('arenaSenjaMap',selMap)}catch(e){}
 const em=MODE==='elem'&&!TR.on?'colosseum':selMap;if(mapId!==em||!world){if(state==='over')clearWorld();buildMap(em)}}
document.querySelectorAll('.mapc').forEach(b=>b.addEventListener('click',()=>{if(state==='menu'||state==='over')setMap(b.dataset.m)}));
setMap(selMap);setDiff(selDiff);
document.querySelectorAll('.mc').forEach(b=>b.addEventListener('click',()=>{if(state==='menu'||state==='over')setMode(b.dataset.mode)}));
{const sl=$('trCls');sl.innerHTML='<option value="random">Random (normal odds)</option>'+CLK.map(k=>'<option value="'+k+'">'+CL[k].n+'</option>').join('');sl.value=TR.cls;sl.addEventListener('change',()=>{TR.cls=sl.value;saveTR()})}
$('wRange').addEventListener('input',e=>setRound(+e.target.value));$('wMinus').addEventListener('click',()=>setRound(TR.wave-1));$('wPlus').addEventListener('click',()=>setRound(TR.wave+1));
[['tAmmo','ammo'],['tGod','god'],['tCd','nocd']].forEach(([id,k])=>{const c=$(id);c.checked=!!TR[k];c.addEventListener('change',()=>{TR[k]=c.checked;saveTR();updTag()})});
setRound(TR.wave);setMode(TR.on?'training':MODE);
$('mBtn').addEventListener('click',()=>goSetup('title'));$('bBack').addEventListener('click',()=>showStep(setupFrom));$('bPlay').addEventListener('click',play);$('mBtn').disabled=false;$('mBtn').textContent='Start';
addEventListener('keydown',e=>{if(document.body.classList.contains('playing')||state==='gacha')return;const st=$('menu').dataset.step,ab=document.activeElement&&/^(BUTTON|INPUT)$/.test(document.activeElement.tagName);
 if(e.code==='Enter'&&!ab){if(st==='title'&&!$('mBtn').disabled)goSetup('title');else if(st==='setup')play();else if(st==='end'){const bs=$('eActs').querySelectorAll('button');bs[bs.length-1]&&bs[bs.length-1].click()}}
 else if(st==='lb'&&e.code==='Escape')showStep(lbFrom);else if(st==='setup'&&!(document.activeElement&&document.activeElement.tagName==='INPUT')){const m=/^Digit([1-4])$/.exec(e.code);if(m)setDiff(Object.keys(DIFF)[m[1]-1]);else if(e.code==='Escape')showStep(setupFrom)}});

