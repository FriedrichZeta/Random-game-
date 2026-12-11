/* ---------- elements ---------- */
var BRW={speed:0,iron:0,fury:0,rev:0,rb:0};
var ELS=(()=>{try{const o=JSON.parse(SV.get('duskEle'));return o&&o.own?o:{own:{},eq:null}}catch(e){return{own:{},eq:null}}})(),eleSkip=false;
const ELE={
 fire:{n:'Fire',c:'#ff6a2b',map:'desert',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.5 12.4c-1.6-4.1-7.2-4.3-5.8-10.2.1-.4-.4-.8-.8-.6C9.3 3.7 6.7 8 8.9 13.6c.2.5-.4.9-.8.6-1.800-1.400-2-3.300-1.800-4.800.1-.5-.6-.8-.9-.3C4.700 10.200 4 11.800 4 14.400c.4 5.600 5.100 7.300 6.800 7.500 2.400.3 5.100-.1 7-1.900 2.100-1.900 2.800-5 1.700-7.600zM10.200 17.400c1.400-.4 2.200-1.400 2.400-2.300.3-1.400-1-2.800-.1-5.100.3 1.900 3.300 3 3.300 5.100.1 2.500-2.700 4.700-5.600 2.300z"/></svg>',
  d:L=>[`Attack +${(.6*L).toFixed(1)}%`,`${(5+.25*L).toFixed(1)}% chance to ignite zombies on hit`,`Max mana ${100+10*(L-1)}`,'K Fire Ball · 20 mana','L Fire Armor · 10 mana/s','O Fire Ascent · 30 mana/s','I Fire Black Hole · 100 mana, 10s cooldown']},
 wind:{n:'Wind',c:'#7ff0d0',map:'hospital',svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5"/></svg>',
  d:L=>[`Movement speed +${(.25*L).toFixed(1)}%`,`Fire rate +${(.3*L).toFixed(1)}%`,`Max energy ${400+10*(L-1)}`,'K Gale Blast · 30 energy','L Tornado · 200 energy','O Wind Pressure · 80 energy/s (zombies −80% speed)']},
 water:{n:'Water',c:'#4fa8ff',map:'port',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5C9 7 5.5 10.6 5.5 14.6a6.5 6.5 0 0 0 13 0C18.5 10.6 15 7 12 2.5z"/></svg>',
  d:L=>[`Regenerate ${(.025*L).toFixed(2)}% max HP per second`,`Skill cooldowns ${(.3*L).toFixed(1)}% faster`,`Max mana ${300+8*(L-1)}`,'K Water Ball · 30 mana','L Water Clone · 5 mana/s each, max 4 (each clone has 100 mana and casts Water Ball)','O Ocean Domain · 25 mana/s (enemies −20% defense, −10% attack, −20% speed · you: mana ×1.5, HP regen ×2, +2 free clones)']},
 earth:{n:'Earth',c:'#b0864a',map:'city',svg:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 2.5 20h19zM12 9.2l4.3 7.8H7.7z" fill-rule="evenodd"/></svg>',
  d:L=>[`Max health +${(.8*L).toFixed(1)}%`,`Damage taken −${(.2*L).toFixed(1)}%`,`Max energy ${1000+20*(L-1)}`,'K Earth Ball · 100 energy · sucks in zombies, barrels, cars and buildings, grows, explodes after 5s','L Earth Golem · 500 energy · max 2 · 5000 HP · splits into 2 mini golems (1500 HP) that explode when they fall','O Earthquake · 300 energy · 4.5s quake around you · stuns, launches and spikes zombies, cracks buildings, ends with a final tremor']}},
ELK=['fire','wind','water','earth'],ELMAXL=BALANCE.element.maxLevel,eleCost=L=>BALANCE.element.costBase+L;
const eleLv=id=>ELS.own[id]||0,eleSave=()=>{try{SV.set('duskEle',JSON.stringify(ELS))}catch(e){}};
function eleB(id,per){return ELS.eq===id&&ELS.own[id]?per*ELS.own[id]:0}
function eleDrop(){}
