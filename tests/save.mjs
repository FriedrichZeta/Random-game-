// Save-data check for Dusk Arena:
//  1. old separate localStorage keys are moved into the single 'dusk.save' entry and still used by the game,
//  2. Settings > Save data > Export gives a text that Import loads back,
//  3. the game still starts and plays when storage throws (Safari private mode),
//  4. an uncaught error shows the "tap to reload" overlay.
//
//   node tests/save.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './lib.mjs';

const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(ROOT);
const browser = await launch();
const fails = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const ready = page => page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 60000 });
const open = async init => {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('dialog', d => d.accept());
  return { ctx, page, errors };
};
const saveData = page => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('dusk.save')) } catch { return null } });

// 1 + 2: migration, then export and import.
{
  const { ctx, page, errors } = await open(() => {
    if (localStorage.getItem('dusk.save') || sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('arenaSenjaMap', 'port');
    localStorage.setItem('duskArenaName', 'Old Save');
    localStorage.setItem('duskMusic', '0');
  });
  await page.goto(server.url, { waitUntil: 'load' });
  await ready(page);
  const s = await saveData(page);
  check(s && s.version === 1, 'dusk.save is written with a version');
  check(s && s.data && s.data.arenaSenjaMap === 'port' && s.data.duskArenaName === 'Old Save', 'old keys are copied into dusk.save');
  check(await page.evaluate(() => localStorage.getItem('arenaSenjaMap') === 'port'), 'old keys are left in place as a backup');
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  check(await page.evaluate(() => document.querySelector('.mapc[data-m="port"]').getAttribute('aria-checked') === 'true'), 'the game uses the migrated map choice');
  await page.click('.mapc[data-m="hospital"]');
  await page.waitForTimeout(800);
  check((await saveData(page)).data.arenaSenjaMap === 'hospital', 'a new choice is saved into dusk.save');

  await page.evaluate(() => document.querySelector('#menu').dataset.step = 'set');
  await page.evaluate(() => { document.getElementById('svBox').open = true; });
  await page.click('#svExport');
  const text = await page.inputValue('#svText');
  let exp = null; try { exp = JSON.parse(Buffer.from(text, 'base64').toString('utf8')); } catch {}
  check(exp && exp.game === 'dusk-arena' && exp.data.arenaSenjaMap === 'hospital', 'Export gives a base64 save text');
  exp.data.arenaSenjaMap = 'city'; exp.data.duskArenaName = 'Imported Ünïcode';
  await page.fill('#svText', Buffer.from(JSON.stringify(exp), 'utf8').toString('base64'));
  await Promise.all([page.waitForEvent('load', { timeout: 60000 }), page.click('#svImport')]);
  await ready(page);
  const s2 = await saveData(page);
  check(s2 && s2.data.arenaSenjaMap === 'city' && s2.data.duskArenaName === 'Imported Ünïcode', 'Import replaces the save and survives the reload');
  // After the reload the menu is back on the title screen, so open Settings > Save data again.
  await page.evaluate(() => { document.querySelector('#menu').dataset.step = 'set'; document.getElementById('svBox').open = true; document.getElementById('svText').value = 'not a save'; });
  await page.click('#svImport');
  check(/not a Dusk Arena save/.test(await page.textContent('#svMsg')), 'Import rejects text that is not a save');
  check(errors.length === 0, 'no page errors (save): ' + errors.join(' | '));
  await ctx.close();
}

// 3: storage that throws on every access.
{
  const { ctx, page, errors } = await open(() => {
    const boom = () => { throw new DOMException('The operation is insecure.', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { get: boom, configurable: true });
  });
  await page.goto(server.url, { waitUntil: 'load' });
  await ready(page);
  await page.click('#mBtn');
  await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup');
  await page.click('.mc[data-mode="survival"]');
  await page.click('.mapc[data-m="desert"]');
  await page.click('#bPlay');
  await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  check(errors.length === 0, 'plays with storage blocked, no page errors: ' + errors.join(' | '));
  check(!(await page.$('#errBox')), 'no error overlay with storage blocked');
  await ctx.close();
}

// 4: the error overlay.
{
  const { ctx, page } = await open();
  await page.goto(server.url, { waitUntil: 'load' });
  await ready(page);
  await page.evaluate(() => setTimeout(() => { throw new Error('smoke test error'); }));
  await page.waitForSelector('#errBox', { timeout: 10000 }).catch(() => {});
  const t = await page.textContent('#errBox').catch(() => '');
  check(/Terjadi error, ketuk untuk memuat ulang/.test(t) && /smoke test error/.test(t), 'an uncaught error shows the reload overlay with the error text');
  await ctx.close();
}

await browser.close();
server.close();
if (fails.length) { console.log(`\n${fails.length} check(s) failed`); process.exitCode = 1; }
