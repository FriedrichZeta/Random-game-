// Phase 10e check: smooth procedural characters.
// - Zombies: one skinned mesh per zombie (12 bones; on computers a full and a low-poly mesh, the low one past 22 m), one texture each,
//   the PBR material keeps skinning; every type builds; bodies of the same shape share their geometry.
// - Animation drives the bones: the walk swings the legs, a hit makes the zombie flinch, a death goes limp (knees fold, arms trail),
//   a shot-off head shrinks its bone away.
// - Wounds land on the bone the bullet hits (chest, head, thigh, shin, forearm).
// - Corpses that sink take their textures with them.
// - Townsfolk: at most two instanced meshes (full detail near, low-poly far) holding every visible person, skinned in the vertex shader
//   (colour pass and shadow pass); the wave pose shows.
// - Phones: one low-poly mesh per zombie, one low-poly instanced mesh for the townsfolk.
// - With a second folder (an older build), the same scenes are measured on both: frame work time, draw calls, and before | after shots.
//
//   node tests/bodies.mjs [base folder]          numbers go to tests/artifacts/bodies.json, shots to tests/artifacts/bodies-*.jpg
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'artifacts');
await mkdir(OUT, { recursive: true });
const ROOT = join(HERE, '..');
const BASE = process.argv[2] || null;
const wait = ms => new Promise(r => setTimeout(r, ms));
const server = await serve(ROOT);
const baseServer = BASE ? await serve(BASE) : null;
const browser = await launch();
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

const init = gfx => {
  let s = 20261212; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
  window.__srcs = []; window.__tex = 0;
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean).map(c => c.prototype)) {
    const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a); }; };
    wrap('shaderSource', function (o, a) { window.__srcs.push(a[1]); return o.apply(this, a); });
    wrap('createTexture', function (o, a) { window.__tex++; return o.apply(this, a); });
    wrap('deleteTexture', function (o, a) { if (a[0]) window.__tex--; return o.apply(this, a); });
    const d = function (o, a) { window.__gl = this; window.__dc = (window.__dc || 0) + 1; return o.apply(this, a); };
    for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, d);
  }
  const raf = window.requestAnimationFrame.bind(window), px = new Uint8Array(4); window.__ft = []; window.__fd = [];
  window.requestAnimationFrame = cb => raf(t => { const g = window.__gl, a = performance.now(); window.__gl = null; window.__dc = 0; cb(t); const gl = window.__gl;
    if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__ft.push(performance.now() - a); window.__fd.push(window.__dc); if (window.__ft.length > 80) { window.__ft.shift(); window.__fd.shift(); } } else window.__gl = g; });
};
async function open(gfx, phone, srv = server) {
  const errs = [];
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(init, gfx);
  const page = await ctx.newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' && isShaderError(t)) || /CSM off|PBR off|AO off|Puddles off/.test(t)) errs.push(t.slice(0, 300)); });
  await page.goto(srv.url, { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
  return { ctx, page, errs };
}
async function start(page, map, mode, phone) {
  const click = s => phone ? page.tap(s) : page.click(s);
  await click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await click(`.mc[data-mode="${mode}"]`);
  await click(`.mapc[data-m="${map}"]`);
  await click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
  await wait(2500);
}
const B = (page, f, ...a) => page.evaluate(([f, a]) => window.__duskBody[f](...a), [f, a]);
const view = (page, x, z, yaw, pitch) => page.evaluate(([x, z, y, p]) => { window.__duskGfx.at(x, z); window.__duskGfx.look(y, p); }, [x, z, yaw, pitch]);
const spawn = (page, type, d, side = 0) => page.evaluate(([t, d, s]) => window.__duskGfx.zombie(t, d, s), [type, d, side]);
const frame = async page => { await page.evaluate(() => { window.__ft.length = 0; window.__fd.length = 0; }); await page.waitForFunction(() => window.__ft.length >= 18, null, { timeout: 180000, polling: 300 });
  return page.evaluate(() => { const t = window.__ft.slice(0, 18).sort((a, b) => a - b), d = window.__fd.slice(0, 18); return { ms: (t[8] + t[9]) / 2, draws: d.reduce((a, b) => a + b, 0) / d.length }; }); };
const med = a => { const x = [...a].sort((p, q) => p - q); return x[x.length >> 1]; };
const hud = (page, show) => page.evaluate(s => { let e = document.getElementById('__hideHud'); if (!s && !e) { e = document.createElement('style'); e.id = '__hideHud'; e.textContent = 'body>*:not(#game){visibility:hidden!important}'; document.head.appendChild(e); } if (s && e) e.remove(); }, show);
const shot = async (page, name) => { await hud(page, false); await page.screenshot({ path: join(OUT, `bodies-${name}.jpg`), type: 'jpeg', quality: 90 }); await hud(page, true); };
const srcs = page => page.evaluate(() => { const s = window.__srcs; return { skin: s.some(x => x.includes('#define USE_SKINNING')), npc: s.some(x => x.includes('nSkinP') && !x.includes('#define NPC_DEPTH')), npcDepth: s.some(x => x.includes('#define NPC_DEPTH')) }; });
const dist = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

const res = { perf: {} };

// ---- Desert at High (Training: no waves of its own), every zombie type
{
  const { ctx, page, errs } = await open('high');
  await start(page, 'desert', 'training');
  await view(page, -2, 6, .9, 0); await wait(800);
  const types = ['walker', 'runner', 'bloater', 'spitter', 'tank', 'leaper'];
  for (let i = 0; i < types.length; i++) await spawn(page, types[i], 5 + (i >> 1) * 2.5, ((i & 1) ? 1 : -1) * (1 + (i >> 1) * .6));
  await B(page, 'hold', true); await wait(2500);
  let zs = await B(page, 'zombies'); res.zombies = zs;
  for (const z of zs) console.log(`  ${z.type}: ${z.verts.join(' / ')} vertices, ${z.bones} bones, ${z.parts} meshes drawn, level ${z.lod}`);
  check(zs.length === 6 && zs.every(z => z.bones === 12 && z.verts.length === 2 && z.verts[0] > z.verts[1] && z.lod === 0),
    'every type is one skinned mesh with 12 bones, a full and a low-poly version on computers, the full one up close');
  check(zs.every(z => z.verts[0] >= 900 && z.verts[0] <= 2400 && z.verts[1] >= 450 && z.verts[1] <= 1200), `vertex budget: 900-2400 full, 450-1200 low (${zs.map(z => z.verts.join('/')).join(', ')})`);
  check(zs.every(z => z.type === 'spitter' ? z.parts <= 8 : z.parts === 2), `each zombie draws its body and its eyes, plus the spitter's sacs (${zs.map(z => z.type + ' ' + z.parts).join(', ')})`);
  const p0 = await B(page, 'pose', 0);
  check(/MeshStandardMaterial\+skin/.test(p0.mat), `at High the body material is converted to PBR and keeps skinning (${p0.mat})`);
  const geo = await B(page, 'geo');
  check(geo.length <= 2 * 6, `bodies of the same shape share geometry (${geo.length} built for 6 zombies)`);
  const sh = await srcs(page); check(sh.skin, 'the skinning shader is in use');
  await shot(page, 'desert');
  // walk: free one zombie and watch its hips swing
  await B(page, 'hold', false);
  const walk = []; for (let i = 0; i < 6; i++) { walk.push((await B(page, 'pose', 0)).r[1][0]); await wait(250); }
  await B(page, 'hold', true);
  const sw = Math.max(...walk) - Math.min(...walk);
  check(sw > .15, `walking swings the left hip (${walk.map(v => v.toFixed(2)).join(' ')})`);
  // a hit: flinch
  const before = await B(page, 'pose', 1); await B(page, 'hit', 1, 4); await wait(400); const after = await B(page, 'pose', 1);
  check(after.fl > 0 && dist(before.r[5], after.r[5]) > .02, `a hit makes the zombie flinch (flinch ${after.fl}, spine moved ${dist(before.r[5], after.r[5]).toFixed(3)} rad)`);
  // wounds on the bone the bullet meets
  const w = [];
  for (const [h, x] of [[1.3, 0], [1.88, 0], [.6, .13], [.3, -.13]]) w.push(await B(page, 'wound', 0, h, x));
  res.wounds = w;
  const inS = (v, s) => s.includes(v.bone) && v.added === 1;
  check(inS(w[0], [0, 5]) && inS(w[1], [6, 7]) && inS(w[2], [1, 3]) && inS(w[3], [2, 4]), `wounds stick to the bone that was hit: chest, head, thigh, shin (${w.map(v => v.added + '@' + v.bone).join(' ')})`);
  // level of detail
  await spawn(page, 'walker', 32); await B(page, 'hold', true); await wait(1500);
  zs = await B(page, 'zombies');
  check(zs[zs.length - 1].lod === 1 && zs[0].lod === 0, `past 22 m the low-poly body is drawn (${zs.map(z => z.lod).join(' ')})`);
  // decapitation and death
  await B(page, 'behead', 3); await wait(600);
  check((await B(page, 'pose', 3)).hs < .01, 'a shot-off head shrinks its bone away (the neck stays)');
  await B(page, 'kill', 0);
  await page.waitForFunction(() => { const p = window.__duskBody.pose(0, true); return p && p.dp >= 1; }, null, { timeout: 120000, polling: 300 }).catch(() => {});
  const c = await B(page, 'pose', 0, true); res.corpse = c;
  check(c && c.dp === 1 && c.r[2][0] > .3 && c.r[4][0] > .3 && c.r[8][0] < -1.8 && c.r[10][0] < -1.8, `a death goes limp: knees fold, the arms trail (knees ${c && c.r[2][0]}, ${c && c.r[4][0]}; shoulders ${c && c.r[8][0]}, ${c && c.r[10][0]})`);
  await view(page, -2, 6, .9, -.3); await wait(400); await shot(page, 'corpse'); await view(page, -2, 6, .9, 0);
  // everything dies and sinks: the per-zombie textures go with them (measured from the second round: the first one creates the blood textures)
  const sink = async () => { const n = (await B(page, 'zombies')).length; for (let i = 0; i < n; i++) await B(page, 'kill', 0);
    await page.waitForFunction(() => window.__duskBody.corpses() === 0, null, { timeout: 240000, polling: 500 }); await wait(1500); return page.evaluate(() => window.__tex); };
  const tex0 = await sink();
  for (let i = 0; i < 6; i++) await spawn(page, types[i], 6 + i, i - 2.5);
  await wait(2000); const texUp = await page.evaluate(() => window.__tex);
  const tex1 = await sink();
  check(texUp >= tex0 + 6 && tex1 <= tex0, `when the corpses have sunk their textures are freed (${tex0} → ${texUp} with six zombies → ${tex1})`);
  check(errs.length === 0, `Desert: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- townsfolk, at High and Medium
for (const gfx of ['high', 'medium']) {
  const { ctx, page, errs } = await open(gfx);
  await start(page, 'metro', 'survival');
  await B(page, 'line', 6, 4.5, 'walk'); await wait(2000);
  const s = await B(page, 'npcs'); res['npcs-' + gfx] = s;
  const tot = s.ims.reduce((a, m) => a + m.count, 0);
  console.log(`  ${gfx}: ${s.n} townsfolk, ${s.vis} visible, ${s.ims.map(m => `${m.name} ${m.count} × ${m.verts}`).join(', ')}`);
  check(s.ims.length === 2 && s.ims[0].verts > s.ims[1].verts && tot === s.vis && s.ims[0].count >= 6, `${gfx}: two instanced meshes (near ${s.ims[0].count}, far ${s.ims[1] && s.ims[1].count}) hold every visible person (${s.vis})`);
  const sh = await srcs(page);
  check(sh.npc && sh.npcDepth, `${gfx}: the townsfolk are skinned in the vertex shader, in the colour and the shadow pass (${JSON.stringify(sh)})`);
  if (gfx === 'high') { await shot(page, 'townsfolk'); await B(page, 'line', 5, 3.5, 'wave'); await wait(2500); await shot(page, 'wave'); }
  check(errs.length === 0, `Metro ${gfx}: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- phones: low-poly only
{
  const { ctx, page, errs } = await open('auto', true);
  await start(page, 'desert', 'training', true);
  for (const t of ['walker', 'tank', 'runner']) await spawn(page, t, 5, t === 'tank' ? 1.5 : t === 'runner' ? -1.5 : 0);
  await B(page, 'hold', true); await wait(2000);
  const zs = await B(page, 'zombies'); res.phoneZombies = zs;
  check(zs.length >= 3 && zs.every(z => z.verts.length === 1 && z.verts[0] <= 1200 && z.bones === 12), `phone: one low-poly mesh per zombie (${zs.map(z => z.verts[0]).join(', ')} vertices)`);
  await shot(page, 'phone');
  check(errs.length === 0, `phone desert: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}
{
  const { ctx, page, errs } = await open('auto', true);
  await start(page, 'metro', 'survival', true);
  await B(page, 'line', 5, 4, 'walk'); await wait(2000);
  const s = await B(page, 'npcs'); res.phoneNpcs = s;
  check(s.ims.length === 1 && s.ims[0].verts <= 1200 && s.ims[0].count === s.vis, `phone: one low-poly instanced mesh for all townsfolk (${s.ims.map(m => m.count + ' × ' + m.verts).join(', ')})`);
  check(errs.length === 0, `phone metro: no page or shader errors ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// ---- frame time against an older build: the same scenes, fresh pages, alternating
if (BASE) {
  const scenes = {
    // twelve walkers from 6 to 20 m in the Desert, measured right after they appear
    desert: async page => { await start(page, 'desert', 'training'); await view(page, -2, 6, .9, 0); await wait(800);
      for (let i = 0; i < 12; i++) await spawn(page, 'walker', 6 + (i % 6) * 2.6, (i < 6 ? -1 : 1) * (1 + (i % 3))); await wait(1500); },
    // the Metro City start with its townsfolk walking about
    metro: async page => { await start(page, 'metro', 'survival'); await wait(1500); },
  };
  for (const [k, run] of Object.entries(scenes)) {
    const t = { before: [], after: [] };
    for (let i = 0; i < 3; i++) for (const [side, srv] of [['before', baseServer], ['after', server]]) {
      const { ctx, page } = await open('high', false, srv); await run(page); t[side].push(await frame(page));
      if (i === 0) await shot(page, `${k}-${side}`);
      await ctx.close();
    }
    const r = { before: med(t.before.map(f => f.ms)), after: med(t.after.map(f => f.ms)), dBefore: med(t.before.map(f => f.draws)), dAfter: med(t.after.map(f => f.draws)) };
    r.pct = (r.after / r.before - 1) * 100; res.perf[k] = r;
    console.log(`  ${k}: frame work ${r.before.toFixed(0)} → ${r.after.toFixed(0)} ms (${r.pct >= 0 ? '+' : ''}${r.pct.toFixed(1)}%), draws ${r.dBefore.toFixed(0)} → ${r.dAfter.toFixed(0)}`);
  }
}

await writeFile(join(OUT, 'bodies.json'), JSON.stringify(res, null, 1));
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall character checks passed');
await browser.close(); server.close(); if (baseServer) baseServer.close();
process.exit(fails.length ? 1 : 0);
