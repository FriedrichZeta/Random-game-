// Audio checks (Phase 8):
//  - separate buses for effects, music, interface, ambience and voices, each with its own Settings slider,
//  - the music ducks for the radio broadcast and when a boss arrives, then comes back,
//  - 3D sound (HRTF panners) for zombies and shots, with a cap on how many play at once,
//  - footsteps by surface (sand, asphalt, concrete, grass, tile, wood, carpet, dock, metal),
//  - old settings without the new sliders take the old effects level.
//
//   node tests/audio.mjs [folder with index.html]
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(label, phone, seed) {
  const ctx = await browser.newContext(phone
    ? { viewport: phone, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
    : { viewport: { width: 960, height: 540 } });
  if (seed) await ctx.addInitScript(s => { try { localStorage.setItem('dusk.save', s); } catch (e) {} }, seed);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${label}: ${e}`));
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
  await wait(1200);
}
const au = (page, f, ...a) => page.evaluate(([f, a]) => window.__duskAudio[f](...a), [f, a]);

// ---------- old settings: the new sliders take the old effects level ----------
{
  const old = JSON.stringify({ version: 1, data: { duskSet: JSON.stringify({ vol: 80, mus: 70, sfx: 55 }) } });
  const { ctx, page } = await open('old save', null, old);
  const st = await page.evaluate(() => ({ ...window.__duskUI.ST }));
  check(st.vol === 80 && st.mus === 70 && st.sfx === 55, `old volume settings kept (${JSON.stringify({ vol: st.vol, mus: st.mus, sfx: st.sfx })})`);
  check(st.ui === 55 && st.amb === 55 && st.dlg === 55, `interface, ambience and voices start at the old effects level (${JSON.stringify({ ui: st.ui, amb: st.amb, dlg: st.dlg })})`);
  await ctx.close();
}

// ---------- desktop: Metro City ----------
{
  const { ctx, page } = await open('desktop metro');
  await start(page, 'metro');
  const s0 = await au(page, 'init');
  let a = await au(page, 'state');
  console.log(`     audio context: ${s0}`);
  check(Object.values(a.buses).every(Boolean), `every bus exists (${JSON.stringify(a.buses)})`);
  check(Math.abs(a.gain.ui - .45) < .02 && Math.abs(a.gain.amb - .45) < .02 && Math.abs(a.gain.dlg - .45) < .02, `bus levels follow the settings (${JSON.stringify(a.gain)})`);
  // the browser only updates a bus level while something plays through it, so a quiet tone goes through each bus first
  await au(page, 'set', 'ui', 40); await au(page, 'set', 'amb', 20); await au(page, 'set', 'dlg', 60); await au(page, 'ping'); await wait(500);
  a = await au(page, 'state');
  check(Math.abs(a.gain.ui - .18) < .02 && Math.abs(a.gain.amb - .09) < .02 && Math.abs(a.gain.dlg - .27) < .02 && Math.abs(a.gain.sfx - .45) < .02,
    `each slider moves only its own bus (ui ${a.gain.ui}, ambience ${a.gain.amb}, voices ${a.gain.dlg}, effects ${a.gain.sfx})`);
  for (const k of ['ui', 'amb', 'dlg']) await au(page, 'set', k, 100);

  // ducking for the radio
  // Metro City draws slowly on CI's software renderer: one frame can take seconds, and a 3 s broadcast could start and
  // end between two checks. So this broadcast is 12 s long, and the checks poll on a timer instead of once per frame.
  await au(page, 'radio', 12);
  await page.waitForFunction(() => window.__duskAudio.state().duck <= .3, null, { timeout: 12000, polling: 100 }).catch(() => {});
  a = await au(page, 'state');
  check(a.duck <= .3 && a.dk.includes('radio'), `music ducks under the radio broadcast (duck ${a.duck}, ${a.dk.join(', ')}; music gain ${a.gain.duck})`);
  await page.waitForFunction(() => window.__duskAudio.state().duck >= .99, null, { timeout: 30000, polling: 250 }).catch(() => {});
  await wait(1500);
  a = await au(page, 'state');
  check(a.duck >= .99 && !a.dk.includes('radio'), `music comes back after the broadcast (duck ${a.duck}, music gain ${a.gain.duck})`);

  // 3D sound: listener on the camera, panners capped
  const ear = await au(page, 'ear');
  check(ear && Math.abs(ear[0] - ear[2]) < .05 && Math.abs(ear[1] - ear[3]) < .05, `the listener follows the camera (${JSON.stringify(ear)})`);
  const sp = await au(page, 'spam', 40);
  check(sp.on <= sp.max && sp.on > 0 && sp.steal + sp.drop > 0, `40 sounds at once stay within ${sp.max} 3D voices (${sp.on} playing, ${sp.steal} replaced, ${sp.drop} skipped)`);
  check(sp.model === 'HRTF', `computers use HRTF panning (${sp.model})`);

  // footsteps on Metro City surfaces
  const sf = await page.evaluate(() => {
    const A = window.__duskAudio, h = A.bld('home'), c = A.cas();
    return { road: A.surf(32, 5), walk: A.surf(25, 25), grass: A.surf(21, 21), path: A.surf(21, 16), home: h && A.surf(h[0], h[1]), casino: c && A.surf(c[0], c[1]) };
  });
  check(sf.road === 'asph' && sf.walk === 'stone' && sf.grass === 'grass' && sf.path === 'stone', `Metro City streets: road asphalt, sidewalk concrete, park grass and path (${JSON.stringify(sf)})`);
  check(sf.home === 'wood' && sf.casino === 'carpet', `Metro City floors: wood at home, carpet in the casino (home ${sf.home}, casino ${sf.casino})`);
  const st = await au(page, 'step');
  check(typeof st === 'string', `a footstep plays (${st})`);
  await wait(800);
  await ctx.close();
}

// ---------- desktop: every other map, footsteps and the boss duck ----------
const WANT = { desert: ['sand'], city: ['asph', 'stone'], hospital: ['tile'], port: ['dock'], colosseum: ['sand'] };
for (const map of Object.keys(WANT)) {
  const { ctx, page } = await open(`desktop ${map}`);
  await start(page, map, map === 'colosseum' ? 'elem' : 'survival');
  await au(page, 'init');
  const s = await au(page, 'step');
  check(WANT[map].includes(s), `${map}: footsteps on ${s} (want ${WANT[map].join(' or ')})`);
  if (map === 'port') {
    const b = await au(page, 'boxTop', 2, 3.2);
    const m = b && await au(page, 'surf', b[0], b[1], b[2]);
    check(m === 'metal', `port: on top of a container the footsteps are metal (${m} at ${JSON.stringify(b)})`);
  }
  if (map === 'desert') {
    await au(page, 'boss');
    await page.waitForFunction(() => window.__duskAudio.state().duck <= .3, null, { timeout: 8000, polling: 100 }).catch(() => {});
    const a = await au(page, 'state');
    check(a.duck <= .3 && a.dk.includes('boss'), `music ducks when a boss arrives (duck ${a.duck}, ${a.dk.join(', ')})`);
    // a groan only plays within 40 m, and on slow CI frames the wave can stay further away than that for the whole wait,
    // so bring one zombie close and let the game's own groan timer fire
    await page.waitForFunction(() => window.__duskAudio.near() !== null, null, { timeout: 15000 }).catch(() => {});
    await page.waitForFunction(() => window.__duskAudio.state().s3.n > 0, null, { timeout: 30000 }).catch(() => {});
    const a2 = await au(page, 'state');
    check(a2.s3.n > 0, `zombies and shots play through 3D panners (${a2.s3.n} so far)`);
    console.log(`     3D voices after the boss and zombies: ${JSON.stringify(a2.s3)}, voices in use ${a2.av}`);
    check(a2.s3.on <= a2.s3.max, `3D voices stay within the cap with a boss and zombies (${a2.s3.on} of ${a2.s3.max})`);
  }
  await ctx.close();
}

// ---------- phone ----------
{
  const { ctx, page } = await open('phone metro', { width: 844, height: 390 });
  await start(page, 'metro');
  await au(page, 'init');
  const sp = await au(page, 'spam', 30);
  check(sp.max === 6 && sp.on <= 6, `phones keep at most 6 3D voices (${sp.on} playing, cap ${sp.max}, ${sp.model})`);
  await ctx.close();
}

// ---------- settings screen has the three new sliders ----------
{
  const { ctx, page } = await open('settings');
  await start(page, 'desert');
  await page.keyboard.press('KeyP'); await wait(400);
  await page.click('#eActs button:has-text("Settings")');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'set');
  for (const id of ['#st_vol', '#st_mus', '#st_sfx', '#st_ui', '#st_amb', '#st_dlg']) check(await page.$(id) !== null, `Settings has ${id}`);
  await page.evaluate(() => { const i = document.getElementById('st_dlg'); i.value = 35; i.dispatchEvent(new Event('input')); });
  await wait(900); // saves are written 0.4 s after the last change
  const saved = await page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('dusk.save') || '{}').data?.duskSet || '{}').dlg);
  check(saved === 35, `the Voices slider saves (${saved})`);
  await ctx.close();
}

await browser.close(); server.close();
for (const e of errors) console.log(`pageerror ${e}`);
check(errors.length === 0, `no page errors (${errors.length})`);
if (fails.length) { console.log(`\n${fails.length} check(s) failed`); process.exit(1); }
console.log('\nall audio checks passed');
