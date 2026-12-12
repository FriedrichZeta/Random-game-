// Eye of the Storm (key Y), the Storm Wyrm ultimate.
// - Without the Storm Wyrm the Y button stays hidden; with it owned but another gun in hand, Y does nothing but say "Equip the Storm Wyrm".
// - The class skills keep their slots: H and J start the cooldowns in slots 7 and 8 (Assassin), before and after the storm.
// - Y with the Storm Wyrm in hand: the 90 s cooldown starts, sky bolts hit zombies over the 10 s, held fire costs no ammo,
//   a Thunder Wyrm comes every 3rd shot, and Thunderfall lands at the end.
// - Leak check: zombies are frozen first (no spawns, a million health each), so renderer.info.memory geometries and textures
//   must be back at their start counts after a second cast (the first one warms every cache; normal firing allocates on its own).
// Slow software rendering runs game time several times slower than real time, so everything polls with timers.
//
//   node tests/eye.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const wait = ms => new Promise(r => setTimeout(r, ms));
const server = await serve(join(HERE, '..'));
const browser = await launch();
const fails = [], errs = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
try {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => localStorage.setItem('duskSet', JSON.stringify({ gfx: 'low' })));
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(server.url);
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 90000 });
  await page.click('#mBtn'); await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click('.mc[data-mode="survival"]'); await page.click('.mapc[data-m="desert"]'); await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 90000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  const E = f => page.evaluate(f), S = () => E(() => window.__duskEye.state());
  const until = async (f, ms, step = 500) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await E(f)) return true; await wait(step); } return false; };

  check((await S()).hidden, 'the Y button is hidden while the Storm Wyrm is not owned');
  await E(() => window.__duskStorm.wave(6));
  check(await until(() => window.__duskStorm.stats().zombies >= 4, 120000, 1000), 'zombies spawned for the test');
  await wait(3000);
  const nz = await E(() => window.__duskEye.freeze());

  await E(() => window.__duskEye.cls('assassin'));
  await page.keyboard.press('KeyH'); await wait(300); await page.keyboard.press('KeyJ'); await wait(300);
  let s = await S();
  check(s.cd7 > 0 && s.cd8 > 0, `H and J start the class cooldowns in slots 7 and 8 (${s.cd7}, ${s.cd8})`);

  await E(() => { window.__duskStorm.equip(); });
  await page.keyboard.press('Digit1'); await wait(800);
  s = await S();
  check(!s.hidden && s.cur !== 'storm', `the Y button shows once the Storm Wyrm is owned (in hand: ${s.cur})`);
  await page.keyboard.press('KeyY'); await wait(400);
  s = await S();
  const m = await E(() => document.getElementById('msg').textContent);
  check(!s.on && s.cd === 0 && /Equip the Storm Wyrm/.test(m), `Y with another gun only says "Equip the Storm Wyrm" (${m.slice(0, 40)})`);

  await E(() => window.__duskStorm.equip()); await wait(1500);
  await E(() => window.__duskEye.reset());
  await page.keyboard.press('KeyY'); await wait(300);
  s = await S();
  check(s.on && s.cd > 85, `Y starts the storm and its 90 s cooldown (cooldown ${s.cd}, multiplier ${s.mult})`);
  const a0 = s.ammo;
  await E(() => window.__duskStorm.auto(true));
  let pulled = 0, ammoMin = a0, ammoMax = a0, mid = null, shots0 = s.shots;
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) { await wait(1000); s = await S(); if (!s.on) break; if (s.cur === 'storm') { ammoMin = Math.min(ammoMin, s.ammo); ammoMax = Math.max(ammoMax, s.ammo); } if (!mid && s.t < 6) mid = s; if (s.t < 1.5 && !pulled) pulled = await E(() => window.__duskEye.near(4)); }
  await E(() => window.__duskStorm.auto(false));
  const end = await S();
  check(!end.on, `the storm ends on its own (strikes ${end.strikes})`);
  check(end.strikes >= 25, `sky bolts strike every 0.3 s (${end.strikes} strikes in 10 s)`);
  check(mid && mid.dmg > 0 && end.dmg > mid.dmg, `zombies take damage over the 10 s (${mid ? mid.dmg : '?'} by 4 s, ${end.dmg} in all from sky bolts)`);
  check(ammoMin === a0 && ammoMax === a0, `held fire costs no Storm Wyrm ammo during the storm (${a0} → ${ammoMin}..${ammoMax}, ${end.shots - shots0} shots)`);
  const shots = end.shots - shots0;
  check(shots >= 3 && end.wy >= Math.floor(shots / 3) - 1, `a Thunder Wyrm every 3rd shot (${shots} shots, ${end.wy} wyrms)`);
  check(end.tf > 0, `Thunderfall hits the zombies under the cloud (zombies pulled to 4 m before the end) (${end.tf} damage)`);
  check(end.stn > 0, `Thunderfall stuns non-boss zombies (${end.stn} stunned)`);

  await until(() => window.__duskEye.state().wyrms === 0, 60000);
  await wait(2000);
  // leak check: a second cast without shooting, after the first one warmed every cache (normal firing allocates on its own)
  await E(() => window.__duskEye.cd(9, 0));
  const mem0 = await E(() => window.__duskEye.mem());
  await page.keyboard.press('KeyY'); await wait(300);
  check((await S()).on, 'a second cast works');
  await until(() => !window.__duskEye.state().on, 240000, 1000);
  await wait(2000);
  const mem1 = await E(() => window.__duskEye.mem());
  check(mem1.g === mem0.g && mem1.t === mem0.t, `geometries and textures back at their start counts after a cast (${mem0.g}/${mem0.t} → ${mem1.g}/${mem1.t}, ${nz} frozen zombies)`);

  await E(() => { window.__duskEye.cd(7, 0); window.__duskEye.cd(8, 0); });
  await page.keyboard.press('KeyH'); await wait(300);
  s = await S();
  check(s.cd7 > 0 && s.cd > 0, `after the storm, H still triggers slot 7 and Y stays on cooldown (${s.cd7}, ${s.cd})`);

  await E(() => window.__duskStorm.equip()); await E(() => window.__duskEye.cd(9, 0));
  await page.keyboard.press('KeyY'); await wait(300);
  await E(() => window.__duskEye.clear());
  await wait(500);
  check(!(await S()).on, 'leaving the map (clearWorld) frees the storm');
  check(errs.length === 0, `no page errors ${errs.slice(0, 2).join(' | ')}`);
} catch (e) { check(false, 'the test ran: ' + (e && e.message || e)); }
await browser.close(); server.close();
console.log(fails.length ? `${fails.length} check(s) failed` : 'all Eye of the Storm checks passed');
process.exit(fails.length ? 1 : 0);
