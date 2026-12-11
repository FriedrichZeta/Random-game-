/* ---------- gacha ---------- */
function rollWeapon(min=1){let t=0;for(let k=min;k<=6;k++)t+=WEIGHTS[k];let r=Math.random()*t,k=min;for(;k<6;k++){r-=WEIGHTS[k];if(r<0)break}const pool=Object.keys(W).filter(i=>W[i].r===k&&!W[i].cls);return pool[Math.random()*pool.length|0]}
function dupM(l){const g=BALANCE.gacha;return 1+g.dup*Math.min(g.dupMax,Math.max(0,(l||1)-1))}
/* pity: spins since the last Mythic or Secret, saved on this device; Training spins do not count */
let PITY=Math.max(0,Math.floor(+LSget('duskPity',0))||0);
function pull(){const g=BALANCE.gacha,id=!TR.on&&PITY>=g.pity-1?rollWeapon(5):rollWeapon();if(!TR.on){PITY=W[id].r>=5?0:PITY+1;LSput('duskPity',PITY)}return id}
function oddsHtml(){const w=WEIGHTS,left=BALANCE.gacha.pity-PITY;return'Odds: '+[1,2,3,4,5,6].map(k=>{const t=RAR[k].n+' '+w[k]+'%';return k>=5?`<b style="color:${RAR[k].c}">${t}</b>`:t}).join(' · ')+`. Duplicate weapons level up (+${Math.round(BALANCE.gacha.dup*100)}% damage, up to Lv ${BALANCE.gacha.dupMax+1}). `+(TR.on?'Training spins do not count toward the guarantee.':`<b>Mythic or better guaranteed within ${left} spin${left===1?'':'s'}.</b>`)}
const card=id=>{const d=W[id];return`<div class="wc${d.r>=6?' sec':d.r>=5?' my':''}" style="--rc:${RAR[d.r].c}">${icon(id)}<b>${d.n}</b><i>${RAR[d.r].n}</i></div>`};
const stat=d=>d.melee?(d.tip||`Damage ${d.dmg} · Melee cleave · Slash direction follows your mouse flick or WASD · Every 3rd swing launches a void wave · Kills heal 4 HP`):`Damage ${d.dmg}${d.pel?' × '+d.pel+' pellets':''} · Magazine ${d.mag}${d.pierce?' · Pierce '+d.pierce:''}${d.boom?' · Area blast':''} · Max ammo ${d.mx+d.mag}${d.tip2?' · '+d.tip2:''}`;
function openChest(){if(state!=='play'||PEACE())return;if(coins<PRICE){msg('Not enough coins',`Need ${PRICE} coins, you have ${coins}`,1.6);sfx.empty();return}
 hideClsRoll();clearTimeout(msg.t);$('msg').innerHTML='';state='gacha';mouseDown=touchFire=adsHeld=adsTog=sprintTog=false;scopeOn=0;$('scope').style.opacity=0;joy.id=look.id=null;joy.x=joy.y=0;$('joy').style.display='none';try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}
 $('gacha').classList.add('on');lidT=1;gIdle()}
function updGB(busy){const od=$('gOdds');if(od)od.innerHTML=oddsHtml();$('gSpin').disabled=busy||coins<PRICE;$('gSpin5').disabled=busy||coins<PRICE*5;$('gOk').disabled=busy;$('gCoins').textContent=coins}
function gIdle(){$('strip').style.transition='none';$('strip').style.transform='translateX(0)';$('strip').innerHTML=Array.from({length:12},()=>card(rollWeapon())).join('');$('gRes').innerHTML='<p class="gp">Choose your spin</p>';updGB(false);$('gSpin5').disabled?$('gSpin').focus():$('gSpin5').focus()}
const WART={storm:'https://d8j0ntlcm91z4.cloudfront.net/user_3NBNo662rCAJOqwJZ2Ld7QSxyl4/hf_20261208_093327_c16ea594-42be-41d9-a546-621f8c1635ef.png'};try{for(const k in WART){const im=new Image();im.src=WART[k]}}catch(e){}
const wart=id=>WART[id]?`<img class="wart" src="${WART[id]}" alt="${W[id].n}" onerror="this.remove()">`:'';
const bestOf=res=>res.reduce((a,b)=>W[b].r>W[a].r?b:a);
function spin(n){n=n===5?5:1;const cost=PRICE*n;if(coins<cost||spin.busy)return;spin.busy=true;coins-=cost;const res=[];for(let i=0;i<n;i++)res.push(pull());const best=bestOf(res),NN=44,IDX=38,ids=[];for(let i=0;i<NN;i++)ids.push(i===IDX?best:rollWeapon());
 const st=$('strip');st.style.transition='none';st.style.transform='translateX(0)';st.innerHTML=ids.map(card).join('');void st.offsetWidth;
 const x=$('reel').clientWidth/2-(IDX*120+56)+rand(-38,38);st.style.transition=`transform ${n===5?2.6:3.2}s cubic-bezier(.12,.72,.1,1)`;st.style.transform=`translateX(${x}px)`;
 $('gRes').innerHTML=n===5?'<p class="gp">Rolling ×5…</p>':'';updGB(true);const D=n===5?2.65:3.05;for(let t=0,k=0;t<D;k++){sfx.tick(t);t+=.04*Math.pow(1.12,k)}
 clearTimeout(spin.t);spin.t=setTimeout(()=>{spin.busy=false;if(n===5)reveal5(res);else reveal(res[0])},n===5?2750:3300)}
function grant(id){const d=W[id],had=inv.includes(id);if(had){lv[id]++;addAmmo(.5,[id])}else{inv.push(id);lv[id]=1;ammoOf[id]=d.mag;resOf[id]=Math.round(d.mx*.6)}return had}
const rcls=d=>d.r>=6?' sec':d.r>=5?' my':'';
function chestFx(r,c){sfx.fanfare(r);burst(new V3(CH.x,1.2,CH.z),r>=6?0xb35bff:0xffc83a,r*8+6,6,1);glow(new V3(CH.x,1.3,CH.z),6+r*3,.8,new THREE.Color(c).getHex())}
function reveal(id){const d=W[id],had=grant(id);equip(id);
 const rc=RAR[d.r].c;$('gRes').innerHTML=`${wart(id)}<div class="big${rcls(d)}" style="--rc:${rc}">${icon(id)}<span class="rn">${RAR[d.r].n}</span><div class="wn">${d.n}${lv[id]>1?' · Lv '+lv[id]:''}</div><p>${had?`Duplicate weapon! Damage up to ${Math.round(dupM(lv[id])*100)}%${d.melee?'':' and extra ammo'}.`:stat(d)}</p></div>`;
 chestFx(d.r,rc);updGB(false);$('gOk').focus()}
function reveal5(res){const info=res.map(id=>{const had=grant(id);return{id,had,lv:lv[id]}}),best=bestOf(res),bi=res.indexOf(best);equip(best);
 $('gRes').innerHTML=(res.includes('storm')?wart('storm'):'')+'<div class="five">'+info.map((o,i)=>{const d=W[o.id];return`<div class="c${rcls(d)}${i===bi?' best':''}" style="--rc:${RAR[d.r].c};animation-delay:${i*.12}s">${icon(o.id)}<i>${RAR[d.r].n}</i><b>${d.n}</b><em class="${o.had?'up':''}">${o.had?'Lv '+o.lv:'NEW'}</em></div>`}).join('')+'</div>';
 chestFx(W[best].r,RAR[W[best].r].c);updGB(false);$('gOk').focus()}
function closeGacha(){$('gacha').classList.remove('on');state='play';lidT=0;lockOn()}
$('gSpin').addEventListener('click',()=>spin(1));$('gSpin5').addEventListener('click',()=>spin(5));$('gOk').addEventListener('click',closeGacha);

