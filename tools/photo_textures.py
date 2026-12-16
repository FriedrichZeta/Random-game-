#!/usr/bin/env python3
"""Fetch CC0 photo texture sets from Poly Haven for the game (dev tool, not shipped in index.html).

  python3 tools/photo_textures.py <set>=<polyhaven_id> [...]
      Downloads the 1k diffuse, normal (OpenGL) and roughness JPGs of each Poly Haven texture, re-encodes them
      (albedo and normal 1024 px, roughness 512 px greyscale, JPEG quality 82) into assets/textures/<set>/
      as albedo.jpg, normal.jpg and rough.jpg, and records the set in assets/textures/CREDITS.md.

  python3 tools/photo_textures.py --sheet out.jpg <polyhaven_id> [...]
      Writes a contact sheet of the albedo maps (with their ids) to compare candidates.

Needs Pillow. Poly Haven assets are CC0: https://polyhaven.com/license
"""
import io, json, os, sys, urllib.request
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'textures')
API = 'https://api.polyhaven.com'
UA = {'User-Agent': 'dusk-arena-texture-tool'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def files(pid):
    return json.loads(get(f'{API}/files/{pid}'))


def img(pid, kind, f=None):
    f = f or files(pid)
    return Image.open(io.BytesIO(get(f[kind]['1k']['jpg']['url'])))


def save_set(name, pid):
    f = files(pid)
    out = os.path.join(ROOT, name)
    os.makedirs(out, exist_ok=True)
    img(pid, 'Diffuse', f).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(out, 'albedo.jpg'), quality=82, optimize=True)
    img(pid, 'nor_gl', f).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(out, 'normal.jpg'), quality=82, optimize=True)
    img(pid, 'Rough', f).convert('L').resize((512, 512), Image.LANCZOS).save(os.path.join(out, 'rough.jpg'), quality=82, optimize=True)
    credit(name, pid)
    print(f'{name}: {pid}')


def credit(name, pid):
    p = os.path.join(ROOT, 'CREDITS.md')
    head = ('# Photo texture credits\n\n'
            'All texture sets in this folder come from [Poly Haven](https://polyhaven.com) and are licensed '
            '[CC0](https://polyhaven.com/license) (public domain): free to use, including commercially, with no attribution required. '
            'We credit them anyway. They were resized and re-encoded by `tools/photo_textures.py`.\n\n'
            '| Set | Poly Haven texture |\n| --- | --- |\n')
    rows = {}
    if os.path.exists(p):
        for line in open(p, encoding='utf8'):
            if line.startswith('| `'):
                rows[line.split('`')[1]] = line
    rows[name] = f'| `{name}` | [{pid}](https://polyhaven.com/a/{pid}) |\n'
    with open(p, 'w', encoding='utf8') as fh:
        fh.write(head + ''.join(rows[k] for k in sorted(rows)))


def sheet(out, ids):
    cell, cols = 256, 5
    rows = (len(ids) + cols - 1) // cols
    s = Image.new('RGB', (cols * cell, rows * (cell + 18)), (20, 20, 20))
    d = ImageDraw.Draw(s)
    for i, pid in enumerate(ids):
        x, y = i % cols * cell, i // cols * (cell + 18)
        try:
            s.paste(img(pid, 'Diffuse').convert('RGB').resize((cell, cell)), (x, y + 18))
        except Exception as e:
            print(pid, 'failed:', e)
        d.text((x + 4, y + 3), pid, fill=(255, 255, 255))
    s.save(out, quality=85)
    print('sheet:', out)


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == '--sheet':
        sheet(a[1], a[2:])
    else:
        for arg in a:
            n, pid = arg.split('=', 1)
            save_set(n, pid)
