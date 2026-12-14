// Street crime (Metro City): townsfolk can be killed, bodies lie then go, and the crowd refills.
//  - walkers take damage and die (headshots count double); one kill gives 2 stars,
//  - shopkeepers and indoor staff never die,
//  - a body lies bodyT seconds, then is removed, and the crowd refills to its normal size,
//  - Zombie Night clears the bodies and nobody dies during it,
//  - bodies add no draw calls (phone).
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
// the lowest draw-call count over a few frames (speech bubbles and traffic come and go)
const draws = async page => { let m = 1e9; for (let k = 0; k < 6; k++) { m = Math.min(m, await cr(page, 'draws')); await wait(150); } return m; };

async function run(page, label, phone) {
  const P = phone ? 'phone' : 'desktop';
  let drawsPhone0 = 0;
  if (phone) {
    await page.evaluate(() => window.__duskGfx.look(0, 1.3)); await wait(800);
    drawsPhone0 = await draws(page);
  }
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
  if (phone) {
    // bodies in the crowd add no draw calls (police cleared so their cars do not count)
    await page.evaluate(() => polReset());
    await page.evaluate(() => window.__duskGfx.look(0, 1.3)); await wait(800);
    const drawsPhone = await draws(page);
    console.log(`     phone draws (looking up): ${drawsPhone0} before, ${drawsPhone} with ${(await cr(page, 'state')).dead} bodies`);
    check(drawsPhone <= drawsPhone0, `phone: no extra draw calls from bodies (${drawsPhone} <= ${drawsPhone0})`);
  }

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

  // Zombie Night clears bodies and stops crime
  const j0 = (await cr(page, 'npcs')).findIndex(n => !n.stay && !n.dead);
  await cr(page, 'kill', j0);
  check((await cr(page, 'state')).dead === 1, `${P}: a body before Zombie Night`);
  await page.evaluate(() => znStart());
  const j = (await cr(page, 'npcs')).findIndex(n => !n.stay && !n.dead);
  check((await cr(page, 'state')).dead === 0 && await cr(page, 'hit', j, 999, true) === false, `${P}: Zombie Night: no bodies, nobody dies`);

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
