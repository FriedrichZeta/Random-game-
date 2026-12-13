// Grand Casino props: checks the code-built casino models (slot machines so far) without changing the games.
//  - the prop count, and that every interaction spot, NPC and solid collision box is exactly as on main,
//  - the casino animation tick runs inside the casino and stops outside,
//  - renderer memory stays flat when Metro City is rebuilt twice,
//  - a phone draws fewer calls than a desktop in the casino, and under the cap,
//  - slot reels turn during a spin and stop on the symbols the game shows.
//
//   node tests/casino.mjs [folder with index.html]
//   CASINO_SHOTS=folder   also save review screenshots there
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.CASINO_SHOTS || '';
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const CAP = 400;

// Recorded from main (before the casino props): interaction spots [kind, x, z, y], casino NPCs [kind, x, z, y, yaw]
// and the solid boxes inside the casino [x0, x1, z0, z1, y0, top]. The props must not move any of them.
const MAIN = {
  spots: 28,
  first: [['lift', 20.6, -22.4, 0.15], ['lift', 20.6, -22.4, 5.15], ['lift', 20.6, -22.4, 10.15]],
  spotsHash: 'ba287a5',
  ints: 'b83da61c',
  solids: 99,
  solidsHash: 'b6967379',
};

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
const cas = (page, f, ...a) => page.evaluate(([f, a]) => { const c = window.__duskCasino; if (!c) throw new Error('window.__duskCasino is undefined'); return c[f](...a); }, [f, a]);
const hash = v => { const s = JSON.stringify(v); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + '.png') }); };

let desk = null;
try {
  // ---------- desktop ----------
  const { ctx, page } = await open('desktop');
  if (process.env.CASINO_RECORD) {
    console.log('spots', JSON.stringify(await cas(page, 'spots')), hash(await cas(page, 'spots')));
    console.log('ints', hash(await cas(page, 'ints')));
    const s = await cas(page, 'solids'); console.log('solids', s.length, hash(s));
  }
  await cas(page, 'go', 0); await wait(1500);
  const props = await cas(page, 'props');
  check(props.slot === 20, `20 slot machines built (16 + 4 VIP): ${props.slot}`);
  const spots = await cas(page, 'spots');
  check(spots.length === MAIN.spots && JSON.stringify(spots.slice(0, 3)) === JSON.stringify(MAIN.first) && hash(spots) === MAIN.spotsHash,
    `interaction spots unchanged from main (${spots.length}, hash ${hash(spots)})`);
  const ints = await cas(page, 'ints');
  check(hash(ints) === MAIN.ints, `casino NPCs unchanged from main (${ints.length}, hash ${hash(ints)})`);
  const solids = await cas(page, 'solids');
  check(solids.length === MAIN.solids && hash(solids) === MAIN.solidsHash, `solid boxes in the casino unchanged from main (${solids.length}, hash ${hash(solids)})`);
  await cas(page, 'ticks'); await wait(1200);
  const tin = await cas(page, 'ticks');
  check(tin > 0, `casino props animate inside the casino (${tin} ticks in 1.2 s)`);
  desk = await cas(page, 'draws'); desk.props = (await cas(page, 'stats')).tris;
  console.log(`     desktop casino view: ${desk.calls} draw calls, ${desk.tris} triangles · props: ${JSON.stringify(await cas(page, 'stats'))}`);
  console.log(`     desktop parts: ${await cas(page, 'parts')}`);
  check(desk.props <= 32000, `desktop slot props within budget (${desk.props} <= 32000 triangles)`);
  await shot(page, 'desktop-floor0');

  // a reel spin turns the reels and stops on the result
  const res = await cas(page, 'spin', 0);
  const a0 = await cas(page, 'ang', 0); await wait(350);
  const a1 = await cas(page, 'ang', 0);
  check(a1.every((v, k) => Math.abs(v - a0[k]) > 0.3), `reels turn during a spin (${a0.map(v => v.toFixed(2))} -> ${a1.map(v => v.toFixed(2))})`);
  await wait(1500);
  const sym = await cas(page, 'sym', 0);
  check(JSON.stringify(sym) === JSON.stringify(res), `reels stop on the result (${sym} = ${res})`);

  // the game's own spin (csSlotSpin) drives the slot the player stands at, ending on the symbols the menu shows
  const g = await cas(page, 'play', 5); await wait(250);
  const gm = await cas(page, 'ang', g.slot); await wait(250);
  const gm2 = await cas(page, 'ang', g.slot);
  check(gm2.some((v, k) => Math.abs(v - gm[k]) > 0.3), `the game's spin turns the reels of the slot in use (slot ${g.slot})`);
  await wait(1500);
  const gs = await cas(page, 'sym', g.slot), gr = await cas(page, 'reels');
  check(JSON.stringify(gs) === JSON.stringify(gr), `reels stop on the symbols the menu shows (${gs} = ${gr})`);
  await cas(page, 'close');

  // VIP floor
  await cas(page, 'go', 2); await wait(1500);
  const tv = await cas(page, 'ticks');
  check(tv > 0, `props animate on the VIP floor (${tv})`);
  await shot(page, 'desktop-vip');

  // outside: no animation
  await cas(page, 'go', -1); await wait(600); await cas(page, 'ticks'); await wait(1200);
  const tout = await cas(page, 'ticks');
  check(tout === 0, `no casino animation outside (${tout} ticks)`);

  // a new run (clearWorld, Metro kept) stops a spin at once, on its result
  const rr = await cas(page, 'go', 0) && await cas(page, 'spin', 2, null, 20); await wait(500);
  const busy = await cas(page, 'busy', 2); await cas(page, 'newRun'); await wait(800);
  check(busy && !(await cas(page, 'busy', 2)) && JSON.stringify(await cas(page, 'sym', 2)) === JSON.stringify(rr), `a new run stops a spin on its result (cpStop)`);

  // memory across Metro rebuilds. Each cycle waits until gcSweep has freed the old world, then looks round the
  // same three views so the same textures are uploaded. What the kit owns and has not disposed must come back to
  // exactly the same count every cycle (a leak would grow it); the renderer totals also move with zombies and
  // effects, so they get a small tolerance over four cycles.
  const rb = async () => {
    await cas(page, 'rebuild'); await page.waitForFunction(() => window.__duskCasino.gcIdle(), null, { timeout: 60000 });
    for (const f of [0, 2, -1]) { await cas(page, 'go', f); await wait(1200); }
    return { mem: await cas(page, 'mem'), live: await cas(page, 'live') };
  };
  const live0 = await cas(page, 'live'), cyc = [];
  for (let i = 0; i < 4; i++) cyc.push(await rb());
  check(cyc.every(c => JSON.stringify(c.live) === JSON.stringify(live0)), `casino kit geometry/texture/material counts return to the same value after each rebuild (${JSON.stringify(live0)} · ${cyc.map(c => JSON.stringify(c.live)).join(' ')})`);
  const m1 = cyc[0].mem, m2 = cyc[3].mem;
  check(m2.geometries <= m1.geometries + 12 && m2.textures <= m1.textures + 4, `renderer memory flat across 4 Metro rebuilds (${cyc.map(c => c.mem.geometries + '/' + c.mem.textures).join(' -> ')} geometries/textures)`);
  await cas(page, 'go', 0); await wait(1200);
  const p2 = await cas(page, 'props');
  check(p2.slot === 20, `slots rebuilt after a Metro rebuild (${p2.slot})`);
  await ctx.close();
} catch (e) { check(false, `desktop run: ${e.message.split('\n')[0]}`); }

try {
  // ---------- phone ----------
  const { ctx, page } = await open('phone', true);
  await cas(page, 'go', 0); await wait(2000);
  const ph = await cas(page, 'draws');
  console.log(`     phone casino view: ${ph.calls} draw calls, ${ph.tris} triangles · props: ${JSON.stringify(await cas(page, 'stats'))}`);
  console.log(`     phone parts: ${await cas(page, 'parts')}`);
  { const t = (await cas(page, 'stats')).tris; check(t <= 7000, `phone slot props within budget (${t} <= 7000 triangles)`); }
  check(desk && ph.calls < desk.calls && ph.calls < CAP, `phone draws fewer calls than desktop and under ${CAP} (${ph.calls} vs ${desk && desk.calls})`);
  const res = await cas(page, 'spin', 1); await wait(1900);
  const sym = await cas(page, 'sym', 1);
  check(JSON.stringify(sym) === JSON.stringify(res), `phone reels stop on the result (${sym} = ${res})`);
  await shot(page, 'phone-floor0');
  await ctx.close();
} catch (e) { check(false, `phone run: ${e.message.split('\n')[0]}`); }

check(errors.length === 0, `no page or shader errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} casino check(s) failed` : '\nall casino checks passed');
process.exit(fails.length ? 1 : 0);
