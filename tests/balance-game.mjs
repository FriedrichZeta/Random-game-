// Balance checks inside the running game (Phase 5):
//  - Extreme: the strongest build is held at the attack cap and the damage floor, and the pause screen shows both,
//  - gacha: 3,000 spins never wait more than the pity for a Mythic or Secret, and the chest shows the odds,
//  - Metro City: the arcade prize pool starts full and City goals pay once, no page errors anywhere.
//
//   node tests/balance-game.mjs [folder with index.html]
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

async function start(map, mode, diff) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${map}/${mode}: ${e}`));
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click(`.dc[data-d="${diff}"]`);
  await page.click(`.mc[data-mode="${mode}"]`);
  await page.click(`.mapc[data-m="${map}"]`);
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  return { ctx, page };
}

{
  const { ctx, page } = await start('desert', 'horde', 'extreme');
  const r = await page.evaluate(() => { const b = window.__duskBal; return { m: b.maxBuild(), p: b.pulls(3000), pity: b.B.gacha.pity, odds: b.odds(), stats: b.stats() }; });
  console.log('extreme, strongest build:', JSON.stringify(r.m));
  check(r.m.atkRaw > r.m.cap && Math.abs(r.m.atk - r.m.cap) < 1e-9, `attack held at the Extreme cap (×${r.m.atkRaw.toFixed(2)} → ×${r.m.atk.toFixed(2)})`);
  check(r.m.dmgRaw < r.m.floor && Math.abs(r.m.dmg - r.m.floor) < 1e-9, `damage taken held at the Extreme floor (${Math.round(r.m.dmgRaw * 100)}% → ${Math.round(r.m.dmg * 100)}%)`);
  check(r.stats.length === 2 && /Attack/.test(r.stats[0][0]) && /Damage taken/.test(r.stats[1][0]), `stats screen lists the total bonuses: ${JSON.stringify(r.stats)}`);
  console.log('gacha, 3,000 spins:', JSON.stringify(r.p));
  check(r.p.hi > 0 && r.p.maxGap <= r.pity, `longest wait for a Mythic or Secret is ${r.p.maxGap} spins (pity ${r.pity})`);
  check(/Mythic/.test(r.odds) && /guaranteed/.test(r.odds), 'chest shows the odds for each rarity and the pity');
  await ctx.close();
}
{
  const { ctx, page } = await start('metro', 'survival', 'medium');
  const r = await page.evaluate(() => { const b = window.__duskBal, pool = b.arcade(), before = b.goals(), c0 = before.coins, after = b.goals(12), again = b.goals(12); return { pool, max: b.B.metro.arcade.pool, before: before.done, after: after.done, paid: after.coins - c0, paidAgain: again.coins - after.coins, html: after.html.length }; });
  console.log('metro:', JSON.stringify(r));
  check(r.pool === r.max, `arcade prize pool starts full (${r.pool} chips)`);
  check(r.after.includes('d10') && r.paid >= 250, `City goal "10 deliveries" pays once it is reached (+${r.paid} coins)`);
  check(r.paidAgain === 0, 'a City goal never pays twice');
  check(r.html > 0, 'job board lists the City goals');
  await ctx.close();
}
await browser.close();
server.close();
check(!errors.length, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall in-game balance checks passed');
process.exit(fails.length ? 1 : 0);
