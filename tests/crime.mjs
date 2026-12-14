// Street crime (Metro City): townsfolk can be killed, bodies lie then go, and the crowd refills.
//  - walkers take damage and die (headshots count double); one kill gives 2 stars,
//  - shopkeepers and indoor staff never die,
//  - a body lies bodyT seconds, then is removed, and the crowd refills to its normal size,
//  - Zombie Night clears the bodies and nobody dies during it,
//  - bodies add no draw calls, and coin piles at most the two pile meshes (same camera, with and without them),
//  - a kill drops one coin pile (amount in the BALANCE range for that walker), walking onto it picks it up, the car does not,
//  - piles vanish after pileT, and kills and pickups leave no geometry or texture behind.
//
//   node tests/crime.mjs [folder with index.html]
//   CRIME_SHOTS=folder   also save review screenshots there (a body on the pavement, desktop and phone)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.CRIME_SHOTS || '';
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(label, phone) {
  const ctx = await browser.newContext(phone
    ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
    : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', e => errors.push(`${label}: ${e}`));
  page.on('console', m => { if (m.type() === 'error' && isShaderError(m.text())) errors.push(`${label}: ${m.text().slice(0, 200)}`); });
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click('.mc[data-mode="survival"]');
  await page.click('.mapc[data-m="metro"]');
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 120000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  await wait(1500);
  return { ctx, page };
}
const cr = (page, f, ...a) => page.evaluate(([f, a]) => { const c = window.__duskCrime; if (!c) throw new Error('window.__duskCrime is undefined'); return c[f](...a); }, [f, a]);

async function run(page, label, phone) {
  const P = phone ? 'phone' : 'desktop';
  const s0 = await cr(page, 'state');
  console.log(`     ${P} start: ${JSON.stringify(s0)}`);
  check(s0.alive >= 20 && s0.dead === 0, `${P}: the crowd is out`);

  // a walker in front of the player, on the pavement
  const list = await cr(page, 'npcs');
  const i = list.findIndex(n => !n.stay);
  await cr(page, 'near', i, 3.2);
  await cr(page, 'hit', i, 30, false);
  { const n = (await cr(page, 'npcs'))[i]; check(n.hp === 30 && !n.dead, `${P}: a hit hurts but does not kill (hp ${n.hp})`); }
  await cr(page, 'hit', i, 30, true);
  check((await cr(page, 'npcs'))[i].dead, `${P}: a headshot finishes them (headshots count double)`);
  const CB = await page.evaluate(() => { const c = window.__duskBal.B.metro.crime; return { loot: c.loot, rich: c.rich, pileT: c.pileT, pickR: c.pickR, bodyT: c.bodyT }; });
  {
    const piles = await cr(page, 'piles'), L = list[i].rich ? CB.rich : CB.loot;
    console.log(`     ${P} pile: ${JSON.stringify(piles)} (${list[i].rich ? 'rich' : 'walker'} range ${L})`);
    check(piles.length === 1 && piles[0].amount >= L[0] && piles[0].amount <= L[1] && Number.isInteger(piles[0].amount), `${P}: a kill drops one coin pile`);
  }
  { const s = await cr(page, 'state'); check(s.stars === 2, `${P}: one kill gives 2 stars (${s.stars} stars, heat ${s.heat})`); }
  const shopIdx = (await cr(page, 'npcs')).findIndex(n => n.stay);
  const shopHit = await cr(page, 'hit', shopIdx, 999, true);
  const shop = (await cr(page, 'npcs')).filter(n => n.stay);
  check(shop.length > 0 && shop.every(n => !n.dead) && shopHit === false, `${P}: shopkeepers cannot be killed (${shop.length} staff)`);

  // screenshot: the body on the pavement, then a row of three (on the back, face down, on the back)
  await wait(1200);
  if (SHOTS) {
    await page.screenshot({ path: join(SHOTS, `${P}-body.png`) });
    const row = await cr(page, 'row', 3, 3.4);
    await cr(page, 'kill', row[0], 'back'); await cr(page, 'kill', row[1], 'down'); await cr(page, 'kill', row[2], 'back');
    await wait(250); await page.screenshot({ path: join(SHOTS, `${P}-row-falling.png`) });
    await wait(1500); await page.screenshot({ path: join(SHOTS, `${P}-row.png`) });
    await page.waitForFunction(t => window.__duskCrime.state().t >= t, (await cr(page, 'state')).t + 0.8, { timeout: 120000, polling: 100 });
    const pb = await cr(page, 'pose', row[0]), pd = await cr(page, 'pose', row[1]);
    console.log(`     ${P} poses: back ${JSON.stringify(pb)}, down ${JSON.stringify(pd)}`);
    check(pb.up > 0.9 && pd.up < -0.9 && pb.y > 0.05 && pb.y < 0.25, `${P}: on the back faces up, face down faces down, lifted off the pavement`);
  }
  const s1 = await cr(page, 'state');
  check(s1.dead >= 1, `${P}: the body lies there (${s1.dead} dead)`);

  // after bodyT (+1 s) the body is gone, and after the refill the crowd is back to its size. Body clocks are moved on with skip(),
  // because the desktop test browser runs the game at a few frames a second; the last second runs in game time.
  const waitT = async dt => { const t0 = (await cr(page, 'state')).t; await page.waitForFunction(t => window.__duskCrime.state().t >= t, t0 + dt, { timeout: 120000, polling: 100 }); };
  { const s = await cr(page, 'state'); await cr(page, 'skip', s.bodyT - 3 - s.old); }
  await waitT(0.5);
  const s1b = await cr(page, 'state');
  check(s1b.dead === s1.dead && s1b.old < s1b.bodyT, `${P}: the bodies still lie there a few seconds before bodyT (${s1b.dead} dead, oldest ${s1b.old} s)`);
  await cr(page, 'skip', 3 + s1b.old - s1b.young - 1); await waitT(1.2);
  await cr(page, 'refillNow'); await waitT(0.3);
  const s2 = await cr(page, 'state');
  console.log(`     ${P} after bodyT + 1 s: ${JSON.stringify(s2)}`);
  check(s2.dead === 0 && s2.crowd === s0.crowd, `${P}: bodies go away and the crowd refills (${s2.crowd} of ${s0.crowd})`);
  check(s2.cap >= s2.n, `${P}: the instanced crowd holds everyone (${s2.n} people, room for ${s2.cap})`);

  // coin piles: pickup on foot, not in the car, expiry, no leaks
  await page.evaluate(() => { crClear(); polReset(); });
  // a kill and the police reset in one step, so no police car spawns in between (cars are not part of the pile checks)
  const killNoCops = k => page.evaluate(k => { window.__duskCrime.kill(k); polReset(); }, k);
  const killOne = async () => { const l = await cr(page, 'npcs'), k = l.findIndex(n => !n.stay && !n.dead); await cr(page, 'near', k, 3.2); await killNoCops(k); return l[k]; };
  const waitPiles = n => page.waitForFunction(n => window.__duskCrime.piles().length === n, n, { timeout: 120000, polling: 100 });
  {
    const who = await killOne(), piles = await cr(page, 'piles'), L = who.rich ? CB.rich : CB.loot;
    check(piles.length === 1 && piles[0].amount >= L[0] && piles[0].amount <= L[1], `${P}: the next kill drops one pile too (${piles.length ? piles[0].amount : '-'} coins)`);
    // the car parked on the pile does not pick it up
    const inCar = await cr(page, 'car', 0);
    await waitT(1);
    check(inCar && (await cr(page, 'piles')).length === 1, `${P}: the car does not pick up piles`);
    await cr(page, 'car', -1);
    const coins0 = (await cr(page, 'state')).coins;
    await cr(page, 'pick', 0); await waitPiles(0);
    const coins1 = (await cr(page, 'state')).coins, saved = await cr(page, 'saved');
    check(coins1 === coins0 + piles[0].amount && (await cr(page, 'piles')).length === 0 && saved === coins1, `${P}: walking onto the pile picks it up (${coins0} + ${piles[0].amount} = ${coins1}, saved ${saved})`);
  }
  {
    await killOne();
    const p0 = (await cr(page, 'piles')).length;
    await cr(page, 'skip', CB.pileT - 2); await waitT(0.3);
    const before60 = await cr(page, 'piles');
    await cr(page, 'skip', 2.5); await waitT(0.3);
    const after60 = await cr(page, 'piles');
    check(p0 === 1 && before60.length === 1 && after60.length === 0, `${P}: piles vanish after 60 s (${p0} then ${before60.length} at ${before60.length ? before60[0].t.toFixed(1) : '-'} s, then ${after60.length})`);
  }
  {
    // kills in front of the player, who goes back to the same spot after each pickup (moving across the city builds street detail
    // lazily); the shared pile geometry is counted once a pile has been drawn, so the first kill and pickup come before the count
    const home = await cr(page, 'pos');
    const killHere = async () => { const r = await cr(page, 'row', 1, 2.6); await killNoCops(r[0]); await waitT(0.15); await cr(page, 'pick', 0); await waitPiles(0); await cr(page, 'pos', home[0], home[1]); };
    await killHere(); await waitT(0.3);
    await cr(page, 'skip', CB.bodyT + 1); await waitT(0.5); await cr(page, 'refillNow'); await waitT(0.3);
    const memBefore = { ...(await cr(page, 'mem')), b: await cr(page, 'bubbles') };
    for (let k = 0; k < 10; k++) await killHere();
    await cr(page, 'skip', CB.bodyT + 1); await waitT(0.5); await cr(page, 'refillNow'); await waitT(0.3);
    const memAfter = { ...(await cr(page, 'mem')), b: await cr(page, 'bubbles') };
    console.log(`     ${P} memory: before ${JSON.stringify(memBefore)}, after ${JSON.stringify(memAfter)} (b: cached speech bubble lines)`);
    check(memAfter.g <= memBefore.g && memAfter.t - memBefore.t <= memAfter.b - memBefore.b, `${P}: ten kills and pickups leave no geometry or texture behind`);
  }
  {
    // the same camera and state with and without bodies and piles: at most the two pile meshes more. Both counts come from one
    // synchronous step (render, crClear, render), so traffic and bubbles cannot change in between
    // a fourth walker stays alive beside the bodies, so the near crowd level (computers) is drawn either way
    const row = await cr(page, 'row', 4, 4);
    for (const k of row.slice(0, 3)) await killNoCops(k);
    await waitT(0.8);
    const st = await cr(page, 'state'), np = (await cr(page, 'piles')).length;
    const [dWith, dWithout, m0, m1] = await page.evaluate(() => { const c = window.__duskCrime, a = c.drawsNow(), m0 = c.mem(); crClear(); return [a, c.drawsNow(), m0, c.mem()]; });
    console.log(`     ${P} draws: ${dWith} with ${st.dead} bodies and ${np} piles, ${dWithout} without; geometries ${m0.g} -> ${m1.g} after crClear`);
    check(st.dead === 3 && np === 3 && dWith >= dWithout && dWith <= dWithout + 2, `${P}: bodies add no draw calls, piles at most 2 (${dWith} <= ${dWithout} + 2)`);
    check(m1.g <= m0.g - 2 && m1.t <= m0.t, `${P}: crClear frees the two pile geometries (${m0.g} -> ${m1.g})`);
  }

  // Zombie Night clears bodies and stops crime
  const j0 = (await cr(page, 'npcs')).findIndex(n => !n.stay && !n.dead);
  await cr(page, 'kill', j0);
  check((await cr(page, 'state')).dead === 1 && (await cr(page, 'piles')).length === 1, `${P}: a body and a pile before Zombie Night`);
  await page.evaluate(() => znStart());
  const j = (await cr(page, 'npcs')).findIndex(n => !n.stay && !n.dead);
  check((await cr(page, 'state')).dead === 0 && (await cr(page, 'piles')).length === 0 && await cr(page, 'hit', j, 999, true) === false, `${P}: Zombie Night: no bodies, no piles, nobody dies`);

}

for (const phone of [false, true]) {
  const label = phone ? 'phone' : 'desktop';
  try {
    const { ctx, page } = await open(label, phone);
    await run(page, label, phone);
    await ctx.close();
  } catch (e) { check(false, `${label} run: ${e.message.split('\n')[0]}`); }
}

check(errors.length === 0, `no page or shader errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} crime check(s) failed` : '\nall crime checks passed');
process.exit(fails.length ? 1 : 0);
