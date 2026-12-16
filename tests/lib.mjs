// Shared helpers for the browser tests: a tiny static server and a Chromium with software WebGL.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

// Serves the files in `root` on 127.0.0.1. Returns { url, close }.
// opts.block(path) → true answers 404, opts.delay(path) → milliseconds to wait before answering, opts.seen(path) is called for every request.
export async function serve(root, opts = {}) {
  root = resolve(root);
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (opts.seen) opts.seen(p);
      if (opts.delay) { const ms = opts.delay(p); if (ms) await new Promise(r => setTimeout(r, ms)); }
      if (opts.block && opts.block(p)) throw new Error('blocked');
      if (p.endsWith('/')) p += 'index.html';
      const file = normalize(join(root, p));
      if (!file.startsWith(root)) throw new Error('outside root');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/index.html`, close: () => server.close() };
}

// PW_CHROMIUM=/path/to/chrome uses a Chromium installed elsewhere instead of the one Playwright downloads
export const launch = () => chromium.launch({
  headless: true,
  executablePath: process.env.PW_CHROMIUM || undefined,
  args: ['--use-gl=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});

// A console message that means a WebGL shader failed to compile or link.
export const isShaderError = text => /shader error|WebGLProgram|getShaderInfoLog|getProgramInfoLog/i.test(text);
