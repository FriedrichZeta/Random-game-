/* ---------- BALANCE: every number that decides how hard the game is and how money flows, in one place.
   Change a value here and the whole game follows. tests/balance.mjs prints these as tables and checks that
   the casino keeps a house edge, the arcade cannot print money and the multiplier caps hold. ---------- */
const BALANCE={
 version:1,
 /* difficulty: zombie health, damage, speed, count and coin multipliers, ammo and healing drops, sprint chance,
    growth per wave, first elite wave, first sprinting-tank wave, and the caps on stacked player bonuses
    (atkCap: highest total attack multiplier from class, perks, element, brew; dmgFloor: least share of damage you still take) */
 diff:{
  easy:   {hp:.7, dmg:.55,spd:.88,cnt:.75,coin:1.3, sc:.7,ammo:1.4, heal:1.6,sprint:.5,grow:.7, elite:6,ts:7,atkCap:6,dmgFloor:.1},
  medium: {hp:1,  dmg:1,  spd:1,  cnt:1,  coin:1,   sc:1, ammo:1,   heal:1,  sprint:1, grow:1,  elite:4,ts:5,atkCap:5,dmgFloor:.15},
  hard:   {hp:1.35,dmg:1.4,spd:1.1,cnt:1.3,coin:.9, sc:1.6,ammo:.85,heal:.75,sprint:1.4,grow:1.25,elite:3,ts:4,atkCap:4,dmgFloor:.2},
  extreme:{hp:1.9,dmg:2.1,spd:1.22,cnt:1.7,coin:.75,sc:3, ammo:.6, heal:.5, sprint:1.8,grow:1.6,elite:2,ts:3,atkCap:3,dmgFloor:.25}},
 /* waves: health and damage grow per wave (times the difficulty's grow) until the knee, then at `late` of that rate;
    coins per zombie grow 10% a wave up to coinMax; zombies per wave and tanks per wave are capped */
 wave:{hp:.15,dmg:.1,knee:30,late:.5,coin:.1,coinMax:5,spd:.035,spdWaves:12,cntBase:4,cntPer:2,cntMax:34,tankFrom:3,tankMax:12,elitePer:.08,eliteMax:.45},
 /* chest gacha: price per spin, rarity weights in % (index = rarity: 1 Common … 5 Mythic, 6 Secret),
    pity (a Mythic or Secret is guaranteed within this many spins), duplicate bonus per level and its level cap */
 gacha:{price:40,weights:[0,49.5,30,14,5,1,.5],pity:60,dup:.25,dupMax:8},
 /* classes: roll odds in %, base health and attack, defense and speed bonuses; skill: the bonuses while the class skill runs */
 classes:{none:{odds:50,hp:100,atk:0,def:0,spd:0},tank:{odds:30,hp:500,atk:0,def:.5,spd:-.1},assassin:{odds:10,hp:250,atk:.6,def:0,spd:.5},
  vampire:{odds:5,hp:300,atk:.3,def:0,spd:.2},demon:{odds:3,hp:800,atk:0,def:0,spd:0},fighter:{odds:2,hp:200,atk:.15,def:.15,spd:0}},
 skill:{tank:{atk:0,def:.8,spd:-.2},fighter:{atk:.2,def:.3,spd:0},assassin:{atk:1,spd:.8}},
 /* perks: value per stack (vita is max health per stack) */
 perks:{swift:.08,hands:.18,rate:.08,power:.1,skin:.08,vita:25,leech:.02,luck:.2},
 /* weapon upgrades: value per level, max level, cost = base + step × level */
 upgrades:{dmg:{v:.15,max:5,base:120,step:110},cap:{v:.2,max:5,base:90,step:80},rof:{v:.1,max:4,base:140,step:120}},
 /* brew machines: price and effect; Phoenix Brandy costs base + step × revives bought */
 brew:{speed:{price:200,v:.3},iron:{price:300,v:.3,hp:250},fury:{price:350,v:.3},rev:{price:500,step:500,max:3}},
 /* elements: bonus per element level while equipped, level cap, credits per level = base + level */
 element:{fireAtk:.006,earthDef:.002,earthHp:.008,windSpd:.0025,windRate:.003,maxLevel:100,costBase:5},
 /* Metro City economy (coins) */
 metro:{start:500,chipValue:10,film:30,
  /* gun shops: guns: sold in every gun shop · armory: extra guns only at Metro Arms · ammo: a full refill of one gun costs
     this share of its price (at least ammoMin) */
  guns:{revolver:350,smg:600,ar:900,sniper:1300},
  armory:{pistol:150,shotgun:500,minigun:2200,plasma:2800,rocket:3500},ammo:.1,ammoMin:15,
  job:{base:25,perM:.5,timeBase:18,timePerM:.26,fastBonus:.5,streakStep:.1,streakMax:5},
  night:{base:150,perKill:3,koShare:.2,koFlat:40},police:{perStar:60,flat:40},
  /* street crime: townsfolk and foot cops have health and drop coin piles; a body lies bodyT s (falling for fallT, sinking for the last sinkT); the car kills a walker above carKill m/s; heatKill is wanted heat per kill (45 = 2 stars, 100 = 3 stars);
     coin piles last pileT s, are picked up on foot within pickR m, and at most pileMax (pileMaxPhone on phones) lie at once, the oldest going first;
     foot cops come from one car per star from footStars, perCar officers each, at most footMax; dmg and acc are indexed by stars */
  crime:{hp:60,hsMul:2,copHp:80,bodyT:30,fallT:.6,sinkT:3,carKill:9,loot:[40,145],rich:[200,410],richP:1/6,copLoot:[20,60],pileT:60,pickR:1.2,pileMax:24,pileMaxPhone:12,refill:4,refillMin:40,
   heatKill:60,heatCop:60,copKillMin:180,footStars:3,footMax:6,footMaxPhone:3,perCar:2,perCarPhone:1,stopR:25,shootR:18,burst:[3,5],shotGap:.12,
   burstGap:[.9,1.4],dmg:[0,0,0,8,6,6],acc:[0,0,0,.45,.4,.4],wasted:{share:.2,cap:5000,min:100}},
  casino:{slotW:[30,25,18,13,9,5],slotPay:[10,12,20,30,60,250],vipTop:500,wheelCost:1000,wheel:[0,1,0,2,0,.5,0,0,0,.5,0,.5,0,1,0,10]},
  /* arcade: entry in chips, payouts, and a prize pool shared by all cabinets that refills over real time,
     so skilled play is rewarded but cannot print unlimited money */
  arcade:{entry:10,pool:300,refill:5,snake:{per:4,max:400},mole:{per:1,at:20,bonus:10},mem:[[10,60],[12,50],[16,30],[20,15],[1e9,8]],brk:{per:1,at:45,bonus:15}},
  /* long-term City goals: reached once each, paid once each */
  goals:[
   {id:'d10',n:'First shift',d:'Make 10 deliveries',k:'jobs',need:10,r:250},
   {id:'d50',n:'Regular courier',d:'Make 50 deliveries',k:'jobs',need:50,r:1000},
   {id:'d200',n:'Courier legend',d:'Make 200 deliveries',k:'jobs',need:200,r:4000},
   {id:'n1',n:'Night watch',d:'Survive a Zombie Night',k:'nights',need:1,r:300},
   {id:'n5',n:'Night veteran',d:'Survive 5 Zombie Nights',k:'nights',need:5,r:1500},
   {id:'n20',n:'Dawn keeper',d:'Survive 20 Zombie Nights',k:'nights',need:20,r:5000},
   {id:'guns',n:'Armed and ready',d:'Own 4 guns',k:'guns',need:4,r:1000},
   {id:'arsenal',n:'Full arsenal',d:'Own every gun sold at Metro Arms',k:'guns',need:9,r:3000},
   {id:'home',n:'Home sweet home',d:'Decorate all 6 spots in your home',k:'decor',need:6,r:1000},
   {id:'key',n:'Key to the City',d:'Earn 100,000 coins from deliveries',k:'earned',need:100000,r:10000}]},
 /* one wave's numbers for a difficulty: multipliers on health, damage and coins, zombies (before mode modifiers), tanks, elite chance */
 curve(df,wave){const w=this.wave,l=Math.max(0,wave-1),g=df.grow,k=Math.min(l,w.knee),x=Math.max(0,l-w.knee);
  return{hp:1+w.hp*g*(k+w.late*x),dmg:1+w.dmg*g*(k+w.late*x),coin:Math.min(w.coinMax,1+w.coin*l),
   count:Math.max(3,Math.round(Math.min(w.cntMax,w.cntBase+w.cntPer*wave)*df.cnt)),
   tanks:wave>=w.tankFrom?Math.round(Math.min(w.tankMax,Math.floor(l/2))*Math.max(.6,df.cnt)):0,
   elite:wave>=df.elite?Math.min(w.eliteMax,(wave-df.elite+1)*w.elitePer):0}}
};
/*END BALANCE*/
const $=id=>document.getElementById(id);
if(!window.THREE){$('mBtn').textContent='Failed to load 3D';$('mSub').textContent='The 3D engine could not be loaded. Check your connection and reload the page.';throw new Error('three missing');}
/* three r128 bug: the PMREM shader chunk #defines short names (v1, m1, r1...) that later chunks use as variable names, so
   Lambert/Phong materials with a baked reflection failed to compile and drew nothing. Undefine them at the end of the chunk. */
{const k='cube_uv_reflection_fragment',c=THREE.ShaderChunk[k],u=['r0','v0','m0','r1','v1','m1','r4','v4','m4','r5','v5','m5','r6','v6','m6'].map(n=>'\t#undef '+n).join('\n');
 if(c&&!c.includes('#undef v1'))THREE.ShaderChunk[k]=c.replace(/#endif\s*$/,u+'\n#endif')}
