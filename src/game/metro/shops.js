/* ---------- Metro City shops: shopkeepers sell food, medicine and books · U opens your bag · books can be read, medicine taken ---------- */
const IT={
 coffee:{n:'Coffee',p:4,ic:'☕',k:'drink',d:'Hot and strong. Walk faster for 45 s.',spd:[1.18,45],tx:'Mmm, that woke you up!'},
 tea:{n:'Green tea',p:3,ic:'🍵',k:'drink',d:'Warm and calming.',tx:'So relaxing.'},
 croissant:{n:'Croissant',p:3,ic:'🥐',k:'food',d:'Buttery and flaky.',tx:'Crumbs everywhere. Worth it.'},
 cake:{n:'Cheesecake slice',p:6,ic:'🍰',k:'food',d:'Creamy, with a berry on top.',tx:'Pure happiness on a plate.'},
 juice:{n:'Orange juice',p:3,ic:'🧃',k:'drink',d:'Freshly squeezed.',tx:'Sweet and sharp.'},
 water:{n:'Bottled water',p:2,ic:'💧',k:'drink',d:'Cold and clear.',tx:'Refreshing.'},
 sandwich:{n:'Sandwich',p:5,ic:'🥪',k:'food',d:'Ham, cheese and lettuce.',tx:'Tasty and filling.'},
 apple:{n:'Apple',p:1,ic:'🍎',k:'food',d:'Crisp and sweet.',tx:'Crunch!'},
 chips:{n:'Bag of chips',p:2,ic:'🍟',k:'food',d:'Salty and crunchy.',tx:'You cannot stop at one.'},
 energy:{n:'Energy drink',p:6,ic:'⚡',k:'drink',d:'Walk much faster for 60 s.',spd:[1.28,60],tx:'Your heart is racing!'},
 pain:{n:'Painkillers',p:8,ic:'💊',k:'med',d:'Take for pain. Restores 40 health.',heal:40,tx:'The ache fades away.'},
 band:{n:'Bandages',p:5,ic:'🩹',k:'med',d:'Clean dressings. Restores 25 health.',heal:25,tx:'Neatly wrapped.'},
 kit:{n:'First-aid kit',p:20,ic:'🧰',k:'med',d:'Everything you need. Fully heals you.',heal:999,tx:'You are patched up and good as new.'},
 vit:{n:'Vitamins',p:6,ic:'🟠',k:'med',d:'Daily boost. Walk a bit faster for 90 s.',spd:[1.1,90],tx:'You feel full of energy.'},
 syrup:{n:'Cough syrup',p:7,ic:'🧴',k:'med',d:'Soothes a sore throat. Tastes awful.',tx:'Blegh! But your throat feels better.'},
 cocktail:{n:'Sunset cocktail',p:14,ic:'🍸',k:'drink',d:'Fruity and fizzy. Walk faster for 40 s.',spd:[1.15,40],tx:'Cheers! The room feels warmer.'},
 mocktail:{n:'Berry mocktail',p:8,ic:'🍹',k:'drink',d:'All the fun, none of the headache.',tx:'Sweet and tangy.'},
 soda:{n:'Cola',p:3,ic:'🥤',k:'drink',d:'Ice cold, lots of bubbles.',tx:'Fizzy!'},
 champagne:{n:'Champagne',p:80,ic:'🍾',k:'drink',d:'For big winners. Fully heals and walk faster for 90 s.',heal:999,spd:[1.2,90],tx:'Pop! You feel like a million coins.'},
 b1:{n:'A Walk Through Metro City',p:9,ic:'📘',k:'book',d:'A short guide to the city.',pg:[
  'Metro City is laid out on a grid of six by six blocks, wrapped in a wide ring road. Walk its sidewalks and you will pass glass towers, brick apartments and shop rows with striped awnings in every colour.',
  'At the very centre sits a roundabout with a sparkling fountain. The cars always stop for the lights, and the lights never seem to be wrong. The locals say that is the real secret of the city.',
  'If you ever get lost, look up. The tall landmark tower can be seen from nearly every street. Walk toward it and you will always find your way back.']},
 b2:{n:'The Last Lighthouse',p:12,ic:'📕',k:'book',d:'A short story about a keeper and a storm.',pg:[
  'Mara had kept the light on Gull Rock for thirty winters. Every evening she climbed the one hundred and twelve steps, wound the clockwork and lit the great lamp, and every evening the sea answered with a slow grey sigh.',
  'The night the storm came, a small red boat was out past the reef. Mara could not call to it. She could only turn the lamp, again and again, until its beam swept across the water like a steady, patient hand.',
  'At dawn the boat slid into the harbour. A boy waved from the bow. Mara waved back, tired and smiling, and for the first time in thirty winters she let the lamp burn on in the daylight.']},
 b3:{n:'Quiet Gardens',p:10,ic:'📗',k:'book',d:'Gentle advice for growing things.',pg:[
  'A garden does not need to be large. A single window box of herbs will teach you everything: that plants like light, that they dislike wet feet, and that they grow best when you leave them alone a little.',
  'Water in the morning, before the sun is high. Pinch the tips of basil so it grows bushy. Let the soil go slightly dry between drinks, and your plants will thank you with deeper roots.',
  'Most of all, sit with your garden. Ten quiet minutes among green leaves is worth more than any fertiliser.']},
 b4:{n:'Cooking for One',p:9,ic:'📙',k:'book',d:'Simple recipes for a small table.',pg:[
  'Tomato pasta, for one. Boil a handful of spaghetti in well-salted water. While it cooks, warm a spoon of olive oil with one chopped garlic clove. Do not let the garlic brown.',
  'Add a small tin of tomatoes and a pinch of salt. Let it bubble gently for ten minutes, stirring now and then until it thickens into a glossy sauce.',
  'Drain the pasta, keeping a cup of its water. Toss it into the sauce with a splash of that water, a few torn basil leaves and plenty of pepper. Eat it hot, and slowly.']},
 b5:{n:'Stars Above the Skyline',p:11,ic:'📓',k:'book',d:'Looking up from the middle of a bright city.',pg:[
  'City lights wash out most of the stars, but not all. On a clear night you can still find the Moon, a few planets, and the brightest stars, which shine through even the glow of the streets.',
  'Look for Orion in winter. Three stars in a short row make his belt, and a bright red star, Betelgeuse, marks his shoulder. Follow the belt downward and you will find Sirius, the brightest star in the night sky.',
  'Remember that starlight is old. The light from a star may have travelled for hundreds of years before it reached your eyes. When you look up, you are looking back in time.']},
 b6:{n:'Poems of the Ring Road',p:8,ic:'📒',k:'book',d:'Three short poems about the city.',pg:[
  'MORNING\nThe first bus hums along the avenue,\nits windows full of sleepy faces.\nThe towers catch the sun, one by one,\nlike matches being struck.',
  'CROSSWALK\nRed light. A hundred strangers wait.\nGreen light. A hundred stories cross\nand never meet again.',
  'LAST TRAM\nThe streets are washed with amber light.\nSomewhere a window closes softly.\nThe city breathes out, and so do I.']}};
const MSHOPS={cafe:{n:'Café',i:['coffee','tea','croissant','cake','juice']},store:{n:'Market',i:['water','sandwich','apple','chips','energy']},
 pharmacy:{n:'Pharmacy',i:['pain','band','kit','vit','syrup']},books:{n:'Bookshop',i:['b1','b2','b3','b4','b5','b6']},bar:{n:'Casino Bar',i:['cocktail','mocktail','soda','champagne']},guns:{n:'Gun Shop',i:[]},armory:{n:'Metro Arms',i:[]}};
const SHK=['cafe','books','pharmacy','store','guns','cafe','pharmacy','books'];let shI=0;const shopKind=()=>SHK[shI++%SHK.length];
let BAG={},SHP={v:'',k:'',npc:null,id:null,pg:0,note:''};const READ=new Set(),mSpd={t:0,k:1},bagCount=()=>Object.values(BAG).reduce((a,b)=>a+b,0);
const HOME_TXT={bed:'Sleep in your bed',shelf:'Browse your bookshelf',stash:'Open your storage chest',slot:'Play the slot machine',vip:'Play the VIP slot · high stakes',roul:'Play roulette',bj:'Play blackjack',get wheel(){return CS.wspin?'The wheel is spinning…':'Spin the Wheel of Fortune · '+csF(WCOST)+' chips'},lift:'Take the elevator',cash:'Cashier · buy or cash out chips',jobs:'Open the job board',car:'Get in your car',carx:'Get out of the car',ak_snake:'Play Snake · 10 chips',ak_mole:'Play Whack-a-Mole · 10 chips',ak_mem:'Play Memory Match · 10 chips',ak_brk:'Play Brick Breaker · 10 chips',ak_cin:'Cinema tickets · 30 coins'};
let HST=null,LIB=null,sleepT=-99;const homeLoad=()=>{if(!HST){HST=LSget('duskHomeStash',{})||{};LIB=new Set(LSget('duskLibrary',[])||[])}},homeSave=()=>{LSput('duskHomeStash',HST);LSput('duskLibrary',[...LIB])};
function homeUse(){const k=nearHome;if(!k||state!=='play')return;if(k.startsWith('ak_')){akOpen(k);return}if(k.startsWith('dc')){decOpen(+k.slice(2));return}if(k==='car'){carEnter();return}if(k==='carx'){carExit();return}if(k==='jobs'){jobOpen();return}if(k==='wheel'){wheelSpin();return}if(CS_V[k]){csOpen(k);return}homeLoad();
 if(k==='bed'){if(ZN.on){msg('Too dangerous to sleep','Zombies are outside · hold out until 05:00',2.2);return}if(T-sleepT<8){msg('You are not sleepy','Try again in a moment',1.4);return}sleepT=T;const f=$('sleepFade');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),1500);P.hp=P.mhp;mSpd.k=1.12;mSpd.t=120;if(mapId==='metro')DN.h=7;msg('Good morning!','It is 07:00 · fully rested · walk faster for 2 minutes',2.8);return}
 hideClsRoll();SHP.v=k;SHP.k='';SHP.npc=null;SHP.note='';state='upg';freezeInput();shopRender();$('shop').classList.add('on');document.body.classList.add('shopOn')}
function shopOpen(kind,npc){if(state!=='play'||!MSHOPS[kind])return;hideClsRoll();SHP.v='shop';SHP.k=kind;SHP.npc=npc;SHP.note='';state='upg';freezeInput();shopRender();$('shop').classList.add('on');document.body.classList.add('shopOn')}
function bagOpen(){if(state!=='play')return;hideClsRoll();SHP.v='bag';SHP.k='';SHP.npc=null;SHP.note='';state='upg';freezeInput();shopRender();$('shop').classList.add('on');document.body.classList.add('shopOn')}
function shopRender(){const L=$('shL'),T=$('shT'),S=$('shS'),nav=$('shNav'),btn=(a,t,x='',i='')=>`<button class="btn alt" type="button" data-a="${a}" data-i="${i}" ${x}>${t}</button>`;
 const row=(id,b)=>{const t=IT[id];return `<div class="ur"><div class="ui" style="font-size:38px;text-align:center">${t.ic}</div><div class="un"><b>${t.n}${BAG[id]&&t.k!=='book'?' · ×'+BAG[id]:''}${READ.has(id)?' · read ✓':''}</b><small>${t.d}</small></div><div class="ub">${b}</div></div>`};
 $('shNote').textContent=SHP.note;
 $('shop').classList.toggle('cs',SHP.v.startsWith('cs_')||SHP.v.startsWith('jb_')||SHP.v.startsWith('dc_')||SHP.v.startsWith('ak_'));if(SHP.v.startsWith('dc_'))return decRender(L,T,S,nav,btn);if(SHP.v.startsWith('ak_'))return akRender(L,T,S,nav,btn);if(SHP.v.startsWith('cs_'))return csRender(L,T,S,nav,btn);if(SHP.v.startsWith('jb_'))return jobRender(L,T,S,nav,btn);
 if(SHP.v==='shelf'||SHP.v==='stash')return homeRender(L,T,S,nav,btn,row);
 if(SHP.v==='read'){const t=IT[SHP.id],n=t.pg.length;T.textContent=t.n;S.textContent='Page '+(SHP.pg+1)+' of '+n;L.innerHTML='<div class="book">'+t.pg[SHP.pg].split('\n').map(l=>`<p>${l}</p>`).join('')+'</div>';
  nav.innerHTML=btn('prev','← Previous',SHP.pg<=0?'disabled':'')+btn('next','Next →',SHP.pg>=n-1?'disabled':'')+btn('back','Close book');return}
 if(SHP.v==='bag'){T.textContent='Your bag';S.innerHTML=`Coins: <b>${coins}</b> · ${bagCount()} item${bagCount()===1?'':'s'} · press <kbd>${KN('bag')}</kbd> or Esc to close`;
  const ids=Object.keys(BAG).filter(i=>BAG[i]>0);L.innerHTML=ids.length?ids.map(id=>row(id,`<button class="upb" type="button" data-a="use" data-i="${id}"><span>${IT[id].k==='book'?'Read':IT[id].k==='med'?'Take':IT[id].k==='drink'?'Drink':'Eat'}</span></button>`)).join(''):'<div class="empty">Your bag is empty. Visit a shop and buy something.</div>';
  nav.innerHTML=(PEACE()?btn('j_phone','📱 Call a taxi'):'')+btn('close','Close bag');return}
 if(SHP.k==='guns'||SHP.k==='armory')return gunRender(L,T,S,nav,btn);
 const sh=MSHOPS[SHP.k];T.textContent=sh.n;S.innerHTML=`Coins: <b>${coins}</b> · Bag: ${bagCount()} item${bagCount()===1?'':'s'} · press <kbd>${KN('bag')}</kbd> for your bag`;
 L.innerHTML=sh.i.map(id=>{const t=IT[id],own=t.k==='book'&&BAG[id];return row(id,`<button class="upb" type="button" data-a="buy" data-i="${id}" ${own||coins<t.p?'disabled':''}><span>${own?'Owned':'Buy'}</span><em>${t.p} coins</em></button>`)}).join('');
 nav.innerHTML=btn('bag','Open bag')+btn('close','Leave')}
function homeRender(L,T,S,nav,btn,row){homeLoad();const nOf=o=>Object.values(o).reduce((a,b)=>a+b,0),rw=(id,n,b)=>{const t=IT[id];return `<div class="ur"><div class="ui" style="font-size:38px;text-align:center">${t.ic}</div><div class="un"><b>${t.n}${n>1?' · ×'+n:''}</b><small>${t.d}</small></div><div class="ub">${b}</div></div>`};
 if(SHP.v==='shelf'){const ids=Object.keys(IT).filter(i=>LIB.has(i));T.textContent='Your bookshelf';S.textContent=ids.length+' of '+Object.keys(IT).filter(i=>IT[i].k==='book').length+' books · every book you buy is kept here for good';
  L.innerHTML=ids.length?ids.map(id=>row(id,`<button class="upb" type="button" data-a="readlib" data-i="${id}"><span>Read</span></button>`)).join(''):'<div class="empty">Your shelf is empty. Buy books at a Bookshop and they will appear here.</div>';nav.innerHTML=btn('close','Close');return}
 const bag=Object.keys(BAG).filter(i=>BAG[i]>0&&IT[i].k!=='book'),st=Object.keys(HST).filter(i=>HST[i]>0&&IT[i]);T.textContent='Storage chest';S.textContent='Things stored here stay here, even after you start a new run';
 const rowB=(id,n,a,lbl)=>rw(id,n,`<button class="upb" type="button" data-a="${a}" data-i="${id}"><span>${lbl}</span></button>`);
 L.innerHTML='<div class="shh">In your bag · '+nOf(Object.fromEntries(bag.map(i=>[i,BAG[i]])))+'</div>'+(bag.length?bag.map(id=>rowB(id,BAG[id],'store','Store')).join(''):'<div class="empty">Nothing to store. Books go on your bookshelf.</div>')
  +'<div class="shh">In the chest · '+nOf(Object.fromEntries(st.map(i=>[i,HST[i]])))+'</div>'+(st.length?st.map(id=>rowB(id,HST[id],'take','Take')).join(''):'<div class="empty">The chest is empty.</div>');
 nav.innerHTML=btn('close','Close')}
function shopAct(a,id){if(a==='close'){closeUpg();return}if(a.startsWith('d_')){decAct(a,id);return}if(a.startsWith('k_')){akAct(a,id);return}if(a.startsWith('c_')){csAct(a,id);return}if(a==='g_buy'){gunBuy(id);return}if(a==='g_ammo'){gunAmmo([id]);return}if(a==='g_ammoAll'){gunLoad();gunAmmo([...GOWN]);return}if(a.startsWith('j_')){if(a==='j_phone'){if(ZN.on){msg('No taxis tonight','The drivers are hiding from the zombies',2.2);return}SHP.v='jb_taxi';SHP.note='';shopRender();return}jobAct(a,id);return}
 if(a==='store'||a==='take'){homeLoad();const from=a==='store'?BAG:HST,to=a==='store'?HST:BAG;if(!from[id])return;if(--from[id]<=0)delete from[id];to[id]=(to[id]||0)+1;homeSave();SHP.note=(a==='store'?'Stored ':'Took ')+IT[id].n+'.';shopRender();return}
 if(a==='readlib'){homeLoad();if(!LIB.has(id))return;SHP.v='read';SHP.id=id;SHP.pg=0;SHP.ret='shelf';READ.add(id);shopRender();return}
 if(a==='buy'){const t=IT[id];if(!t||coins<t.p||(t.k==='book'&&BAG[id]))return;coins-=t.p;BAG[id]=(BAG[id]||0)+1;if(t.k==='book'){homeLoad();LIB.add(id);homeSave()}sfx.coin();SHP.note='Bought '+t.n+' · '+t.p+' coins. '+pick(['Thank you!','Enjoy!','Come again!','Good choice!'])}
 else if(a==='use'){const t=IT[id];if(!t||!BAG[id])return;if(t.k==='book'){SHP.v='read';SHP.id=id;SHP.pg=0;SHP.ret='bag';READ.add(id)}
  else{if(--BAG[id]<=0)delete BAG[id];if(t.heal)P.hp=Math.min(P.mhp,P.hp+t.heal);if(t.spd){mSpd.k=t.spd[0];mSpd.t=t.spd[1]}sfx.swap();SHP.note=t.tx+(t.heal?' Health restored.':'')+(t.spd?' Speed boost for '+t.spd[1]+' s.':'')}}
 else if(a==='bag'){SHP.v='bag';SHP.note=''}else if(a==='back'){SHP.v=SHP.ret||'bag';SHP.note=''}
 else if(a==='prev'){if(SHP.pg>0)SHP.pg--}else if(a==='next'){if(SHP.pg<IT[SHP.id].pg.length-1)SHP.pg++}
 shopRender()}
$('shop').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;shopAct(b.dataset.a,b.dataset.i)});
