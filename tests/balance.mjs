// Balance report for Dusk Arena, no browser needed.
// Reads the BALANCE object from index.html, prints the tables used in the Phase 5 PR and checks the rules that keep the game fair:
//  - stacked attack and defense bonuses stay under each difficulty's cap and floor,
//  - the gacha pity guarantees a Mythic or Secret within `pity` spins,
//  - every casino game returns less than it takes, and the arcade can't pay out more than its prize pool,
//  - waves 1 to 100 get harder on every difficulty, and harder difficulties are always harder.
//
//   node tests/balance.mjs [folder with index.html]
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const a = html.indexOf('const BALANCE='), b = html.indexOf('/*END BALANCE*/');
if (a < 0 || b < 0) { console.log('FAIL BALANCE object not found'); process.exit(1); }
const B = new Function(html.slice(a, b) + ';return BALANCE')();
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const f = (v, d = 2) => (+v).toFixed(d);
const table = (head, rows) => { console.log('| ' + head.join(' | ') + ' |'); console.log('|' + head.map(() => '---').join('|') + '|'); for (const r of rows) console.log('| ' + r.join(' | ') + ' |'); console.log(''); };
const DIFFS = ['easy', 'medium', 'hard', 'extreme'];

// 1. Difficulty table
console.log('\n## Difficulty');
table(['', ...DIFFS], ['hp', 'dmg', 'spd', 'cnt', 'coin', 'grow', 'atkCap', 'dmgFloor'].map(k => [k, ...DIFFS.map(d => B.diff[d][k])]));

// 2. Wave curve per difficulty (health and damage include the difficulty multiplier)
console.log('## Waves 1 to 100 (zombie health ×, damage ×, zombies, tanks, elite chance)');
const WAVES = [1, 5, 10, 20, 30, 50, 75, 100];
for (const d of DIFFS) {
  const df = B.diff[d];
  console.log(`### ${d}`);
  table(['wave', 'health ×', 'damage ×', 'zombies', 'tanks', 'elite %', 'coins ×'], WAVES.map(w => { const c = B.curve(df, w); return [w, f(c.hp * df.hp), f(c.dmg * df.dmg), c.count, c.tanks, Math.round(c.elite * 100), f(c.coin * df.coin)]; }));
  // old formula for comparison: linear growth with no knee, tanks floor((w-1)/2) × count with no cap, coins with no cap
  const old = w => ({ hp: (1 + .15 * df.grow * (w - 1)) * df.hp, tanks: w >= 3 ? Math.floor((w - 1) / 2) * Math.max(.6, df.cnt) : 0 });
  console.log(`old formula at wave 100: health ×${f(old(100).hp)}, tanks ${Math.round(old(100).tanks)}`);
  let prev = null, up = true;
  for (let w = 1; w <= 100; w++) { const c = B.curve(df, w); if (prev && (c.hp < prev.hp || c.dmg < prev.dmg || c.count < prev.count || c.tanks < prev.tanks)) up = false; prev = c; }
  check(up, `${d}: health, damage, zombies and tanks never drop from wave 1 to 100`);
  check(B.curve(df, 100).tanks <= Math.ceil(B.wave.tankMax * Math.max(.6, df.cnt)), `${d}: tanks per wave are capped`);
  for (let w = 1; w <= 30; w++) { const c = B.curve(df, w); if (Math.abs(c.hp - (1 + .15 * df.grow * (w - 1))) > 1e-9) { check(false, `${d}: wave ${w} health matches the old curve up to wave 30`); break; } if (w === 30) check(true, `${d}: waves 1 to 30 keep the old health curve`); }
}
for (const w of [1, 10, 30, 60, 100]) for (let i = 1; i < DIFFS.length; i++) {
  const lo = B.diff[DIFFS[i - 1]], hi = B.diff[DIFFS[i]], cl = B.curve(lo, w), ch = B.curve(hi, w);
  if (!(ch.hp * hi.hp > cl.hp * lo.hp && ch.dmg * hi.dmg > cl.dmg * lo.dmg)) check(false, `wave ${w}: ${DIFFS[i]} is harder than ${DIFFS[i - 1]}`);
}
check(true, 'each difficulty is harder than the one below it at waves 1, 10, 30, 60 and 100');

// 3. Stacked multipliers: the strongest build the game allows, before and after the caps
console.log('\n## Stacked bonuses (strongest build: assassin with skill, Power ×8, Fire Lv100, Fury Brew; tank with skill, Skin ×5, Iron Brew, Earth Lv100)');
const C = B.classes, S = B.skill, P = B.perks, E = B.element, BR = B.brew;
const atkRaw = (1 + C.assassin.atk + S.assassin.atk) * (1 + P.power * 8) * (1 + E.fireAtk * E.maxLevel) * (1 + BR.fury.v);
const defRaw = (1 - C.tank.def) * (1 - S.tank.def) * Math.pow(1 - P.skin, 5) * (1 - BR.iron.v) * (1 - E.earthDef * E.maxLevel);
table(['difficulty', 'attack before cap', 'attack cap', 'damage taken before floor', 'damage taken floor'], DIFFS.map(d => [d, '×' + f(atkRaw), '×' + B.diff[d].atkCap, Math.round(defRaw * 100) + '%', Math.round(B.diff[d].dmgFloor * 100) + '%']));
check(DIFFS.every((d, i) => i === 0 || B.diff[d].atkCap < B.diff[DIFFS[i - 1]].atkCap), 'attack cap gets lower on harder difficulties');
check(DIFFS.every((d, i) => i === 0 || B.diff[d].dmgFloor > B.diff[DIFFS[i - 1]].dmgFloor), 'damage floor gets higher on harder difficulties');
check(atkRaw > B.diff.extreme.atkCap, `the strongest build hits the Extreme attack cap (×${f(atkRaw)} → ×${B.diff.extreme.atkCap})`);
const dup = l => 1 + B.gacha.dup * Math.min(B.gacha.dupMax, Math.max(0, l - 1));
check(dup(1000) === 1 + B.gacha.dup * B.gacha.dupMax, `duplicate weapon bonus stops at ×${f(dup(1000))}`);

// 4. Gacha odds and pity
console.log('\n## Gacha');
const Wt = B.gacha.weights, tot = Wt.reduce((s, v) => s + v, 0), names = ['', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret'];
table(['rarity', 'chance'], Wt.map((v, i) => [names[i], f(v / tot * 100, 1) + '%']).slice(1));
check(Math.abs(tot - 100) < 1e-9, 'rarity chances add up to 100%');
const pHi = (Wt[5] + Wt[6]) / tot, N = B.gacha.pity;
let ePity = 0; for (let k = 1; k <= N; k++) ePity += k * (k < N ? Math.pow(1 - pHi, k - 1) * pHi : Math.pow(1 - pHi, N - 1));
console.log(`Mythic or Secret: ${f(pHi * 100, 1)}% a spin, ${f(1 / pHi, 1)} spins on average without pity, ${f(ePity, 1)} with pity ${N}; worst case ${N} spins = ${N * B.gacha.price} coins`);
check(ePity < 1 / pHi, 'pity lowers the average spins to a Mythic or Secret');
// simulation of the in-game rule (pull forces Mythic+ when PITY >= pity-1)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let pity = 0, gap = 0, maxGap = 0, hits = 0;
for (let i = 0; i < 200000; i++) { let r; if (pity >= N - 1) r = 5; else { let x = rnd() * tot; r = 1; for (let j = 1; j < Wt.length; j++) { x -= Wt[j]; if (x < 0) { r = j; break; } } } gap++; if (r >= 5) { hits++; maxGap = Math.max(maxGap, gap); gap = 0; pity = 0; } else pity++; }
check(maxGap <= N, `200,000 simulated spins: longest wait for a Mythic or Secret is ${maxGap} (pity ${N})`);

// 5. Casino return to player (below 1 means the house keeps a share over time)
console.log('\n## Casino (return per chip bet)');
const cs = B.metro.casino, sw = cs.slotW.reduce((s, v) => s + v, 0);
// three of a kind pays the table; exactly two cherries (symbol 0) return the bet
const pc = cs.slotW[0] / sw, twoCherries = 3 * pc * pc * (1 - pc);
const slot = cs.slotW.reduce((s, w, i) => s + Math.pow(w / sw, 3) * cs.slotPay[i], 0) + twoCherries;
const vipPay = cs.slotPay.slice(0, -1).concat(cs.vipTop), vip = cs.slotW.reduce((s, w, i) => s + Math.pow(w / sw, 3) * vipPay[i], 0) + twoCherries;
const wheel = cs.wheel.reduce((s, v) => s + v, 0) / cs.wheel.length, roul = 36 / 37;
table(['game', 'return'], [['Slots', f(slot, 3)], ['VIP slots', f(vip, 3)], ['Wheel', f(wheel, 3)], ['Roulette (single zero)', f(roul, 3)], ['Blackjack (3:2, no split)', '≈0.99']]);
check([slot, vip, wheel, roul].every(v => v < 1), 'every casino game returns less than it takes');
check(B.metro.chipValue > 0, `chips buy and sell at the same price (${B.metro.chipValue} coins), so there is no exchange profit`);

// 6. Arcade prize pool
const ar = B.metro.arcade;
console.log(`\n## Arcade\nPrize pool ${ar.pool} chips, refills ${ar.refill} a minute = at most ${ar.refill * 60} chips (${ar.refill * 60 * B.metro.chipValue} coins) an hour after the first full pool`);
check(ar.pool > 0 && ar.refill * 60 * B.metro.chipValue <= 5000, 'arcade pays out at most 5,000 coins an hour after the first pool');

// 7. Metro City income per hour versus prices
console.log('\n## Metro City income per hour (estimates)');
// Assumptions: the job board is in one place, so each delivery is a trip there and back on foot at sprint speed (10.5 m/s),
// streets make the walk 1.3 times the straight distance, 8 s at the board, the streak bonus is full.
const jb = B.metro.job, deliveries = [];
for (const d of [50, 115, 225]) {
  const t0 = jb.timeBase + jb.timePerM * d, there = 1.3 * d / 10.5, fast = Math.max(0, 1 - there / t0), cycle = 2 * there + 8;
  const pay = Math.round((jb.base + jb.perM * d) * (1 + jb.fastBonus * fast) * (1 + jb.streakStep * jb.streakMax));
  deliveries.push([d, pay, f(cycle, 0) + ' s', Math.round(pay * 3600 / cycle)]);
}
table(['distance m', 'pay (speed bonus, full streak)', 'round trip', 'coins an hour'], deliveries);
const nt = B.metro.night, night = nt.base + nt.perKill * 60;
const sinks = Object.values({ ...B.metro.guns, ...B.metro.armory }).reduce((s, v) => s + v, 0);
console.log(`Zombie Night: about ${night} coins for a night with 60 kills. Gun shop total: ${sinks} coins. City goals pay ${B.metro.goals.reduce((s, g) => s + g.r, 0)} coins in all; the last one needs ${B.metro.goals.at(-1).need.toLocaleString('en-US')} coins earned from deliveries.`);
check(B.metro.goals.find(g => g.id === 'arsenal')?.need === Object.keys({ ...B.metro.guns, ...B.metro.armory }).length, 'the Full arsenal goal needs every gun sold at Metro Arms');
check(B.metro.goals.length >= 6 && new Set(B.metro.goals.map(g => g.id)).size === B.metro.goals.length, 'City goals have unique ids');

// 8. Street crime (Metro City): killing townsfolk and taking the coin piles they drop
console.log('\n## Street crime');
{
const C = B.metro.crime, deliv = deliveries[1][3];   // the 115 m row of the income table above, reused, not recomputed
const perKill = (1 - C.richP) * (C.loot[0] + C.loot[1]) / 2 + C.richP * (C.rich[0] + C.rich[1]) / 2;
// crimeCycle: seconds per kill. Assumptions (need a playtest measurement later): 4 s to find a walker in view, 2 s to shoot
// (a 60 hp walker, a few shots), 3 s to walk to the pile and take it, 6 s of police pressure (cover, reloading, dodging cops
// at 3+ stars). A crowd of about 12 walkers is near you; once it is gone you wait for the refill (one walker back every
// C.refill s), amortised over those 12 kills: crowd * refill / crowd = refill s per kill.
const crimeCycle = C => {
  const find = 4, shoot = 2, walk = 3, pressure = 6, crowd = 12, wait = crowd * C.refill / crowd;
  console.log(`Seconds per kill: find ${find} + shoot ${shoot} + walk to the pile ${walk} + police pressure ${pressure} + refill wait ${f(wait, 1)} (refill ${C.refill} s each, ${crowd} walkers near you) = ${f(find + shoot + walk + pressure + wait, 1)}`);
  return find + shoot + walk + pressure + wait;
};
const killsH = 3600 / crimeCycle(C), crimeH = perKill * killsH;
console.log(`Loot per kill ${f(perKill, 1)} coins, ${f(killsH, 0)} kills an hour, crime ${Math.round(crimeH)} coins an hour vs deliveries ${deliv} (${f(crimeH / deliv, 2)}x)`);
check(crimeH >= 1.2 * deliv && crimeH <= 2 * deliv, 'crime pays 1.2x to 2x deliveries');
const wastedMax = Math.min(C.wasted.cap, 1e9 * C.wasted.share);
check(wastedMax === 5000 && C.wasted.share === .2 && C.wasted.min === 100, 'Wasted takes 20%, capped at 5,000, at least 100');
const mins = wastedMax / (crimeH / 60);
check(mins >= 5 && mins <= 20, `one capped Wasted costs 5-20 minutes of crime (${mins.toFixed(1)})`);
const mb = (C.burst[0] + C.burst[1]) / 2, avgShotsPerSec = mb / (mb * C.shotGap + (C.burstGap[0] + C.burstGap[1]) / 2);
// foot cops shooting at s stars: one car per star from 3 stars, perCar officers each, capped at footMax
const copsAt = s => s < C.footStars ? 0 : Math.min(C.footMax, (s - 2) * C.perCar);
const ttd = s => 100 / (C.dmg[s] * C.acc[s] * avgShotsPerSec * copsAt(s));   // base player, 100 hp, standing still
const rows = [3, 4, 5].map(s => [s, copsAt(s), C.dmg[s], C.acc[s], f(ttd(s), 1) + ' s']);
table(['stars', 'foot cops', 'dmg', 'acc', 'time to die'], rows);
check(ttd(3) >= 4 && ttd(3) <= 6 && ttd(5) >= 2 && ttd(5) <= 3, `time to die at 3 and 5 stars (${f(ttd(3), 1)} s, ${f(ttd(5), 1)} s)`);
check(C.heatKill >= 45 && C.heatKill < 100 && 2 * C.heatKill >= 100, 'one kill gives 2 stars, two kills give 3');
}

console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall balance checks passed');
process.exit(fails.length ? 1 : 0);
