/* ---------- input: desktop ---------- */
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cvs;if(locked){hadLock=true;skipMove=2}else if(hadLock&&state==='play'){hadLock=false;pause()}else hadLock=false});
addEventListener('keydown',e=>{keys[e.code]=true;if(state==='gacha'){if(e.code==='Digit1')spin(1);else if(e.code==='Digit5')spin(5);else if(e.code==='Enter'&&!$('gOk').disabled&&!(document.activeElement&&/gSpin/.test(document.activeElement.id)))closeGacha();return}if(state!=='play')return;
 if(!e.repeat){const fi=FSK.findIndex(k=>k.key===e.code);if(fi>=0)fireUse(fi)}if(e.code===KB.slide&&!e.repeat)slideQ=true;if(!e.repeat){const si=SK.findIndex(k=>k.key===e.code);if(si>=0)useSkill(si)}if(e.code===KB.reload)reload();if(e.code===KB.use&&!e.repeat)interact();if(e.code===KB.prev&&prevW)equip(prevW);
 const n=/^Digit([1-8])$/.exec(e.code);if(n&&inv[n[1]-1])equip(inv[n[1]-1]);
 if(e.code===KB.jump){jumpQ=true;e.preventDefault()}if(e.code==='KeyN')skipWave();if(e.code==='Backspace'&&TUT.on){e.preventDefault();tutEnd(true)}if(e.code===KB.pause||(e.code==='Escape'&&!locked))pause()});
/* one interaction, the same order the prompt and the touch button show */
function interact(){if(nearBrew>=0)brewBuy(nearBrew);else if(nearGen>=0)portUse(nearGen);else if(nearHome)homeUse();else if(nearNpc)npcTalk();else if(nearFg)fgUse();else if(nearChest)openChest()}
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('wheel',e=>{if(state!=='play')return;if(adsB>.5&&W[cur].scope)zlIdx=clamp(zlIdx+(e.deltaY>0?-1:1),0,SZ.length-1);else if(inv.length>1)cycle(e.deltaY>0?1:-1)},{passive:true});
cvs.addEventListener('mousedown',e=>{if(state!=='play'||TOUCH)return;if(!locked)lockOn();if(e.button===0)mouseDown=true;if(e.button===2)adsHeld=true});
addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2)adsHeld=false});
addEventListener('mousemove',e=>{if(state!=='play'||TOUCH)return;if(skipMove>0){skipMove--;return}if(Math.abs(e.movementX)>300||Math.abs(e.movementY)>300)return;if(locked||mouseDown){P.yaw-=e.movementX*.0022*(ST.ms/100)*senK;P.pitch=clamp(P.pitch-e.movementY*.0022*(ST.ms/100)*senK*(ST.inv?-1:1),-1.45,1.45)}});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouseDown=adsHeld=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=gunCam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();gunCam.updateProjectionMatrix()});

