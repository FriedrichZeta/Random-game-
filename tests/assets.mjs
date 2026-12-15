// Checks the photo texture sets in assets/textures (Ruined City at High): every set has its three files at the right size,
// the folder stays under its download budget, and CREDITS.md credits every set.
//
//   node tests/assets.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'textures');
// the set ids the game's manifest (PHOTO_SETS in src/game/renderer/photo.js) loads
export const SETS = ['asphalt', 'walk', 'conc', 'cwall', 'brick', 'brickDark', 'plaster', 'plasterGrey', 'stone', 'panel', 'roof', 'wood', 'dirt'];
const MAX_BYTES = 10 * 1024 * 1024;

const fails = [], check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };

// width and height from a JPEG's start-of-frame marker
function jpegSize(file) {
  const b = readFileSync(file);
  if (b[0] !== 0xFF || b[1] !== 0xD8) return null;
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
  return null;
}

check(existsSync(DIR), 'assets/textures exists');
if (existsSync(DIR)) {
  const want = { 'albedo.jpg': 1024, 'normal.jpg': 1024, 'rough.jpg': 512 };
  for (const s of SETS) for (const [f, px] of Object.entries(want)) {
    const p = join(DIR, s, f), sz = existsSync(p) ? jpegSize(p) : null;
    check(!!sz && sz[0] === px && sz[1] === px, `${s}/${f} is ${px}×${px}${sz ? ` (got ${sz.join('×')})` : ' (missing or not a JPEG)'}`);
  }
  let total = 0;
  const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n), st = statSync(p); if (st.isDirectory()) walk(p); else total += st.size; } };
  walk(DIR);
  check(total <= MAX_BYTES, `total size ${(total / 1048576).toFixed(2)} MB ≤ 10 MB`);
  const cr = existsSync(join(DIR, 'CREDITS.md')) ? readFileSync(join(DIR, 'CREDITS.md'), 'utf8') : '';
  check(/CC0/.test(cr), 'CREDITS.md states the CC0 licence');
  for (const s of SETS) check(new RegExp('`' + s + '`').test(cr), `CREDITS.md credits ${s}`);
}
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall asset checks passed');
process.exit(fails.length ? 1 : 0);
