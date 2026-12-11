// Builds index.html, the one offline file the game ships as, from the sources in src/.
//
//   node build.mjs            write index.html
//   node build.mjs --check    build in memory and fail if index.html differs (CI runs this)
//   node build.mjs --out x    write to x instead of index.html
//
// src/index.html is the page: markup, CSS and the small inline scripts. Inside it,
//   <script>@include path</script>   puts src/path there as is
//   @game                            (its own line) puts the game code there: every file listed in
//                                    src/game/order.txt, joined in that order
// The game files are not ES modules. They are pieces of one script that runs inside one { } block,
// so they share every const, let and function, and their order matters: a const must come before
// the code that runs at start-up and reads it. esbuild parses the joined code (a syntax error is
// reported with the source file and line). It does not minify: that saved only 2% (the code is
// already compact) and would make the error overlay's stack traces unreadable.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');
const args = process.argv.slice(2);
const check = args.includes('--check');
const outArg = args.indexOf('--out');
const out = outArg >= 0 ? args[outArg + 1] : join(ROOT, 'index.html');

const read = p => readFileSync(join(SRC, p), 'utf8');

// the game code, with a map from joined line numbers back to source files
const files = read('game/order.txt').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
const parts = [], map = [];
let line = 1;
for (const f of files) {
  const text = read('game/' + f);
  if (!text.endsWith('\n')) throw new Error(`src/game/${f} must end with a newline`);
  const n = text.split('\n').length - 1;
  map.push({ f, from: line, to: line + n - 1 });
  parts.push(text);
  line += n;
}
const game = parts.join('');
const where = l => {
  const m = map.find(m => l >= m.from && l <= m.to);
  return m ? `src/game/${m.f}:${l - m.from + 1}` : `joined line ${l}`;
};

// esbuild parses the code exactly as the page will run it: inside one block
async function parse(code, name, lineOf) {
  try {
    await transform(code, { loader: 'js' });
  } catch (e) {
    for (const er of e.errors || []) {
      const l = er.location;
      console.error(`${l ? lineOf(l.line) : name}: ${er.text}`);
    }
    process.exit(1);
  }
}
await parse('{\n' + game + '}\n', 'game', l => where(l - 1));

let html = read('index.html');
const inc = [];
html = html.replace(/<script>@include ([\w./-]+)<\/script>/g, (_, p) => { inc.push(p); return '<script>' + read(p) + '</script>'; });
for (const p of inc) if (p.startsWith('boot/')) await parse(read(p), 'src/' + p, l => `src/${p}:${l}`);
const marks = html.split('\n@game\n').length - 1;
if (marks !== 1) throw new Error(`src/index.html needs exactly one @game line, found ${marks}`);
html = html.replace('\n@game\n', () => '\n' + game);

const kb = n => (n / 1024).toFixed(0) + ' KB';
if (check) {
  let cur = '';
  try { cur = readFileSync(out, 'utf8'); } catch {}
  if (cur !== html) {
    const a = cur.split('\n'), b = html.split('\n');
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    console.error(`index.html is not the build of src/ (first difference at line ${i + 1}).`);
    console.error('Edit the files in src/, then run: node build.mjs');
    process.exit(1);
  }
  console.log(`index.html matches src/ (${files.length} game files, ${kb(html.length)})`);
} else {
  writeFileSync(out, html);
  console.log(`wrote ${out}: ${files.length} game files, ${kb(Buffer.byteLength(html))}`);
}
