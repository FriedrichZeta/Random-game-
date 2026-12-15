// Real photo textures in Ruined City (High and High- on a computer). Checks:
//   loading:   the sets load in Ruined City at High; Medium, phones and other maps never ask for them;
//              a missing file or a slow server leaves today's textures (all or nothing).
//
//   node tests/photo.mjs [folder]      folder holds index.html and assets/ (default: the repo)
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { serve, launch, isShaderError } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'artifacts');
await mkdir(OUT, { recursive: true });
const ROOT = process.argv[2] || join(HERE, '..');
const SETS = 13;
const wait = ms => new Promise(r => setTimeout(r, ms));
const browser = await launch();
const fails = [], check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

// seeded Math.random (same city layout every run) and a fixed graphics preset, written the way an old save would be
const init = gfx => {
  let s = 20261215; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { if (!localStorage.getItem('dusk.save')) localStorage.setItem('duskSet', JSON.stringify({ gfx })); } catch (e) {}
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
async function start(t, map) {
  const { page, phone } = t, click = s => phone ? page.tap(s) : page.click(s);
  await click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await click('.mc[data-mode="survival"]');
  await click(`.mapc[data-m="${map}"]`);
  await click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.evaluate(() => { const u = window.__duskUI; if (u.tut().on) u.tutSkip(); });
}
const photo = page => page.evaluate(() => window.__duskPhoto ? window.__duskPhoto.state() : null);
const assetReqs = t => t.asked.filter(p => p.startsWith('/assets/')).length;
const ready = (page, ms = 90000) => page.waitForFunction(() => { const s = window.__duskPhoto && window.__duskPhoto.state(); return s && (s.st === 'ready' || s.st === 'failed'); }, null, { timeout: ms, polling: 250 }).then(() => true, () => false);

// ---------- part 1: loading, gating, fallback ----------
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

await browser.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall photo checks passed');
process.exit(fails.length ? 1 : 0);
