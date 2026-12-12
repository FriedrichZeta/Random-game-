// Phase 10a check: physically based materials at High on desktop, nothing changed on phones or at Medium/Low.
// For one build (a folder with index.html) it takes a screenshot of every map at High (Metro City at noon, sunset and a wet night),
// measures the average brightness of each and the frame time, and counts which shaders draw a frame at High, at Medium and on a phone.
// Math.random is seeded, so two builds lay out the random cities the same way and can be compared.
//
//   node tests/pbr.mjs [folder] [label]          writes tests/artifacts/pbr-<label>-*.jpg and tests/artifacts/pbr-<label>.json
//   node tests/pbr.mjs --compare before after    compares two saved runs: brightness, frame time, shaders on phone and Medium
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'artifacts');
await mkdir(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));

if (process.argv[2] === '--compare') {
  const [a, b] = await Promise.all(process.argv.slice(3, 5).map(async l => JSON.parse(await readFile(join(OUT, `pbr-${l}.json`), 'utf8'))));
  const fails = [], check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
  console.log('scene                     brightness before → after      frame ms before → after');
  for (const k of Object.keys(a.shots)) {
    const x = a.shots[k], y = b.shots[k]; if (!y) continue;
    const db = (y.luma / x.luma - 1) * 100, dt = (y.ms / x.ms - 1) * 100;
    console.log(`${k.padEnd(26)}${x.luma.toFixed(1).padStart(6)} → ${y.luma.toFixed(1).padEnd(6)} (${db >= 0 ? '+' : ''}${db.toFixed(1)}%)   ${x.ms.toFixed(0).padStart(5)} → ${y.ms.toFixed(0).padEnd(5)} (${dt >= 0 ? '+' : ''}${dt.toFixed(0)}%)`);
    check(Math.abs(db) <= 10, `${k}: average brightness within 10% (${db.toFixed(1)}%)`);
  }
  // the shadow-map pass (depth shaders) only draws in the frames where the shadow is refreshed, so it is left out of this comparison
  const surf = l => JSON.stringify((l || []).filter(n => !/^Mesh(Depth|Distance)Material$/.test(n)));
  for (const k of ['phone', 'medium']) {
    const same = surf(a.shaders[k]) === surf(b.shaders[k]);
    check(same, `${k}: the same shaders draw as before ${same ? '' : JSON.stringify(a.shaders[k]) + ' vs ' + JSON.stringify(b.shaders[k])}`);
  }
  if (b.switching) {
    const s = b.switching, hi = s.filter((x, i) => i % 2 === 0), lo = s.filter((x, i) => i % 2 === 1);
    check(hi.every(x => x.on && x.n > 0) && lo.every(x => !x.on && x.n === 0), 'switching High ↔ Medium turns the materials on and off');
    check(lo.every(x => x.std < hi[0].std), `at Medium the converted materials are gone (standard meshes ${lo.map(x => x.std)} vs ${hi[0].std} at High)`);
    check(Math.max(...hi.slice(1).map(x => x.tex)) <= hi[0].tex + 4 && Math.max(...lo.map(x => x.tex)) - Math.min(...lo.map(x => x.tex)) <= 4, `no textures leak across switches (High ${hi.map(x => x.tex)}, Medium ${lo.map(x => x.tex)})`);
  }
  console.log(`High shaders before: ${JSON.stringify(a.shaders.high)}\nHigh shaders after:  ${JSON.stringify(b.shaders.high)}`);
  console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall comparisons passed');
  process.exit(fails.length ? 1 : 0);
}

const ROOT = process.argv[2] || join(HERE, '..');
const LABEL = process.argv[3] || 'run';
const server = await serve(ROOT);
const browser = await launch();
const errors = [];

// seeded Math.random (same layout in every build) and a fixed graphics preset, written the way an old save would be
const init = gfx => {
  let s = 20261211; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { if (!localStorage.getItem('dusk.save')) localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
  // shader names per draw, counted at the WebGL level so it works on any build
  const src = new WeakMap(), att = new WeakMap(); let cur = null; window.__sh = { on: false, n: {} };
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a); }; };
    wrap('shaderSource', function (o, a) { src.set(a[0], a[1]); return o.apply(this, a); });
    wrap('attachShader', function (o, a) { const l = att.get(a[0]) || []; l.push(a[1]); att.set(a[0], l); return o.apply(this, a); });
    wrap('useProgram', function (o, a) { cur = a[0]; return o.apply(this, a); });
    const d = function (o, a) { if (window.__sh.on) { const f = (att.get(cur) || []).map(x => src.get(x) || '').join('\n'); const k = (/#define SHADER_NAME (\w+)/.exec(f) || [, 'custom'])[1]; window.__sh.n[k] = (window.__sh.n[k] || 0) + 1; } return o.apply(this, a); };
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, d);
    wrap('drawElements', function (o, a) { window.__gl = this; return o.apply(this, a); });
    wrap('createTexture', function (o, a) { window.__tex = (window.__tex || 0) + 1; return o.apply(this, a); });
    wrap('deleteTexture', function (o, a) { if (a[0]) window.__tex--; return o.apply(this, a); });
  }
  // work time of each animation frame that drew: from the start of the callback until the GPU has finished it (a 1-pixel read waits for it)
  const raf = window.requestAnimationFrame.bind(window), px = new Uint8Array(4); window.__ft = [];
  window.requestAnimationFrame = cb => raf(t => { const g = window.__gl, a = performance.now(); window.__gl = null; cb(t); const gl = window.__gl || null; if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__ft.push(performance.now() - a); if (window.__ft.length > 60) window.__ft.shift(); } else window.__gl = g; });
};

async function open(gfx, phone) {
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(init, gfx);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && isShaderError(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  return { ctx, page };
}
async function start(page, map, phone) {
  const click = s => phone ? page.tap(s) : page.click(s);
  await click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await click(`.mc[data-mode="${map === 'colosseum' ? 'elem' : 'survival'}"]`);
  if (map !== 'colosseum') await click(`.mapc[data-m="${map}"]`);
  await click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  await wait(2500);
}
const gfx = (page, f, ...a) => page.evaluate(([f, a]) => window.__duskGfx[f](...a), [f, a]);
async function luma(page, buf) {
  return page.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return s / (d.length / 4);
  }, buf.toString('base64'));
}
// median work time of the next 15 frames that drew
const frameMs = async page => { await page.evaluate(() => { window.__ft.length = 0; }); await page.waitForFunction(() => window.__ft.length >= 15, null, { timeout: 120000, polling: 250 }); return page.evaluate(() => { const t = window.__ft.slice(0, 15).sort((a, b) => a - b); return t[7]; }); };
// A few objects only draw some of the time (a dropped coin, a drink glass), so a short window sees them in one run and not in the next:
// the window is long enough for them to turn up in both runs.
async function countShaders(page) { await page.evaluate(() => { window.__sh.n = {}; window.__sh.on = true; }); await wait(5000); return page.evaluate(() => { window.__sh.on = false; return Object.keys(window.__sh.n).sort(); }); }

const res = { label: LABEL, shots: {}, shaders: {}, pbr: {} };
const VIEWS = { desert: [0.7, 0.02], city: [0.9, 0.04], hospital: [0.4, 0.0], port: [2.2, 0.02], colosseum: [0.3, 0.05], metro: [2.4, 0.06] };
for (const map of ['desert', 'city', 'hospital', 'port', 'colosseum', 'metro']) {
  const { ctx, page } = await open('high');
  await start(page, map);
  const times = map === 'metro' ? [['noon', 12], ['sunset', 18.9], ['wetnight', 21.5]] : [['', null]];
  for (const [name, h] of times) {
    if (h != null) await gfx(page, 'hour', h);
    await gfx(page, 'look', ...VIEWS[map]);
    await wait(2500);
    const key = map + (name ? '-' + name : ''), buf = await page.screenshot({ type: 'jpeg', quality: 80 });
    await writeFile(join(OUT, `pbr-${LABEL}-${key}.jpg`), buf);
    res.shots[key] = { luma: await luma(page, buf), ms: await frameMs(page) };
    console.log(`${key}: brightness ${res.shots[key].luma.toFixed(1)}, ${res.shots[key].ms.toFixed(0)} ms a frame`);
  }
  if (map === 'metro') res.shaders.high = await countShaders(page);
  res.pbr[map] = await page.evaluate(() => window.__duskPBR ? window.__duskPBR.state() : null);
  if (res.pbr[map]) console.log(`  PBR: ${JSON.stringify(res.pbr[map])}`);
  await ctx.close();
}
// switching the preset at run time: High → Medium → High, three times. The materials must swap both ways and the extra textures must be freed
{
  const { ctx, page } = await open('high');
  await start(page, 'metro');
  if (await page.evaluate(() => !!(window.__duskPBR && window.__duskPBR.setGfx))) {
  const snap = async () => { await wait(2500); return page.evaluate(() => ({ ...window.__duskPBR.state(), std: window.__duskPBR.types().MeshStandardMaterial || 0, tex: window.__tex })); };
  const set = v => page.evaluate(v => window.__duskPBR.setGfx(v), v);
  const s = [await snap()];
  for (let i = 0; i < 3; i++) { await set('medium'); s.push(await snap()); await set('high'); s.push(await snap()); }
  res.switching = s;
  for (const x of s) console.log(`switch: on ${x.on}, converted ${x.n}, standard meshes ${x.std}, live textures ${x.tex}`);
  }
  await ctx.close();
}
for (const [k, g, phone] of [['medium', 'medium', false], ['phone', 'auto', true]]) {
  const { ctx, page } = await open(g, phone);
  await start(page, 'metro', phone);
  res.shaders[k] = await countShaders(page);
  console.log(`${k}: shaders ${res.shaders[k].join(', ')}`);
  await ctx.close();
}
res.errors = errors;
await writeFile(join(OUT, `pbr-${LABEL}.json`), JSON.stringify(res, null, 1));
console.log(errors.length ? `page or shader errors: ${errors.slice(0, 3).join(' | ')}` : 'no page or shader errors');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
