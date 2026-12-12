// Metro Arms (Metro City): the big gun store next to your house.
//  - the store, its clerk and the 8 range targets are built, and you start unarmed with no guns,
//  - buying at the counter gives you the gun right away, by day, with full ammo; ammo refills cost coins,
//  - a range target goes down when shot,
//  - guns you own are saved: a new run starts armed with them and full ammo,
//  - on Zombie Night the police guns are added, and at dawn only they are taken back.
// Screenshots go to tests/artifacts/arms-*.jpg.
//
//   node tests/arms.mjs [folder with index.html]
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'artifacts');
await mkdir(OUT, { recursive: true });
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const wait = ms => new Promise(r => setTimeout(r, ms));

const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
// Software rendering on a CI runner can take seconds per frame, and a click waits for a frame: give each action more than the 30 s default.
page.setDefaultTimeout(120000);
page.on('pageerror', e => errors.push(String(e && e.stack || e)));
page.on('console', m => { if (m.type() === 'error' && isShaderError(m.text())) errors.push(m.text().slice(0, 200)); });
const arms = (f, ...a) => page.evaluate(([f, a]) => window.__duskArms[f](...a), [f, a]);
const shot = name => page.screenshot({ path: join(OUT, `arms-${name}.jpg`), type: 'jpeg', quality: 70 });

async function start() {
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click('.mc[data-mode="survival"]');
  await page.click('.mapc[data-m="metro"]');
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  await wait(1500);
}

await start();
let s = await arms('state');
check(!!s.store, `Metro Arms is built (door at ${s.store})`);
check(!!s.clerk, 'Metro Arms has a clerk');
check(s.targets.length === 8, `the range has 8 targets (${s.targets.length})`);
check(s.own.length === 0 && !s.arm && s.unarmed, 'a new player starts unarmed');

// outside, facing the door
await page.evaluate(() => window.__duskGfx.hour(12));
await arms('at', s.store[0] + 9, s.store[1] + 4);
await page.evaluate(() => window.__duskGfx.look(Math.atan2(9, 4) * -1 + Math.PI, 0.12));
await wait(2500);
await shot('outside');
// the showroom, seen from just inside the door
await arms('at', s.store[0] - 3.4, s.store[1]);
await page.evaluate(() => window.__duskGfx.look(Math.PI / 2, -0.05));
await wait(1500);
await shot('showroom');

// at the counter
await arms('coins', 20000);
await arms('at', s.clerk[0] + 2.1, s.clerk[1]);
await page.evaluate(() => window.__duskGfx.look(Math.PI / 2, 0));
await wait(1200);
s = await arms('state');
check(s.inside === 'Metro Arms', `standing inside Metro Arms (${s.inside})`);
await page.keyboard.press('e');
await wait(500);
const title = await page.locator('#shT').textContent();
check(title === 'Metro Arms', `E at the counter opens the Metro Arms shop (${title})`);
const buys = await page.locator('#shL button[data-a="g_buy"]').count();
check(buys === 9, `Metro Arms sells 9 guns (${buys})`);
await page.click('#shL button[data-a="g_buy"][data-i="minigun"]');
await page.click('#shL button[data-a="g_buy"][data-i="ar"]');
await wait(300);
await shot('shop');
s = await arms('state');
check(s.own.includes('minigun') && s.own.includes('ar'), `bought the minigun and the assault rifle (${s.own})`);
check(s.coins === 20000 - 2200 - 900, `paid 3,100 coins (${20000 - s.coins})`);
check(s.arm && !s.unarmed && s.cur === 'ar', `armed by day, holding the last gun bought (${s.cur}, armed ${s.arm})`);
const ammoBtns = await page.locator('#shL button[data-a="g_ammo"]').count();
check(ammoBtns === 2, `ammo refills listed for the 2 guns owned (${ammoBtns})`);
await page.click('#shNav button[data-a="close"]');
await wait(500);

// shooting range: stand at the firing line in front of target 0, aim and shoot
const tg = s.targets[0];
await arms('at', s.clerk[0] - 2.4, tg[1]);
await wait(600);
await arms('aim', 0);
await wait(400);
await shot('range');
await page.mouse.move(480, 270);
let downSeen = false;
for (let i = 0; i < 6 && !downSeen; i++) {
  await arms('aim', 0);
  await page.mouse.down(); await wait(250); await page.mouse.up();
  for (let k = 0; k < 6 && !downSeen; k++) { await wait(150); downSeen = await arms('down', 0); }
}
s = await arms('state');
check(downSeen && s.hits >= 1, `a shot knocks a range target down (hits ${s.hits})`);
check(s.ammo < 30 || s.res < 120, `shooting uses ammo (${s.ammo} + ${s.res})`);
check(s.stars === 0, `shooting at the range does not bring the police (${s.stars} stars)`);
await shot('range-hit');

// ammo refill at the counter
await arms('at', s.clerk[0] + 2.1, s.clerk[1]);
await page.evaluate(() => window.__duskGfx.look(Math.PI / 2, 0));
await wait(600);
await page.keyboard.press('e');
await wait(400);
const c0 = (await arms('state')).coins;
await page.click('#shL button[data-a="g_ammo"][data-i="ar"]');
await wait(300);
s = await arms('state');
check(c0 - s.coins === 90, `an assault rifle refill costs 90 coins (${c0 - s.coins})`);
await page.click('#shNav button[data-a="close"]');

// a new run: guns are saved and handed back with full ammo
await start();
s = await arms('state');
check(s.own.length === 2 && s.arm && !s.unarmed, `a new run starts armed with the saved guns (${s.own}, armed ${s.arm})`);
check(s.inv.every(id => s.own.includes(id)) && s.inv.length === 2, `only owned guns are carried, no free pistol (${s.inv})`);

// Zombie Night: the police pistol and shotgun join your guns at 22:00 and are taken back at 05:00; your own guns stay.
// Software rendering runs the clock slowly, so the hour is set just before each change, and the test waits for the change itself
// (up to 3 minutes) instead of a fixed time: on a slow CI runner a frame can take seconds, and the game clock only moves one frame at a time.
const until = f => page.waitForFunction(f, null, { timeout: 180000, polling: 500 }).catch(() => {});
await arms('hour', 20.997);
await until(() => { const s = window.__duskArms.state(); return s.pend || s.zn; }); // 21:00 was crossed and the emergency broadcast is out
await arms('hour', 21.997);
await until(() => { const s = window.__duskArms.state(); return s.zn && s.inv.includes('shotgun'); });
s = await arms('state');
check(s.zn && ['pistol', 'shotgun', 'minigun', 'ar'].every(id => s.inv.includes(id)), `Zombie Night adds the police pistol and shotgun (${s.inv})`);
await arms('hour', 4.997);
await until(() => !window.__duskArms.state().zn);
s = await arms('state');
check(!s.zn && s.arm && s.inv.length === 2 && !s.inv.includes('pistol'), `at dawn the police guns go back and yours stay (${s.inv})`);

check(errors.length === 0, 'no page or shader errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall Metro Arms checks passed');
process.exit(fails.length ? 1 : 0);
