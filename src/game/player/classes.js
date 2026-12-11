/* ---------- classes ---------- */
const CLK=['none','tank','assassin','vampire','demon','fighter'],CLW=CLK.map(k=>[k,BALANCE.classes[k].odds]),
 ics={shield:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5z"/></svg>',
  rage:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l4.5 5.5H13V15h-2V7.5H7.5zM5 17h14v3H5z"/></svg>',
  blades:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 4l11 11M20 4 9 15M13 18l3.5 3.5M11 18l-3.5 3.5"/></svg>',
  clones:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="7" r="3"/><path d="M2 21c0-4 2.5-7 6-7s6 3 6 7z"/><circle cx="17" cy="9" r="2.4" opacity=".6"/><path d="M13 21c0-3 1.7-5.5 4-5.5s4 2.5 4 5.5z" opacity=".6"/></svg>',
  orb:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s6.5 7.3 6.5 12.2a6.5 6.5 0 01-13 0C5.5 9.3 12 2 12 2z"/></svg>',
  demon:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 2c0 5.5 2.4 9 6 10l-1.5 4h9L15 12c3.6-1 6-4.5 6-10-2.5 2.3-5 3.3-7.5 3.3h-3C8 5.3 5.5 4.3 3 2zM9 18h6v4H9z"/></svg>'},
 CL={
 none:{n:'No Class',c:'#c9c2b6',sk:[],perks:['No bonuses and no special skills','Pure skill. Good luck!']},
 tank:{n:'Tank',c:'#4fa3ff',sk:[{n:'Iron Fortress',cd:75,c:'#4fa3ff',svg:ics.shield}],
  perks:['Health 500','Defense +50%','Movement speed −10%','<b>Iron Fortress</b> [{1}]: defense 80% for 30s, but movement −20%']},
 fighter:{n:'Fighter',c:'#ff8a3a',sk:[{n:'Berserker',cd:75,c:'#ff8a3a',svg:ics.rage}],
  perks:['Health 200 · Attack +15% · Defense +15%','Special weapon: <b>Titan Greatsword</b>','<b>Berserker</b> [{1}]: health 300, attack +20%, defense 30% for 30s']},
 assassin:{n:'Assassin',c:'#b07bff',sk:[{n:'Shadow Frenzy',cd:40,c:'#b07bff',svg:ics.blades},{n:'Shadow Clones',cd:30,c:'#8f8bff',svg:ics.clones}],
  perks:['Health 250 · Speed +50% · Attack +60%','Special weapon: <b>Shadow Twin Blades</b>','<b>Shadow Frenzy</b> [{1}]: attack +100%, speed +80% and an 80% chance to dodge every hit (no damage) for 40s','<b>Shadow Clones</b> [{2}]: two shadows that never fade. 500 HP, +200 each wave up to 5000. They hit as hard as your strongest weapon. Use again to heal or revive them']},
 vampire:{n:'Vampire',c:'#ff2a4a',sk:[{n:'Blood Orb',cd:90,c:'#ff2a4a',svg:ics.orb}],
  perks:['Health 300 · Attack +30% · Speed +20%','Every kill heals 20% of your max health','<b>Blood Orb</b> [{1}]: turn into an untouchable red orb for 30s and drain zombies to heal yourself']},
 demon:{n:'Demon',c:'#ff4a1a',sk:[{n:'Summon Demon',cd:100,c:'#ff4a1a',svg:ics.demon}],
  perks:['Health 800','Every kill: +10 max health, permanent (up to 10,000)','<b>Summon Demon</b> [{1}]: a 1000 HP demon fights for you. Zombies it kills join your side']}};
for(const k in CL)Object.assign(CL[k],BALANCE.classes[k]);/* odds, health, attack, defense and speed live in BALANCE.classes */
let pCls='none',clT=0,orbT=0,dmnK=0,crTimer=0,crTok=0;
const DM={a:null},allies=[],_c2=new V3(),_c3=new V3(),MAXT=8;let allyKill=false;
function rollCls(){let r=Math.random()*100;for(const[k,w]of CLW){r-=w;if(r<0)return k}return'none'}
function clS(){const c=CL[pCls],k=BALANCE.skill[pCls];if(clT>0&&k)return{atk:k.atk,def:k.def!=null?k.def:c.def,spd:k.spd};return c}
const PB=BALANCE.perks,BB=BALANCE.brew,BE=BALANCE.element;
/* stacked bonuses are capped per difficulty (BALANCE.diff atkCap and dmgFloor), so Extreme stays hard however a build stacks */
const atkRaw=()=>(1+clS().atk)*(1+PB.power*(PRK.power||0))*(1+eleB('fire',BE.fireAtk))*(BRW.fury?1+BB.fury.v:1),atkM=()=>Math.min(DF.atkCap,atkRaw()),
 defRaw=()=>(1-clS().def)*(1-PB.skin*(PRK.skin||0))*(1-eleB('earth',BE.earthDef))*(BRW.iron?1-BB.iron.v:1)*(1-fireDef()),dmgM=()=>Math.max(DF.dmgFloor,defRaw()),
 spdM=()=>(1+clS().spd)*(orbT>0?1.35:1)*(1+PB.swift*(PRK.swift||0))*(1+eleB('wind',BE.windSpd))*(BRW.speed?1+BB.speed.v:1)*(FIRE.asc?1.3:1)*(EBX.slow>0?.55:1),rateM=()=>1/((1+PB.rate*(PRK.rate||0))*(1+eleB('wind',BE.windRate))*(BRW.fury?1+BB.fury.v:1));
