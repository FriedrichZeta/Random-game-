// Grand Casino props: checks the code-built casino models (slots, roulette, blackjack, bars, VIP wheel and sofas, cashier) without changing the games.
//  - the prop count, and that every interaction spot, NPC and solid collision box is exactly as on main,
//  - the casino animation tick runs inside the casino and stops outside,
//  - the kit frees what it owns and renderer memory stays flat when Metro City is rebuilt six times,
//  - a phone draws fewer calls than a desktop in the casino, and under the cap,
//  - each prop stays within its triangle and draw-call budget (look spec 7, plus about 15%), on desktop and phone,
//  - slot reels turn during a spin and stop on the symbols the game shows,
//  - the roulette head turns during a spin and the ball lands in the pocket of the number the game shows,
//  - the bars are built, and phones get half the bottles,
//  - the cashier is built, its spot unchanged, and its tray chips hop on a buy or sell (desktop),
//  - the VIP lounge has its wheel and sofas; the wheel turns during the game's spin and stops with the pointer on the segment the game pays; its bulbs
//    chase on desktop and stay still on phones.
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
// per-prop budgets from the look spec (section 7) with about 15% headroom: [desktop tris, desktop draws, phone tris, phone draws]
const BUDGET = { slot: [32000, 20, 7000, 13], roulette: [5750, 11, 1380, 7], blackjack: [5750, 11, 1380, 7],
  bar: [19550, 28, 4600, 16], wheel: [4025, 10, 1035, 7], sofa: [4025, 9, 1035, 5], cashier: [2875, 9, 690, 6] };
const budget = (b, phone) => { for (const [k, [dt, dd, pt, pd]] of Object.entries(BUDGET)) { const v = b[k] || { tris: 0, draws: 0 }, t = phone ? pt : dt, d = phone ? pd : dd;
  check(v.tris > 0 && v.tris <= t && v.draws <= d, `${phone ? 'phone' : 'desktop'} ${k} within budget (${v.tris} <= ${t} triangles, ${v.draws} <= ${d} meshes)`); } };

// Recorded from main (before the casino props): interaction spots [kind, x, z, y], casino NPCs [kind, x, z, y, yaw]
// and the solid boxes inside the casino [x0, x1, z0, z1, y0, top]. The props must not move any of them.
const MAIN = {
  spots: 28,
  first: [['lift', 20.6, -22.4, 0.15], ['lift', 20.6, -22.4, 5.15], ['lift', 20.6, -22.4, 10.15]],
  spotsHash: 'ba287a5',
  ints: 'b83da61c',
  solids: 99,
  solidsHash: 'b6967379',
  cash: ['cash', 12.3, -9.8, 0.15],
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

let desk = null, deskBottles = 0;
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
  check(props.bar === 2, `2 bars built (Casino Bar and VIP bar): ${props.bar}`);
  check(props.cashier === 1, `1 cashier built: ${props.cashier}`);
  deskBottles = await cas(page, 'inst', 'bottle');
  const spots = await cas(page, 'spots');
  check(spots.length === MAIN.spots && JSON.stringify(spots.slice(0, 3)) === JSON.stringify(MAIN.first) && hash(spots) === MAIN.spotsHash,
    `interaction spots unchanged from main (${spots.length}, hash ${hash(spots)})`);
  const cash = spots.find(q => q[0] === 'cash');
  check(JSON.stringify(cash) === JSON.stringify(MAIN.cash), `cashier spot unchanged from main (${JSON.stringify(cash)})`);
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
  console.log(`     desktop budget: ${JSON.stringify(await cas(page, 'budget'))}`);
  budget(await cas(page, 'budget'), false);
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

  // the cashier: a buy or a sell makes the chips in the tray nearest the player hop
  await cas(page, 'go', 0, -3.7, 6.2, Math.PI / 2, -0.2); await wait(600);
  const h0 = await cas(page, 'cashY'); await cas(page, 'cashBuy'); await wait(150);
  const h1 = await cas(page, 'cashY'); await wait(600);
  const h2 = await cas(page, 'cashY');
  check(h1 - h0 > 0.01 && Math.abs(h2 - h0) < 1e-4, `the cashier tray chips hop on a buy or sell (${h0} -> ${h1} -> ${h2})`);

  // roulette (1st floor): one table; the game's spin turns the head and the ball lands in the pocket of the number the menu shows
  await cas(page, 'go', 1); await wait(1500);
  check((await cas(page, 'props')).roulette === 1, `1 roulette table built`);
  check((await cas(page, 'props')).blackjack === 2, `2 blackjack tables built: ${(await cas(page, 'props')).blackjack}`);
  const r0 = await cas(page, 'roul');
  check(await cas(page, 'rplay'), `the game's roulette spin starts`);
  await wait(900);
  const r1 = await cas(page, 'roul');
  // the ball's travel is summed unwrapped each tick (roul().trav), so a whole turn cannot alias to no motion
  check(r1.spin && Math.abs(r1.rot - r0.rot) > 0.3 && r1.trav - r0.trav > 1, `the roulette head and ball move during a spin (head ${r0.rot} -> ${r1.rot}, ball travel ${(r1.trav - r0.trav).toFixed(2)} rad in 0.9 s)`);
  await page.waitForFunction(() => window.__duskCasino.rnum() != null && !window.__duskCasino.roul().spin, null, { timeout: 15000 }).catch(() => {});
  const r2 = await cas(page, 'roul'), rn = await cas(page, 'rnum');
  check(!r2.spin && r2.num === rn && r2.off < 0.03 && Math.abs(r2.r - 0.37) < 0.01 && r2.dolly === rn, `the ball lands in the pocket of the number the game shows (${r2.num} = ${rn}, ${r2.off} rad off centre, r ${r2.r}, dolly on ${r2.dolly})`);
  await wait(800);
  const r3 = await cas(page, 'roul');
  check(r3.rot !== r2.rot && r3.num === rn, `the head idles on with the ball kept in its pocket (${r3.num})`);
  await cas(page, 'close');

  // VIP floor
  await cas(page, 'go', 2); await wait(1500);
  const tv = await cas(page, 'ticks');
  check(tv > 0, `props animate on the VIP floor (${tv})`);
  await shot(page, 'desktop-vip');
  const vp = await cas(page, 'props');
  check(vp.wheel === 1 && vp.sofa >= 2, `VIP lounge built: ${vp.wheel} wheel, ${vp.sofa} sofas`);
  // the game's wheel spin: the disc turns, the bulbs chase, and the pointer ends on the segment the game pays
  const w0 = await cas(page, 'wheel'), wc = await cas(page, 'wplay'); await wait(1000);
  const w1 = await cas(page, 'wheel');
  const bt0 = Date.now(), bOk = await page.waitForFunction(n => window.__duskCasino.wheel().nst >= n + 2, w1.nst, { timeout: 2000 }).then(() => true, () => false);
  const w1b = await cas(page, 'wheel');
  check(w1.spin && Math.abs(w1.rot - w0.rot) > 0.5, `the wheel disc turns during the game's spin (${w0.rot} -> ${w1.rot})`);
  check(bOk && w1b.nst - w1.nst >= 2, `the wheel bulbs chase on desktop (${w1b.nst - w1.nst} steps in ${Date.now() - bt0} ms)`);
  await page.waitForFunction(() => !window.__duskCasino.wheel().spin, null, { timeout: 15000 }).catch(() => {}); await wait(300);
  const w2 = await cas(page, 'wheel'), pay = await cas(page, 'chips') - wc.after, m = pay / wc.cost;
  check(!w2.spin && w2.seg === w2.res && w2.mult === m && w2.off < 0.31, `the wheel stops with the pointer on the game's segment (${w2.seg} = ${w2.res}, ×${w2.mult} = paid ×${m}, ${w2.off} segment off centre)`);


  // outside: no animation
  await cas(page, 'go', -1); await wait(600); await cas(page, 'ticks'); await wait(1200);
  const tout = await cas(page, 'ticks');
  check(tout === 0, `no casino animation outside (${tout} ticks)`);

  // a new run (clearWorld, Metro kept) stops a spin at once, on its result
  const rr = await cas(page, 'go', 0) && await cas(page, 'spin', 2, null, 20); await wait(500);
  const busy = await cas(page, 'busy', 2); await cas(page, 'newRun'); await wait(800);
  check(busy && !(await cas(page, 'busy', 2)) && JSON.stringify(await cas(page, 'sym', 2)) === JSON.stringify(rr), `a new run stops a spin on its result (cpStop)`);

  // memory across Metro rebuilds. Each cycle waits until gcSweep has freed the old world and looks round the same
  // three views so the same textures are uploaded. The leak guard is exact: what the kit owns and has not disposed
  // must come back to the same count every cycle. The renderer totals are read after a new run (clearWorld) has cleared
  // zombies and effects, and after one frame drawn with frustum culling off (memAll), so every geometry in the scene has
  // been uploaded. The total still moves by about ±10 from cycle to cycle, also on main without the casino props: Metro
  // City is laid out at random on each build, so the number of merged street batches (bat:*) in the scene changes. A leak
  // is an uploaded geometry that is no longer in the scene, so that count (total minus the geometries in the scene) is
  // what must stay flat: the first (warm-up) cycle is skipped and cycle 6 must not be 8 or more above cycle 2 (a leak of
  // even 2 geometries per rebuild would add 8 over four rebuilds).
  const gcIdle = () => page.waitForFunction(() => window.__duskCasino.gcIdle(), null, { timeout: 60000 });
  const rb = async () => {
    await cas(page, 'rebuild'); await gcIdle();
    for (const f of [0, 2, -1]) { await cas(page, 'go', f); await wait(1200); }
    await cas(page, 'newRun'); await gcIdle(); await wait(1500);
    return { mem: await cas(page, 'memAll'), live: await cas(page, 'live') };
  };
  const live0 = await cas(page, 'live'), cyc = [];
  for (let i = 0; i < 6; i++) cyc.push(await rb());
  check(cyc.every(c => JSON.stringify(c.live) === JSON.stringify(live0)), `casino kit geometry/texture/material counts return to the same value after each rebuild (${JSON.stringify(live0)} · ${cyc.map(c => JSON.stringify(c.live)).join(' ')})`);
  const m2 = cyc[1].mem, m6 = cyc[5].mem;
  check(m6.orphans - m2.orphans < 8 && m6.textures - m2.textures <= 6,
    `renderer memory flat across Metro rebuilds (${cyc.map(c => c.mem.geometries + '/' + c.mem.textures + ' [' + c.mem.scene + ' in scene, ' + c.mem.orphans + ' not]').join(' -> ')} geometries/textures; cycle 6 vs 2: ${m6.orphans - m2.orphans} geometries not in the scene, ${m6.textures - m2.textures} textures)`);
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
  console.log(`     phone budget: ${JSON.stringify(await cas(page, 'budget'))}`);
  budget(await cas(page, 'budget'), true);
  const phBottles = await cas(page, 'inst', 'bottle');
  check(phBottles >= deskBottles / 2 - 2 && phBottles <= deskBottles / 2 + 1, `phone bars have half the bottles (${phBottles} of ${deskBottles})`);
  check(desk && ph.calls < desk.calls && ph.calls < CAP, `phone draws fewer calls than desktop and under ${CAP} (${ph.calls} vs ${desk && desk.calls})`);
  const res = await cas(page, 'spin', 1); await wait(1900);
  const sym = await cas(page, 'sym', 1);
  check(JSON.stringify(sym) === JSON.stringify(res), `phone reels stop on the result (${sym} = ${res})`);
  await cas(page, 'go', 1); await wait(1500);
  const pn = await cas(page, 'rspin', 11, 1.5); await wait(2600);
  const pr = await cas(page, 'roul');
  check(!pr.spin && pr.num === pn && pr.off < 0.03, `phone roulette ball lands in its pocket (${pr.num} = ${pn})`);
  await shot(page, 'phone-floor0');
  // phone wheel: the disc still turns to the result, the bulbs stay still
  await cas(page, 'go', 2); await wait(1500);
  const pw0 = await cas(page, 'wheel'), pwc = await cas(page, 'wplay'); await wait(1200);
  const pw1 = await cas(page, 'wheel'); await wait(400);
  const pw1b = await cas(page, 'wheel');
  check(Math.abs(pw1.rot - pw0.rot) > 0.5 && pw0.bulbs === pw1.bulbs && pw1.bulbs === pw1b.bulbs, `phone wheel turns with static bulbs`);
  await page.waitForFunction(() => !window.__duskCasino.wheel().spin, null, { timeout: 15000 }).catch(() => {}); await wait(300);
  const pw2 = await cas(page, 'wheel'), ppay = await cas(page, 'chips') - pwc.after;
  check(!pw2.spin && pw2.seg === pw2.res && pw2.mult === ppay / pwc.cost, `phone wheel stops on the game's segment (${pw2.seg} = ${pw2.res})`);
  await ctx.close();
} catch (e) { check(false, `phone run: ${e.message.split('\n')[0]}`); }

check(errors.length === 0, `no page or shader errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} casino check(s) failed` : '\nall casino checks passed');
process.exit(fails.length ? 1 : 0);
