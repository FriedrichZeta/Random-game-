// Phase 10c check: real ambient occlusion (SAO) on desktop at High.
// - Metro City at High: the occlusion runs at half size on a depth texture, kerbs and corners get dark, open road stays at 1, the buffer is valid,
//   the shader corner shading (aoMat) is switched off while it runs, and the shaders use texelFetch.
// - The gun is never darkened by what is behind it.
// - Settings > Graphics has an "Ambient occlusion" switch on desktop (on by default, saved, restored by Reset) and none on a phone.
// - Off (switch, Medium, Low or a phone) is the old picture: no depth texture, no occlusion shader, aoMat back on.
// - Switching High → Medium → High three times turns it on and off and leaves no textures behind.
// - If the occlusion shader cannot compile, the game falls back to aoMat and keeps drawing.
// - Before / after screenshots, and frame work time and draw calls with it on and off.
//
//   node tests/ao.mjs [folder]          screenshots go to tests/artifacts/ao-*.jpg, numbers to tests/artifacts/ao.json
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
  let s = 20261212; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { if (!localStorage.getItem('dusk.save')) localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
  // Phase 10d (renderer/detail.js) is held off here, so this test sees the occlusion alone: the depth texture is the occlusion's, as before
  window.__duskHoldDetail = true;
  window.__srcs = []; window.__tex = 0;
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a); }; };
    wrap('shaderSource', function (o, a) { window.__srcs.push(a[1]); return o.apply(this, a); });
    wrap('createTexture', function (o, a) { window.__tex++; return o.apply(this, a); });
    wrap('deleteTexture', function (o, a) { if (a[0]) window.__tex--; return o.apply(this, a); });
    const d = function (o, a) { window.__gl = this; window.__dc = (window.__dc || 0) + 1; return o.apply(this, a); };
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, d);
  }
  // work time of each animation frame that drew: from the start of the callback until the GPU has finished (a 1-pixel read waits for it);
  // and, when asked, the canvas exactly as that frame drew it (before the page composites it), for reading pixels without the HUD
  const raf = window.requestAnimationFrame.bind(window), px = new Uint8Array(4); window.__ft = []; window.__fd = [];
  window.requestAnimationFrame = cb => raf(t => { const g = window.__gl, a = performance.now(); window.__gl = null; window.__dc = 0; cb(t); const gl = window.__gl;
    if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__ft.push(performance.now() - a); window.__fd.push(window.__dc); if (window.__ft.length > 80) { window.__ft.shift(); window.__fd.shift(); } } else window.__gl = g;
    if (window.__grab) { window.__grab = false; const c = document.querySelector('#game canvas'); window.__grabbed = c ? c.toDataURL('image/png') : 'none'; } });
};
async function open(gfx, phone) {
  const errs = [];
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(init, gfx);
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' && isShaderError(t)) || /CSM off|PBR off|AO off/.test(t)) errs.push(t.slice(0, 300)); });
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
const st = page => page.evaluate(() => window.__duskAO.state());
// 18 frames: the shadow cascades update every 1st, 2nd and 3rd frame, so the draw calls repeat every 6 frames, and whole rounds of them
// keep the average the same wherever the window starts (15 frames could differ by dozens of draws between two windows)
const frame = async page => { await page.evaluate(() => { window.__ft.length = 0; window.__fd.length = 0; }); await page.waitForFunction(() => window.__ft.length >= 18, null, { timeout: 180000, polling: 300 });
  return page.evaluate(() => { const t = window.__ft.slice(0, 18).sort((a, b) => a - b), d = window.__fd.slice(0, 18); return { ms: (t[8] + t[9]) / 2, draws: d.reduce((a, b) => a + b, 0) / d.length }; }); };
// the red channel of the canvas inside a box (fractions of width and height): mean, darkest, and the share of pixels below 0.8
async function grab(page, box) {
  await page.evaluate(() => { window.__grabbed = null; window.__grab = true; });
  await page.waitForFunction(() => window.__grabbed, null, { timeout: 120000, polling: 200 });
  return page.evaluate(async box => { const img = new Image(); img.src = window.__grabbed; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); const W = img.width, H = img.height, x0 = Math.floor(box[0] * W), y0 = Math.floor(box[1] * H), x1 = Math.floor(box[2] * W), y1 = Math.floor(box[3] * H);
    const d = x.getImageData(x0, y0, x1 - x0, y1 - y0).data; let s = 0, m = 255, k = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = d[i]; s += v; if (v < m) m = v; if (v < 204) k++; }
    return { mean: s / n / 255, min: m / 255, dark: k / n }; }, box); }
const shot = (page, name) => page.screenshot({ path: join(OUT, `ao-${name}.jpg`), type: 'jpeg', quality: 85 });
const ao = (page, v) => page.evaluate(v => window.__duskAO.set(v), v);
const srcs = page => page.evaluate(() => { const s = window.__srcs; return { texelFetch: s.some(x => x.includes('texelFetch')), aoK: s.some(x => x.includes('aoK')), aos: s.some(x => /uniform float [\w,]*\baos\b/.test(x)) }; });

const res = { maps: {} };

// ---- Metro City at High
{
  const { ctx, page, errs } = await open('high');
  await start(page, 'metro');
  await page.evaluate(() => { window.__duskGfx.hour(12); window.__duskGfx.at(-28, 22); window.__duskGfx.look(0, 0.05); });
  await wait(3000);
  const s = await st(page); res.maps.metro = { state: s };
  check(s.ok && s.on && !s.fail && s.lv === 0 && s.depthTexture, `Metro at High: occlusion on, depth texture attached (${JSON.stringify({ on: s.on, fail: s.fail, depth: s.depthTexture })})`);
  check(s.half && s.half[0] === Math.ceil(s.size[0] / 2) && s.half[1] === Math.ceil(s.size[1] / 2), `it runs at half size (${s.half} for ${s.size})`);
  check(s.fake === 0, 'the shader corner shading (aoMat) is off while it runs');
  const sh = await srcs(page);
  check(sh.texelFetch && sh.aoK && sh.aos, `the occlusion shaders are in use (texelFetch ${sh.texelFetch}, aoMat switch ${sh.aoK}, composite ${sh.aos})`);
  const r = await page.evaluate(() => window.__duskAO.read());
  res.maps.metro.buffer = r;
  check(r && r.badAlpha === 0 && r.mean > .6 && r.mean < .999 && r.dark > .005 && r.min < .5, `the buffer is valid: mean ${r && r.mean.toFixed(3)}, ${r && (r.dark * 100).toFixed(1)}% of pixels darker than 0.9, darkest ${r && r.min.toFixed(2)}`);
  // what it shows: the kerb on the right is dark, the open road on the left stays open (the AO alone, as the picture uses it)
  await page.evaluate(() => window.__duskAO.view(true)); await wait(1200);
  const kerb = await grab(page, [.62, .7, .85, 1]), road = await grab(page, [.08, .72, .45, .95]);
  await page.evaluate(() => window.__duskAO.view(false));
  res.maps.metro.kerb = kerb; res.maps.metro.road = road;
  check(kerb.min < .8 && kerb.dark > .02, `the kerb darkens naturally (darkest ${kerb.min.toFixed(2)}, ${(kerb.dark * 100).toFixed(1)}% of that area below 0.8)`);
  check(road.mean > .97, `open road stays unoccluded (mean ${road.mean.toFixed(3)})`);
  // frame work, on and off
  const t = { off: [], on: [] };
  for (let i = 0; i < 3; i++) for (const on of [false, true]) { await ao(page, on); await wait(1500); t[on ? 'on' : 'off'].push(await frame(page)); }
  const med = a => { const x = a.map(f => f.ms).sort((p, q) => p - q); return x[x.length >> 1]; }, dr = a => a.reduce((p, q) => p + q.draws, 0) / a.length;
  res.maps.metro.off = { ms: med(t.off), draws: dr(t.off) }; res.maps.metro.on = { ms: med(t.on), draws: dr(t.on) };
  console.log(`  metro: frame work ${med(t.off).toFixed(0)} → ${med(t.on).toFixed(0)} ms (${((med(t.on) / med(t.off) - 1) * 100).toFixed(0)}%), draws ${dr(t.off).toFixed(0)} → ${dr(t.on).toFixed(0)}`);
  check(med(t.on) < med(t.off) * 1.3, 'frame work time with occlusion stays within +30% (software rendering is noisy; the target on a real GPU is +10%)');
  // four small passes are four draws; the rest is noise from things moving in and out of view. A second pass over the scene would add about a thousand.
  check(dr(t.on) - dr(t.off) <= 40, `it adds only a handful of draw calls, not a second pass over the scene (${(dr(t.on) - dr(t.off)).toFixed(0)}: four small passes)`);
  // before / after pictures
  const V = [[-28, 22, 0, .05], [0, 0, 3.9, .05], [-20, -18, 1.6, .03]];
  for (const [i, [x, z, yaw, pitch]] of V.entries()) {
    await page.evaluate(([x, z, y, p]) => { window.__duskGfx.at(x, z); window.__duskGfx.look(y, p); }, [x, z, yaw, pitch]);
    for (const on of [false, true]) { await ao(page, on); await wait(1800); await shot(page, `metro-${i}-${on ? 'after' : 'before'}`); }
  }
  await ao(page, true); await wait(1500);

  check(errs.length === 0, `Metro: no page or shader errors ${errs.slice(0, 3).join(' | ')}`); errs.length = 0;
  await ctx.close();
}

// ---- Settings > Graphics: the switch (on the title screen)
{
  const { ctx, page, errs } = await open('high');
  await page.click('#setBtn'); await page.waitForSelector('#stAo');
  check(await page.$eval('#stAo', e => e.checked), 'Settings > Graphics has an "Ambient occlusion" switch, on by default');
  await wait(1500); const on = await st(page);
  check(on.on && on.fake === 0, 'at High the occlusion runs behind the menu');
  await page.click('#stAo'); await wait(2000);
  const off = await st(page);
  check(!off.on && off.setting === false && off.fake === 1 && !off.depthTexture && !off.half, `turning it off: no depth texture, no occlusion targets, aoMat back on (${JSON.stringify({ on: off.on, fake: off.fake, depth: off.depthTexture })})`);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  await page.click('#setBtn'); await page.waitForSelector('#stAo');
  const kept = { checked: await page.$eval('#stAo', e => e.checked), setting: (await st(page)).setting };
  check(kept.checked === false && kept.setting === false, `the choice is saved (after a reload: switch ${kept.checked}, setting ${kept.setting})`);
  await page.click('#setReset'); await wait(1000);
  const rst = { checked: await page.$eval('#stAo', e => e.checked), setting: (await st(page)).setting };
  check(rst.checked === true && rst.setting === true, 'Reset puts it back on');
  check(errs.length === 0, `Settings: no page or shader errors ${errs.slice(0, 3).join(' | ')}`); errs.length = 0;
  await ctx.close();
}

// ---- Port: containers, and the gun
{
  const { ctx, page, errs } = await open('high');
  await start(page, 'port');
  const s = await st(page); res.maps.port = { state: s };
  check(s.on && !s.fail, 'Port at High: occlusion on');
  // look so the foot of a wall runs behind the gun, with the brightness fade off so only the gun mask can change the picture there
  await page.evaluate(() => { window.__duskGfx.look(2.2, .04); window.__duskAO.tune({ m0: 99, m1: 100 }); window.__duskAO.view(true); }); await wait(2500);
  const gunBox = [.66, .71, .83, .93];
  const withMask = await grab(page, gunBox);
  await page.evaluate(() => window.__duskAO.tune({ gm: 0 })); await wait(1200);
  const noMask = await grab(page, gunBox);
  await page.evaluate(() => { window.__duskAO.tune({ gm: 1, m0: .6, m1: 1.3 }); window.__duskAO.view(false); });
  res.maps.port.gun = { withMask, noMask };
  check(withMask.mean > noMask.mean + .05, `the gun is not darkened by what is behind it (box mean ${withMask.mean.toFixed(3)} with the gun mask, ${noMask.mean.toFixed(3)} without)`);
  // the window changes size while it runs, once to an odd size: the depth texture and every occlusion target follow, nothing is left behind.
  // The game is paused for this: zombies that spawn during the wait bring small canvas textures of their own, which would look like a leak.
  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => !document.body.classList.contains('playing')); await wait(1500);
  const tex0 = await page.evaluate(() => window.__tex);
  for (const [vw, vh] of [[800, 450], [801, 451], [960, 540]]) {
    await page.setViewportSize({ width: vw, height: vh }); await wait(2500);
    const q = await st(page), r = await page.evaluate(() => window.__duskAO.read());
    check(q.on && !q.fail && q.depthTexture && q.size[0] === vw && q.size[1] === vh && q.half && q.half[0] === Math.ceil(vw / 2) && q.half[1] === Math.ceil(vh / 2) && r && r.w === vw && r.h === vh && r.badAlpha === 0 && r.mean > .5,
      `resized to ${vw}×${vh}: it keeps running and the targets follow (size ${q.size}, half ${q.half}, buffer ${r && r.w}×${r && r.h}, mean ${r && r.mean.toFixed(3)})`);
  }
  const tex1 = await page.evaluate(() => window.__tex);
  check(tex1 - tex0 <= 2, `resizing leaves no textures behind (${tex0} before, ${tex1} after three resizes)`);
  // The Settings switch: off frees the depth texture and the occlusion targets, on builds them again. Still paused, the count must come back to
  // exactly the same numbers every time (a depth texture that is not freed shows up as one more texture on every round).
  const rounds = [];
  for (let i = 0; i < 3; i++) for (const on of [false, true]) { await page.evaluate(v => window.__duskAO.set(v), on); await wait(1500); rounds.push(await page.evaluate(() => window.__tex)); }
  const offs = rounds.filter((_, i) => i % 2 === 0), ons = rounds.filter((_, i) => i % 2 === 1);
  check(new Set(offs).size === 1 && new Set(ons).size === 1 && ons[0] > offs[0], `turning it off and on three times leaves no textures behind (off ${offs}, on ${ons})`);
  await page.click('#eActs button:has-text("Resume")');
  await page.waitForFunction(() => document.body.classList.contains('playing')); await wait(1000);
  // pictures: the wall foot, cars and containers
  for (const [i, [yaw, pitch]] of [[1.6, .04], [3.1, .04], [4.7, .04]].entries()) {
    await page.evaluate(([y, p]) => window.__duskGfx.look(y, p), [yaw, pitch]);
    for (const on of [false, true]) { await ao(page, on); await wait(1800); await shot(page, `port-${i}-${on ? 'after' : 'before'}`); }
  }
  await ao(page, true);
  const t = { off: [], on: [] };
  for (let i = 0; i < 2; i++) for (const on of [false, true]) { await ao(page, on); await wait(1500); t[on ? 'on' : 'off'].push(await frame(page)); }
  const avg = a => a.reduce((p, q) => p + q.ms, 0) / a.length;
  res.maps.port.off = avg(t.off); res.maps.port.on = avg(t.on);
  console.log(`  port: frame work ${avg(t.off).toFixed(0)} → ${avg(t.on).toFixed(0)} ms (${((avg(t.on) / avg(t.off) - 1) * 100).toFixed(0)}%)`);
  check(errs.length === 0, `Port: no page or shader errors ${errs.slice(0, 3).join(' | ')}`); errs.length = 0;
  await ctx.close();
}

// ---- switching the preset at run time, three times
{
  const { ctx, page, errs } = await open('high'); await start(page, 'metro');
  const snap = async () => { await wait(2500); return { ...(await st(page)), tex: await page.evaluate(() => window.__tex) }; };
  const s = [await snap()];
  for (let i = 0; i < 3; i++) { await page.evaluate(() => window.__duskPBR.setGfx('medium')); s.push(await snap()); await page.evaluate(() => window.__duskPBR.setGfx('high')); s.push(await snap()); }
  res.switching = s.map(x => ({ on: x.on, fake: x.fake, depth: x.depthTexture, tex: x.tex }));
  for (const x of res.switching) console.log(`  switch: occlusion ${x.on}, aoMat ${x.fake}, depth texture ${x.depth}, live textures ${x.tex}`);
  const hi = s.filter((x, i) => i % 2 === 0), lo = s.filter((x, i) => i % 2 === 1);
  check(hi.every(x => x.on && x.fake === 0 && x.depthTexture && x.half) && lo.every(x => !x.on && x.fake === 1 && !x.depthTexture && !x.half), 'High ↔ Medium turns the occlusion on and off, with aoMat taking over on Medium');
  check(Math.max(...hi.map(x => x.tex)) - Math.min(...hi.map(x => x.tex)) <= 4 && Math.max(...lo.map(x => x.tex)) - Math.min(...lo.map(x => x.tex)) <= 4, `no textures leak across switches (High ${hi.map(x => x.tex)}, Medium ${lo.map(x => x.tex)})`);
  // Auto steps down to High-: still on. Low turns the post pipeline off: aoMat again.
  await page.evaluate(() => window.__duskCSM.level(1)); await wait(2000); const s1 = await st(page);
  check(s1.on && s1.lv === 1, 'High- keeps the occlusion on');
  await page.evaluate(() => window.__duskCSM.level(3)); await wait(2000); const s3 = await st(page);
  check(!s3.on && s3.fake === 1, 'Low: no occlusion, aoMat on');
  check(errs.length === 0, `switching: no page or shader errors ${errs.slice(0, 3).join(' | ')}`); errs.length = 0;
  await ctx.close();
}

// ---- Medium and phones: the old shaders, no occlusion programs
for (const [k, g, phone] of [['medium', 'medium', false], ['phone', 'auto', true]]) {
  const { ctx, page, errs } = await open(g, phone); await start(page, 'metro', phone);
  const s = await st(page), sh = await srcs(page); res[k] = { state: s, shaders: sh };
  check(!s.on && !s.depthTexture && !s.half && s.fake === 1, `${k}: no occlusion, no depth texture, aoMat on`);
  check(!sh.texelFetch && !sh.aos, `${k}: no occlusion shader and no occlusion code in the composite (texelFetch ${sh.texelFetch}, composite ${sh.aos})`);
  if (phone) check(!s.ok && !sh.aoK, 'phone: aoMat keeps exactly the shader it always had (no switch uniform)');
  else check(sh.aoK, 'medium: aoMat is the same shading, with its switch left on');
  if (phone) { const has = await page.evaluate(() => { document.getElementById('setBtn').click(); return !!document.getElementById('stAo'); }).catch(() => false); check(!has, 'phone: Settings has no ambient occlusion switch'); }
  check(errs.length === 0, `${k}: no page or shader errors ${errs.slice(0, 3).join(' | ')}`); errs.length = 0;
  await ctx.close();
}

// ---- the occlusion shader fails: the game falls back and keeps drawing
{
  const { ctx, page, errs } = await open('high'); await start(page, 'metro');
  await ao(page, false); await wait(1500);
  await page.evaluate(() => { window.__duskAO.break(); window.__duskAO.set(true); });
  // the fallback lands a frame after the failed compile, and a frame can take seconds on CI's software renderer: wait for it
  await page.waitForFunction(() => { const s = window.__duskAO.state(); return !!s.fail && !s.on && !s.depthTexture; }, null, { timeout: 60000, polling: 250 }).catch(() => {});
  await wait(1000);
  const s = await st(page);
  res.failsafe = s;
  check(!!s.fail && !s.on && s.fake === 1 && !s.depthTexture, `a shader that does not compile switches the occlusion off and aoMat back on (${s.fail})`);
  await page.evaluate(() => window.__duskAO.view(false));
  const pic = await grab(page, [0, 0, 1, 1]);
  check(pic.mean > .1 && (await frame(page)).ms > 0, `the game keeps drawing a normal picture (mean ${pic.mean.toFixed(2)})`);
  check(errs.some(e => /AO off/.test(e)), 'the fallback is reported in the console');
  await ctx.close();
}
check(errors.length === 0, `no page or shader errors ${errors.slice(0, 3).join(' | ')}`);
await writeFile(join(OUT, 'ao.json'), JSON.stringify(res, null, 1));
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall ambient occlusion checks passed');
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
