// Memory check for Dusk Arena: counts live WebGL textures, buffers and shader programs while
// switching maps (Desert -> Metro -> Desert -> Metro -> Desert) and then while playing in Metro City,
// plus the WebGL draw calls in the last frame.
// It counts at the WebGL level, so it measures any version of index.html, old or new.
//
//   node tests/memory.mjs [folder with index.html]      (default: this repository)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch, isShaderError } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(ROOT);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
await ctx.addInitScript(() => {
  const C = { tex: 0, buf: 0, prog: 0, frames: 0, draws: 0, lastDraws: 0, live: new Map() };
  window.__gl = C;
  const src = new WeakMap(), att = new WeakMap();
  const label = p => {
    const f = (att.get(p) || []).map(s => src.get(s) || '').join('\n');
    const name = (/#define SHADER_NAME (\w+)/.exec(f) || [, 'custom'])[1];
    const flags = ['USE_MAP', 'USE_ENVMAP', 'ENVMAP_TYPE_CUBE_UV', 'USE_INSTANCING', 'USE_COLOR', 'USE_EMISSIVEMAP', 'USE_NORMALMAP', 'USE_SHADOWMAP', 'USE_FOG', 'DOUBLE_SIDED', 'FLAT_SHADED', 'USE_SKINNING']
      .filter(d => new RegExp('#define ' + d + '\\b').test(f)).map(d => d.replace(/^USE_/, '').toLowerCase());
    return name + (flags.length ? ' [' + flags.join(',') + ']' : '');
  };
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, o, a) } };
    wrap('createTexture', function (o, a) { C.tex++; return o.apply(this, a) });
    wrap('deleteTexture', function (o, a) { if (a[0]) C.tex--; return o.apply(this, a) });
    wrap('createBuffer', function (o, a) { C.buf++; return o.apply(this, a) });
    wrap('deleteBuffer', function (o, a) { if (a[0]) C.buf--; return o.apply(this, a) });
    wrap('createProgram', function (o, a) { C.prog++; return o.apply(this, a) });
    wrap('deleteProgram', function (o, a) { if (a[0]) { C.prog--; C.live.delete(a[0]) } return o.apply(this, a) });
    wrap('shaderSource', function (o, a) { src.set(a[0], a[1]); return o.apply(this, a) });
    wrap('attachShader', function (o, a) { const l = att.get(a[0]) || []; l.push(a[1]); att.set(a[0], l); return o.apply(this, a) });
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (P[n]) wrap(n, function (o, a) { C.draws++; return o.apply(this, a) });
    wrap('linkProgram', function (o, a) { C.live.set(a[0], label(a[0])); return o.apply(this, a) });
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => { C.frames++; C.lastDraws = C.draws; C.draws = 0; cb(t) });
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error' && isShaderError(m.text())) errors.push('shader error'); });

const frames = async (n = 6) => { const f = await page.evaluate(() => window.__gl.frames); await page.waitForFunction(t => window.__gl.frames >= t, f + n, { timeout: 120000 }); };
const rows = [];
const snap = async step => { await frames(); const s = await page.evaluate(() => ({ tex: __gl.tex, buf: __gl.buf, prog: __gl.prog, draws: __gl.lastDraws })); rows.push({ step, ...s }); console.log(`${step.padEnd(28)} textures ${String(s.tex).padStart(4)}  buffers ${String(s.buf).padStart(5)}  programs ${String(s.prog).padStart(3)}  draw calls/frame ${String(s.draws).padStart(4)}`); };

await page.goto(server.url, { waitUntil: 'load' });
await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 30000 });
await page.click('#mBtn');
await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
await page.click('.mc[data-mode="survival"]');
await page.click('.mapc[data-m="desert"]');
await snap('menu: desert (start)');
let programsInMetro = null;
for (const [i, m] of ['metro', 'desert', 'metro', 'desert'].entries()) {
  await page.click(`.mapc[data-m="${m}"]`);
  await snap(`menu: ${m} (${i + 2})`);
  if (m === 'metro' && !programsInMetro) programsInMetro = await page.evaluate(() => { const h = {}; for (const l of window.__gl.live.values()) h[l] = (h[l] || 0) + 1; return h; });
}
// Start a run in Metro City and play a little.
await page.click('.mapc[data-m="metro"]');
await page.click('#bPlay');
await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 30000 });
await frames(12);
await snap('metro: playing');
console.log('\nShader programs alive in Metro City (menu), by material type:');
for (const [k, v] of Object.entries(programsInMetro || {}).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(3)}  ${k}`);
await browser.close();
server.close();
if (errors.length) { console.log('\nErrors:\n  ' + [...new Set(errors)].join('\n  ')); process.exitCode = 1; }
