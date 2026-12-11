// Graphics checks (Phase 7) and screenshots printed into the log:
//  - every map starts and draws without page errors or shader errors, on desktop and on a phone,
//  - Metro City: what is in the upper-left sky at the start, and how close the nearest cars are,
//  - zombies up close.
// Screenshots go to tests/artifacts/ and, as small JPEGs, into the log (lines starting "IMG"),
// so they can be read back from the job log when artifacts cannot be downloaded.
//
//   node tests/gfx.mjs [folder with index.html]
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'artifacts');
await mkdir(OUT, { recursive: true });
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const LOG_IMG = process.env.GFX_LOG_IMG !== '0';

async function open(label, phone) {
  const ctx = await browser.newContext(phone
    ? { viewport: phone, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
    : { viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${label}: ${e}`));
  page.on('console', m => { if (m.type() === 'error' && isShaderError(m.text())) errors.push(`${label}: ${m.text().slice(0, 200)}`); });
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  return { ctx, page };
}
async function start(page, map, mode = 'survival') {
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click(`.mc[data-mode="${mode}"]`);
  if (mode !== 'elem') await page.click(`.mapc[data-m="${map}"]`);
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  await wait(1500);
}
async function shot(page, name) {
  const buf = await page.screenshot({ type: 'jpeg', quality: 55 });
  await writeFile(join(OUT, name + '.jpg'), buf);
  if (LOG_IMG) {
    const b = buf.toString('base64'), n = Math.ceil(b.length / 3000);
    for (let i = 0; i < n; i++) console.log(`IMG ${name} ${i + 1}/${n} ${b.slice(i * 3000, (i + 1) * 3000)}`);
  }
  console.log(`     screenshot ${name} (${(buf.length / 1024).toFixed(0)} KB)`);
}
const gfx = (page, f, ...a) => page.evaluate(([f, a]) => window.__duskGfx[f](...a), [f, a]);

// ---------- desktop: every map ----------
for (const map of (process.env.GFX_MAPS || 'metro,desert,city,hospital,port,colosseum').split(',')) {
  const { ctx, page } = await open(`desktop ${map}`);
  await start(page, map, map === 'colosseum' ? 'elem' : 'survival');
  if (map === 'metro') {
    await gfx(page, 'hour', 12.5); await wait(2500);
    await shot(page, 'metro-start-noon');
    const hits = await gfx(page, 'probe', -1, -0.1, 0.15, 1, 14);
    console.log('     upper-left of the start view (object · hits · y range · last point · colour):');
    for (const h of hits.slice(0, 12)) console.log(`       ${h.k} · ${h.n} · y ${h.y[0]}..${h.y[1]} · ${h.p.join(',')} · #${h.col}${h.map ? ' map' : ''} · in ${h.par}`);
    const low = hits.filter(h => /^(bat:(leaf|trunk)|tree:)/.test(h.k) && h.y[0] < 2.4);
    check(low.length === 0, `no tree crown hangs at head height over the start (${low.map(h => h.k + ' y' + h.y[0]).join(', ') || 'none'})`);
    const cars = await gfx(page, 'cars', 14);
    console.log('     cars within 14 m of the start:', JSON.stringify(cars));
    const near = cars.filter(c => c[0] !== 'traffic' && c[3] < 6);
    check(near.length === 0, `no parked car within 6 m of the start (${JSON.stringify(near)})`);
    const hv = await gfx(page, 'heavy', 16);
    console.log(`     heaviest meshes: ${hv.cnt} visible meshes, ${hv.tot} vertices/indices in all`);
    for (const e of hv.top) console.log(`       ${e.k} · ${e.v} · ${e.m} mesh(es) · ${e.sh} cast shadows`);
    console.log('     bloom boost:', JSON.stringify(await gfx(page, 'glow')));
    await gfx(page, 'at', -6, 6); await gfx(page, 'look', -0.785, 0.18); await wait(1800); await shot(page, 'metro-casino-noon');
    await gfx(page, 'hour', 18.9); await wait(2500); await shot(page, 'metro-casino-dusk');
    await gfx(page, 'hour', 21.5); await wait(2500); await shot(page, 'metro-casino-night');
    await gfx(page, 'hour', 12.5); { const st = await page.evaluate(() => window.__duskUI.pos()); void st; }
    await gfx(page, 'at', -6.9, 16.6);
    for (const [i, y] of [[1, Math.PI / 2], [2, Math.PI], [3, -Math.PI / 2]]) { await gfx(page, 'look', y, 0.12); await wait(1800); await shot(page, `metro-noon-${i}`); }
    await gfx(page, 'look', 0, 0); await gfx(page, 'hour', 21.5); await wait(3000); await shot(page, 'metro-night');
  } else {
    await wait(1500); await shot(page, `${map}`);
    if (map === 'desert') {
      for (const [t, d, x] of [['walker', 3.4, 0], ['runner', 4.6, -1.9], ['walker', 5.2, 2.1], ['walker', 7, -3.6], ['runner', 7.6, 3.8], ['walker', 9, 0.4]]) await gfx(page, 'zombie', t, d, x);
      await wait(1500); await shot(page, 'zombies-close');
      const hv = await gfx(page, 'heavy', 6); console.log(`     desert: ${hv.cnt} visible meshes, ${hv.tot} vertices/indices`);
    } else { const hv = await gfx(page, 'heavy', 6); console.log(`     ${map}: ${hv.cnt} visible meshes, ${hv.tot} vertices/indices`); }
  }
  await ctx.close();
}

// ---------- phone: Metro City by day ----------
{
  const { ctx, page } = await open('phone metro', { width: 844, height: 390 });
  await start(page, 'metro');
  await gfx(page, 'hour', 12.5); await wait(3000);
  await shot(page, 'phone-metro-noon');
  await gfx(page, 'look', Math.PI / 2, 0.12); await wait(2000); await shot(page, 'phone-metro-noon-1');
  await ctx.close();
}

check(errors.length === 0, `no page or shader errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} graphics check(s) failed` : '\nall graphics checks passed');
process.exit(fails.length ? 1 : 0);
