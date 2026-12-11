// Phase 10b check: cascaded shadow maps on desktop at High and High- in Metro City, Ruined City and Rustport Docks.
// - On each big map at High: 3 cascades, the near one much smaller (sharper) than the old single sun shadow map, the far one reaching
//   beyond it; no page or shader errors. Desert keeps the single map.
// - Before / after in the same scene: the same frame with the old single shadow map (cascades held off) and with cascades, for
//   screenshots, frame work time and draw calls.
// - High- uses 1024 px cascades; Medium, Low and phones keep the single map and the same shaders as before.
// - Switching High → Medium → High three times turns the cascades on and off, removes the cascade shader from every material,
//   and leaves no textures behind.
//
//   node tests/csm.mjs [folder]          screenshots go to tests/artifacts/csm-*.jpg, numbers to tests/artifacts/csm.json
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'artifacts');
await mkdir(OUT, { recursive: true });
const ROOT = process.argv[2] || join(HERE, '..');
const wait = ms => new Promise(r => setTimeout(r, ms));
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

const init = gfx => {
  let s = 20261211; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { if (!localStorage.getItem('dusk.save')) localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
  const src = new WeakMap(), att = new WeakMap(); let cur = null; window.__sh = { on: false, n: {} }; window.__tex = 0;
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a); }; };
    wrap('shaderSource', function (o, a) { src.set(a[0], a[1]); return o.apply(this, a); });
    wrap('attachShader', function (o, a) { const l = att.get(a[0]) || []; l.push(a[1]); att.set(a[0], l); return o.apply(this, a); });
    wrap('useProgram', function (o, a) { cur = a[0]; return o.apply(this, a); });
    wrap('createTexture', function (o, a) { window.__tex++; return o.apply(this, a); });
    wrap('deleteTexture', function (o, a) { if (a[0]) window.__tex--; return o.apply(this, a); });
    // shader names per draw (USE_CSM marks the cascade shader), and the draw count of each frame
    const d = function (o, a) { window.__gl = this; window.__dc = (window.__dc || 0) + 1; if (window.__sh.on) { const f = (att.get(cur) || []).map(x => src.get(x) || '').join('\n'); const k = (/#define SHADER_NAME (\w+)/.exec(f) || [, 'custom'])[1] + (/#define USE_CSM/.test(f) ? '+csm' : ''); window.__sh.n[k] = (window.__sh.n[k] || 0) + 1; } return o.apply(this, a); };
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, d);
  }
  // work time of each animation frame that drew: from the start of the callback until the GPU has finished (a 1-pixel read waits for it)
  const raf = window.requestAnimationFrame.bind(window), px = new Uint8Array(4); window.__ft = []; window.__fd = [];
  window.requestAnimationFrame = cb => raf(t => { const g = window.__gl, a = performance.now(); window.__gl = null; window.__dc = 0; cb(t); const gl = window.__gl; if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__ft.push(performance.now() - a); window.__fd.push(window.__dc); if (window.__ft.length > 80) { window.__ft.shift(); window.__fd.shift(); } } else window.__gl = g; });
};
async function open(gfx, phone) {
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(init, gfx);
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' && isShaderError(t)) || /CSM off|PBR off/.test(t)) errors.push(t.slice(0, 300)); });
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  return { ctx, page };
}
async function start(page, map, phone) {
  const click = s => phone ? page.tap(s) : page.click(s);
  await click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await click('.mc[data-mode="survival"]');
  await click(`.mapc[data-m="${map}"]`);
  await click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  await wait(2500);
}
const st = page => page.evaluate(() => window.__duskCSM.state());
const frame = async page => { await page.evaluate(() => { window.__ft.length = 0; window.__fd.length = 0; }); await page.waitForFunction(() => window.__ft.length >= 15, null, { timeout: 180000, polling: 300 });
  return page.evaluate(() => { const t = window.__ft.slice(0, 15).sort((a, b) => a - b), d = window.__fd.slice(0, 15); return { ms: t[7], draws: d.reduce((a, b) => a + b, 0) / d.length }; }); };
async function shaders(page) { await page.evaluate(() => { window.__sh.n = {}; window.__sh.on = true; }); await wait(700); return page.evaluate(() => { window.__sh.on = false; return Object.keys(window.__sh.n).filter(n => !/^Mesh(Depth|Distance)Material/.test(n)).sort(); }); }

const res = { maps: {}, shaders: {} };
// before / after on each big map: [hour, yaw, pitch] views picked to show near and far shadows
const SHOTS = { metro: [[9.2, -0.8, -0.35], [16.3, 2.4, -0.02], [16.3, -0.8, -0.3]], city: [[null, 2.2, -0.25], [null, 0.9, -0.3]], port: [[null, 3.8, -0.3], [null, 2.2, -0.05]] };
for (const map of ['metro', 'city', 'port']) {
  const { ctx, page } = await open('high');
  await start(page, map);
  const s = await st(page); res.maps[map] = { state: s };
  check(s.on && !s.bad && !s.sun && s.size === 2048 && s.widths.length === 3, `${map}: 3 cascades of 2048 px at High (${JSON.stringify(s.breaks)} m)`);
  check(s.widths[0] < s.sunWidth / 1.5, `${map}: near cascade covers ${s.widths[0]} m instead of the old ${s.sunWidth} m, so near shadows are sharper`);
  check(s.breaks[2][1] > s.sunWidth / 2, `${map}: shadows reach ${s.breaks[2][1]} m from you (old map: ${s.sunWidth / 2} m from its centre)`);
  check(s.patched > 0, `${map}: ${s.patched} lit materials in the scene use the cascade shader`);
  const t = { single: [], csm: [] };
  for (let r = 0; r < 2; r++) for (const h of [true, false]) { await page.evaluate(h => window.__duskCSM.hold(h), h); await wait(1500); t[h ? 'single' : 'csm'].push(await frame(page)); }
  const avg = a => ({ ms: a.reduce((x, y) => x + y.ms, 0) / a.length, draws: a.reduce((x, y) => x + y.draws, 0) / a.length });
  res.maps[map].single = avg(t.single); res.maps[map].csm = avg(t.csm);
  const A = res.maps[map].single, B = res.maps[map].csm;
  console.log(`  ${map}: frame work ${A.ms.toFixed(0)} → ${B.ms.toFixed(0)} ms (${((B.ms / A.ms - 1) * 100).toFixed(0)}%), draws ${A.draws.toFixed(0)} → ${B.draws.toFixed(0)} (${((B.draws / A.draws - 1) * 100).toFixed(0)}%)`);
  for (const [i, [h, y, p]] of SHOTS[map].entries()) {
    if (h != null) await page.evaluate(h => window.__duskGfx.hour(h), h);
    await page.evaluate(([y, p]) => window.__duskGfx.look(y, p), [y, p]);
    for (const hold of [true, false]) { await page.evaluate(h => window.__duskCSM.hold(h), hold); await wait(1800); await page.screenshot({ path: join(OUT, `csm-${map}-${i}-${hold ? 'before' : 'after'}.jpg`), type: 'jpeg', quality: 85 }); }
  }
  // High-: smaller cascades
  await page.evaluate(() => window.__duskCSM.level(1)); await wait(1500);
  const s1 = await st(page); check(s1.on && s1.size === 1024, `${map}: High- keeps the cascades at 1024 px`);
  await ctx.close();
}
// Desert stays on the single map
{ const { ctx, page } = await open('high'); await start(page, 'desert'); const s = await st(page); check(!s.on && s.sun && s.patched === 0, 'desert: single sun shadow map, no cascade shader'); await ctx.close(); }
// switching the preset at run time, three times
{
  const { ctx, page } = await open('high'); await start(page, 'metro');
  const snap = async () => { await wait(2500); return { ...(await st(page)), tex: await page.evaluate(() => window.__tex) }; };
  const s = [await snap()];
  for (let i = 0; i < 3; i++) { await page.evaluate(() => window.__duskPBR.setGfx('medium')); s.push(await snap()); await page.evaluate(() => window.__duskPBR.setGfx('high')); s.push(await snap()); }
  res.switching = s.map(x => ({ on: x.on, patched: x.patched, tex: x.tex, sun: x.sun }));
  for (const x of res.switching) console.log(`  switch: cascades ${x.on}, materials with the cascade shader ${x.patched}, sun ${x.sun}, live textures ${x.tex}`);
  const hi = s.filter((x, i) => i % 2 === 0), lo = s.filter((x, i) => i % 2 === 1);
  check(hi.every(x => x.on && x.patched > 0 && !x.sun) && lo.every(x => !x.on && x.patched === 0 && x.sun), 'switching High ↔ Medium turns the cascades on and off and takes the cascade shader off every material');
  check(Math.max(...hi.map(x => x.tex)) - Math.min(...hi.map(x => x.tex)) <= 4 && Math.max(...lo.map(x => x.tex)) - Math.min(...lo.map(x => x.tex)) <= 4, `no textures leak across switches (High ${hi.map(x => x.tex)}, Medium ${lo.map(x => x.tex)})`);
  await ctx.close();
}
// Medium and phones: no cascades and no cascade shader anywhere
for (const [k, g, phone] of [['medium', 'medium', false], ['phone', 'auto', true]]) {
  const { ctx, page } = await open(g, phone); await start(page, 'metro', phone);
  const s = await st(page); res.shaders[k] = await shaders(page);
  check(!s.on && s.patched === 0 && !res.shaders[k].some(n => n.endsWith('+csm')), `${k}: no cascades and no cascade shader (${res.shaders[k].join(', ')})`);
  await ctx.close();
}
check(errors.length === 0, `no page or shader errors ${errors.slice(0, 3).join(' | ')}`);
await writeFile(join(OUT, 'csm.json'), JSON.stringify(res, null, 1));
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall cascade checks passed');
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
