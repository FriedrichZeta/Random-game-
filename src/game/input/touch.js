/* ---------- input: touch ---------- */
const tl=$('touch'),jb=$('joy'),kn=$('knob'),flashBtn=el=>{el.classList.add('on');setTimeout(()=>el.classList.remove('on'),150)};
$('csk').addEventListener('mousedown',e=>{const b=e.target.closest('[data-fe]');if(b){e.preventDefault();fireUse(+b.dataset.fe)}});
tl.addEventListener('touchstart',e=>{e.preventDefault();initAudio();for(const t of e.changedTouches){const el=t.target.closest&&t.target.closest('.tb');
  if(el&&el.id==='bFire'){touchFire=t.identifier+1;el.classList.add('on');if(look.id===null){look.id=t.identifier;look.lx=t.clientX;look.ly=t.clientY}}
  else if(el&&el.id==='bJump'){jumpQ=true;flashBtn(el)}
  else if(el&&el.dataset.i!=null){useSkill(+el.dataset.i);flashBtn(el)}
  else if(el&&el.dataset.fe!=null){fireUse(+el.dataset.fe);flashBtn(el)}
  else if(el&&el.id==='bSprint'){sprintTog=!sprintTog;sprintIdle=0}
  else if(el&&el.id==='bSlide'){slideQ=true;flashBtn(el)}
  else if(el&&el.id==='bScope'){adsTog=!adsTog}
  else if(el&&el.id==='bReload'){reload();flashBtn(el)}
  else if(el&&el.id==='bSwap'){cycle(1);flashBtn(el)}
  else if(el&&el.id==='bChest'){interact();flashBtn(el)}
  else if(el&&el.id==='bPause')pause();
  else if(el&&el.id==='bUp')openUpg();
  else if(t.clientX<innerWidth*.45&&joy.id===null){joy.id=t.identifier;joy.sx=t.clientX;joy.sy=t.clientY;jb.style.display='block';jb.style.left=t.clientX+'px';jb.style.top=t.clientY+'px';kn.style.transform='';$('joyHint').style.display='none'}
  else if(look.id===null){look.id=t.identifier;look.lx=t.clientX;look.ly=t.clientY}}},{passive:false});
tl.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){
  if(t.identifier===joy.id){let dx=t.clientX-joy.sx,dy=t.clientY-joy.sy;const d=Math.hypot(dx,dy);if(d>50){dx*=50/d;dy*=50/d}joy.x=dx/50;joy.y=dy/50;kn.style.transform=`translate(${dx}px,${dy}px)`}
  if(t.identifier===look.id){const tk=.0055*(ST.ts/100)*senK*AA.k;P.yaw-=(t.clientX-look.lx)*tk;P.pitch=clamp(P.pitch-(t.clientY-look.ly)*tk*(ST.inv?-1:1),-1.45,1.45);look.lx=t.clientX;look.ly=t.clientY}}},{passive:false});
const tend=e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;jb.style.display='none'}if(t.identifier===look.id)look.id=null;if(touchFire&&t.identifier===touchFire-1){touchFire=false;$('bFire').classList.remove('on')}}};
tl.addEventListener('touchend',tend);tl.addEventListener('touchcancel',tend);
