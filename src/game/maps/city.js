/* ---------- Ruined City HD: textures, merged decor, street details ---------- */
const cityDec=[];let cityDecT=0,CM=null,BAT=null,FURN=[];
const ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4);
function cvT(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rx)t.repeat.set(rx,ry||rx);t.anisotropy=ANI;return t}
function cvE(c){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANI;return t}
function blankC(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const e=c.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,w,h);return[c,e]}
function shd(hex,v){const n=parseInt(hex.slice(1),16);return`rgb(${clamp((n>>16)+v,0,255)|0},${clamp((n>>8&255)+v,0,255)|0},${clamp((n&255)+v,0,255)|0})`}
function nzF(g,w,h,n,a,sz=2){for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${a*Math.random()})`:`rgba(255,245,230,${a*Math.random()})`;const s=Math.random()*sz+.6;g.fillRect(Math.random()*w,Math.random()*h,s,s)}}
function blot(g,x,y,r,col){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
function streak(g,x,y,w,h,a,col='30,24,20'){const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(x,y,w,h)}
function crk(g,x,y,n,len,a,lw=1.2){g.strokeStyle=`rgba(14,12,10,${a})`;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);for(let k=0;k<n;k++){x+=rand(-len,len);y+=rand(-len,len);g.lineTo(x,y)}g.stroke()}
/* photo set for each facade style, in FSTY order */
const FSET=['brick','plaster','panel','stone','brickDark','plasterGrey'];
/* desktop only: the material's photo texture set, the canvas colour the photo replaces, and the mask of painted details to keep */
function photoTag(m,set,base,mask){if(m&&!TOUCH)m.userData.photo={set,base,mask:mask||null}}
const FSTY=[{n:'brick',base:'#8b4a3a',mort:'#b3a394',fr:'#e8e2d6',tr:'#c9bba8'},{n:'stucco',base:'#bba684',fr:'#3b3530',tr:'#ddd0b4'},{n:'panel',base:'#8e9296',fr:'#2a2d31',tr:'#b0b4b6'},
 {n:'stone',base:'#a39a8c',fr:'#ece6dc',tr:'#c8bfb0'},{n:'brick',base:'#5e4438',mort:'#8d8378',fr:'#d9d2c2',tr:'#a8957f'},{n:'stucco',base:'#8f9a88',fr:'#efe9dc',tr:'#c2cab8'}];
/* mk: the photo mask (desktop only): white where the wall is bare, black over ledges, windows, frames and sills */
function facadeHD(st){const S=512,[ec,e]=blankC(S,S),mk=TOUCH?null:photoMaskC(S),hole=(x,y,w,h)=>{if(mk){mk.fillStyle='#000';mk.fillRect(x,y,w,h)}};
 const map=cvT(S,S,g=>{
  if(st.n==='brick'){g.fillStyle=st.mort;g.fillRect(0,0,S,S);const bh=11,bw=28;for(let y=0,r=0;y<S;y+=bh,r++)for(let x=(r%2?-bw/2:0);x<S;x+=bw){g.fillStyle=shd(st.base,rand(-22,16));g.fillRect(x+1.5,y+1.5,bw-3,bh-3)}}
  else if(st.n==='stone'){g.fillStyle=shd(st.base,-34);g.fillRect(0,0,S,S);for(let y=0,r=0;y<S;y+=32,r++)for(let x=(r%2?-32:0);x<S;x+=64){g.fillStyle=shd(st.base,rand(-12,12));g.fillRect(x+1.5,y+1.5,61,29)}}
  else if(st.n==='panel'){g.fillStyle=st.base;g.fillRect(0,0,S,S);for(let y=0;y<S;y+=128)for(let x=0;x<S;x+=128){g.fillStyle=shd(st.base,rand(-10,10));g.fillRect(x+2,y+2,124,124)}g.fillStyle='rgba(0,0,0,.4)';for(let i=0;i<=S;i+=128){g.fillRect(i-1,0,3,S);g.fillRect(0,i-1,S,3)}}
  else{g.fillStyle=st.base;g.fillRect(0,0,S,S);for(let i=0;i<46;i++)blot(g,rand(0,S),rand(0,S),rand(20,70),Math.random()<.5?'rgba(0,0,0,.07)':'rgba(255,240,220,.06)')}
  nzF(g,S,S,9000,.13);
  for(let f=0;f<2;f++){const y0=f*256;
   hole(0,y0,S,25);g.fillStyle=st.tr;g.fillRect(0,y0,S,13);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(0,y0,S,2);streak(g,0,y0+13,S,12,.5,'0,0,0');
   for(let c=0;c<4;c++){const x=c*128+32,wy=y0+64,ww=64,wh=128,r=Math.random();hole(x-11,wy-17,ww+22,wh+42);
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-7,wy-17,ww+14,4);g.fillStyle=st.tr;g.fillRect(x-8,wy-15,ww+16,12);
    g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x-6,wy-6,ww+12,wh+10);g.fillStyle=st.fr;g.fillRect(x-4,wy-4,ww+8,wh+8);
    let mull=true;
    if(r<.17){const gr=g.createLinearGradient(0,wy,0,wy+wh);gr.addColorStop(0,'#ffd88a');gr.addColorStop(1,'#b8602a');g.fillStyle=gr;g.fillRect(x,wy,ww,wh);
     const cc=pick(['#7a2a2a','#4a5a3a','#3a3a5a','#8a6a3a']),c1=rand(8,20),c2=rand(8,20);g.fillStyle=cc;g.fillRect(x,wy,c1,wh);g.fillRect(x+ww-c2,wy,c2,wh);
     const eg=e.createLinearGradient(0,wy,0,wy+wh);eg.addColorStop(0,'#ffc070');eg.addColorStop(1,'#a8501a');e.fillStyle=eg;e.fillRect(x+c1,wy,ww-c1-c2,wh);e.fillStyle='#000';e.fillRect(x+ww/2-2,wy,4,wh);e.fillRect(x,wy+wh*.38,ww,4)}
    else if(r<.55){const gr=g.createLinearGradient(0,wy,0,wy+wh);gr.addColorStop(0,'#c98c6a');gr.addColorStop(.35,'#4b4450');gr.addColorStop(1,'#101217');g.fillStyle=gr;g.fillRect(x,wy,ww,wh);g.fillStyle='rgba(255,232,205,.14)';g.beginPath();g.moveTo(x+8,wy);g.lineTo(x+30,wy);g.lineTo(x+ww,wy+56);g.lineTo(x+ww,wy+86);g.closePath();g.fill()}
    else if(r<.72){mull=false;g.fillStyle='#0a0a0d';g.fillRect(x,wy,ww,wh);g.fillStyle='rgba(150,165,185,.55)';for(let k=0;k<5;k++){const L=k%2,ey=wy+rand(8,wh-8),ex=L?x+ww:x;g.beginPath();g.moveTo(ex,ey-rand(10,30));g.lineTo(ex+(L?-1:1)*rand(8,28),ey);g.lineTo(ex,ey+rand(10,30));g.fill()}
     const gs=g.createLinearGradient(0,wy-100,0,wy);gs.addColorStop(0,'rgba(10,8,8,0)');gs.addColorStop(1,'rgba(10,8,8,.8)');g.fillStyle=gs;g.fillRect(x-8,wy-100,ww+16,100)}
    else if(r<.86){mull=false;g.fillStyle='#141210';g.fillRect(x,wy,ww,wh);for(let k=0;k<5;k++){g.save();g.translate(x+ww/2,wy+12+k*25);g.rotate(rand(-.2,.2));g.fillStyle=shd('#8a6a46',rand(-25,15));g.fillRect(-ww/2-5,-8,ww+10,16);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-ww/2-5,5,ww+10,3);g.fillStyle='#2a2a2a';g.fillRect(-ww/2,-2,3,3);g.fillRect(ww/2-3,-2,3,3);g.restore()}}
    else{g.fillStyle='#d4ccbc';g.fillRect(x,wy,ww,wh);g.fillStyle='rgba(60,50,40,.55)';for(let k=0;k<wh;k+=7)g.fillRect(x,wy+k,ww,2);if(Math.random()<.45){e.fillStyle='rgba(255,180,110,.5)';e.fillRect(x,wy,ww,wh);e.fillStyle='#000';for(let k=0;k<wh;k+=7)e.fillRect(x,wy+k,ww,2)}}
    if(mull){g.fillStyle=st.fr;g.fillRect(x+ww/2-2,wy,4,wh);g.fillRect(x,wy+wh*.38,ww,4)}
    g.fillStyle=st.tr;g.fillRect(x-11,wy+wh+3,ww+22,9);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x-11,wy+wh+3,ww+22,2);streak(g,x-11,wy+wh+12,ww+22,13,.45,'0,0,0');
    if(Math.random()<.55)streak(g,x+rand(0,ww),wy+wh+12,rand(3,9),rand(30,100),.38,'70,45,30')}}
  for(let i=0;i<26;i++)streak(g,rand(0,S),rand(0,S),rand(3,14),rand(60,220),rand(.08,.22));
  for(let i=0;i<14;i++)blot(g,rand(0,S),rand(0,S),rand(15,60),'rgba(20,16,12,.12)');
  for(let i=0;i<4;i++)crk(g,rand(0,S),rand(0,S),10,14,.5)});
 return{map,em:cvE(ec),mask:mk?cvE(mk.canvas):null}}
/* a white canvas for a photo mask */
function photoMaskC(S){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,S,S);return g}
const SHOPS=[['TOKO JAYA','#b8352a','#ffe9a8'],['APOTEK','#1f7a5a','#e8fff4'],['KOPI SENJA','#3a2418','#ffb35a'],['WARUNG 24','#d8a21c','#2a1a0a'],['BENGKEL','#2a3f6a','#ffffff'],
 ['LAUNDRY','#2b8ac0','#ffffff'],['ROTI MANIS','#8a3a5a','#ffd6e6'],['PONSEL','#1c1c22','#4af0ff'],['BAR NEON','#140c1c','#ff4ac8'],['HOTEL KOTA','#4a1a1a','#ffcf5a']];
function shopHD(i){const[nm,bg,fg]=SHOPS[i],W=512,H=256,[ec,e]=blankC(W,H),neon=Math.random()<.65;
 const map=cvT(W,H,g=>{g.fillStyle='#3e3a37';g.fillRect(0,0,W,H);nzF(g,W,H,3500,.16);
  g.fillStyle='rgba(0,0,0,.45)';g.fillRect(10,16,W-20,60);g.fillStyle=bg;g.fillRect(12,14,W-24,56);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(12,14,W-24,4);
  g.font='bold 40px Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.fillText(nm,W/2,43);
  if(neon){e.font=g.font;e.textAlign='center';e.textBaseline='middle';e.shadowColor=fg;e.shadowBlur=10;e.fillStyle=fg;e.fillText(nm,W/2,43);e.shadowBlur=0}
  if(Math.random()<.5){const dx=rand(40,W-80);g.fillStyle='rgba(20,16,14,.85)';g.beginPath();g.moveTo(dx,14);g.lineTo(dx+rand(30,60),14);g.lineTo(dx+rand(10,30),rand(40,70));g.fill();e.fillStyle='#000';e.beginPath();e.moveTo(dx,14);e.lineTo(dx+60,14);e.lineTo(dx+30,70);e.fill()}
  streak(g,12,70,W-24,10,.5,'0,0,0');
  g.fillStyle='#58524c';for(const x of[0,W/2-10,W-22])g.fillRect(x,76,22,H-76);g.fillStyle='rgba(0,0,0,.3)';for(const x of[20,W/2+10,W-4])g.fillRect(x,76,2,H-76);
  for(let k=0;k<2;k++){const x=k?W/2+12:22,bw=W/2-34,y=82,bh=H-96,t=Math.random();
   if(t<.4){const open=Math.random()<.4?rand(.25,.6):0,sh=bh*(1-open);g.fillStyle='#08080a';g.fillRect(x,y,bw,bh);g.fillStyle='#8b8f92';g.fillRect(x,y,bw,sh);
    for(let yy=y;yy<y+sh;yy+=6){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,yy,bw,2);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(x,yy+2,bw,1)}
    g.fillStyle='#4d5154';g.fillRect(x,y+sh-6,bw,6);for(let r=0;r<5;r++)blot(g,x+rand(0,bw),y+rand(0,sh),rand(10,30),'rgba(110,60,30,.35)');
    const tags=['#e8463a','#3ab8e8','#f0d23a','#ffffff','#7ae85a'];g.lineWidth=4;for(let r=0;r<3;r++){g.strokeStyle=pick(tags);g.beginPath();let tx=x+rand(10,bw-40),ty=y+rand(20,sh-10);g.moveTo(tx,ty);for(let q=0;q<6;q++){tx+=rand(4,14);ty+=rand(-14,14);g.lineTo(tx,ty)}g.stroke()}}
   else if(t<.75){const gr=g.createLinearGradient(0,y,0,y+bh);gr.addColorStop(0,'#b5876a');gr.addColorStop(.4,'#3c3640');gr.addColorStop(1,'#121318');g.fillStyle=gr;g.fillRect(x,y,bw,bh);
    const lit=Math.random()<.35;if(lit){const eg=e.createLinearGradient(0,y,0,y+bh);eg.addColorStop(0,'rgba(255,190,120,.55)');eg.addColorStop(1,'rgba(120,60,20,.3)');e.fillStyle=eg;e.fillRect(x,y,bw,bh)}
    for(let r=0;r<3;r++){g.fillStyle=pick(['#e8d8b0','#f0c040','#d84a3a','#ffffff']);const px=x+rand(8,bw-50),py=y+rand(10,bh-70);g.fillRect(px,py,rand(30,46),rand(40,60));g.fillStyle='rgba(0,0,0,.5)';g.fillRect(px+5,py+8,26,3);g.fillRect(px+5,py+16,20,3)}
    if(Math.random()<.5){g.strokeStyle='rgba(220,230,240,.7)';g.lineWidth=1.5;const cx=x+rand(30,bw-30),cy=y+rand(30,bh-30);for(let q=0;q<9;q++){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(q*.7)*rand(20,70),cy+Math.sin(q*.7)*rand(20,70));g.stroke()}}
    g.fillStyle='#2b2826';g.fillRect(x,y,bw,4);g.fillRect(x,y+bh-8,bw,8);g.fillRect(x+bw/2-2,y,4,bh)}
   else{g.fillStyle='#2b2826';g.fillRect(x,y,bw,bh);const dx=x+bw*.3,dw=bw*.4;const gr=g.createLinearGradient(0,y,0,y+bh);gr.addColorStop(0,'#6a5a58');gr.addColorStop(1,'#0e0f12');g.fillStyle=gr;g.fillRect(dx+6,y+6,dw-12,bh-6);
    g.fillStyle='#c8c0b0';g.fillRect(dx+dw-22,y+bh*.5,10,4);g.fillStyle='#d0c8b8';g.fillRect(x+8,y+10,bw*.3-14,bh*.45);g.fillStyle='#14161a';g.fillRect(x+11,y+13,bw*.3-20,bh*.45-6);
    g.fillStyle='#b8352a';g.font='bold 14px Arial';g.fillText('TUTUP',dx+dw/2,y+30)}}
  const gr=g.createLinearGradient(0,H-50,0,H);gr.addColorStop(0,'rgba(20,16,14,0)');gr.addColorStop(1,'rgba(20,16,14,.7)');g.fillStyle=gr;g.fillRect(0,H-50,W,50);g.fillStyle='#24211f';g.fillRect(0,H-10,W,10);
  for(let r=0;r<10;r++)streak(g,rand(0,W),rand(70,H),rand(2,6),rand(20,80),.18)});
 return{map,em:cvE(ec),neon}}
function signHD(txt,bg,fg){const[ec,e]=blankC(64,256);const map=cvT(64,256,g=>{g.fillStyle=bg;g.fillRect(0,0,64,256);g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=3;g.strokeRect(4,4,56,248);g.font='bold 34px Impact,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';
 const n=txt.length,stp=232/n;for(let i=0;i<n;i++){g.fillStyle=fg;g.fillText(txt[i],32,14+stp*(i+.5));e.font=g.font;e.textAlign='center';e.textBaseline='middle';e.shadowColor=fg;e.shadowBlur=8;e.fillStyle=fg;if(Math.random()>.12)e.fillText(txt[i],32,14+stp*(i+.5))}nzF(g,64,256,500,.2)});return{map,em:cvE(ec)}}
function adHD(){const W=512,H=256,[ec,e]=blankC(W,H),ev=Math.random()<.5;const map=cvT(W,H,g=>{
 if(ev){g.fillStyle='#f0c419';g.fillRect(0,0,W,H);g.fillStyle='#141210';for(let x=-40;x<W;x+=48){g.beginPath();g.moveTo(x,0);g.lineTo(x+24,0);g.lineTo(x+4,22);g.lineTo(x-20,22);g.fill();g.beginPath();g.moveTo(x,H-22);g.lineTo(x+24,H-22);g.lineTo(x+4,H);g.lineTo(x-20,H);g.fill()}
  g.textAlign='center';g.textBaseline='middle';g.font='bold 74px Impact,"Arial Black",sans-serif';g.fillText('EVAKUASI!',W/2,96);g.font='bold 30px Arial,sans-serif';g.fillText('ZONA KARANTINA  →  UTARA',W/2,170)}
 else{const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#c0161c');gr.addColorStop(1,'#5a060a');g.fillStyle=gr;g.fillRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<12;i++){g.beginPath();g.arc(W*.78,H*.5,30+i*26,0,7);g.lineWidth=8;g.strokeStyle='rgba(255,255,255,.06)';g.stroke()}
  g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.font='italic bold 76px Impact,"Arial Black",sans-serif';g.fillText('DUSK COLA',28,100);g.font='bold 28px Arial,sans-serif';g.fillText('Segar sampai akhir.',34,170);
  g.fillStyle='#2a0608';g.beginPath();g.moveTo(W*.76,40);g.lineTo(W*.8,40);g.lineTo(W*.81,90);g.quadraticCurveTo(W*.86,110,W*.85,150);g.lineTo(W*.85,225);g.lineTo(W*.71,225);g.lineTo(W*.71,150);g.quadraticCurveTo(W*.70,110,W*.75,90);g.fill();g.fillStyle='#fff';g.fillRect(W*.715,140,W*.13,34)}
 e.fillStyle='rgba(255,230,200,.35)';e.fillRect(0,0,W,H);
 for(let i=0;i<5;i++){const x=rand(0,W),y=rand(0,H),w=rand(30,90),h=rand(20,60);g.fillStyle='rgba(30,26,22,.9)';g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+rand(-10,10));g.lineTo(x+w*.6,y+h);g.lineTo(x-10,y+h*.7);g.fill();e.fillStyle='#000';e.fillRect(x-10,y-10,w+20,h+20)}
 for(let i=0;i<20;i++)streak(g,rand(0,W),rand(0,H*.6),rand(2,6),rand(40,120),.25)});return{map,em:cvE(ec)}}
function cityInit(){if(CM)return CM;const P=(o)=>TOUCH?new THREE.MeshLambertMaterial(o):new THREE.MeshPhongMaterial(Object.assign({shininess:8,specular:0x151515},o));
 const asphalt=cvT(512,512,(g,S)=>{g.fillStyle='#34353a';g.fillRect(0,0,S,S);nzF(g,S,S,26000,.32,2.2);
  for(let i=0;i<6;i++){g.fillStyle=`rgba(${rand(40,70)|0},${rand(40,70)|0},${rand(45,75)|0},.5)`;const x=rand(30,S-130),y=rand(30,S-130),w=rand(40,110),h=rand(40,110);g.fillRect(x,y,w,h);g.strokeStyle='rgba(10,10,12,.5)';g.lineWidth=2;g.strokeRect(x,y,w,h)}
  for(let i=0;i<5;i++){g.strokeStyle='rgba(12,12,14,.75)';g.lineWidth=rand(2,4);g.beginPath();let x=rand(30,S-30),y=rand(30,S-30);g.moveTo(x,y);for(let k=0;k<12;k++){x=clamp(x+rand(-22,22),4,S-4);y=clamp(y+rand(-22,22),4,S-4);g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<7;i++)crk(g,rand(20,S-20),rand(20,S-20),9,12,.7);for(let i=0;i<4;i++)blot(g,rand(60,S-60),rand(60,S-60),rand(25,55),'rgba(8,8,10,.45)');
  for(let i=0;i<8;i++)blot(g,rand(60,S-60),rand(60,S-60),rand(30,70),'rgba(150,140,125,.07)')},100);
 const walk=cvT(512,512,(g,S)=>{g.fillStyle='#7e7a74';g.fillRect(0,0,S,S);for(let y=0;y<S;y+=64)for(let x=0;x<S;x+=64){g.fillStyle=shd('#8f8a83',rand(-14,10));g.fillRect(x+2,y+2,60,60);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(x+2,y+2,60,2);g.fillRect(x+2,y+2,2,60);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+2,y+60,60,2);g.fillRect(x+60,y+2,2,60)}
  nzF(g,S,S,12000,.16);for(let i=0;i<6;i++)crk(g,rand(0,S),rand(0,S),6,12,.55);for(let i=0;i<7;i++)blot(g,rand(40,S-40),rand(40,S-40),rand(14,40),'rgba(30,24,20,.25)');
  for(let i=0;i<3;i++){const x=(rand(0,8)|0)*64,y=(rand(0,8)|0)*64;g.fillStyle='#4a4640';g.fillRect(x+2,y+2,60,60);nzF(g,64,64,0,0)}});
 const conc=cvT(256,256,(g,S)=>{g.fillStyle='#a19c94';g.fillRect(0,0,S,S);nzF(g,S,S,6000,.2);for(let i=0;i<3;i++)crk(g,rand(0,S),rand(0,S),6,10,.45);for(let i=0;i<5;i++)blot(g,rand(0,S),rand(0,S),rand(10,40),'rgba(40,32,26,.18)')});
 const roof=cvT(256,256,(g,S)=>{g.fillStyle='#46433f';g.fillRect(0,0,S,S);nzF(g,S,S,9000,.32,2);g.strokeStyle='rgba(15,14,13,.55)';g.lineWidth=2;for(let i=0;i<S;i+=64){g.beginPath();g.moveTo(0,i+rand(-2,2));g.lineTo(S,i+rand(-2,2));g.stroke()}for(let i=0;i<6;i++)blot(g,rand(30,S-30),rand(30,S-30),rand(15,40),'rgba(10,10,12,.35)')});
 const grille=cvT(128,128,(g,S)=>{g.fillStyle='#b9bcbc';g.fillRect(0,0,S,S);g.fillStyle='#3a3d40';for(let y=12;y<S-12;y+=8)g.fillRect(12,y,S-24,4);g.strokeStyle='#8a8d8e';g.lineWidth=4;g.strokeRect(4,4,S-8,S-8);for(let i=0;i<5;i++)blot(g,rand(0,S),rand(0,S),rand(8,24),'rgba(120,70,30,.45)');nzF(g,S,S,800,.2)});
 const wood=cvT(128,128,(g,S)=>{for(let x=0;x<S;x+=16){g.fillStyle=shd('#6b4a32',rand(-18,12));g.fillRect(x,0,15,S)}g.fillStyle='#2a2522';g.fillRect(0,20,S,6);g.fillRect(0,96,S,6);nzF(g,S,S,1500,.25)});
 const awnR=cvT(256,64,(g,W,H)=>{for(let x=0;x<W;x+=32){g.fillStyle=(x/32)%2?'#e8e0d0':'#a82a24';g.fillRect(x,0,32,H)}nzF(g,W,H,1500,.25);for(let i=0;i<8;i++)blot(g,rand(0,W),rand(0,H),rand(6,20),'rgba(30,24,18,.35)')});
 const awnG=cvT(256,64,(g,W,H)=>{for(let x=0;x<W;x+=32){g.fillStyle=(x/32)%2?'#e0e4d8':'#2a6a4a';g.fillRect(x,0,32,H)}nzF(g,W,H,1500,.25);for(let i=0;i<8;i++)blot(g,rand(0,W),rand(0,H),rand(6,20),'rgba(30,24,18,.35)')});
 const carD=cvT(256,256,(g,S)=>{g.fillStyle='#ffffff';g.fillRect(0,0,S,S);nzF(g,S,S,3000,.12);for(let i=0;i<14;i++)blot(g,rand(0,S),rand(0,S),rand(6,30),`rgba(${rand(110,150)|0},60,25,${rand(.35,.6)})`);for(let i=0;i<10;i++)blot(g,rand(0,S),rand(0,S),rand(10,40),'rgba(40,32,26,.35)');for(let i=0;i<20;i++){g.strokeStyle='rgba(230,230,230,.35)';g.lineWidth=1;g.beginPath();const x=rand(0,S),y=rand(0,S);g.moveTo(x,y);g.lineTo(x+rand(-30,30),y+rand(-6,6));g.stroke()}});
 const alpha=(draw)=>cvT(128,128,(g,S)=>{g.clearRect(0,0,S,S);draw(g,S)});
 const manT=alpha((g,S)=>{g.fillStyle='#202124';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.strokeStyle='#45474b';g.lineWidth=6;g.beginPath();g.arc(64,64,54,0,7);g.stroke();g.strokeStyle='#2e3033';g.lineWidth=4;for(let i=-40;i<=40;i+=12){g.beginPath();g.moveTo(64+i,22);g.lineTo(64+i,106);g.stroke()}nzF(g,S,S,600,.4)});
 const stainT=alpha((g,S)=>{for(let i=0;i<6;i++)blot(g,64+rand(-22,22),64+rand(-22,22),rand(18,40),'rgba(6,6,8,.55)')});
 const crackT=alpha((g,S)=>{for(let i=0;i<4;i++)crk(g,64+rand(-10,10),64+rand(-10,10),10,13,.9,2)});
 const paperT=alpha((g,S)=>{g.fillStyle='#e8e2d2';g.fillRect(10,4,108,120);g.fillStyle='rgba(40,40,40,.6)';for(let y=18;y<110;y+=10)g.fillRect(18,y,rand(50,90),3);g.fillStyle='rgba(120,90,50,.3)';g.fillRect(10,80,108,44)});
 const puddleT=alpha((g,S)=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<=24;i++){const a=i/24*6.283,r=rand(38,58);g.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r*.7)}g.fill()});
 const skyF=cvT(512,512,(g,S)=>{g.fillStyle='#211d23';g.fillRect(0,0,S,S);for(let y=6;y<S;y+=23)for(let x=5;x<S;x+=19){g.fillStyle=`rgba(0,0,0,${rand(.06,.18)})`;g.fillRect(x,y,10,13)}nzF(g,S,S,3000,.1)});
 const skyW=cvT(512,512,(g,S)=>{g.fillStyle='#000';g.fillRect(0,0,S,S);for(let y=6;y<S;y+=23)for(let x=5;x<S;x+=19)if(Math.random()<.07){g.fillStyle=Math.random()<.85?`rgba(255,${rand(140,200)|0},80,${rand(.45,.9)})`:'rgba(150,200,255,.7)';g.fillRect(x,y,10,13)}});
 const cwM=TOUCH?null:photoMaskC(512);
 const cwall=cvT(512,512,(g,S)=>{g.fillStyle='#8c8780';g.fillRect(0,0,S,S);for(let x=0;x<S;x+=128){g.fillStyle=shd('#8f8a83',rand(-12,8));g.fillRect(x+3,0,122,S);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x,0,3,S);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x+3,0,2,S)}nzF(g,S,S,14000,.16);
  for(let i=0;i<8;i++)crk(g,rand(0,S),rand(0,S*.8),8,14,.5);for(let i=0;i<30;i++)streak(g,rand(0,S),rand(0,S*.4),rand(3,10),rand(60,200),rand(.08,.2));
  const cols=['#d23a2a','#2f8fd0','#e8c43a','#efeae0','#6ad04a','#d04ab0'];for(let i=0;i<9;i++){g.strokeStyle=pick(cols);g.lineWidth=rand(4,9);g.lineCap='round';g.beginPath();let x=rand(0,S),y=rand(140,360);g.moveTo(x,y);const pts=[[x,y]];for(let k=0;k<6;k++){x+=rand(-40,40);y+=rand(-30,30);g.lineTo(x,y);pts.push([x,y])}g.stroke();
   if(cwM){cwM.strokeStyle='#000';cwM.lineWidth=g.lineWidth+3;cwM.lineCap='round';cwM.beginPath();pts.forEach(([a,b],k)=>k?cwM.lineTo(a,b):cwM.moveTo(a,b));cwM.stroke()}}
  g.save();g.translate(S/2,S*.42);g.rotate(rand(-.08,.04));g.font='bold 84px Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='rgba(20,10,8,.7)';const tx=pick(['ZONA MERAH','AWAS ZOMBI','DILARANG MASUK','JANGAN KELUAR']);g.strokeText(tx,0,0);g.fillStyle='#c8281e';g.fillText(tx,0,0);if(cwM){const tw=g.measureText(tx).width;cwM.save();cwM.setTransform(g.getTransform());cwM.fillStyle='#000';cwM.fillRect(-tw/2-12,-52,tw+24,104);cwM.restore()}g.restore();
  for(let i=0;i<6;i++){g.fillStyle='rgba(200,40,30,.6)';const dx=S*.2+rand(-60,200),dy=S*.42+rand(30,40),dh=rand(20,70);g.fillRect(dx,dy,4,dh);if(cwM){cwM.fillStyle='#000';cwM.fillRect(dx-2,dy,8,dh+2)}}
  const y0=S*.84;if(cwM){cwM.fillStyle='#000';cwM.fillRect(0,y0-2,S,S-y0+2)}g.fillStyle='#1b1a1c';g.fillRect(0,y0,S,S-y0);g.fillStyle='#f0b62c';for(let x=-80;x<S;x+=80){g.beginPath();g.moveTo(x,S);g.lineTo(x+40,S);g.lineTo(x+80,y0);g.lineTo(x+40,y0);g.fill()}nzF(g,S,S-y0,1500,.3);
  const gr=g.createLinearGradient(0,S*.6,0,S);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(20,16,14,.5)');g.fillStyle=gr;g.fillRect(0,S*.6,S,S*.4)});
 const tr=(m,o)=>new THREE.MeshLambertMaterial(Object.assign({map:m,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},o));
 const em=(c,i=1)=>new THREE.MeshLambertMaterial({color:0x111111,emissive:c,emissiveIntensity:i});
 const roofM=P({map:roof});
 CM={P,cwall:aoMat(P({map:cwall,bumpMap:TOUCH?null:cwall,bumpScale:.03})),asphalt:P({map:asphalt,bumpMap:TOUCH?null:asphalt,bumpScale:.06}),walk:P({map:walk,bumpMap:TOUCH?null:walk,bumpScale:.05}),conc:P({map:conc,bumpMap:TOUCH?null:conc,bumpScale:.03}),curb:P({map:conc,color:0xd8d4cc}),
  fac:FSTY.map((s,i)=>{const t=facadeHD(s),f=TOUCH?new THREE.MeshLambertMaterial({map:t.map,emissive:0xffffff,emissiveMap:t.em}):new THREE.MeshPhongMaterial({map:t.map,emissive:0xffffff,emissiveMap:t.em,bumpMap:t.map,bumpScale:.045,shininess:5,specular:0x0c0c0c});aoMat(f);photoTag(f,FSET[i],s.base,t.mask);return[f,f,roofM,roofM,f,f]}),
  shops:SHOPS.map((s,i)=>{const t=shopHD(i);const m=new THREE.MeshLambertMaterial({map:t.map,emissive:0xffffff,emissiveMap:t.em,emissiveIntensity:t.neon?1:.6});return t.neon?GLOW.reg(m,2.2,false):m}),
  car:{},carD:carD,ac:P({map:grille}),wood:P({map:wood}),metal:P({color:0x2c2f33,shininess:30,specular:0x333333}),steel:P({color:0x8a8f94,shininess:60,specular:0x777777}),rust:P({color:0x5a3a2a}),dark:new THREE.MeshLambertMaterial({color:0x151515}),
  awn:[P({map:awnR}),P({map:awnG})],par:P({map:conc,color:0x8a857e}),red:P({color:0xa8201c}),green:P({color:0x2a4a34}),blue:P({color:0x2a4a7a}),orange:P({color:0xe0601a}),white:P({color:0xe8e4dc}),bark:P({color:0x3a2e26}),
  leaf:new THREE.MeshLambertMaterial({color:0x3a4a2a}),dirt:new THREE.MeshLambertMaterial({color:0x2e241c}),
  glass:P({color:0x0e1116,shininess:90,specular:0x8899aa}),glassT:new THREE.MeshPhongMaterial({color:0x6a8090,transparent:true,opacity:.28,shininess:90,specular:0xaaaaaa,depthWrite:false,side:THREE.DoubleSide}),
  rim:P({color:0x9a9ea2,shininess:70,specular:0x999999}),tire:new THREE.MeshLambertMaterial({color:0x141414}),trim:P({color:0x1c1d20,shininess:20}),
  head:em(0xfff0c8,.7),headOff:P({color:0x8a8a80,shininess:80}),tail:em(0xff2010,.55),plate:P({color:0xe4e0d0}),
  lensOn:em(0xffd59a,1.3),lensOff:P({color:0x3a3a36}),tlAmb:em(0xffa020,1.4),tlRed:em(0xff2018,1.2),tlOff:new THREE.MeshLambertMaterial({color:0x1a1a1a}),tlBox:P({color:0x2a2a22}),avi:em(0xff2020,1.5),
  man:tr(manT,{}),stain:tr(stainT,{}),crack:tr(crackT,{opacity:.8}),paper:tr(paperT,{side:THREE.DoubleSide}),
  puddle:new THREE.MeshPhongMaterial({color:0x14161c,specular:0x9aa0b0,shininess:120,transparent:true,opacity:.82,alphaMap:puddleT,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),
  skyF:[0,1,2].map(l=>new THREE.MeshBasicMaterial({map:skyF,color:[0xffffff,0xd8c8c8,0xb8a8a8][l]})),skyW:new THREE.MeshBasicMaterial({map:skyW,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:.42}),
  ads:[adHD(),adHD()].map(t=>new THREE.MeshLambertMaterial({map:t.map,emissive:0xffffff,emissiveMap:t.em,emissiveIntensity:.8})),
  signs:[['HOTEL','#3a1010','#ffcf5a'],['BAR','#140c1c','#ff4ac8'],['OBAT','#0e3a2a','#7affc0'],['MOTEL','#10203a','#6ac8ff']].map(a=>{const t=signHD(...a);return new THREE.MeshLambertMaterial({map:t.map,emissive:0xffffff,emissiveMap:t.em})})};
 CM.puddle.map=null;
 /* photo texture sets (renderer/photo.js) and the canvas colour each one replaces; dirt has no canvas, so its colour is the material's */
 photoTag(CM.asphalt,'asphalt','#34353a');photoTag(CM.walk,'walk','#8f8a83');for(const m of[CM.conc,CM.curb,CM.par])photoTag(m,'conc','#a19c94');
 photoTag(CM.cwall,'cwall','#8c8780',cwM?cvE(cwM.canvas):null);photoTag(roofM,'roof','#46433f');photoTag(CM.wood,'wood','#6b4a32');photoTag(CM.dirt,'dirt','#ffffff');
 CM.UB=new THREE.BoxGeometry(1,1,1);CM.UC=new THREE.CylinderGeometry(.5,.5,1,12);CM.UC6=new THREE.CylinderGeometry(.5,.5,1,6);CM.UCone=new THREE.ConeGeometry(.5,1,12);CM.UP=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);CM.UPV=new THREE.PlaneGeometry(1,1);CM.ICO=new THREE.IcosahedronGeometry(1,0);
 CM.pole=new THREE.CylinderGeometry(.07,.1,1,8);
 {const g=new THREE.BoxGeometry(2.3,.62,1.74),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.7-.12);p.setZ(i,p.getZ(i)*.9)}g.computeVertexNormals();CM.cab=g}
 return CM}
const _mq=new THREE.Quaternion(),_me=new THREE.Euler(),_mp=new V3(),_ms=new V3();
function mtx(x,y,z,rx,ry,rz,sx,sy,sz){_me.set(rx||0,ry||0,rz||0,'YXZ');_mq.setFromEuler(_me);_mp.set(x,y,z);_ms.set(sx==null?1:sx,sy==null?1:sy,sz==null?1:sz);return new THREE.Matrix4().compose(_mp,_mq,_ms)}
function mergeG(list){let nv=0,ni=0;for(const[q]of list){nv+=q.attributes.position.count;ni+=q.index?q.index.count:q.attributes.position.count}
 const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=new(nv>65535?Uint32Array:Uint16Array)(ni),v=new V3(),nm=new THREE.Matrix3();let vo=0,io=0;
 for(const[q,m]of list){const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv;nm.getNormalMatrix(m);
  for(let i=0;i<P.count;i++){const o=(vo+i)*3;v.fromBufferAttribute(P,i).applyMatrix4(m);pos[o]=v.x;pos[o+1]=v.y;pos[o+2]=v.z;v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor[o]=v.x;nor[o+1]=v.y;nor[o+2]=v.z;if(U){uv[(vo+i)*2]=U.getX(i);uv[(vo+i)*2+1]=U.getY(i)}}
  if(q.index){const I=q.index.array;for(let k=0;k<I.length;k++)idx[io+k]=I[k]+vo;io+=I.length}else{for(let k=0;k<P.count;k++)idx[io+k]=vo+k;io+=P.count}vo+=P.count}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();return g}
function bAdd(key,mat,geo,m,link,shadow=true){let e=BAT.get(key);if(!e){e={mat,list:[],link,shadow};BAT.set(key,e)}e.list.push([geo,m])}
function bFlush(){for(const[k,e]of BAT){const o=new THREE.Mesh(mergeG(e.list),e.mat);o.name='bat:'+k;o.castShadow=e.shadow&&!TOUCH;o.receiveShadow=true;world.add(o);if(e.link){const b=e.link.b;cityDec.push({o,b,ylo:e.link.ylo,fp:[b.x0,b.x1,b.z0,b.z1]})}}BAT.clear()}
/* parts merged into one mesh per material inside a group (cars, lamps, signals) */
function gParts(g,parts){const M=new Map();for(const[mat,geo,m]of parts){let l=M.get(mat);if(!l)M.set(mat,l=[]);l.push([geo,m])}const out=[];for(const[mat,l]of M){const o=new THREE.Mesh(mergeG(l),mat);o.castShadow=!TOUCH;o.receiveShadow=true;g.add(o);out.push(o)}return out}
function cityDecTick(){if(T-cityDecT<.25)return;cityDecT=T;for(let i=cityDec.length-1;i>=0;i--){const d=cityDec[i],b=d.b;if(b.top<d.ylo+.3||b.x0>d.fp[0]+.25||b.x1<d.fp[1]-.25||b.z0>d.fp[2]+.25||b.z1<d.fp[3]-.25||!boxes.includes(b)){d.o.visible=false;cityDec.splice(i,1)}}}
function bFaces(cx,cz,w,d){return[{nx:1,nz:0,len:d,fy:Math.PI/2,at:u=>[cx+w/2,cz+d/2-u]},{nx:-1,nz:0,len:d,fy:-Math.PI/2,at:u=>[cx-w/2,cz-d/2+u]},{nx:0,nz:1,len:w,fy:0,at:u=>[cx-w/2+u,cz+d/2]},{nx:0,nz:-1,len:w,fy:Math.PI,at:u=>[cx+w/2-u,cz-d/2]}]}
/* box placed against a facade: a=along, h=height, dn=depth along normal, off=distance of its centre from the wall */
function fBox(F,u,off,y,a,h,dn,rz){const[x,z]=F.at(u);return mtx(x+F.nx*off,y,z+F.nz*off,0,F.fy,rz||0,a,h,dn)}
function towerHD(cx,cz,fm,bid,bill){const w=rand(7.5,9.5),d=rand(7.5,9.5),h=4*((rand(3,5.99))|0),b=addBox(cx,cz,w,d,h,fm,0,8),C=CM,UB=C.UB,UC=C.UC,F=bFaces(cx,cz,w,d),n=h/4;
 const L=k=>({b,ylo:k*4+.6}),K=(k,s)=>bid+'|'+k+'|'+s,occ=[];
 for(let i=0;i<2;i++){const pw=w*rand(.25,.42),pd=d*rand(.25,.42),px=cx+rand(-1,1)*(w-pw)/2*.7,pz=cz+rand(-1,1)*(d-pd)/2*.7;addBox(px,pz,pw,pd,rand(1.6,3.4),fm,h,8);occ.push([px,pz,pw/2+.7,pd/2+.7])}
 const freeR=(x,z,r)=>Math.abs(x-cx)<w/2-1-r&&Math.abs(z-cz)<d/2-1-r&&!occ.some(o=>Math.abs(x-o[0])<o[2]+r&&Math.abs(z-o[1])<o[3]+r);
 // storefronts + awnings on the ground floor
 F.forEach((f,fi)=>{if(Math.random()<.8){const si=Math.random()*C.shops.length|0,[x,z]=f.at(f.len/2);bAdd(K(0,'shop'+si),C.shops[si],C.UPV,mtx(x+f.nx*.04,2,z+f.nz*.04,0,f.fy,0,f.len-.2,3.96,1),{b,ylo:3.4},false);
   if(Math.random()<.5){const aw=f.len*rand(.45,.8),u=rand(aw/2+.2,f.len-aw/2-.2);const[ax,az]=f.at(u);bAdd(K(0,'awn'),C.awn[Math.random()<.5?0:1],UB,mtx(ax+f.nx*.62,3.25,az+f.nz*.62,.3,f.fy,0,aw,.06,1.3),{b,ylo:3.4},true);bAdd(K(0,'awn'),C.awn[0],UB,mtx(ax+f.nx*1.25,3.08,az+f.nz*1.25,0,f.fy,0,aw,.32,.05),{b,ylo:3.4},false)}}});
 // facade hardware per floor
 const fe=Math.random()<.7?(Math.random()*4|0):-1,bal=Math.random()<.45?(fe+1+(Math.random()*3|0))%4:-1,pipe=Math.random()<.6;
 for(let k=1;k<n;k++){const y=k*4;
  F.forEach((f,fi)=>{const nw=Math.floor((f.len-.4)/2);for(let c=0;c<nw;c++){const u=2*c+1;
    if(fi===fe&&c<2)continue;
    if(fi===bal&&Math.random()<.55){bAdd(K(k,'conc'),C.conc,UB,fBox(f,u,.5,y+.82,1.75,.12,1),L(k));bAdd(K(k,'metal'),C.metal,UB,fBox(f,u,.98,y+1.82,1.75,.05,.05),L(k));for(let p=-2;p<=2;p++)bAdd(K(k,'metal'),C.metal,UB,fBox(f,u+p*.42,.98,y+1.35,.035,.95,.035),L(k));bAdd(K(k,'metal'),C.metal,UB,fBox(f,u-.86,.5,y+1.82,.05,.05,.95),L(k));bAdd(K(k,'metal'),C.metal,UB,fBox(f,u+.86,.5,y+1.82,.05,.05,.95),L(k))}
    else if(Math.random()<.16)bAdd(K(k,'ac'),C.ac,UB,fBox(f,u+rand(-.2,.2),.24,y+.55,.78,.5,.46),L(k))}});
  if(fe>=0){const f=F[fe];bAdd(K(k,'metal'),C.metal,UB,fBox(f,2,.58,y+.84,3.7,.06,1.12),L(k));bAdd(K(k,'metal'),C.metal,UB,fBox(f,2,1.12,y+1.82,3.7,.05,.05),L(k));bAdd(K(k,'metal'),C.metal,UB,fBox(f,2,1.12,y+1.32,3.7,.03,.03),L(k));
   for(let p=0;p<=8;p++)bAdd(K(k,'metal'),C.metal,UB,fBox(f,.18+p*.455,1.12,y+1.32,.03,1,.03),L(k));for(const u of[.17,3.83])bAdd(K(k,'metal'),C.metal,UB,fBox(f,u,.58,y+1.82,.04,.04,1.1),L(k));
   if(k<n-1){const u1=3.3,u2=.75,rise=4,len=Math.hypot(u1-u2,rise),th=Math.atan2(rise,u2-u1);const[x1,z1]=f.at((u1+u2)/2);
    for(const off of[.86,1.08])bAdd(K(k+1,'metal'),C.metal,UB,mtx(x1+f.nx*off,y+.86+rise/2,z1+f.nz*off,0,f.fy,th,len,.1,.03),L(k+1));for(let s=1;s<12;s++){const t=s/12,[sx,sz]=f.at(u1+(u2-u1)*t);bAdd(K(k+1,'metal'),C.metal,UB,mtx(sx+f.nx*.97,y+.86+rise*t,sz+f.nz*.97,0,f.fy,0,.18,.03,.24),L(k+1))}}
   if(k===1){for(const u of[3.2,3.6])bAdd(K(1,'metal'),C.metal,UB,fBox(f,u,1.05,y-.6,.04,2.6,.04),L(1));for(let r=0;r<7;r++)bAdd(K(1,'metal'),C.metal,UB,fBox(f,3.4,1.05,y-1.7+r*.36,.4,.03,.03),L(1))}}
  if(pipe){const[x,z]=F[0].at(.12);bAdd(K(k,'rust'),C.rust,UC,mtx(x+.14,y+2,z,0,0,0,.14,4,.14),L(k),false)}}
 if(pipe){const[x,z]=F[0].at(.12);bAdd(K(0,'rust'),C.rust,UC,mtx(x+.14,2,z,0,0,0,.14,4,.14),{b,ylo:3.4},false)}
 if(Math.random()<.35&&n>2){const f=F[Math.random()*4|0],si=Math.random()*C.signs.length|0;bAdd(K(1,'sign'+si),C.signs[si],UB,fBox(f,.55,.5,6,.22,3,.9),L(2),false);
  if(Math.random()<.5)mapFx.push({type:'neon',m:C.signs[si],ph:rand(0,9)})}
 // roof: parapet, AC, water tank, antenna
 const R={b,ylo:h-.4},RK=s=>bid+'|r|'+s;
 bAdd(RK('par'),C.par,UB,mtx(cx,h+.3,cz+d/2-.13,0,0,0,w,.6,.26),R);bAdd(RK('par'),C.par,UB,mtx(cx,h+.3,cz-d/2+.13,0,0,0,w,.6,.26),R);bAdd(RK('par'),C.par,UB,mtx(cx+w/2-.13,h+.3,cz,0,0,0,.26,.6,d-.52),R);bAdd(RK('par'),C.par,UB,mtx(cx-w/2+.13,h+.3,cz,0,0,0,.26,.6,d-.52),R);
 for(let i=0,m=0;i<20&&m<3;i++){const x=cx+rand(-w/2,w/2),z=cz+rand(-d/2,d/2);if(!freeR(x,z,.8))continue;m++;occ.push([x,z,1,1]);bAdd(RK('ac'),C.ac,UB,mtx(x,h+.45,z,0,0,0,1.4,.9,1.1),R);bAdd(RK('dark'),C.dark,UC,mtx(x,h+.93,z,0,0,0,.75,.08,.75),R,false)}
 if(Math.random()<.45)for(let i=0;i<20;i++){const x=cx+rand(-w/2,w/2),z=cz+rand(-d/2,d/2);if(!freeR(x,z,1.3))continue;occ.push([x,z,1.4,1.4]);
  for(const[a,c]of[[1,1],[1,-1],[-1,1],[-1,-1]])bAdd(RK('metal'),C.metal,UB,mtx(x+a*.8,h+1.1,z+c*.8,0,0,0,.12,2.2,.12),R);bAdd(RK('metal'),C.metal,UB,mtx(x,h+2.2,z,0,0,0,1.9,.12,1.9),R);
  bAdd(RK('wood'),C.wood,UC,mtx(x,h+3.4,z,0,0,0,2.3,2.3,2.3),R);bAdd(RK('dark'),C.dark,C.UCone,mtx(x,h+4.95,z,0,0,0,2.5,.8,2.5),R);break}
 if(Math.random()<.55){const x=cx+rand(-1,1)*(w/2-1.2),z=cz+rand(-1,1)*(d/2-1.2);if(freeR(x,z,.3)){bAdd(RK('metal'),C.metal,UC,mtx(x,h+2.3,z,0,0,0,.09,4.6,.09),R);bAdd(RK('metal'),C.metal,UB,mtx(x,h+3.2,z,0,rand(0,3),0,1.4,.05,.05),R);bAdd(RK('metal'),C.metal,UB,mtx(x,h+3.9,z,0,rand(0,3),0,1,.05,.05),R);bAdd(RK('avi'),C.avi,UB,mtx(x,h+4.65,z,0,0,0,.16,.16,.16),R,false)}}
 for(let i=0;i<3;i++)deco(new THREE.CylinderGeometry(.03,.03,rand(.8,2),5),rebarL,cx+rand(-w,w)/2,h+.6,cz+rand(-d,d)/2,rand(-.4,.4),0,rand(-.4,.4),null,false);
 if(bill){const f=F.slice().sort((p,q)=>((p.nx*cx+p.nz*cz)-(q.nx*cx+q.nz*cz)))[0],[x,z]=f.at(f.len/2),bx=x-f.nx*1.4,bz=z-f.nz*1.4,ai=Math.random()<.5?0:1;
  for(const s of[-2.6,0,2.6]){const ox=Math.cos(f.fy)*s,oz=-Math.sin(f.fy)*s;bAdd(RK('metal'),C.metal,UB,mtx(bx+ox,h+1.4,bz+oz,0,0,0,.18,2.8,.18),R);bAdd(RK('metal'),C.metal,UB,mtx(bx+ox-f.nx*.6,h+1.2,bz+oz-f.nz*.6,0,f.fy,.0,.1,2.4,.1),R)}
  bAdd(RK('ad'+ai),C.ads[ai],C.UPV,mtx(bx+f.nx*.12,h+4.3,bz+f.nz*.12,0,f.fy,0,7.2,3.4,1),R,false);bAdd(RK('metal'),C.metal,UB,mtx(bx,h+4.3,bz,0,f.fy,0,7.5,3.7,.2),R);bAdd(RK('metal'),C.metal,UB,mtx(bx+f.nx*.55,h+2.5,bz+f.nz*.55,0,f.fy,0,7.5,.06,.9),R)}
 const side=Math.random()<.5?1:-1,hy=rand(5,h-3);deco(bxg(.2,rand(2,3.2),rand(2.4,3.6)),darkL,cx+side*(w/2+.06),hy,cz+rand(-2,2),0,0,0,null,false);rubble(cx+side*(w/2+1.4),cz,1.3,7);
 if(Math.random()<.6)mapFx.push({type:'smoke',x:cx,y:h+2,z:cz,acc:rand(0,2),rate:TOUCH?1.6:.7,big:2.2});return{b,h}}
function carHD(x,z,along,flip){const g=new THREE.Group(),C=CM,col=pick(carCols),bm=C.car[col]||(C.car[col]=C.P({map:C.carD,color:col,shininess:55,specular:0x3a3a3a})),UB=C.UB,UC=C.UC,P=[],q=(m,geo,...a)=>P.push([m,geo,mtx(...a)]);
 q(bm,UB,0,.62,0,0,0,0,4.3,.58,1.9);q(bm,UB,1.47,.97,0,0,0,-.07,1.25,.16,1.84);q(bm,UB,-1.78,.96,0,0,0,.05,.85,.14,1.84);for(const s of[-1,1])q(bm,UB,.72,1.06,s*1.01,0,0,0,.1,.1,.18);
 q(C.trim,UB,2.18,.47,0,0,0,0,.18,.24,1.96);q(C.trim,UB,-2.18,.47,0,0,0,0,.18,.24,1.96);q(C.trim,UB,2.16,.76,0,0,0,0,.04,.16,1.05);q(C.trim,UB,0,.36,0,0,0,0,4.1,.1,1.96);
 const hl=Math.random()<.3?C.head:C.headOff;for(const s of[-1,1]){if(Math.random()<.85)q(hl,UB,2.16,.79,s*.66,0,0,0,.06,.13,.36);q(C.tail,UB,-2.16,.83,s*.68,0,0,0,.06,.14,.32)}
 q(C.plate,UB,2.29,.49,0,0,0,0,.02,.14,.5);q(C.plate,UB,-2.29,.49,0,0,0,0,.02,.14,.5);
 for(const[wx,wz]of[[1.35,.88],[-1.35,.88],[1.35,-.88],[-1.35,-.88]])if(Math.random()<.88){q(C.tire,UC,wx,.37,wz,Math.PI/2,0,0,.74,.26,.74);q(C.rim,UC,wx,.37,wz+Math.sign(wz)*.01,Math.PI/2,0,0,.42,.27,.42)}
 const ms=gParts(g,P),cab=new THREE.Mesh(C.cab,[C.glass,C.glass,bm,bm,C.glass,C.glass]);cab.position.set(-.25,1.22,0);cab.castShadow=!TOUCH;cab.receiveShadow=true;g.add(cab);
 if(Math.random()<.4)fireAt(g,x,z);
 g.position.set(x,0,z);g.rotation.y=(along?Math.PI/2:0)+rand(-.08,.08);if(flip){g.rotation.z=Math.PI;g.position.y=1.65}world.add(g);g.updateMatrixWorld(true);solids.push(ms[0],cab);
 addCol(x,z,along?2:4.3,along?4.3:2,1.7);regG(g,'metal')}
function lampHD(x,z,nx,nz,on){const g=new THREE.Group(),C=CM,UB=C.UB,P=[],q=(m,geo,...a)=>P.push([m,geo,mtx(...a)]);
 q(C.metal,C.UC,0,.25,0,0,0,0,.32,.5,.32);q(C.metal,C.pole,0,3.2,0,0,0,0,1,6.4,1);q(C.metal,UB,.75,6.3,0,0,0,0,1.55,.07,.07);q(C.metal,UB,.38,5.95,0,0,0,.72,.9,.05,.05);q(C.metal,UB,1.45,6.22,0,0,0,0,.62,.16,.32);q(on?C.lensOn:C.lensOff,UB,1.45,6.13,0,0,0,0,.5,.03,.24);gParts(g,P);
 if(on){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,color:0xffc070,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55}));s.position.set(1.45,5.95,0);s.scale.setScalar(2.6);g.add(s);mapFx.push({type:'glow',s,base:.55,ph:rand(0,9),bad:Math.random()<.35})}
 const bent=Math.random()<.3;g.position.set(x,0,z);g.rotation.set(0,Math.atan2(-nz,nx),0);if(bent){g.rotateZ(-rand(.15,.4));g.rotateX(rand(-.2,.2))}world.add(g);addCol(x,z,.3,.3,5);regG(g,'metal')}
function signalHD(x,z,ax,az){const g=new THREE.Group(),C=CM,UB=C.UB,P=[],q=(m,geo,...a)=>P.push([m,geo,mtx(...a)]);
 q(C.metal,C.UC,0,.2,0,0,0,0,.36,.4,.36);q(C.metal,C.pole,0,2.6,0,0,0,0,1.1,5.2,1.1);q(C.metal,UB,1.7,5.1,0,0,0,0,3.4,.1,.1);q(C.metal,UB,.6,4.75,0,0,0,.6,1.3,.06,.06);
 for(const hx of[1.6,3.2]){q(C.tlBox,UB,hx,4.55,0,0,0,0,.34,1,.34);const red=Math.random()<.25;for(const s of[-1,1]){[[.3,red?C.tlRed:C.tlOff],[0,red?C.tlOff:C.tlAmb],[-.3,C.tlOff]].forEach(([dy,m])=>q(m,C.UC,hx,4.55+dy,s*.18,Math.PI/2,0,0,.2,.04,.2))}}
 q(C.white,UB,0,2.6,.06,0,0,0,.5,.5,.04);gParts(g,P);g.position.set(x,0,z);g.rotation.y=Math.atan2(-az,ax);world.add(g);addCol(x,z,.4,.4,5);regG(g,'metal')}
function freeAt(x,z,r){for(const b of boxes){if(b.top<.3)continue;if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1)return false}for(const p of FURN)if(Math.hypot(p[0]-x,p[1]-z)<p[2]+r)return false;return true}
function busStop(x,z,nx,nz){const g=new THREE.Group(),C=CM,UB=C.UB,P=[],q=(m,geo,...a)=>P.push([m,geo,mtx(...a)]),ai=Math.random()<.5?0:1;
 for(const s of[-1.5,1.5])for(const t of[-.45,.45])q(C.metal,UB,s,1.2,t,0,0,0,.08,2.4,.08);q(C.metal,UB,0,2.45,0,0,0,-.04,3.3,.08,1.2);q(C.glassT,UB,0,1.35,-.5,0,0,0,2.9,1.9,.03);q(C.glassT,UB,-1.5,1.35,0,0,0,0,.03,1.9,.9);
 q(C.ads[ai],C.UPV,1.5,1.35,0,0,Math.PI/2,0,.9,1.8,1);q(C.ads[ai],C.UPV,1.48,1.35,0,0,-Math.PI/2,0,.9,1.8,1);q(C.metal,UB,1.5,1.35,0,0,0,0,.06,1.9,.95);
 q(C.wood,UB,0,.48,-.3,0,0,0,2.4,.07,.4);for(const s of[-1,1])q(C.metal,UB,s*1.05,.24,-.3,0,0,0,.06,.48,.35);gParts(g,P);
 g.position.set(x,0,z);g.rotation.y=Math.atan2(nx,nz);world.add(g);addCol(x,z,Math.abs(nx)>.5?1.2:3.2,Math.abs(nx)>.5?3.2:1.2,2.5);regG(g,'metal')}
function dumpster(x,z,ry){const g=new THREE.Group(),C=CM,UB=C.UB,P=[],q=(m,geo,...a)=>P.push([m,geo,mtx(...a)]),m=Math.random()<.5?C.green:C.blue;
 q(m,UB,0,.7,0,0,0,0,2,1.1,1.1);q(m,UB,0,1.32,-.1,-.35,0,0,2.02,.06,1.15);q(C.metal,UB,0,.95,.57,0,0,0,2.05,.08,.06);for(const s of[-.8,.8])for(const t of[-.4,.4])q(C.tire,C.UC,s,.1,t,Math.PI/2,0,0,.2,.1,.2);
 for(let i=0;i<3;i++)q(C.dark,C.ICO,rand(-1.3,1.3),.25,rand(.6,1),0,rand(0,3),0,rand(.25,.4),rand(.2,.3),rand(.25,.4));gParts(g,P);
 g.position.set(x,0,z);g.rotation.y=ry;world.add(g);const al=Math.abs(Math.sin(ry))>.5;addCol(x,z,al?1.2:2.1,al?2.1:1.2,1.3);regG(g,'metal')}
function streetHD(RD,BC,LAY){const C=CM,UB=C.UB,UC=C.UC,S='st|';FURN=[];
 // curbs
 for(const cz of BC)for(const cx of BC)for(const[a,b,w,d]of[[0,6,12.3,.3],[0,-6,12.3,.3],[6,0,.3,11.7],[-6,0,.3,11.7]])bAdd(S+'curb',C.curb,UB,mtx(cx+a,.11,cz+b,0,0,0,w,.22,d),null,false);
 // traffic signals at intersections
 for(const rx of RD)for(const rz of RD){const sx=Math.random()<.5?1:-1,sz=Math.random()<.5?1:-1,x=rx+sx*4.45,z=rz+sz*4.45;if(TOUCH&&Math.random()<.4)continue;if(!freeAt(x,z,.4))continue;FURN.push([x,z,.8]);signalHD(x,z,-sx,0)}
 const slots=[];for(const cz of BC)for(const cx of BC)for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]])for(const t of[-4.4,-2.2,0,2.2,4.4])slots.push([cx+nx*5.4+(nz?t:0),cz+nz*5.4+(nx?t:0),nx,nz,cx,cz]);
 const take=(r,f)=>{for(let i=0;i<40;i++){const s=pick(slots);if(freeAt(s[0],s[1],r)){FURN.push([s[0],s[1],r+.3]);f(...s);return true}}return false};
 // lamps on every block, a few still lit
 let lit=TOUCH?3:6;BC.forEach(cz=>BC.forEach(cx=>{const sl=slots.filter(s=>s[4]===cx&&s[5]===cz&&Math.abs((s[2]?s[1]-cz:s[0]-cx))<.1);for(const s of sl.sort(()=>Math.random()-.5).slice(0,2))if(freeAt(s[0],s[1],.4)){FURN.push([s[0],s[1],1.2]);lampHD(s[0],s[1],s[2],s[3],lit-->0&&Math.random()<.6)}}));
 // bus stops on open lots
 BC.forEach((cz,j)=>BC.forEach((cx,i)=>{if(LAY[j][i]!=='lot')return;for(const[nx,nz]of[[0,-1],[0,1],[1,0],[-1,0]]){const x=cx+nx*5.3,z=cz+nz*5.3;if(freeAt(x,z,1.7)){FURN.push([x,z,2]);busStop(x,z,nx,nz);break}}}));
 const n=TOUCH?.6:1,N=k=>Math.round(k*n);
 for(let i=0;i<N(14);i++)take(.3,(x,z)=>{bAdd(S+'red',C.red,UC,mtx(x,.33,z,0,0,0,.28,.6,.28),null);bAdd(S+'red',C.red,C.ICO,mtx(x,.66,z,0,0,0,.15,.12,.15),null);bAdd(S+'red',C.red,UC,mtx(x,.45,z,0,0,Math.PI/2,.12,.5,.12),null);addCol(x,z,.35,.35,.7)});
 for(let i=0;i<N(18);i++)take(.35,(x,z)=>{const fall=Math.random()<.25;if(fall){bAdd(S+'green',C.green,UC,mtx(x,.3,z,0,rand(0,3),Math.PI/2,.6,.9,.6),null);for(let k=0;k<3;k++)bAdd(S+'paperB',C.white,C.ICO,mtx(x+rand(-.8,.8),.06,z+rand(-.8,.8),0,rand(0,3),0,.18,.05,.14),null,false)}else{bAdd(S+'green',C.green,UC,mtx(x,.45,z,0,0,0,.6,.9,.6),null);bAdd(S+'metal',C.metal,UC,mtx(x,.92,z,0,0,0,.64,.06,.64),null)}addCol(x,z,.6,.6,.9)});
 for(let i=0;i<N(9);i++)take(.9,(x,z,nx,nz)=>{const ry=Math.atan2(nx,nz);const T2=(a,y,dz,w,h,d,m)=>{const ox=Math.cos(ry)*a+Math.sin(ry)*dz,oz=-Math.sin(ry)*a+Math.cos(ry)*dz;bAdd(S+m,C[m],UB,mtx(x+ox,y,z+oz,0,ry,0,w,h,d),null)};
  for(let k=0;k<3;k++)T2(0,.46,-.12+k*.14,1.8,.05,.12,'wood');for(let k=0;k<3;k++)T2(0,.62+k*.14,-.24,1.8,.1,.04,'wood');for(const s of[-.8,.8])T2(s,.24,0,.06,.48,.5,'metal');addCol(x,z,Math.abs(nx)>.5?.6:1.9,Math.abs(nx)>.5?1.9:.6,.9)});
 for(let i=0;i<N(5);i++)take(.35,(x,z,nx,nz)=>{const ry=Math.atan2(nx,nz);bAdd(S+'blue',C.blue,UB,mtx(x,.55,z,0,ry,0,.5,1.1,.45),null);addCol(x,z,.55,.55,1.1)});
 for(let i=0;i<N(10);i++)take(.7,(x,z)=>{bAdd(S+'conc',C.conc,UB,mtx(x,.22,z,0,0,0,1.15,.44,1.15),null);bAdd(S+'dirt',C.dirt,UB,mtx(x,.441,z,0,0,0,1,.02,1),null,false);
  const dead=Math.random()<.55,ht=rand(3,4.4);bAdd(S+'bark',C.bark,UC,mtx(x,.4+ht/2,z,0,0,rand(-.06,.06),.16,ht,.16),null);
  if(dead){for(let k=0;k<5;k++){const a=rand(0,6.3),y=.4+ht*rand(.5,.95),l=rand(.8,1.6);bAdd(S+'bark',C.bark,UC,mtx(x+Math.cos(a)*l*.35,y+l*.3,z+Math.sin(a)*l*.35,Math.sin(a)*.9,0,-Math.cos(a)*.9,.06,l,.06),null)}}
  else for(let k=0;k<5;k++){const s=rand(.7,1.15);bAdd(S+'leaf',C.leaf,C.ICO,mtx(x+rand(-.7,.7),.4+ht+rand(-.5,.6),z+rand(-.7,.7),rand(0,3),rand(0,3),0,s,s*.85,s),null)}addCol(x,z,1.15,1.15,.9)});
 BC.forEach((cz,j)=>BC.forEach((cx,i)=>{if(LAY[j][i]!=='ruin'||Math.random()<.4)return;take(1.3,(x,z,nx,nz)=>dumpster(x,z,Math.atan2(nx,nz)))}));
 // cones around barricades
 for(let i=0;i<N(16);i++){const r=pick(RD),t=rand(-34,34),[x,z]=Math.random()<.5?[r+rand(-3.2,3.2),t]:[t,r+rand(-3.2,3.2)];if(!freeAt(x,z,.3))continue;const tip=Math.random()<.2;
  bAdd(S+'orange',C.orange,C.UCone,mtx(x,tip?.16:.36,z,tip?Math.PI/2:0,rand(0,3),0,.36,.7,.36),null);if(!tip)bAdd(S+'white',C.white,UC,mtx(x,.42,z,0,0,0,.24,.08,.24),null,false);bAdd(S+'trim',C.trim,UB,mtx(x,.02,z,0,0,0,.46,.04,.46),null,false)}
 // road decals (instanced)
 const inst=(mat,geo,cnt,f)=>{const im=new THREE.InstancedMesh(geo,mat,cnt),o=new THREE.Object3D();for(let i=0;i<cnt;i++){f(o,i);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.receiveShadow=true;world.add(im);return im};
 const gy=(x,z)=>BC.some(c=>Math.abs(x-c)<6.2)&&BC.some(c=>Math.abs(z-c)<6.2)?.166:.014;
 const onRoad=()=>{const r=pick(RD),t=rand(-38,38),off=rand(-3.6,3.6);return Math.random()<.5?[r+off,t]:[t,r+off]};
 inst(C.man,C.UP,N(14),(o,i)=>{const[x,z]=onRoad();o.position.set(x,.012,z);o.rotation.set(0,rand(0,3),0);o.scale.set(1.3,1,1.3)});
 inst(C.stain,C.UP,N(46),(o,i)=>{const[x,z]=Math.random()<.75?onRoad():[pick(BC)+rand(-6,6),pick(BC)+rand(-6,6)];o.position.set(x,gy(x,z),z);o.rotation.set(0,rand(0,3),0);o.scale.setScalar(rand(1.2,3.4))});
 inst(C.crack,C.UP,N(40),(o)=>{const[x,z]=onRoad();o.position.set(x,.016,z);o.rotation.set(0,rand(0,3),0);o.scale.setScalar(rand(2,4.5))});
 inst(C.puddle,C.UP,N(12),(o)=>{const[x,z]=onRoad();o.position.set(x,.018,z);o.rotation.set(0,rand(0,3),0);o.scale.set(rand(1.6,3.6),1,rand(1.2,2.6))});
 inst(C.paper,C.UP,N(120),(o)=>{const[x,z]=Math.random()<.6?onRoad():[pick(BC)+rand(-6,6),pick(BC)+rand(-6,6)];o.position.set(x,gy(x,z)+.006,z);o.rotation.set(rand(-.15,.15),rand(0,3),rand(-.15,.15));o.scale.set(rand(.22,.34),1,rand(.3,.42))});
 // distant skyline with lit windows
 const wins=[];for(let i=0;i<(TOUCH?22:40);i++){const a=i/40*Math.PI*2+rand(-.05,.05),R=rand(58,105),w=rand(8,20),h=rand(14,55),dd=rand(8,16),l=R<75?0:R<90?1:2;
  const m=new THREE.Mesh(boxGeo(w,h,dd,40),C.skyF[l]);m.position.set(Math.cos(a)*R,h/2,Math.sin(a)*R);m.rotation.y=-a;world.add(m);
  const p=new THREE.PlaneGeometry(dd*.96,h*.96),uv=p.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*dd/40,uv.getY(k)*h/40);wins.push([p,mtx(Math.cos(a)*(R-w/2-.05),h/2,Math.sin(a)*(R-w/2-.05),0,-a-Math.PI/2,0,1,1,1)]);
  if(Math.random()<.6){const k=new THREE.Mesh(bxg(w*rand(.3,.6),rand(3,9),6),skyB);k.position.set(m.position.x,h+2,m.position.z);k.rotation.set(0,-a,rand(-.4,.4));world.add(k)}
  if(i%9===0)mapFx.push({type:'smoke',x:m.position.x,y:h,z:m.position.z,acc:0,rate:1.4,big:5})}
 const wm=new THREE.Mesh(mergeG(wins),C.skyW);world.add(wm);
 mapFx.push({type:'blink',m:C.tlAmb,rate:.9,base:1.4,ph:0},{type:'blink',m:C.avi,rate:.55,base:1.6,ph:.3})}
function lotHD(cx,cz,lights){carHD(cx+rand(-2,2),cz-3,false,Math.random()<.2);carHD(cx+rand(-2,2),cz+3.2,false,false);jersey(cx-4.4,cz,true);sandbags(cx+4.5,cz,true);barrel(cx+rand(-1,1),cz+rand(-.4,.4),lights.n-->0)}
