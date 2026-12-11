// Performance check for Dusk Arena: starts a Survival run on each map, plays a few seconds and reports
// WebGL draw calls and triangles per frame (counted at the WebGL level, so it works on any version of
// index.html), plus what the in-game F3 overlay shows when the version has one. For Metro City it also
// lists the most repeated draws (same shader, same vertex count): the best candidates for instancing.
//
//   node tests/perf.mjs [folder with index.html]      (default: this repository)
//   PERF_MAPS=metro,desert node tests/perf.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const MAPS = (process.env.PERF_MAPS || 'desert,city,hospital,port,metro').split(',');
const server = await serve(ROOT);
const browser = await launch();
const errors = [];

const init = () => {
  const C = { frames: 0, draws: 0, verts: 0, census: null, hist: [] };
  window.__pf = C;
  const prog = new WeakMap(), src = new WeakMap(), att = new WeakMap();
  let cur = null;
  const label = p => { const f = (att.get(p) || []).map(s => src.get(s) || '').join('\n'); return (/#define SHADER_NAME (\w+)/.exec(f) || [, 'custom'])[1] + (/#define USE_INSTANCING\b/.test(f) ? '+inst' : ''); };
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a) } };
    wrap('shaderSource', function (o, a) { src.set(a[0], a[1]); return o.apply(this, a) });
    wrap('attachShader', function (o, a) { const l = att.get(a[0]) || []; l.push(a[1]); att.set(a[0], l); return o.apply(this, a) });
    wrap('useProgram', function (o, a) { cur = a[0]; return o.apply(this, a) });
    const draw = cntIdx => function (o, a) {
      C.draws++; const n = a[cntIdx]; C.verts += n;
      if (C.census) { if (!prog.has(cur)) prog.set(cur, label(cur)); const k = prog.get(cur) + ' · ' + n + ' verts'; C.census[k] = (C.census[k] || 0) + 1; }
      return o.apply(this, a);
    };
    wrap('drawArrays', draw(2)); wrap('drawElements', draw(1)); wrap('drawArraysInstanced', draw(2)); wrap('drawElementsInstanced', draw(1));
  }
  const raf = window.requestAnimationFrame.bind(window);
  // Only callbacks that drew count as frames (Playwright's own polling also uses requestAnimationFrame).
  window.requestAnimationFrame = cb => raf(t => { C.draws = C.verts = 0; cb(t); if (C.draws) { C.hist.push([C.draws, C.verts]); C.frames++; if (C.census) { C.done = C.census; C.census = null; } } });
};

const rows = [];
for (const map of MAPS) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(map + ': ' + e));
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click('.mc[data-mode="survival"]');
  await page.click(`.mapc[data-m="${map}"]`);
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.keyboard.press('F3');
  const f0 = await page.evaluate(() => window.__pf.frames);
  await page.waitForFunction(f => window.__pf.frames >= f + 8, f0, { timeout: 180000, polling: 500 });
  const r = await page.evaluate(() => {
    const h = window.__pf.hist.slice(-6), avg = i => Math.round(h.reduce((s, x) => s + x[i], 0) / h.length);
    const o = document.getElementById('perf'), d = o && o.style.display !== 'none' ? { ...o.dataset } : null;
    return { draws: avg(0), verts: avg(1), overlay: d };
  });
  if (map === 'metro') {
    await page.evaluate(() => { window.__pf.done = null; window.__pf.census = {}; });
    await page.waitForFunction(() => window.__pf.done, null, { timeout: 60000, polling: 500 });
    r.census = await page.evaluate(() => Object.entries(window.__pf.done).sort((a, b) => b[1] - a[1]).slice(0, 25));
    r.inv = await page.evaluate(() => window.__duskPerf ? window.__duskPerf.inv() : null);
  }
  rows.push({ map, ...r });
  const ov = r.overlay ? `   overlay: ${r.overlay.fps} FPS, ${r.overlay.calls} draw calls, ${(r.overlay.tris / 1000).toFixed(0)}k triangles, ${r.overlay.tex} textures, ${r.overlay.prog} shaders, graphics ${r.overlay.q}` : '   (no F3 overlay in this version)';
  console.log(`${map.padEnd(9)} draw calls/frame ${String(r.draws).padStart(5)}   vertices/frame ${String(r.verts).padStart(8)}\n${ov}`);
  await ctx.close();
}
const metro = rows.find(r => r.census);
if (metro) {
  console.log('\nMetro City, one frame: most repeated draws (shader · vertices: count)');
  for (const [k, v] of metro.census) console.log(`  ${String(v).padStart(4)}  ${k}`);
  if (metro.inv) {
    console.log('\nMetro City, visible objects by group (scene child · count):');
    for (const [k, v] of metro.inv.objects) console.log(`  ${String(v).padStart(5)}  ${k}`);
    console.log('\nMetro City, visible objects by kind (group | material geometry size vertices):');
    for (const [k, v] of metro.inv.kinds) console.log(`  ${String(v).padStart(5)}  ${k}`);
  }
}
await browser.close();
server.close();
if (errors.length) { console.log('\nPage errors:\n  ' + errors.join('\n  ')); process.exitCode = 1; }
