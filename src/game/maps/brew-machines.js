/* ---------- brew machines ---------- */
const BREW=[
 {id:'speed',n:'Swift Rum',tag:'SPEED +30%',c:'#3ff0c0',d:'Movement speed +30%',price:()=>BALANCE.brew.speed.price},
 {id:'iron',n:'Iron Stout',tag:'ARMOR +30%',c:'#6aa6ff',d:'Damage taken −30% · +250 max health',price:()=>BALANCE.brew.iron.price},
 {id:'fury',n:'Fury Whiskey',tag:'DAMAGE +30%',c:'#ff6a2b',d:'Weapon damage +30% · fire rate +30%',price:()=>BALANCE.brew.fury.price},
 {id:'rev',n:'Phoenix Brandy',tag:'SECOND LIFE',c:'#c06bff',d:'Revives you when you fall · 3 per run, price rises each time',price:()=>BALANCE.brew.rev.price+BALANCE.brew.rev.step*BRW.rb}],
 BM=[];
function brewTex(b,k){const cv=document.createElement('canvas');cv.width=256;cv.height=400;const g=cv.getContext('2d');
 g.fillStyle='#15101d';g.fillRect(0,0,256,400);g.strokeStyle=b.c;g.lineWidth=8;g.strokeRect(5,5,246,390);
 g.fillStyle=b.c;g.fillRect(18,18,220,58);g.fillStyle='#15101d';g.font='bold 28px "Russo One",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.n.toUpperCase(),128,48,206);
 g.fillStyle='#08060d';g.fillRect(22,92,212,196);
 for(let r=0;r<3;r++){const y=92+r*65;g.fillStyle='rgba(255,255,255,.12)';g.fillRect(22,y+60,212,4);
  for(let i=0;i<4;i++){const x=40+i*48,w=[16,24,20,18][k],h=[44,32,36,40][k];g.fillStyle=b.c;g.globalAlpha=.88;g.fillRect(x,y+58-h,w,h);g.fillRect(x+w*.32,y+58-h-12,w*.36,13);
   g.globalAlpha=1;g.fillStyle='#fff';g.globalAlpha=.4;g.fillRect(x+3,y+62-h,3,h-8);g.globalAlpha=1;g.fillStyle='#15101d';g.fillRect(x+2,y+58-h*.55,w-4,h*.28)}}
 g.fillStyle='#2a2236';g.fillRect(22,300,212,44);g.fillStyle=b.c;g.font='bold 20px "Chakra Petch",Arial,sans-serif';g.fillText(b.tag,128,322,200);
 g.fillStyle='#000';g.fillRect(104,356,48,10);g.fillStyle=b.c;g.fillRect(104,368,48,3);g.font='bold 12px Arial';g.fillText('INSERT COINS',128,386);
 const t=new THREE.CanvasTexture(cv);if(renderer.capabilities.getMaxAnisotropy)t.anisotropy=4;return t}
