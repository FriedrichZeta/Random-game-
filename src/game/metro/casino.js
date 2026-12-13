/* ---------- Grand Casino games: slots, VIP slots, roulette, blackjack, Wheel of Fortune and the elevator. Bets use your chips ---------- */
const CS_V={slot:1,vip:1,roul:1,bj:1,lift:1,cash:1},SLS=['🍒','🍋','🔔','⭐','💎','7️⃣'],SLW=BALANCE.metro.casino.slotW,SLP=BALANCE.metro.casino.slotPay,WCOST=BALANCE.metro.casino.wheelCost;
let CHIPS=-1,CHIPS_S=-1;const chipsLoad=()=>{if(CHIPS<0){CHIPS=Math.max(0,Math.floor(+LSget('duskChips',0)||0));CHIPS_S=CHIPS}},CHIPV=BALANCE.metro.chipValue;
const CS={wspin:false,bm:{slot:10,vip:500,bj:50},bet:10,reels:[5,5,5],spin:false,tok:0,chip:10,rb:{},rhist:[],rnum:null,bj:null,wrot:0,win:0};
const csF=n=>Math.round(n).toLocaleString('en-US'),csView=()=>state==='upg'&&SHP.v.startsWith('cs_'),csTot=()=>Object.values(CS.rb).reduce((a,b)=>a+b,0);
const slotRoll=()=>{let t=Math.random()*100;for(let i=0;i<6;i++){t-=SLW[i];if(t<0)return i}return 0},slotPay=vip=>vip?SLP.map((p,i)=>i===5?BALANCE.metro.casino.vipTop:p):SLP;
const RDEF=k=>k[0]==='n'?{m:36,t:n=>n===+k.slice(1)}:{red:{m:2,t:n=>REDS.has(n)},black:{m:2,t:n=>n>0&&!REDS.has(n)},odd:{m:2,t:n=>n%2===1},even:{m:2,t:n=>n>0&&n%2===0},low:{m:2,t:n=>n>=1&&n<=18},high:{m:2,t:n=>n>=19},d1:{m:3,t:n=>n>=1&&n<=12},d2:{m:3,t:n=>n>=13&&n<=24},d3:{m:3,t:n=>n>=25}}[k];
const BJR=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],BJS=['♠','♥','♦','♣'],bjCard=()=>({r:Math.random()*13|0,s:Math.random()*4|0}),
 bjVal=h=>{let t=0,a=0;for(const c of h){t+=c.r===0?11:c.r>=9?10:c.r+1;if(c.r===0)a++}while(t>21&&a){t-=10;a--}return t};
function csRefund(){const t=csTot();if(t&&!CS.spin){CHIPS+=t;CS.rb={}}}
function csOpen(k){if(state!=='play')return;chipsLoad();hideClsRoll();SHP.v='cs_'+k;SHP.k='';SHP.npc=null;SHP.note='';CS.tok++;CS.spin=false;CS.win=0;
 if(CS.bm[k])CS.bet=CS.bm[k];if(k==='bj'&&CS.bj&&CS.bj.ph!=='play')CS.bj=null;else if(k==='roul'){CS.rb={};CS.rnum=null}
 state='upg';freezeInput();shopRender();$('shop').classList.add('on');document.body.classList.add('shopOn')}
function csRender(L,T,S,nav,btn){const v=SHP.v.slice(3),hd=`Chips: <b>${csF(CHIPS)}</b>`,pb=(a,t,x='')=>`<button class="btn" type="button" data-a="${a}" ${x}>${t}</button>`,
  chips=(arr,cur,a,lock)=>'<div class="cchips">'+arr.map(b=>`<button type="button" class="cchip${b===cur?' on':''}" data-a="${a}" data-i="${b}" ${lock?'disabled':''}>${csF(b)}</button>`).join('')+'</div>';
 if(v==='slot'||v==='vip'){const vip=v==='vip',pay=slotPay(vip);T.textContent=vip?'VIP slot machine':'Slot machine';S.innerHTML=hd+' · three of a kind wins · two 🍒 return your bet';
  L.innerHTML=`<div class="slotm${vip?' vip':''}"><div class="reels">${CS.reels.map(r=>`<div class="reel">${SLS[r]}</div>`).join('')}</div><div class="cwin">${CS.win>0?'WIN '+csF(CS.win):'&nbsp;'}</div></div>`
   +'<div class="paytab">'+SLS.map((s,i)=>`<span>${s}${s}${s} <b>×${pay[i]}</b></span>`).join('')+'<span>🍒🍒 <b>×1</b></span></div><div class="shh">Bet</div>'+chips(vip?[500,1000,5000]:[10,50,100],CS.bet,'c_bet',CS.spin);
  nav.innerHTML=pb('c_spin',CS.spin?'Spinning…':'SPIN · '+csF(CS.bet),CS.spin||CHIPS<CS.bet?'disabled':'')+btn('close','Leave');return}
 if(v==='roul'){const tot=csTot(),lk=CS.spin?'disabled':'',cl=n=>n===0?'z':REDS.has(n)?'r':'b';T.textContent='Roulette';S.innerHTML=hd+` · on the table: <b>${csF(tot)}</b> · pick a chip, then click your bets`;
  const cell=(k,lab,cls,st)=>`<button type="button" class="rc ${cls}" style="${st}" data-a="c_rb" data-i="${k}" ${lk}>${lab}${CS.rb[k]?`<i>${csF(CS.rb[k])}</i>`:''}</button>`;
  let g=cell('n0','0','z','grid-row:1/4;grid-column:1');for(let c=0;c<12;c++)for(let r=0;r<3;r++){const n=c*3+3-r;g+=cell('n'+n,n,cl(n),`grid-row:${r+1};grid-column:${c+2}`)}
  ['1st 12','2nd 12','3rd 12'].forEach((l,i)=>g+=cell('d'+(i+1),l,'o',`grid-row:4;grid-column:${2+i*4}/span 4`));
  [['low','1–18'],['even','EVEN'],['red','RED'],['black','BLACK'],['odd','ODD'],['high','19–36']].forEach(([k,l],i)=>g+=cell(k,l,'o'+(k==='red'?' r':k==='black'?' b':''),`grid-row:5;grid-column:${2+i*2}/span 2`));
  const n=CS.rnum;L.innerHTML=`<div class="rtop"><div class="rball ${n==null?'':cl(n)}" id="rball">${n==null?'?':n}</div><div class="rhist">${CS.rhist.map(h=>`<span class="${cl(h)}">${h}</span>`).join('')}</div></div><div class="rboard">${g}</div><div class="shh">Chip · numbers pay 35 to 1 · dozens 2 to 1 · colours, odd/even and halves 1 to 1</div>`+chips([10,50,100,500],CS.chip,'c_chip',CS.spin);
  nav.innerHTML=pb('c_rspin',CS.spin?'No more bets…':'SPIN',CS.spin||!tot?'disabled':'')+btn('c_rclr','Clear bets',CS.spin||!tot?'disabled':'')+btn('close','Leave');return}
 if(v==='bj'){const b=CS.bj,play=b&&b.ph==='play',card=(c,h)=>h?'<div class="bjc back"></div>':`<div class="bjc${c.s===1||c.s===2?' red':''}">${BJR[c.r]}${BJS[c.s]}</div>`;T.textContent='Blackjack';S.innerHTML=hd+' · dealer stands on 17 · blackjack pays 3 to 2';
  L.innerHTML=b?`<div class="bjt"><div class="bjl">Dealer · ${b.hide?'?':bjVal(b.d)}</div><div class="bjh">${b.d.map((c,i)=>card(c,b.hide&&i===1)).join('')}</div><div class="bjl">You · ${bjVal(b.p)}${b.bet?' · bet '+csF(b.bet):''}</div><div class="bjh">${b.p.map(c=>card(c)).join('')}</div></div>`
   :'<div class="bjt"><div class="bjh"><div class="bjc back"></div><div class="bjc back"></div></div><div class="bjl">Choose your bet and deal</div></div>';
  if(!play)L.innerHTML+='<div class="shh">Bet</div>'+chips([10,50,100,500],CS.bet,'c_bet',b&&b.ph==='dealer');
  nav.innerHTML=play?pb('c_hit','Hit')+pb('c_stand','Stand')+btn('c_dbl','Double',b.p.length!==2||CHIPS<b.bet?'disabled':''):pb('c_deal','DEAL · '+csF(CS.bet),CHIPS<CS.bet||(b&&b.ph==='dealer')?'disabled':'')+btn('close','Leave');return}
 if(v==='cash'){chipsLoad();T.textContent='Cashier';S.innerHTML=`Coins: <b>${csF(coins)}</b> · Chips: <b>${csF(CHIPS)}</b> · 1 chip = ${CHIPV} coins, both ways`;
  const cb=(a,i,top,sub,dis)=>`<button type="button" class="cashb" data-a="${a}" data-i="${i}" ${dis?'disabled':''}><b>${top}</b><small>${sub}</small></button>`,mx=Math.floor(coins/CHIPV);
  L.innerHTML='<div class="shh">Buy chips with coins</div><div class="cashg">'+[10,100,500,1000].map(n=>cb('c_buy',n,'+'+csF(n)+' chips','−'+csF(n*CHIPV)+' coins',coins<n*CHIPV)).join('')+cb('c_buy','max','Buy max',csF(mx)+' chips',mx<1)+'</div>'
   +'<div class="shh">Cash out chips for coins</div><div class="cashg">'+[10,100,500,1000].map(n=>cb('c_sell',n,'−'+csF(n)+' chips','+'+csF(n*CHIPV)+' coins',CHIPS<n)).join('')+cb('c_sell','all','Cash out all',csF(CHIPS*CHIPV)+' coins',CHIPS<1)+'</div>';
  nav.innerHTML=btn('close','Leave');return}
 if(v==='lift'){T.textContent='Elevator';S.textContent='Choose a floor';L.innerHTML='<div class="lift">'+[2,1,0].map(k=>`<button type="button" class="lbtn" data-a="c_lift" data-i="${k}" ${k===CAS.fl?'disabled':''}><b>${['G','1','2'][k]}</b><span>${['Gaming floor · slots and the bar','Table games · roulette and blackjack','VIP lounge · Wheel of Fortune and VIP slots'][k]}${k===CAS.fl?' · you are here':''}</span></button>`).join('')+'</div>';nav.innerHTML=btn('close','Cancel');return}}
function csSlotSpin(){const vip=SHP.v==='cs_vip',bet=CS.bet,tok=CS.tok;if(CS.spin||CHIPS<bet)return;CHIPS-=bet;CS.spin=true;CS.win=0;SHP.note='';const res=[slotRoll(),slotRoll(),slotRoll()];let stop=0;shopRender();cpSpin(null,1.38,res);
 const draw=()=>{if(tok!==CS.tok||!csView())return;const el=document.querySelectorAll('#shL .reel');CS.reels.forEach((r,k)=>{if(el[k]){el[k].textContent=SLS[r];el[k].classList.toggle('spin',k>=stop)}})};
 const iv=setInterval(()=>{for(let k=stop;k<3;k++)CS.reels[k]=Math.random()*6|0;draw();if(csView())tone(600+Math.random()*400,500,.03,.025,'square')},80);
 [0,1,2].forEach(k=>setTimeout(()=>{stop=k+1;CS.reels[k]=res[k];draw();tone(240,150,.09,.1,'triangle');if(k<2)return;clearInterval(iv);
  const ch=res.filter(r=>r===0).length,m=res[0]===res[1]&&res[1]===res[2]?slotPay(vip)[res[0]]:ch===2?1:0,win=bet*m;CHIPS+=win;CS.win=win;CS.spin=false;
  SHP.note=m>=60?'JACKPOT! You won '+csF(win)+' chips!':m>1?'Winner! +'+csF(win)+' chips':m===1?'Two cherries · your bet comes back':pick(['No luck this time.','So close!','Try again?','The house wins this one.']);
  if(m>1){sfx.coin();if(m>=20)sfx.fanfare(m>=60?4:2)}if(tok===CS.tok&&csView())shopRender()},620+k*380))}
function csRSpin(){const tot=csTot(),tok=CS.tok;if(CS.spin||!tot)return;CS.spin=true;SHP.note='No more bets!';shopRender();CAS.rv=14;
 const n=Math.random()*37|0,pos=ROUL_ORD.indexOf(n),st=30,s0=((pos-st)%37+37)%37;let t=0;
 for(let i=1;i<=st;i++){t+=30+Math.pow(i/st,3)*260;const num=ROUL_ORD[(s0+i)%37],last=i===st;setTimeout(()=>{const e=$('rball');if(e&&tok===CS.tok&&csView()){e.textContent=num;e.className='rball '+(num===0?'z':REDS.has(num)?'r':'b')}if(csView())tone(1700,1500,.02,.03,'triangle');
  if(!last)return;let win=0;for(const[k,a]of Object.entries(CS.rb)){const d=RDEF(k);if(d&&d.t(n))win+=a*d.m}CHIPS+=win;CS.rb={};CS.spin=false;CS.rnum=n;CS.rhist.unshift(n);CS.rhist.length=Math.min(CS.rhist.length,12);
  const col=n===0?'green':REDS.has(n)?'red':'black';SHP.note=`${n} ${col}! `+(win>0?`You win ${csF(win)} chips`+(win>tot?` (+${csF(win-tot)})`:''):'The house takes the table.');if(win>tot)sfx.coin();if(win>=tot*10)sfx.fanfare(3);
  if(tok===CS.tok&&csView())shopRender()},t)}
 /* the wheel model: the ball lands in pocket pos as the last number shows */
 cpRoulSpin(t/1000,pos)}
function csDeal(){if(CS.bj&&CS.bj.ph!=='done'||CHIPS<CS.bet)return;CHIPS-=CS.bet;const b=CS.bj={p:[bjCard(),bjCard()],d:[bjCard(),bjCard()],bet:CS.bet,ph:'play',hide:true};SHP.note='';tone(900,700,.05,.06,'triangle');
 if(bjVal(b.p)===21){b.hide=false;b.ph='done';if(bjVal(b.d)===21){CHIPS+=b.bet;SHP.note='Both have blackjack · push, bet returned'}else{CHIPS+=b.bet*2.5;SHP.note='BLACKJACK! You win '+csF(b.bet*1.5)+' chips';sfx.coin();sfx.fanfare(2)}}}
function csHit(){const b=CS.bj;if(!b||b.ph!=='play')return;b.p.push(bjCard());tone(900,700,.05,.06,'triangle');const v=bjVal(b.p);if(v>21){b.ph='done';b.hide=false;SHP.note='Bust! You lose '+csF(b.bet)+' chips'}else if(v===21)csStand()}
function csDouble(){const b=CS.bj;if(!b||b.ph!=='play'||b.p.length!==2||CHIPS<b.bet)return;CHIPS-=b.bet;b.bet*=2;b.p.push(bjCard());if(bjVal(b.p)>21){b.ph='done';b.hide=false;SHP.note='Bust on the double! You lose '+csF(b.bet)+' chips'}else csStand()}
function csStand(){const b=CS.bj,tok=CS.tok;if(!b||b.ph!=='play')return;b.ph='dealer';b.hide=false;SHP.note='Dealer plays…';
 const step=()=>{if(bjVal(b.d)<17){b.d.push(bjCard());if(csView()&&tok===CS.tok){tone(900,700,.05,.06,'triangle');shopRender()}setTimeout(step,550);return}
  const p=bjVal(b.p),d=bjVal(b.d);b.ph='done';if(d>21||p>d){CHIPS+=b.bet*2;SHP.note=(d>21?'Dealer busts! ':'You win! ')+'+'+csF(b.bet)+' chips';sfx.coin()}else if(p===d){CHIPS+=b.bet;SHP.note='Push · bet returned'}else SHP.note='Dealer wins with '+d+'.';
  if(csView()&&tok===CS.tok)shopRender()};setTimeout(step,500)}
/* Wheel of Fortune: press E at the wheel and the big wheel on the wall spins by itself, no menu. The result appears as a message */
function wheelSpin(){if(CS.wspin||!CAS.ww)return;chipsLoad();if(CHIPS<WCOST){msg('Not enough chips','The wheel costs '+csF(WCOST)+' chips · buy chips at the cashier',2.4);return}
 CHIPS-=WCOST;CS.wspin=true;const n=WSEG.length,sgr=6.2832/n,i=Math.random()*n|0,a0=CAS.ww.rotation.z,tw=((i*sgr-a0)%6.2832+6.2832)%6.2832,a1=a0+6.2832*5+tw+(Math.random()-.5)*sgr*.6,d=5200;
 CAS.w3={a0,a1,t0:performance.now(),d,ti:null};cpWheelSpin(d/1000,i);/* bulbs and pointer (casino-props.js) */msg('Spinning…','Good luck!',2);
 setTimeout(()=>{const m=WSEG[i],win=WCOST*m;CHIPS+=win;CS.wspin=false;if(mapId!=='metro')return;
  if(m>=10)msg('MEGA WIN! ×10','+'+csF(win)+' chips!',3.4);else if(m>1)msg('×'+m+' · You win!','+'+csF(win)+' chips',3);else if(m===1)msg('×1','Your chips come back',2.6);else if(m>0)msg('×'+m,csF(win)+' chips back',2.6);else msg('Zero!','Better luck next spin',2.6);
  if(m>1){sfx.coin();sfx.fanfare(m>=10?4:2)}},d+80)}
function csLift(k){closeUpg();const f=$('sleepFade');f.classList.add('on');tone(660,660,.12,.06,'sine');
 setTimeout(()=>{if(CAS.x==null)return;P.pos.set(CAS.x+4.6,CASL[k],CAS.z-6.4);P.vel.set(0,0,0);P.vy=0;tone(1318,1318,.25,.1,'sine');tone(1046,1046,.4,.1,'sine',.2)},500);setTimeout(()=>f.classList.remove('on'),900)}
function csAct(a,id){const n=+id;
 if(a==='c_buy'||a==='c_sell'){chipsLoad();const buy=a==='c_buy',k=id==='max'?Math.floor(coins/CHIPV):id==='all'?CHIPS:n;
  if(buy){if(k<1||coins<k*CHIPV){SHP.note='Not enough coins.'}else{coins-=k*CHIPV;CHIPS+=k;SHP.note='You bought '+csF(k)+' chips for '+csF(k*CHIPV)+' coins.';sfx.coin();cpCashHop()}}
  else{if(k<1||CHIPS<k){SHP.note='Not enough chips.'}else{CHIPS-=k;coins+=k*CHIPV;SHP.note='You cashed out '+csF(k)+' chips for '+csF(k*CHIPV)+' coins.';sfx.coin();cpCashHop()}}
  shopRender();return}
 if(a==='c_spin')return csSlotSpin();if(a==='c_rspin')return csRSpin();if(a==='c_lift')return csLift(n);
 if(a==='c_bet'){if(!CS.spin&&!(CS.bj&&CS.bj.ph==='dealer'))CS.bet=CS.bm[SHP.v.slice(3)]=n}
 else if(a==='c_chip')CS.chip=n;
 else if(a==='c_rb'){if(CS.spin||!RDEF(id))return;if(CHIPS<CS.chip)SHP.note='Not enough chips for that bet.';else{CHIPS-=CS.chip;CS.rb[id]=(CS.rb[id]||0)+CS.chip;SHP.note='';tone(1400,1200,.04,.05,'triangle')}}
 else if(a==='c_rclr'){csRefund();SHP.note='Bets returned.'}
 else if(a==='c_deal')csDeal();else if(a==='c_hit')csHit();else if(a==='c_stand')csStand();else if(a==='c_dbl')csDouble();
 shopRender()}
