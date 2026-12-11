// Zombie AI check for Dusk Arena (Phase 4). For each map it starts a Horde run (zombies keep coming; Metro City: Survival with Zombie Night), then runs the game's own
// update loop for a fixed stretch of game time without drawing (window.__duskAI.bench), with the player
// standing still and unhurt. Zombies that reach the player are removed, so waves keep coming. It reports how
// long zombies take to reach the player, how often they get stuck, where they spawn, and (Metro City,
// during Zombie Night) how long zombies spend inside moving cars. Each map runs twice: with the old AI
// (classic) and with the new one, in the same build, so the numbers compare like for like.
// A director run holds the player's health at 30% for a stretch, to check that new zombies hold back.
// A Boss Rush run checks that every big boss attack is announced at least 0.8 s ahead and that phase two starts.
//
//   node tests/ai.mjs [folder with index.html]      (default: this repository)
//   AI_MAPS=city,metro AI_SECONDS=60 node tests/ai.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const MAPS = (process.env.AI_MAPS || 'desert,city,hospital,port,metro').split(',');
const SEC = +(process.env.AI_SECONDS || 120);
const server = await serve(ROOT);
const browser = await launch();
const errors = [];
let failed = false;

async function run(map, mode, opts) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  // Same random numbers for the old and the new AI, so both runs start from the same spawns.
  await ctx.addInitScript(() => { let a = 1234567; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${map}/${mode}: ${e}`));
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click(`.mc[data-mode="${mode}"]`);
  await page.click(`.mapc[data-m="${map}"]`);
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  const r = await page.evaluate(([s, o]) => window.__duskAI.bench(s, o), [opts.sec || SEC, opts]);
  if (process.env.AI_DUMP && process.env.AI_DUMP.split(',').includes(map)) r.dump = await page.evaluate(() => window.__duskAI.dump ? window.__duskAI.dump() : []);
  await ctx.close();
  return r;
}

const fmt = (r, map) => `zombies ${r.zombies}, reached ${r.reached} (median ${r.reachMedian}s, mean ${r.reachMean}s), stuck ${r.stuckPerZombie}/zombie, ` +
  `spawns ${r.spawns} (closest ${r.minSpawnDist} m, under 12 m ${r.spawnsUnder12m}, in view ${r.spawnsInView})` +
  (map === 'metro' ? `, deep inside cars ${r.carOverlapSec} zombie·s` : '');

// Pathing: old and new AI with the director switched off in both, so only movement differs.
// "stuck" counts zombies held in place for half a second more than 6 m from the player (walls, cars), not the queue around the player.
for (const map of MAPS) {
  for (const classic of [true, false]) {
    const r = await run(map, map === 'metro' ? 'survival' : 'horde', { classic, dir: false });
    console.log(`${map.padEnd(9)} ${classic ? 'old AI' : 'new AI'}  ${fmt(r, map)}`);
    if (r.dump) console.log('  zombies left (type, distance, x y z, speed, wall, flow, flags):\n    ' + r.dump.join('\n    '));
    if (!classic && r.spawnsUnder12m > 0) { failed = true; console.log(`  FAIL: ${r.spawnsUnder12m} spawn(s) closer than 12 m to the player`); }
  }
}
// Director: new AI, the player's health held at 30% for a stretch in the middle of the run.
console.log('');
for (const map of (process.env.AI_DIR_MAPS || 'desert,port,metro').split(',')) {
  const r = await run(map, map === 'metro' ? 'survival' : 'horde', { lowHp: true });
  console.log(`${map.padEnd(9)} director  ${JSON.stringify(r.director)} seconds by mode, spawns during the breather ${r.spawnsWhileRelax}, spawns in view ${r.spawnsInView}, closest spawn ${r.minSpawnDist} m`);
  if (!r.director.relax) { failed = true; console.log('  FAIL: no breather while health was held at 30%'); }
  if (r.spawnsWhileRelax > 0) { failed = true; console.log(`  FAIL: ${r.spawnsWhileRelax} zombie(s) spawned during the breather`); }
}
const b = await run('desert', 'bossrush', { boss: true, sec: 90 });
console.log(`\nboss rush (desert, boss hurt 9% every 4 s): big attacks ${b.bossAttacks}, shortest warning ${b.bossMinWarning}s, phase reached ${b.bossPhase}`);
if (!b.bossAttacks || b.bossMinWarning < 0.8) { failed = true; console.log('  FAIL: a big boss attack had less than 0.8 s of warning, or none happened'); }
if (b.bossPhase < 1) { failed = true; console.log('  FAIL: boss phase two never started'); }

await browser.close();
server.close();
if (errors.length) { console.log('\nPage errors:\n  ' + errors.join('\n  ')); failed = true; }
if (failed) process.exitCode = 1;
