// Real photo textures in Ruined City (High and High- on a computer). Checks:
//   loading:   the sets load in Ruined City at High; Medium, phones and other maps never ask for them;
//              a missing file or a slow server leaves today's textures (all or nothing).
//   looks:     a lit test sphere shades the same with photos on and off (the relief follows round surfaces);
//              three views in Ruined City with photos off and on, no zombies in the shot: brightness within 5%, frame time within 10%
//              on average (15% per view); Rustport Docks and Metro City (they share Ruined City's materials) never use them and the
//              photos leave the graphics card there; a broken shader turns them off.
//              Screenshots: tests/artifacts/photo-off-<view>.jpg and photo-on-<view>.jpg (also printed as IMG lines).
//   switching: High → Medium → High three times in Ruined City: photos off and their textures freed at Medium, back at High
//              with no second download and no texture leak.
//
//   node tests/photo.mjs [folder]      folder holds index.html and assets/ (default: the repo)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'artifacts');
await mkdir(OUT, { recursive: true });
const ROOT = process.argv[2] || join(HERE, '..');
const SETS = 13;
const PARTS = process.env.PARTS || '123'; // e.g. PARTS=2 runs only part 2; PARTS=b only its round-surface check
const wait = ms => new Promise(r => setTimeout(r, ms));
const browser = await launch();
const fails = [], check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

// seeded Math.random (same city layout every run) and a fixed graphics preset, written the way an old save would be
const init = gfx => {
  let s = 20261215; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { if (!localStorage.getItem('dusk.save')) localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
  // draw calls and work time of each animation frame that drew (a 1-pixel read waits for the GPU)
  let dc = 0; window.__ft = []; window.__dc = [];
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype))
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const o = P[n]; if (o) P[n] = function (...a) { dc++; window.__gl = this; return o.apply(this, a); }; }
  // live WebGL textures
  window.__tex = 0;
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const c = P.createTexture, d = P.deleteTexture;
    P.createTexture = function (...a) { window.__tex++; return c.apply(this, a); };
    P.deleteTexture = function (...a) { if (a[0]) window.__tex--; return d.apply(this, a); };
  }
  const raf = window.requestAnimationFrame.bind(window), px = new Uint8Array(4);
  window.requestAnimationFrame = cb => raf(t => { const a = performance.now(); dc = 0; window.__gl = null; cb(t); const gl = window.__gl; if (gl && dc) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__ft.push(performance.now() - a); window.__dc.push(dc); if (window.__ft.length > 60) { window.__ft.shift(); window.__dc.shift(); } } });
};

// opens the game on its own server; returns the page, its errors and the paths it asked for
async function open(gfx, { phone = false, block, delay } = {}) {
  const asked = [];
  const server = await serve(ROOT, { block, delay, seen: p => asked.push(p) });
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(init, gfx);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && isShaderError(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  return { page, errors, asked, phone, close: async () => { await ctx.close(); server.close(); } };
}
// god: Training mode with god mode on, so long checks never end on the death screen
async function start(t, map, god = false) {
  const { page, phone } = t, click = s => phone ? page.tap(s) : page.click(s);
  await click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await click(`.mc[data-mode="${god ? 'training' : 'survival'}"]`);
  if (god) await page.check('#tGod');
  await click(`.mapc[data-m="${map}"]`);
  await click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
}
// no zombies in the shot (clears the wave and holds the next one), so photos on and off are compared on the same scene
const calm = page => page.evaluate(() => window.__duskPhoto.calm());
const photo = page => page.evaluate(() => window.__duskPhoto ? window.__duskPhoto.state() : null);
const assetReqs = t => t.asked.filter(p => p.startsWith('/assets/')).length;
const ready = (page, ms = 90000) => page.waitForFunction(() => { const s = window.__duskPhoto && window.__duskPhoto.state(); return s && (s.st === 'ready' || s.st === 'failed'); }, null, { timeout: ms, polling: 250 }).then(() => true, () => false);

// ---------- part 1: loading, gating, fallback ----------
if (PARTS.includes('1')) {
{
  const t = await open('high');
  await start(t, 'city');
  await ready(t.page);
  const s = await photo(t.page);
  check(!!s && s.st === 'ready' && s.sets === SETS, `city at High: all ${SETS} sets load (${JSON.stringify(s)})`);
  check(t.errors.length === 0, `city at High: no page or shader errors ${t.errors.slice(0, 2).join(' | ')}`);
  await t.close();
}
for (const [name, gfx, phone] of [['city at Medium', 'medium', false], ['city on a phone', 'auto', true]]) {
  const t = await open(gfx, { phone });
  await start(t, 'city');
  await wait(8000);
  const s = await photo(t.page);
  check(assetReqs(t) === 0, `${name}: no request for assets/ (${assetReqs(t)})`);
  check(!s || s.st === 'idle', `${name}: photo loader idle (${JSON.stringify(s)})`);
  await t.close();
}
{
  const t = await open('high');
  await start(t, 'port');
  await wait(8000);
  check(assetReqs(t) === 0, `Rustport Docks at High: no request for assets/ (${assetReqs(t)})`);
  await t.close();
}
{
  const t = await open('high', { block: p => p.includes('/assets/textures/wood/') });
  await start(t, 'city');
  await ready(t.page);
  const s = await photo(t.page), playing = await t.page.evaluate(() => document.body.classList.contains('playing'));
  check(!!s && s.st === 'failed' && !s.on && s.sets === 0, `one missing file: photos off, nothing half-loaded (${JSON.stringify(s)})`);
  check(playing && t.errors.length === 0, `one missing file: still playing, no page errors ${t.errors.slice(0, 2).join(' | ')}`);
  await t.close();
}
{
  const t = await open('high', { delay: p => p.startsWith('/assets/') ? 6000 : 0 });
  await start(t, 'city');
  await wait(3000);
  const s1 = await photo(t.page);
  check(!!s1 && s1.st === 'loading' && !s1.on, `slow server: still loading and off after 3 s (${JSON.stringify(s1)})`);
  await ready(t.page);
  const s2 = await photo(t.page);
  check(!!s2 && s2.st === 'ready' && s2.on, `slow server: on once every set is in (${JSON.stringify(s2)})`);
  await t.close();
}

}
// ---------- part 2: looks, cost, other maps, broken shader ----------
const gfx = (page, f, ...a) => page.evaluate(([f, a]) => window.__duskGfx[f](...a), [f, a]);
async function luma(page, buf) {
  return page.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return s / (d.length / 4);
  }, buf.toString('base64'));
}
// median work time and draw calls of the next 15 frames that drew
async function frames(page) {
  await page.evaluate(() => { window.__ft.length = 0; window.__dc.length = 0; });
  await page.waitForFunction(() => window.__ft.length >= 15, null, { timeout: 180000, polling: 250 });
  return page.evaluate(() => { const m = a => a.slice(0, 15).sort((x, y) => x - y)[7]; return { ms: m(window.__ft), dc: m(window.__dc), all: window.__ft.slice(0, 15) }; });
}
if (PARTS.includes('2') || PARTS.includes('b')) {

// a white sphere with a flat grey test "photo" in front of the camera: photos on must light it as photos off, all across it.
// A surface normal snapped to the nearest axis lights it as flat quadrants instead, which shows as jumps in the on/off ratio.
async function ballProfile(page, on) {
  await page.evaluate(b => window.__duskPhoto.enable(b), on);
  await wait(1500);
  await calm(page);
  const b = await page.evaluate(() => window.__duskPhoto.ball(true));
  await wait(1200);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  await page.evaluate(() => window.__duskPhoto.ball(false));
  return page.evaluate(async ([b64, b]) => {
    const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const bins = new Array(10).fill(0), cnt = new Array(10).fill(0), y0 = Math.round(b.y - b.r * .25), h = Math.round(b.r * .5), x0 = b.x - b.r * .85, w = b.r * 1.7;
    const d = g.getImageData(Math.round(x0), y0, Math.round(w), h).data, W = Math.round(w);
    for (let i = 0; i < d.length; i += 4) { const x = (i / 4) % W, k = Math.min(9, Math.floor(x / W * 10)); bins[k] += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; cnt[k]++; }
    return bins.map((v, k) => v / cnt[k]);
  }, [buf.toString('base64'), b]);
}
// [x, z] to stand on (null: where the match starts), yaw, pitch
const VIEWS = { street: [null, 0.9, 0.04], facade: [[-30, -20.6], 0, 0.12], pavement: [[-23.4, -23.4], 0.785, -0.45] };
{
  const t = await open('high');
  await start(t, 'city', true);
  await ready(t.page);
  {
    await gfx(t.page, 'look', 0.9, 0);
    const off = await ballProfile(t.page, false), on = await ballProfile(t.page, true), q = on.map((v, k) => v / off[k]);
    console.log(`ball: off ${off.map(v => v.toFixed(0)).join(' ')} | on ${on.map(v => v.toFixed(0)).join(' ')}`);
    check(Math.max(...q) / Math.min(...q) <= 1.12, `round surface: photo shading follows the curve (on/off ratio across the ball ${Math.min(...q).toFixed(2)}–${Math.max(...q).toFixed(2)})`);
  }
  const ratios = [];
  for (const [name, [at, yaw, pitch]] of PARTS.includes('2') ? Object.entries(VIEWS) : []) {
    if (at) await gfx(t.page, 'at', ...at);
    // off and on alternate (off on on off off on on off) so anything drifting over the run (shadow cascades, the sky) weighs on both; calm() keeps zombies out of the shot; medians of all frames per state
    const r = { false: { luma: [], ms: [], dc: [], n: 0 }, true: { luma: [], ms: [], dc: [], n: 0 } };
    for (const [i, on] of [false, true, true, false, false, true, true, false].entries()) {
      await t.page.evaluate(b => window.__duskPhoto.enable(b), on);
      await calm(t.page);
      if (at) await gfx(t.page, 'at', ...at);
      await gfx(t.page, 'look', yaw, pitch);
      await wait(2500);
      await gfx(t.page, 'look', yaw, pitch);
      const buf = await t.page.screenshot({ type: 'jpeg', quality: 85 });
      if (i < 2) { const file = join(OUT, `photo-${on ? 'on' : 'off'}-${name}.jpg`); await writeFile(file, buf); console.log(`IMG ${file}`); }
      const f = await frames(t.page), x = r[on];
      x.luma.push(await luma(t.page, buf)); x.ms.push(...f.all); x.dc.push(f.dc); x.n = Math.max(x.n, (await photo(t.page)).n);
    }
    const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    for (const on of [false, true]) { const x = r[on]; x.luma = med(x.luma); x.ms = med(x.ms); x.dc = med(x.dc); }
    const db = (r.true.luma / r.false.luma - 1) * 100, dt = r.true.ms / r.false.ms;
    console.log(`${name}: brightness ${r.false.luma.toFixed(1)} → ${r.true.luma.toFixed(1)}, ${r.false.ms.toFixed(0)} → ${r.true.ms.toFixed(0)} ms, draws ${r.false.dc} → ${r.true.dc}, photo materials ${r.false.n} → ${r.true.n}`);
    check(r.false.n === 0 && r.true.n > 0, `${name}: photo materials only when on (${r.false.n} → ${r.true.n})`);
    check(Math.abs(db) <= 5, `${name}: brightness within 5% (${db.toFixed(1)}%)`);
    // one view swings by about ±10% between runs on the software renderer, so a single view gets 15% and the average of the three 10%
    ratios.push(dt);
    check(dt <= 1.15, `${name}: frame time within 15% (×${dt.toFixed(2)})`);
    // draw calls are printed, not checked: photo materials replace materials one for one, and the count swings by up to 30% between
    // two windows anyway (shadow cascades refresh every 2nd and 3rd frame)
  }
  const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  if (ratios.length) check(avg <= 1.10, `looks: average frame time within 10% (×${avg.toFixed(2)})`);
  check(t.errors.length === 0, `looks: no page or shader errors ${t.errors.slice(0, 2).join(' | ')}`);
  await t.close();
}
// after Ruined City, the same page shows Rustport Docks and Metro City (the menu builds the map behind it): their shared materials must be the plain ones again
if (PARTS.includes('2')) {
  const t = await open('high'), page = t.page;
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click('.mc[data-mode="survival"]');
  await page.click('.mapc[data-m="city"]');
  await ready(page);
  await wait(3000);
  const n0 = (await photo(page)).n;
  for (const map of ['port', 'metro']) {
    await page.click(`.mapc[data-m="${map}"]`);
    await wait(4000);
    const s = await photo(page);
    check(n0 > 0 && s.n === 0 && !s.on, `${map} after Ruined City: no photo material (${n0} in the city, ${s.n} here)`);
    check(s.gpu === 0, `${map} after Ruined City: photo textures freed from the GPU (${s.gpu} left)`);
  }
  check(t.errors.length === 0, `other maps: no page or shader errors ${t.errors.slice(0, 2).join(' | ')}`);
  await t.close();
}
if (PARTS.includes('2')) {
  const t = await open('high');
  await t.page.evaluate(() => window.__duskPhoto.breakShader());
  await start(t, 'city');
  await ready(t.page);
  await wait(4000);
  const s = await photo(t.page), playing = await t.page.evaluate(() => document.body.classList.contains('playing'));
  const pageErrs = t.errors.filter(e => !isShaderError(e));
  check(s.st === 'failed' && !s.on && s.n === 0, `broken shader: photos turn themselves off (${JSON.stringify(s)})`);
  check(playing && pageErrs.length === 0, `broken shader: still playing, no page errors ${pageErrs.slice(0, 2).join(' | ')}`);
  await t.close();
}

}
// ---------- part 3: switching the preset during a match ----------
if (PARTS.includes('3')) {
  const t = await open('high'), page = t.page;
  await start(t, 'city', true);
  await ready(page);
  const snap = async () => { await wait(2500); return page.evaluate(() => ({ ...window.__duskPhoto.state(), tex: window.__tex })); };
  const set = v => page.evaluate(v => window.__duskPBR.setGfx(v), v);
  const s = [await snap()], req0 = assetReqs(t);
  for (let i = 0; i < 3; i++) { await set('medium'); s.push(await snap()); await set('high'); s.push(await snap()); }
  for (const x of s) console.log(`switch: on ${x.on}, photo materials ${x.n}, live textures ${x.tex}`);
  const hi = s.filter((x, i) => i % 2 === 0), lo = s.filter((x, i) => i % 2 === 1);
  check(hi.every(x => x.on && x.n > 0) && lo.every(x => !x.on && x.n === 0), 'switching: photos off at Medium, on again at High');
  check(assetReqs(t) === req0, `switching: no second download (${req0} → ${assetReqs(t)} requests)`);
  check(hi.every(x => x.gpu > 0) && lo.every(x => x.gpu === 0), `switching: photo textures on the GPU only at High (High ${hi.map(x => x.gpu)}, Medium ${lo.map(x => x.gpu)})`);
  check(Math.max(...hi.slice(1).map(x => x.tex)) <= hi[0].tex + 4 && Math.max(...lo.map(x => x.tex)) - Math.min(...lo.map(x => x.tex)) <= 4, `switching: no texture leak (High ${hi.map(x => x.tex)}, Medium ${lo.map(x => x.tex)})`);
  check(t.errors.length === 0, `switching: no page or shader errors ${t.errors.slice(0, 2).join(' | ')}`);
  await t.close();
}
await browser.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall photo checks passed');
process.exit(fails.length ? 1 : 0);
