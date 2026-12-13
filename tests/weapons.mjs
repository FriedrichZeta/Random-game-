// Weapon balance check, no browser needed.
// Reads the weapon table W from index.html and computes each gun's sustained single-target DPS:
//   damage per shot × magazine / (magazine × fire interval + reload time)      (pellets count as damage × pellets)
// Upgrades, perks, headshots, chains, burns and explosions are left out, so this is the floor every gun brings to a lone boss.
// Checks: the Storm Wyrm reaches 250, and every Mythic gun beats every Common and Rare gun.
//
//   node tests/weapons.mjs [folder with index.html]
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const a = html.indexOf('const W={'), b = html.indexOf('\n};', a);
if (a < 0 || b < 0) { console.log('FAIL could not find the weapon table W in index.html'); process.exit(1); }
const W = new Function(`${html.slice(a, b + 3)}return W;`)();
const RAR = ['Starter', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret'];

const dps = d => d.dmg * (d.pel || 1) * d.mag / (d.mag * d.rate + d.rt);
// guns only: melee weapons and class weapons have no magazine
const guns = Object.entries(W).filter(([, d]) => !d.melee).map(([id, d]) => ({ id, n: d.n, r: d.r, dps: dps(d), mx: d.mx }));
guns.sort((p, q) => q.dps - p.dps);
console.log('Sustained single-target DPS (no upgrades, perks or headshots)\n');
console.log('  ' + 'weapon'.padEnd(20) + 'rarity'.padEnd(11) + 'DPS'.padStart(6) + 'reserve'.padStart(9));
for (const g of guns) console.log('  ' + g.n.padEnd(20) + RAR[g.r].padEnd(11) + g.dps.toFixed(0).padStart(6) + String(g.mx).padStart(9));
console.log('');

const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const storm = guns.find(g => g.id === 'storm');
check(storm && storm.dps >= 250, `Storm Wyrm sustained DPS is at least 250 (${storm && storm.dps.toFixed(1)})`);
const myth = guns.filter(g => g.r === 5), low = guns.filter(g => g.r === 1 || g.r === 2);
const weakest = myth.reduce((m, g) => g.dps < m.dps ? g : m), best = low.reduce((m, g) => g.dps > m.dps ? g : m);
check(myth.length >= 2 && weakest.dps > best.dps, `every Mythic gun beats every Common and Rare gun (weakest Mythic ${weakest.n} ${weakest.dps.toFixed(0)} > best Common/Rare ${best.n} ${best.dps.toFixed(0)})`);

console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall weapon checks passed');
process.exit(fails.length ? 1 : 0);
