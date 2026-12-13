// UI, UX and onboarding checks (Phase 6), in the running game:
//  - old settings load with the new options at their defaults (FOV, HUD size, invert Y, colour-blind mode, subtitles),
//  - a new player gets the tutorial, it moves on when they act, and Skip saves that it was seen,
//  - Settings: FOV, invert Y, key remap (reserved keys refused), colour-blind mode, HUD size and subtitles work,
//  - the pause screen lists the goal and the controls and has Back to menu,
//  - the interaction prompt reads "E — action" on desktop and shows on the one gold button on touch,
//  - Metro City hides Wave and Zombies and shows the time and goal, until Zombie Night,
//  - phone layouts: every touch button is at least 44 px, none overlap, all are placed with the safe-area insets,
//  - no page errors anywhere.
//
//   node tests/ui.mjs [folder with index.html]
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(ROOT);
const browser = await launch();
const errors = [], fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(label, opts = {}, seed) {
  const ctx = await browser.newContext(opts.phone
    ? { viewport: opts.phone, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
    : { viewport: { width: 1280, height: 720 } });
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
  await page.click(`.mapc[data-m="${map}"]`);
  // Deploy builds the map inside the click handler (Metro: ~9 s here, over 30 s on slow CI runners), so the click needs more than the 30 s default
  await page.click('#bPlay', { timeout: 90000 });
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await wait(800);
}
const tut = page => page.evaluate(() => window.__duskUI.tut());
const visible = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden'; }, sel);

// ---------- desktop: old save, tutorial, settings, pause, prompt, subtitles ----------
{
  const old = JSON.stringify({ version: 1, data: { duskSet: JSON.stringify({ vol: 80, ms: 150, gfx: 'low' }) } });
  const { ctx, page } = await open('desktop', {}, old);
  const st = await page.evaluate(() => ({ ...window.__duskUI.ST }));
  check(st.vol === 80 && st.ms === 150 && st.gfx === 'low', `old settings kept (${JSON.stringify({ vol: st.vol, ms: st.ms, gfx: st.gfx })})`);
  check(st.fov === 75 && st.hud === 100 && st.inv === false && st.cb === 'off' && st.sub === true, `new settings start at their defaults (${JSON.stringify({ fov: st.fov, hud: st.hud, inv: st.inv, cb: st.cb, sub: st.sub })})`);

  await start(page, 'desert');
  let t = await tut(page);
  check(t.on && t.vis && t.k === 'move' && t.n === 7, `a new player gets the tutorial (step ${t.i + 1} of ${t.n}: ${t.k})`);
  await wait(1500);
  const p0 = await page.evaluate(() => window.__duskUI.pos());
  await page.keyboard.down('KeyW'); await wait(1500); const pm = await page.evaluate(() => window.__duskUI.pos());
  await page.keyboard.down('KeyD'); await wait(2500); await page.keyboard.up('KeyD'); await page.keyboard.up('KeyW');
  // the game clock runs slower than real time on CI's software renderer, so wait for the step change instead of a fixed time
  const step = k => page.waitForFunction(k => window.__duskUI.tut().k === k, k, { timeout: 30000 }).catch(() => {});
  await step('look');
  const p1 = await page.evaluate(() => window.__duskUI.pos());
  t = await tut(page);
  check(t.k === 'look', `walking with W and D finishes the Move step (now on: ${t.k}; ${JSON.stringify(p0)} → ${JSON.stringify(pm)} → ${JSON.stringify(p1)})`);
  for (const [k, next] of [['look', 'shoot'], ['shoot', 'reload'], ['reload', 'skill'], ['skill', 'chest']]) { await step(k); await page.evaluate(k => window.__duskUI.tutEv(k), k); await step(next); }
  t = await tut(page);
  check(t.k === 'chest', `look, shoot, reload and skill steps move on (now on: ${t.k})`);
  const tutText = await page.textContent('#tut');
  check(/Weapon chest/.test(tutText) && /Backspace/.test(tutText), 'tutorial card names the step and how to skip it');
  await page.keyboard.press('Backspace'); await wait(300);
  t = await tut(page);
  check(!t.on && !t.vis && t.flag === '1', `Backspace skips the tutorial and saves that it was seen (flag ${t.flag})`);

  // pause screen
  await page.keyboard.press('KeyP'); await wait(400);
  const pz = await page.evaluate(() => ({ info: document.getElementById('eInfo').innerText, btns: [...document.querySelectorAll('#eActs button')].map(b => b.textContent) }));
  check(/Goal/i.test(pz.info) && /wave 1/i.test(pz.info), `pause shows the current goal (${pz.info.split('\n').slice(0, 2).join(' / ')})`);
  check(/Controls/i.test(pz.info) && /reload/.test(pz.info) && /interact/.test(pz.info), 'pause lists the controls');
  check(pz.btns.includes('Back to menu') && pz.btns.includes('Settings') && pz.btns.includes('Resume'), `pause has Back to menu, Settings and Resume (${pz.btns.join(', ')})`);

  // settings
  await page.click('#eActs button:has-text("Settings")');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'set');
  for (const id of ['#st_fov', '#st_hud', '#stCb', '#stInv', '#stSub', '#kbList', '#stTut']) check(await page.$(id) !== null, `Settings has ${id}`);
  await page.click('.kbr[data-a="reload"]'); await page.keyboard.press('Digit9'); await wait(100);
  await page.click('.kbr[data-a="jump"]'); await page.keyboard.press('KeyF'); await wait(100);
  let kb = await page.evaluate(() => ({ ...window.__duskUI.KB, saved: JSON.parse(JSON.parse(localStorage.getItem('dusk.save') || '{}').data?.duskKeys || '{}') }));
  check(kb.reload === 'Digit9' && kb.saved.reload === 'Digit9', `Reload remapped to 9 (Y is the Eye of the Storm key now) and saved (${kb.reload})`);
  check(kb.jump === 'Space', `a skill key (F) is refused for Jump (still ${kb.jump})`);
  await page.click('.kbr[data-a="use"]'); await page.keyboard.press('KeyQ'); await wait(100);
  kb = await page.evaluate(() => ({ ...window.__duskUI.KB }));
  check(kb.use === 'KeyQ' && kb.prev === 'KeyE', `taking a key that is in use swaps the two actions (use ${kb.use}, last weapon ${kb.prev})`);
  await page.click('.kbr[data-a="use"]'); await page.keyboard.press('KeyE'); await wait(100);
  await page.evaluate(() => { for (const [id, v] of [['st_fov', 90], ['st_hud', 120]]) { const i = document.getElementById(id); i.value = v; i.dispatchEvent(new Event('input')); } });
  await page.selectOption('#stCb', 'deut');
  await page.check('#stInv');
  const ui = await page.evaluate(() => ({ st: { ...window.__duskUI.ST }, hud: document.documentElement.style.getPropertyValue('--hud'), cb: document.body.classList.contains('cb-deut') }));
  check(ui.st.fov === 90 && ui.st.hud === 120 && ui.st.inv === true && ui.st.cb === 'deut', `settings change and save (${JSON.stringify({ fov: ui.st.fov, hud: ui.st.hud, inv: ui.st.inv, cb: ui.st.cb })})`);
  check(ui.hud === '1.20' && ui.cb, `HUD size and colour-blind palette apply (--hud ${ui.hud}, cb-deut ${ui.cb})`);
  await page.click('#setBack');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'end');
  await page.click('#eActs button:has-text("Resume")'); await wait(900);
  const fov = await page.evaluate(() => window.__duskUI.fov());
  check(Math.abs(fov - 90) < 1.5, `camera uses the FOV setting (${fov.toFixed(1)}°)`);

  // reload with the new key
  await page.evaluate(() => { window.__duskUI.coins(500); });
  await page.mouse.move(640, 360); await page.mouse.down(); await wait(500); await page.mouse.up();
  // a random class can start with a melee weapon, and on a slow software renderer the shots may not have left the magazine yet, so hold a gun with room to reload
  await page.evaluate(() => window.__duskUI.spend()); await wait(400);
  const r0 = await page.evaluate(() => document.getElementById('rel').textContent);
  await page.keyboard.press('Digit9'); await wait(150);
  const r1 = await page.evaluate(() => document.getElementById('rel').textContent);
  check(/Reloading/.test(r1) || /Reloading/.test(r0), `the remapped key reloads ("${r1 || r0}")`);

  // prompt
  await page.evaluate(() => window.__duskUI.toChest()); await wait(500);
  const pr = await page.evaluate(() => { const p = document.getElementById('prompt'); return { on: p.classList.contains('on'), t: p.textContent }; });
  check(pr.on && /^E — Open weapon chest/.test(pr.t), `desktop prompt reads "E — action" ("${pr.t}")`);

  // subtitles
  const sub = await page.evaluate(() => window.__duskUI.sub('📻 Radio', 'Zombies are heading for Metro City.'));
  check(/Radio/.test(sub) && await visible(page, '#subs'), `subtitles show ("${sub}")`);
  await page.evaluate(() => { window.__duskUI.ST.sub = false; document.getElementById('subs').classList.remove('on'); });
  await page.evaluate(() => window.__duskUI.sub('Local', 'hello'));
  check(!(await visible(page, '#subs')), 'subtitles stay off when the setting is off');
  await ctx.close();
}

// ---------- Metro City: context HUD ----------
{
  const { ctx, page } = await open('metro');
  await start(page, 'metro');
  await wait(600);
  const a = await page.evaluate(() => ({ calm: window.__duskUI.calm(), tut: window.__duskUI.tut().on, clock: document.getElementById('sClock').textContent, goal: document.getElementById('sGoal').textContent, wave: getComputedStyle(document.getElementById('sWave').parentNode).display, left: getComputedStyle(document.getElementById('sLeft').parentNode).display, clk: getComputedStyle(document.getElementById('sClock').parentNode).display }));
  check(a.calm && a.wave === 'none' && a.left === 'none' && a.clk !== 'none', `Metro hides Wave and Zombies and shows the time (${a.clock})`);
  check(/^\d\d:\d\d$/.test(a.clock) && a.goal.length > 3, `Metro shows the clock and the current goal ("${a.goal}")`);
  check(!a.tut, 'the tutorial waits for an arena game, not Metro City');
  await page.evaluate(() => window.__duskUI.zn(true)); await wait(400);
  const b = await page.evaluate(() => ({ calm: window.__duskUI.calm(), wave: getComputedStyle(document.getElementById('sWave').parentNode).display, goal: window.__duskUI.goal() }));
  check(!b.calm && b.wave !== 'none', `Zombie Night brings Wave and Zombies back (goal "${b.goal}")`);
  await page.evaluate(() => window.__duskUI.zn(false)); await wait(300);
  check(await page.evaluate(() => window.__duskUI.calm()), 'after Zombie Night the calm HUD returns');
  await ctx.close();
}

// ---------- phones: touch layout ----------
const IDS = ['bReload', 'bSwap', 'bJump', 'bSprint', 'bSlide', 'bScope', 'bFire', 'bPause', 'bUp', 'bChest'];
for (const [name, vp] of [['phone 844x390', { width: 844, height: 390 }], ['phone 667x375', { width: 667, height: 375 }], ['phone 932x430', { width: 932, height: 430 }]]) {
  const { ctx, page } = await open(name, { phone: vp });
  await start(page, 'desert');
  check(await page.evaluate(() => window.__duskUI.touch), `${name}: touch controls are on`);
  await page.evaluate(() => { window.__duskUI.coins(500); window.__duskUI.toChest(); }); await wait(600);
  const r = await page.evaluate(ids => {
    const vis = e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
    const els = [...ids.map(id => document.getElementById(id)), ...document.querySelectorAll('#tsk .sk, #tfe .sk'), document.getElementById('tutSkip')].filter(e => e && vis(e));
    const box = els.map(e => { const b = e.getBoundingClientRect(); return { id: e.id || e.className.split(' ')[0] + ':' + (e.title || ''), x: b.left, y: b.top, w: b.width, h: b.height }; });
    const small = box.filter(b => b.w < 44 - .5 || b.h < 44 - .5).map(b => `${b.id} ${b.w.toFixed(0)}x${b.h.toFixed(0)}`);
    const out = box.filter(b => b.x < -.5 || b.y < -.5 || b.x + b.w > innerWidth + .5 || b.y + b.h > innerHeight + .5).map(b => b.id);
    const over = [];
    for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const a = box[i], c = box[j]; const ix = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x), iy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y); if (ix > 1 && iy > 1) over.push(`${a.id} / ${c.id}`); }
    const css = []; for (const sh of document.styleSheets) { try { for (const ru of sh.cssRules) if (ru.selectorText) css.push([ru.selectorText, ru.style.cssText]); } catch (e) {} }
    const noSafe = ids.filter(id => !css.some(([s, t]) => s.split(',').some(x => x.trim() === '#' + id) && /--sa-/.test(t)));
    const bc = document.getElementById('bChest');
    return { n: box.length, ids: box.map(b => b.id), small, out, over, noSafe, chest: vis(bc), tap: !!bc.querySelector('.tapi'), chestText: bc.textContent };
  }, IDS);
  check(r.chest && r.tap && /Open weapon chest/.test(r.chestText), `${name}: the gold button shows the action with a tap icon ("${r.chestText}")`);
  check(!r.small.length, `${name}: all ${r.n} touch buttons are at least 44 px${r.small.length ? ' (too small: ' + r.small.join(', ') + ')' : ''}`);
  check(!r.over.length, `${name}: no touch buttons overlap${r.over.length ? ' (' + r.over.join('; ') + ')' : ''}`);
  check(!r.out.length, `${name}: every button is on screen${r.out.length ? ' (' + r.out.join(', ') + ')' : ''}`);
  check(!r.noSafe.length, `${name}: every button is placed with the safe-area insets${r.noSafe.length ? ' (missing: ' + r.noSafe.join(', ') + ')' : ''}`);
  if (name === 'phone 844x390') {
    check((await tut(page)).on && await visible(page, '#tutSkip'), `${name}: the tutorial shows a Skip button`);
    await page.tap('#tutSkip'); await wait(300);
    const t = await tut(page);
    check(!t.on && t.flag === '1', `${name}: tapping Skip ends the tutorial and saves it`);
  }
  await ctx.close();
}

await browser.close();
server.close();
check(!errors.length, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall UI checks passed');
process.exit(fails.length ? 1 : 0);
