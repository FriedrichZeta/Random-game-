// Smoke test for Dusk Arena.
// Opens index.html in headless Chromium (software WebGL via SwiftShader), checks that the page
// loads with no uncaught error, that the Start button (#mBtn) becomes clickable within 10 s,
// then starts every map x mode combination, plays it for a few seconds and checks again.
//
//   npm install && npx playwright install --with-deps chromium && npm test
//
// Options (environment variables):
//   SMOKE_SECONDS   seconds to play each run (default 8)
//   SMOKE_ONLY      comma list to limit runs, e.g. "metro:survival,desert:horde"
//   SMOKE_MAPS      comma list of maps to run, e.g. "metro" or "colosseum" (Element Boss)
//   SMOKE_SHOTS     folder for screenshots (default tests/artifacts)
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SECONDS = +(process.env.SMOKE_SECONDS || 8);
const SHOTS = process.env.SMOKE_SHOTS || join(ROOT, 'tests', 'artifacts');
const MAPS = ['desert', 'city', 'hospital', 'port', 'metro'];
const MODES = ['survival', 'training', 'horde', 'bossrush'];
// Element Boss always plays in the Colosseum, whichever map is picked, so it runs once.
const RUNS = [...MAPS.flatMap(m => MODES.map(mode => [m, mode])), ['colosseum', 'elem']];
const list = v => (v || '').split(',').map(s => s.trim()).filter(Boolean);
const ONLY = list(process.env.SMOKE_ONLY), ONLY_MAPS = list(process.env.SMOKE_MAPS);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT)) throw new Error('outside root');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/index.html`;

await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});

const failures = [];
const results = [];

// Opens a fresh page (own storage) and waits for the Start button. Returns { ctx, page, errors }.
async function open(label) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e && e.stack || e)));
  page.on('console', m => { if (m.type() === 'error') console.log(`  [${label}] console.error: ${m.text().slice(0, 300)}`); });
  await page.goto(URL_, { waitUntil: 'load' });
  const t0 = Date.now();
  try {
    await page.waitForFunction(() => { const b = document.getElementById('mBtn'); return b && !b.disabled; }, null, { timeout: 10000 });
  } catch {
    const txt = await page.locator('#mBtn').textContent().catch(() => '?');
    errors.push(`#mBtn was not enabled within 10 s (it says "${txt}")`);
  }
  return { ctx, page, errors, readyMs: Date.now() - t0 };
}

// Counts animation frames for a short while, as a rough sign that the game loop is running.
const fps = page => page.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }));

// 1) Title screen.
{
  const { ctx, page, errors, readyMs } = await open('title');
  await page.screenshot({ path: join(SHOTS, 'title.png') });
  results.push({ run: 'title', ok: !errors.length, info: `Start ready after ${readyMs} ms` });
  if (errors.length) failures.push(['title', errors]);
  await ctx.close();
}

// 2) Every map x mode.
for (const [map, mode] of RUNS) {
  const label = `${map}:${mode}`;
  if (ONLY.length && !ONLY.includes(label)) continue;
  if (ONLY_MAPS.length && !ONLY_MAPS.includes(map)) continue;
  const { ctx, page, errors } = await open(label);
  let info = '';
  if (!errors.length) {
    try {
      await page.click('#mBtn');
      await page.waitForFunction(() => document.getElementById('menu').dataset.step === 'setup', null, { timeout: 5000 });
      await page.click(`.mc[data-mode="${mode}"]`);
      if (mode !== 'elem') await page.click(`.mapc[data-m="${map}"]`);
      await page.click('#bPlay');
      await page.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 15000 });
      // Play: walk around, look around and shoot, so movement, aiming and firing code all run.
      const end = Date.now() + SECONDS * 1000;
      const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
      let i = 0;
      await page.mouse.move(640, 360);
      while (Date.now() < end) {
        const k = keys[i++ % keys.length];
        await page.keyboard.down(k);
        await page.mouse.down();
        await page.mouse.move(640 + (i % 2 ? 60 : -60), 360, { steps: 4 });
        await page.waitForTimeout(450);
        await page.mouse.up();
        await page.keyboard.up(k);
        if (i % 4 === 0) await page.keyboard.press('KeyR');
      }
      const f = await fps(page);
      info = `${f} frames/s (software rendering)`;
      await page.screenshot({ path: join(SHOTS, `${map}-${mode}.png`) });
    } catch (e) {
      errors.push(`could not start or play: ${e.message.split('\n')[0]}`);
      await page.screenshot({ path: join(SHOTS, `${map}-${mode}-FAILED.png`) }).catch(() => {});
    }
  }
  results.push({ run: label, ok: !errors.length, info });
  if (errors.length) failures.push([label, errors]);
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${label} ${info}`);
  await ctx.close();
}

await browser.close();
server.close();

console.log('\nSummary');
for (const r of results) console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.run.padEnd(20)} ${r.info}`);
if (failures.length) {
  console.log('\nErrors');
  for (const [label, errs] of failures) { console.log(`- ${label}`); for (const e of [...new Set(errs)].slice(0, 5)) console.log('    ' + e.split('\n').slice(0, 4).join('\n    ')); }
  process.exit(1);
}
console.log(`\nAll ${results.length} checks passed with no page errors.`);
