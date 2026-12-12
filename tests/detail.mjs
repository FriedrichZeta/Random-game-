// Phase 10d check: world detail on desktop at High.
// - Metro City, wet night: puddles reflect what is on screen (the half-size reflection buffer holds hits), the grass is on the lawns,
//   real braking in your car leaves skid marks.
// - Desert: grass around the oasis, the campfire smoke and flames are soft particles (second pass, depth fade shader), blood from hitting and
//   killing zombies, scorch marks, and every decal kind stops at its cap.
// - Depth of field (scoped) and motion blur (sprinting / driving): they run when asked, cost nothing when idle, and Settings has a switch for each
//   (on by default, saved, restored by Reset); phones have no switches.
// - Wind sway on trees and palms on desktop and on phones; nothing else of this phase on Medium or on phones (shaders as before).
// - Switching High ↔ Medium three times leaves no textures behind.
// - Before / after screenshots (tests/artifacts/detail-*.jpg) and frame work time and draw calls with the phase on and off, in the same session.
//
//   node tests/detail.mjs [folder]          numbers go to tests/artifacts/detail.json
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
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

const init = gfx => {
  let s = 20261212; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { if (!localStorage.getItem('dusk.save')) localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
  window.__srcs = []; window.__tex = 0;
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a); }; };
    wrap('shaderSource', function (o, a) { window.__srcs.push(a[1]); return o.apply(this, a); });
    wrap('createTexture', function (o, a) { window.__tex++; return o.apply(this, a); });
    wrap('deleteTexture', function (o, a) { if (a[0]) window.__tex--; return o.apply(this, a); });
    const d = function (o, a) { window.__gl = this; window.__dc = (window.__dc || 0) + 1; return o.apply(this, a); };
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, d);
  }
  // work time of each animation frame that drew: from the start of the callback until the GPU has finished (a 1-pixel read waits for it)
  const raf = window.requestAnimationFrame.bind(window), px = new Uint8Array(4); window.__ft = []; window.__fd = [];
  window.requestAnimationFrame = cb => raf(t => { const g = window.__gl, a = performance.now(); window.__gl = null; window.__dc = 0; cb(t); const gl = window.__gl;
    if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__ft.push(performance.now() - a); window.__fd.push(window.__dc); if (window.__ft.length > 80) { window.__ft.shift(); window.__fd.shift(); } } else window.__gl = g; });
};
async function open(gfx, phone) {
  const errs = [];
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(init, gfx);
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' && isShaderError(t)) || /CSM off|PBR off|AO off|Puddles off|Lens effects off/.test(t)) errs.push(t.slice(0, 300)); });
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  return { ctx, page, errs };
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
const st = page => page.evaluate(() => window.__duskDetail.state());
const D = (page, f, ...a) => page.evaluate(([f, a]) => window.__duskDetail[f](...a), [f, a]);
const view = (page, x, z, yaw, pitch) => page.evaluate(([x, z, y, p]) => { window.__duskGfx.at(x, z); window.__duskGfx.look(y, p); }, [x, z, yaw, pitch]);
// 18 frames: whole rounds of the shadow-cascade cycle (1, 2 and 3 frames), so draw-call averages do not depend on where the window starts
const frame = async page => { await page.evaluate(() => { window.__ft.length = 0; window.__fd.length = 0; }); await page.waitForFunction(() => window.__ft.length >= 18, null, { timeout: 180000, polling: 300 });
  return page.evaluate(() => { const t = window.__ft.slice(0, 18).sort((a, b) => a - b), d = window.__fd.slice(0, 18); return { ms: (t[8] + t[9]) / 2, draws: d.reduce((a, b) => a + b, 0) / d.length }; }); };
const med = a => { const x = [...a].sort((p, q) => p - q); return x[x.length >> 1]; };
// the same view with the phase held off and on, alternating three times; returns medians
async function ab(page, name, rounds = 3) {
  const t = { off: [], on: [] };
  for (let i = 0; i < rounds; i++) for (const on of [false, true]) { await D(page, 'hold', !on); await wait(1500); t[on ? 'on' : 'off'].push(await frame(page)); }
  await D(page, 'hold', false);
  const r = { off: med(t.off.map(f => f.ms)), on: med(t.on.map(f => f.ms)), dOff: t.off.reduce((a, f) => a + f.draws, 0) / t.off.length, dOn: t.on.reduce((a, f) => a + f.draws, 0) / t.on.length };
  r.pct = (r.on / r.off - 1) * 100;
  console.log(`  ${name}: frame work ${r.off.toFixed(0)} → ${r.on.toFixed(0)} ms (${r.pct >= 0 ? '+' : ''}${r.pct.toFixed(1)}%), draws ${r.dOff.toFixed(0)} → ${r.dOn.toFixed(0)}`);
  return r;
}
const hud = (page, show) => page.evaluate(s => { let e = document.getElementById('__hideHud'); if (!s && !e) { e = document.createElement('style'); e.id = '__hideHud'; e.textContent = 'body>*:not(#game){visibility:hidden!important}'; document.head.appendChild(e); } if (s && e) e.remove(); }, show);
const shot = (page, name) => page.screenshot({ path: join(OUT, `detail-${name}.jpg`), type: 'jpeg', quality: 88 });
// before / after of one effect, same view: the effect off, then on
async function pair(page, name, set) { await hud(page, false); for (const on of [false, true]) { await set(on); await wait(2200); await shot(page, `${name}-${on ? 'after' : 'before'}`); } await hud(page, true); }
const srcs = page => page.evaluate(() => { const s = window.__srcs; return { sway: s.some(x => x.includes('swLoc')), soft: s.some(x => x.includes('sDp')), puddle: s.some(x => x.includes('pmask')), grass: s.some(x => x.includes('vGy')), decal: s.some(x => x.includes('mix(vec3(1.),diffuseColor.rgb,vColor.r)')) }; });

const res = { perf: {} };

// ---- Metro City at High: a wet night, the lawns, the car
{
  const { ctx, page, errs } = await open('high');
  await start(page, 'metro');
  await page.evaluate(() => window.__duskGfx.hour(22)); await view(page, -28, 22, 1.6, .02); await wait(3500);
  let s = await st(page); res.metroNight = s;
  check(s.ok && s.want && s.depth && s.lv === 0, `Metro at High: the phase runs and the depth texture is there (${JSON.stringify({ want: s.want, depth: s.depth })})`);
  check(s.puddle && s.targets.pr, 'a wet night: the puddle reflection runs, with its half-size buffer');
  const pr = await D(page, 'puddleRead');
  res.puddleBuffer = pr;
  check(pr && pr.w === 480 && pr.h === 270 && pr.hit > .002, `the reflection finds what is on screen (${pr && (pr.hit * 100).toFixed(1)}% of the half-size buffer holds a reflection, ${pr && pr.w}×${pr && pr.h})`);
  check(s.lawns >= 4 && s.clumps > 2000, `grass is planted on the Metro City lawns (${s.lawns} lawns, ${s.clumps} clumps)`);
  check(s.mask === 1, 'the camera draws only layer 0 in the main pass (grass and particles come in the second pass)');
  const sh = await srcs(page); res.metroShaders = sh;
  check(sh.sway && sh.puddle && sh.soft, `the sway, puddle and soft-particle shaders are in use (${JSON.stringify(sh)})`);
  await pair(page, 'puddles', on => D(page, 'set', 'puddle', on));
  await view(page, -28, 22, 0, .03); await wait(1500);
  await pair(page, 'puddles-street', on => D(page, 'set', 'puddle', on));
  res.perf.metroNight = await ab(page, 'Metro City, wet night');
  // a park by day: grass
  await page.evaluate(() => window.__duskGfx.hour(12)); await view(page, -16, 6, 2.36, -.12); await wait(3000);
  s = await st(page);
  check(s.grass > 300 && !s.puddle, `by day: no puddles, the lawn in view has grass (${s.grass} clumps drawn)`);
  await pair(page, 'park', on => D(page, 'set', 'grass', on));
  res.perf.metroPark = await ab(page, 'Metro City, park by day');
  // real driving: brake hard at speed and the rear wheels leave skid marks
  await view(page, -4.8, 12, 0, 0); await D(page, 'car', true);
  await page.keyboard.down('KeyW'); await page.waitForFunction(() => (window.__duskDetail.carAt() || [0, 0, 0, 0])[3] > 12, null, { timeout: 120000, polling: 200 }); await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyS'); await page.waitForFunction(() => (window.__duskDetail.carAt() || [0, 0, 0, 0])[3] < 1, null, { timeout: 120000, polling: 200 }); await page.keyboard.up('KeyS');
  s = await st(page); res.skids = s.dec;
  check(s.dec.skid >= 4, `braking hard leaves skid marks (${s.dec.skid} pieces)`);
  await D(page, 'car', false);
  check(errs.length === 0, `Metro: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- Desert at High: oasis grass, the campfire, blood, scorch, caps, the lens effects
{
  const { ctx, page, errs } = await open('high');
  await start(page, 'desert');
  await view(page, -17.5, 24, 1.57, -.25); await wait(3000);
  let s = await st(page); res.desert = s;
  check(s.lawns === 1 && s.grass > 300, `grass grows around the oasis (${s.grass} clumps)`);
  check(s.soft && s.softN > 3, `the campfire smoke and flames and the dust are soft particles (${s.softN} drawn in the second pass)`);
  await pair(page, 'oasis', on => D(page, 'set', 'grass', on));
  res.perf.desertOasis = await ab(page, 'Desert, oasis');
  await view(page, -11.5, 12.5, 1.25, -.12); await wait(2000);
  await pair(page, 'fire', on => D(page, 'set', 'soft', on));
  res.perf.desertCamp = await ab(page, 'Desert, campfire');
  // blood from the real hit and kill paths
  await page.waitForFunction(() => window.__duskDetail.state && document.body.classList.contains('playing'));
  let hits = 0; for (let i = 0; i < 12; i++) if (await D(page, 'hit', false)) hits++;
  const b1 = (await st(page)).dec.blood || 0;
  await D(page, 'hit', true); await wait(300);
  const b2 = (await st(page)).dec.blood || 0;
  check(hits > 0 && b1 >= 3, `hitting zombies leaves blood on the ground (${b1} splats from ${hits} hits)`);
  check(b2 >= b1 + 1, `a zombie that falls leaves a pool (${b1} → ${b2})`);
  await D(page, 'scorch', -12, 16); s = await st(page);
  check(s.dec.scorch === 1, 'an explosion leaves a scorch mark in the decal mesh');
  for (const [k, n] of [['blood', 70], ['scorch', 30], ['skid', 260]]) await D(page, 'decal', k, n, -14, 18);
  s = await st(page); res.caps = { dec: s.dec, caps: s.caps };
  check(s.dec.blood === 48 && s.dec.scorch === 16 && s.dec.skid === 200, `every decal kind stops at its cap (blood ${s.dec.blood}/48, scorch ${s.dec.scorch}/16, skids ${s.dec.skid}/200)`);
  const sh = await srcs(page);
  check(sh.grass && sh.decal && sh.soft, `the grass, decal and soft-particle shaders are in use (${JSON.stringify(sh)})`);
  await view(page, -14, 21, 2.2, -.35); await wait(1500);
  await hud(page, false); await shot(page, 'decals'); await hud(page, true);
  await D(page, 'clear');
  // depth of field: forced on, the look through a scope (the overlay is HTML, so the picture underneath is what changes)
  await view(page, -2, 6, .9, 0); await wait(1500);
  await pair(page, 'dof', on => D(page, 'force', 'dof', on ? 1 : -1));
  s = await st(page); check(s.dof && s.targets.lh, 'depth of field runs when asked, with its half-size buffer');
  const dofT = { off: [], on: [] };
  for (let i = 0; i < 2; i++) for (const on of [false, true]) { await D(page, 'force', 'dof', on ? 1 : -1); await wait(1200); dofT[on ? 'on' : 'off'].push((await frame(page)).ms); }
  await D(page, 'force', 'dof', -1);
  res.perf.dof = { off: med(dofT.off), on: med(dofT.on) }; console.log(`  depth of field: ${res.perf.dof.off.toFixed(0)} → ${res.perf.dof.on.toFixed(0)} ms`);
  // motion blur: forced on while the view turns
  await page.evaluate(() => { let y = .9; window.__spin = setInterval(() => { y += .02; window.__duskGfx.look(y, 0); }, 16); });
  await pair(page, 'blur', on => D(page, 'force', 'mb', on ? 1 : -1));
  s = await st(page); check(s.mb, 'motion blur runs while the view moves');
  const mbT = { off: [], on: [] };
  for (let i = 0; i < 2; i++) for (const on of [false, true]) { await D(page, 'force', 'mb', on ? 1 : -1); await wait(1200); mbT[on ? 'on' : 'off'].push((await frame(page)).ms); }
  await page.evaluate(() => clearInterval(window.__spin)); await D(page, 'force', 'mb', -1); await wait(800);
  res.perf.mb = { off: med(mbT.off), on: med(mbT.on) }; console.log(`  motion blur: ${res.perf.mb.off.toFixed(0)} → ${res.perf.mb.on.toFixed(0)} ms`);
  s = await st(page); check(!s.dof && !s.mb, 'standing still with no scope: neither lens effect runs');
  check(errs.length === 0, `Desert: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- Settings > Graphics: the two switches (on the title screen)
{
  const { ctx, page, errs } = await open('high');
  await page.click('#setBtn'); await page.waitForSelector('#stDof');
  check(await page.$eval('#stDof', e => e.checked) && await page.$eval('#stMb', e => e.checked), 'Settings has "Depth of field when scoped" and "Motion blur when sprinting or driving fast", both on by default');
  await page.click('#stDof'); await page.click('#stMb'); await wait(500);
  check(JSON.stringify((await st(page)).st) === '{"dof":false,"mb":false}', 'turning them off changes the settings');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#setBtn'); await page.waitForSelector('#stDof');
  check(!(await page.$eval('#stDof', e => e.checked)) && !(await page.$eval('#stMb', e => e.checked)), 'the choices are saved across a reload');
  await page.click('#setReset'); await wait(800);
  check(await page.$eval('#stDof', e => e.checked) && await page.$eval('#stMb', e => e.checked), 'Reset turns both back on');
  check(errs.length === 0, `Settings: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- switching the preset at run time, three times (paused, so zombies spawning do not add textures of their own)
{
  const { ctx, page, errs } = await open('high'); await start(page, 'desert');
  await view(page, -17.5, 24, 1.57, -.25); await wait(1500);
  await page.keyboard.press('KeyP'); await page.waitForFunction(() => !document.body.classList.contains('playing')); await wait(1500);
  const snap = async () => { await wait(2500); return { ...(await st(page)), tex: await page.evaluate(() => window.__tex) }; };
  const s = [await snap()];
  for (let i = 0; i < 3; i++) { await page.evaluate(() => window.__duskPBR.setGfx('medium')); s.push(await snap()); await page.evaluate(() => window.__duskPBR.setGfx('high')); s.push(await snap()); }
  res.switching = s.map(x => ({ want: x.want, depth: x.depth, grass: x.grass, soft: x.soft, decals: x.decals, mask: x.mask, tex: x.tex }));
  for (const x of res.switching) console.log(`  switch: ${JSON.stringify(x)}`);
  const hi = s.filter((x, i) => i % 2 === 0), lo = s.filter((x, i) => i % 2 === 1);
  check(hi.every(x => x.want && x.depth && x.soft && x.decals && x.mask === 1) && lo.every(x => !x.want && !x.soft && !x.decals && x.grass === 0 && x.mask === 7),
    'High ↔ Medium turns the phase on and off (Medium: no grass, no soft particles, no decals, one main pass over every layer)');
  check(new Set(hi.slice(1).map(x => x.tex)).size === 1 && new Set(lo.map(x => x.tex)).size === 1, `no textures leak across switches (High ${hi.map(x => x.tex)}, Medium ${lo.map(x => x.tex)})`);
  check(errs.length === 0, `switching: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- Medium and phones: the shaders they always had, plus the sway
for (const [k, g, phone] of [['medium', 'medium', false], ['phone', 'auto', true]]) {
  const { ctx, page, errs } = await open(g, phone); await start(page, 'desert', phone);
  await view(page, -17.5, 24, 1.57, -.25); await wait(2500);
  const s = await st(page), sh = await srcs(page); res[k] = { state: s, shaders: sh };
  check(!s.want && !s.soft && !s.decals && s.grass === 0 && !s.puddle && !s.dof && !s.mb, `${k}: no grass, soft particles, decals, puddles or lens effects`);
  check(sh.sway && !sh.soft && !sh.grass && !sh.puddle && !sh.decal, `${k}: trees and palms sway, and no other shader of this phase is built (${JSON.stringify(sh)})`);
  if (phone) { const has = await page.evaluate(() => { document.getElementById('setBtn').click(); return !!document.getElementById('stDof') || !!document.getElementById('stMb'); }).catch(() => false); check(!has, 'phone: Settings has no depth of field or motion blur switch'); }
  check(errs.length === 0, `${k}: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

await writeFile(join(OUT, 'detail.json'), JSON.stringify(res, null, 1));
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall world detail checks passed');
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
