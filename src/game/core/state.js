/* ---------- state ---------- */
const P={pos:new V3(),vel:new V3(),rec:0,vy:0,yaw:0,pitch:0,hp:100,mhp:100,hk:1,onGround:true};
const EYE=1.6,PRICE=BALANCE.gacha.price,WEIGHTS=BALANCE.gacha.weights,SLIDE_T=.85,SZ=[3.5,6],SZA=[2.4,3.6];
let PRK={},invT=0,windUsed=false,perkQ=0;
let state='menu',score=0,kills=0,coins=0,coinTotal=0,wave=0,toSpawn=[],spawnT=0,waveBreak=0,reloading=0,fireCD=0,heat=0,kick=0,flashT0=0,bobT=0,hurtV=0,hitT=0,T=0,shake=0,swapT=0,spinV=0;
let inv=['pistol'],lv={pistol:1},ammoOf={pistol:12},resOf={pistol:36},cur='pistol',prevW=null,noAmmoT=-9;
const zombies=[],corpses=[],orbs=[],pickups=[],coinFx=[],rockets=[],keys={};
let breathN=0,landD=0,leanR=0,swX=0,swY=0,lastYaw=0,lastPitch=0,lastKillT=-9,lastHitS=0,lastClink=0;
let bhCharges=0,nearBH=0;const bhs=[],bhP=[];

let ultT=0,ultHit=false,skCD=[0,0,0,0,0,0,0,0,0,0],skKey=['','','','','','','','','',''],healT=0,rageT=0,lastBf='',healFx=0;const grens=[],rings=[];
let adsHeld=false,adsTog=false,sprintTog=false,sprintIdle=0,slideQ=false,slideT=0,slideCD=0,slideDx=0,slideDz=0,slideV0=0,slideDust=0,slideB=0,adsB=0,spB=0,eyeH=1.6,zlIdx=0,senK=1,scopeOn=0;
let skipMove=0,mouseDown=false,touchFire=false,jumpQ=false,locked=false,hadLock=false,nearChest=false,nearGen=-1,nearBrew=-1;
const joy={id:null,sx:0,sy:0,x:0,y:0},look={id:null,lx:0,ly:0};

function equip(id){if(!W[id]||!inv.includes(id))return;if(ultT>0&&G)return;if(G&&cur===id)return;if(cur!==id)prevW=cur;cur=id;reloading=0;swapT=.3;if(ammoOf[id]==null)ammoOf[id]=W[id].mag;if(resOf[id]==null)resOf[id]=Math.round(W[id].mx*.6);
 if(G)gunCam.remove(G.g);G=gunCache[id]||(gunCache[id]=buildGun(id));gunCam.add(G.g);sfx.swap()}
function cycle(n){const i=inv.indexOf(cur);equip(inv[(i+n+inv.length)%inv.length])}

