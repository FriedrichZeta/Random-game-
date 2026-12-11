/* ---------- fire element skills ---------- */
Object.assign(sfx,{
 fireCast(){nz(.32,900,.6,.35);nz(.22,2600,.6,.12,'highpass',.02);tone(260,90,.28,.12,'sawtooth',0,800)},
 fireHit(v=1){nz(.5,3200,.5,.16*v,'highpass');nz(.35,500,.6,.3*v,'lowpass');tone(150,45,.35,.18*v,'sine')},
 fireOn(){tone(90,240,.45,.22,'sawtooth',0,900);nz(.55,800,.5,.32);nz(.5,3600,.6,.1,'highpass',.08)},
 fireOff(){nz(.35,1800,.6,.12,'highpass');tone(300,120,.25,.06,'triangle')},
 fireAsc(){tone(55,160,.7,.32,'sawtooth',0,700);nz(.55,600,.5,.45,'lowpass');nz(.5,500,.5,.3,'lowpass',.35);tone(220,880,.6,.07,'triangle',.1);nz(.5,3000,.6,.12,'highpass',.15)},
 crackle(v=1){if(!ac||AV>AVMAX-6)return;for(let i=0;i<3;i++)nz(.03,rand(2500,6000),3,.045*v,'bandpass',i*rand(.02,.06))},
 nova(){nz(.6,170,.5,1,'lowpass');nz(.6,150,.5,.8,'lowpass',.45);nz(.6,130,.5,.55,'lowpass',.9);nz(.6,110,.5,.3,'lowpass',1.35);tone(70,22,2.2,.6,'sine');nz(.6,1400,.5,.32,'bandpass',.08);tone(420,60,1.3,.14,'sawtooth',.05,900);nz(.6,4000,.5,.1,'highpass',.2)}});
var FIRE={mana:0,max:100,armor:false,asc:false,cd:0,fcd:0,fx:0,rt:0,nm:0};
const fireOn=()=>ELS.eq==='fire'&&eleLv('fire')>0,fireMax=()=>100+10*(Math.max(1,eleLv('fire'))-1),fireRegen=()=>6+.08*eleLv('fire'),
 fireDef=()=>FIRE.asc?.5:FIRE.armor?.3:0,fireLit=()=>FIRE.armor||FIRE.asc,fireBurn=()=>14+.8*eleLv('fire');
const FSK=[
 {id:'ball',n:'Fire Ball',k:'K',key:'KeyK',c:'#ff7a2b',cost:'20',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="14" cy="10" r="5.5"/><path d="M2 21c3-1 5-3 7-6l1.2 1.2C8.5 19 5.5 21 2 21z" opacity=".7"/><path d="M5 17c2-.6 3.5-2 4.800-4l.9.9C9.500 16 7.500 17 5 17z" opacity=".5"/></svg>'},
 {id:'armor',n:'Fire Armor',k:'L',key:'KeyL',c:'#ffb02b',cost:'10/s',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 5v6c0 5 3.400 9.300 8 11 4.600-1.700 8-6 8-11V5z" opacity=".55"/><path d="M12 6c.7 2.300 3.200 3.500 3.200 6.300A3.200 3.200 0 0 1 12 15.500a3.200 3.200 0 0 1-3.200-3.200c0-1.300.6-2.200 1.400-2.900.1 1 .5 1.500 1.100 1.800C11.100 9.500 11.300 7.500 12 6z"/></svg>'},
 {id:'asc',n:'Fire Ascent',k:'O',key:'KeyO',c:'#ff4a1a',cost:'30/s',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.500 17 8h-3.200v4H10.200V8H7z"/><path d="M12 22c-3.600 0-6-2.400-6-5.500 0-2.100 1.300-3.600 2.600-4.800.2 1.400.9 2.200 1.800 2.600C10.100 11.700 10.800 10 12 8.500c1.200 1.500 1.900 3.200 1.600 6.300.9-.4 1.600-1.200 1.800-2.600 1.300 1.200 2.600 2.700 2.600 4.800 0 3.100-2.400 5.500-6 5.500z" opacity=".8"/></svg>'},
 {id:'hole',n:'Fire Black Hole',k:'I',key:'KeyI',c:'#ff5a8a',cost:'100',svg:'<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10.500" ry="3.800" fill="none" stroke="currentColor" stroke-width="2" transform="rotate(-20 12 12)"/><circle cx="12" cy="12" r="5" fill="#0a0410" stroke="currentColor" stroke-width="2"/></svg>'}];
const fskEls=FSK.map(()=>[]);
{const mk=(par,touch)=>FSK.forEach((k,i)=>{const e=document.createElement('div');e.className=(touch?'tb ':'')+'sk fe hide';e.dataset.fe=i;e.style.setProperty('--c',k.c);e.title=k.n+' ('+k.cost+' mana)';
  e.innerHTML=k.svg+'<em class="cd"></em><s></s><i class="fmc">'+k.cost.replace('/s','')+'</i><kbd>'+k.k+'</kbd>';par.appendChild(e);fskEls[i].push({e,cd:e.querySelector('.cd'),s:e.querySelector('s')})});
 mk($('csk'),false);mk($('tfe'),true)}
{const o=$('fireOv');for(let i=0;i<14;i++){const e=document.createElement('i');e.style.left=rand(2,98)+'%';e.style.setProperty('--dx',rand(-60,60)+'px');e.style.animationDuration=rand(1.6,3.2)+'s';e.style.animationDelay=-rand(0,3)+'s';const s=rand(2,5);e.style.width=e.style.height=s+'px';o.appendChild(e)}}

