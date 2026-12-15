# Ruined City Photo Textures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** At High/High- on a computer, Ruined City's roads, sidewalks, concrete, facades, perimeter wall, roofs, wood and dirt use real CC0 photo textures (albedo, normal, roughness) loaded from `assets/textures/`, with today's canvas look as the fallback.

**Architecture:** A new `renderer/photo.js` loads a fixed manifest of texture sets in the background when Ruined City runs at High on a computer over http(s). The existing PBR step (`renderer/pbr.js`) hands each tagged source material to photo.js, which returns a second cached `MeshStandardMaterial` copy whose shader is patched (chained after AO/CSM) to sample the photo by world position on the surface's dominant axis, tinted to the old base colour, and masked by a small canvas where the old texture has painted content (windows, signs, graffiti). Source materials carry their photo tag in `userData.photo`, set in `cityInit()`.

**Tech Stack:** three.js r128 (`onBeforeCompile` shader patching), plain JS joined by `build.mjs`, Playwright tests with SwiftShader, Python 3 + Pillow (dev-only asset script).

**Spec:** `docs/superpowers/specs/2026-12-15-ruined-city-photo-textures-design.md`

## Global Constraints

- Photo textures only when `pbrWant()` && `mapId==='city'` && `!TOUCH` && `location.protocol` is `http:` or `https:`.
- Phones, Medium, Low: never request anything under `assets/`. Shaders and look identical to today.
- Rustport Docks and Metro City (they share `CM`): look identical to today at every preset.
- `index.html` keeps running with no `assets/` folder (404 or `file://` → today's textures, one `console.warn`, no error overlay, no retry).
- Brightness of each test view within 10% of the same view with photos off; frame time ≤ +10% (median, software renderer); draw calls unchanged.
- Total `assets/textures/` size 6-8 MB (hard cap 10 MB). Albedo 1024² sRGB JPG, normal 1024² OpenGL JPG, roughness 512² greyscale JPG, quality ~82.
- No change to geometry, decals, emissive (window glow) maps, shops, signs, ads, metal, cars.
- Every source file ends with a newline (build requirement); `npm run check` must pass (commit the rebuilt `index.html` with each code task).
- Credits: every set listed in `assets/textures/CREDITS.md` (name, Poly Haven URL, CC0); README credits Poly Haven.

## Review Focus

1. **Leaving Ruined City for Docks or Metro City at High** after photos loaded: the shared `CM` materials must go back to the plain PBR copy that same frame (no photo concrete on the docks). Pinned in Task 3 (`port`/`metro` checks after visiting city in one page).
2. **Dropping High → Medium → High mid-match in Ruined City:** photo copies and their GPU textures freed at Medium, back at High without a second download. Pinned in Task 4.
3. **Slow network:** the map is playable before textures arrive and switches all at once, never half-photo. Pinned in Task 2 (delayed route: state stays `loading`, `inUse` 0 until every set is in).
4. **A single missing file** (one 404 among the sets): whole feature falls back, nothing half-applied. Pinned in Task 2 (one-file 404 case).
5. **Shader compile failure on some GPU:** photo turns itself off like `PBR.bad`, game continues. Pinned in Task 3 (forced-failure hook `__duskPhoto.breakShader()` → state `failed`, no page error).

---

### Task 1: Texture assets and credits

**Files:**
- Create: `tools/photo_textures.py` (dev-only, not shipped in `index.html`)
- Create: `assets/textures/<set>/albedo.jpg`, `normal.jpg`, `rough.jpg` for each set below
- Create: `assets/textures/CREDITS.md`
- Create: `tests/assets.mjs`

**Interfaces:**
- Produces: folder names (set ids), used verbatim by Task 2's manifest:
  `asphalt, walk, conc, cwall, brick, brickDark, plaster, plasterGrey, stone, panel, roof, wood, dirt`
  (`brickDark` and `plasterGrey` may reuse the same Poly Haven source as `brick` / `plaster` with a different pick; if they would be byte-identical, drop the folder and let Task 2 map both styles to one set.)

- [ ] **Step 1: Write `tests/assets.mjs`** — plain Node (no browser). For every set id in the list above that has a folder: the three files exist; albedo and normal are 1024×1024, rough is 512×512 (read the JPEG SOF0/SOF2 header, no dependency); total size of `assets/textures` ≤ 10 MB; `CREDITS.md` mentions every folder name and contains `CC0`. Exit 1 on any failure, print one `ok`/`FAIL` line per check.
- [ ] **Step 2: Run it** — `node tests/assets.mjs` → FAIL (folder missing).
- [ ] **Step 3: Write `tools/photo_textures.py`** — `python3 tools/photo_textures.py <set>=<polyhaven_id> ...` downloads `Diffuse`, `nor_gl`, `Rough` 1k JPGs from `https://api.polyhaven.com/files/<id>` URLs into a temp dir, re-encodes with Pillow (albedo/normal 1024 q82, rough 512 greyscale q82), writes `assets/textures/<set>/`, appends/updates the row in `CREDITS.md`. Also `--sheet out.jpg <id>...` writes a contact sheet (albedo thumbnails with ids) for picking.
- [ ] **Step 4: Pick the sets.** Make a contact sheet of the spec's candidates (and 2-3 alternatives per kind from the Poly Haven list), look at it, choose the most "ruined city" look per kind: dirty, worn, no strong colour casts, no obvious large features that would tile visibly. Then run the script for all sets.
- [ ] **Step 5: Run** `node tests/assets.mjs` → all `ok`, total printed (expect 6-8 MB).
- [ ] **Step 6: Commit** `tools/photo_textures.py assets/textures tests/assets.mjs` — "Photo textures: CC0 sets for Ruined City".

### Task 2: Loader, gating and fallback (`renderer/photo.js`)

**Files:**
- Create: `src/game/renderer/photo.js` (after `renderer/pbr.js` in `src/game/order.txt`)
- Modify: `tests/lib.mjs` (`TYPES`: add `'.jpg': 'image/jpeg'`; `serve(root, opts)` gains optional `opts.delay(path)→ms` and `opts.block(path)→bool` (404))
- Create: `tests/photo.mjs`
- Modify: `src/game/renderer/pbr.js` (`pbrStep` calls `photoTick()` once per frame after `pbrTags()`)

**Interfaces:**
- Produces:
  - `const PHOTO_SETS={asphalt:{tile:4},walk:{tile:2.5},conc:{tile:2},cwall:{tile:4},brick:{tile:2},brickDark:{tile:2},plaster:{tile:3},plasterGrey:{tile:3},stone:{tile:3},panel:{tile:4},roof:{tile:4},wood:{tile:1.5},dirt:{tile:1.5}}` (tile = metres per repeat; tune in Task 3).
  - `const PHOTO={st:'idle'|'loading'|'ready'|'failed', on:false, tex:{[set]:{a,n,r,avg:THREE.Color}}, n:0}` — `on` is true only while `st==='ready'` and `photoWant()`; `n` = photo copies drawn last frame (Task 3 fills it).
  - `photoWant():boolean` — the Global Constraints gate.
  - `photoTick():void` — starts loading on the first frame `photoWant()` is true; flips `PHOTO.on`; when `PHOTO.on` changes, increments `PBR.gen` (new field, start 0) so Task 3 can re-convert meshes.
  - `photoLoad():Promise<void>` — loads all sets with `THREE.TextureLoader` from `assets/textures/<set>/{albedo,normal,rough}.jpg`; albedo `sRGBEncoding`, others linear; `RepeatWrapping`, anisotropy `ANI`; computes `avg` from a 16×16 draw of the albedo. All-or-nothing: any error → dispose what loaded, `st='failed'`, one `console.warn('Photo textures off:', reason)`.
  - `window.__duskPhoto={state:()=>({st,on,n,sets:Object.keys(PHOTO.tex).length}), enable(b), breakShader()}` — `enable(false)` forces `on` false (for before/after shots); `breakShader` is for Task 3.

- [ ] **Step 1: Write `tests/photo.mjs` part 1** (structure like `tests/pbr.mjs`: `serve`, `launch`, seeded `Math.random`, `open(gfx, phone)`, `start(page, map)`). Record every request path per page. Checks:
  - `city-high`: within 60 s `state().st==='ready'` and `sets===13` (or the Task 1 count); no page/shader errors.
  - `city-medium` and `city-phone`: after 8 s of play, zero requests starting `/assets/`; `st==='idle'`.
  - `port-high`: zero `/assets/` requests.
  - `city-404`: server with `block: p => p.includes('/wood/')` → `st==='failed'`, `on===false`, no page errors, game still `playing`.
  - `city-slow`: `delay: p => p.startsWith('/assets/') ? 6000 : 0` → at 3 s `st==='loading'` and `on===false`; later `ready`.
- [ ] **Step 2: Run** `node tests/photo.mjs` → FAIL (`__duskPhoto` undefined).
- [ ] **Step 3: Implement `photo.js`** per the interfaces; add to `order.txt`; call `photoTick()` only from `pbrStep` after its `want` check, so phones, Medium and Low never reach it.
- [ ] **Step 4: Rebuild and run** `npm run build && node tests/photo.mjs` → part-1 checks pass; `npm run check` passes.
- [ ] **Step 5: Commit** `src/game/renderer/photo.js src/game/order.txt src/game/renderer/pbr.js tests/lib.mjs tests/photo.mjs index.html` — "Photo textures: background loader with fallback".

### Task 3: Photo materials and shader

**Files:**
- Modify: `src/game/maps/city.js` (`cityInit`, `facadeHD`, the `cwall` texture: tags and mask canvases)
- Modify: `src/game/renderer/photo.js` (`photoConv`, shader patch)
- Modify: `src/game/renderer/pbr.js` (`pbrConv` / `pbrVisit` use `photoConv` and `PBR.gen`)
- Modify: `tests/photo.mjs` (part 2)

**Interfaces:**
- Consumes: `PHOTO`, `PHOTO_SETS`, `PBR.gen` (Task 2); `pbrMake`, `PBRK`, `pbrKind` (existing).
- Produces:
  - Source tag, set in `cityInit()`: `mat.userData.photo={set:string, base:string /* old canvas base colour, e.g. '#34353a' */, mask?:THREE.Texture}`. Tagged: `asphalt→asphalt '#34353a'`, `walk→walk '#8f8a83'`, `conc,curb,par→conc '#a19c94'`, `cwall→cwall '#8c8780'+mask`, `roofM→roof '#46433f'`, `wood→wood '#6b4a32'`, `dirt→dirt '#2e241c'`, `fac[i][0]`→ by `FSTY[i]`: 0 `brick '#8b4a3a'`, 1 `plaster '#bba684'`, 2 `panel '#8e9296'`, 3 `stone '#a39a8c'`, 4 `brickDark '#5e4438'`, 5 `plasterGrey '#8f9a88'`, each with its mask.
  - Masks: `facadeHD` and the `cwall` draw get a second 512² canvas (same UV layout) drawn alongside: white = bare wall/surface, black = window, frame, sill, ledge band, sign, graffiti, slogan, hazard stripes, dark base band. Only built when `!TOUCH` (phones never use them).
  - `photoConv(src:Material, plain:MeshStandardMaterial):MeshStandardMaterial|null` — returns the cached photo copy for `src` when `PHOTO.on && mapId==='city' && src.userData.photo` and the set is loaded, else `null`. The copy is made with `pbrMake(src)` (so `pbrSync` keeps colour/emissive in step), plus uniforms for the set's three textures, `tile`, `tint` (= base / avg per channel, clamped 0.5-2), optional mask; `onBeforeCompile` chained: `prev && prev(s,r)` then the photo patch; `customProgramCacheKey` = prev key + `'|ph'` + (`mask?'m':''`).
  - In `pbr.js`: `pbrConv` tries `photoConv` first; `pbrVisit` re-converts a mesh when `u.pbrG!==PBR.gen` (store `u.pbrG` on convert). `PBR.n`/state unchanged in meaning; `PHOTO.n` counts photo copies in `PBR.live`.
- Shader patch (fragment, MeshStandardMaterial r128 chunks):
  - Vertex: pass world position and world normal (`vPhW`, `vPhN`).
  - Fragment, after `#include <map_fragment>`: axis = largest `abs(vPhN)` component; `uv = (axis x: vPhW.zy, y: vPhW.xz, z: vPhW.xy) / tile` (flip sign by normal so text-free photos are not mirrored oddly); `ph = texture2D(phA, uv).rgb * tint`; `m = mask ? texture2D(phM, vUv).r : 1.0`; `diffuseColor.rgb = mix(diffuseColor.rgb, ph * color, m)` (the canvas `map` already applied `color`; keep it consistent).
  - After `#include <roughnessmap_fragment>`: `roughnessFactor = mix(roughnessFactor, clamp(PBRr + (texture2D(phR, uv).g - .5) * .5, .3, 1.), m)`.
  - After `#include <normal_fragment_maps>`: photo tangent-space normal → world axes of the projection plane → view space (`viewMatrix`), strength `PBRK[kind].n`; `normal = normalize(mix(normal, phNormal, m))`.
- [ ] **Step 1: Write `tests/photo.mjs` part 2** — in one High page: start `city`, wait `ready`, then for three views (`look(0.9,0.04)` street; `at(...)` + `look` facing a facade at 3 m; `look(...,-0.5)` down at the sidewalk/curb) take a shot with `enable(false)` and with `enable(true)`: brightness ratio within ±10%, `state().n > 0` only when enabled, frame-time median ratio ≤ 1.10, draw calls (via the WebGL wrapper from `pbr.mjs`) equal. Save `photo-off-<view>.jpg` / `photo-on-<view>.jpg` and print `IMG` lines. Then in the same page switch to `port` and `metro` (new match): `state().n === 0`. Separate page: call `breakShader()` before photos turn on → `st==='failed'`, no `pageerror`, still `playing`.
- [ ] **Step 2: Run** → FAIL (`n` stays 0).
- [ ] **Step 3: Tags and masks in `city.js`.** Masks drawn in the same code paths as the existing details so they line up pixel for pixel.
- [ ] **Step 4: `photoConv` + shader patch in `photo.js`; wire into `pbr.js`.** `breakShader()` makes the next photo program fail on purpose (e.g. a flag that injects an invalid line); catch the failure the way `PBR.bad` does: on a compile error seen via `renderer.debug.checkShaderErrors`/`console.error` hook during the first photo frame, set `st='failed'`, `on=false`, `PBR.gen++`.
- [ ] **Step 5: Rebuild, run** `node tests/photo.mjs`; look at the `photo-on-*.jpg` shots yourself: no stretching, no seams on box edges, windows/signs/graffiti intact, tiling not obvious at 20 m. Tune `tile`, normal strength, tint clamp until brightness and frame-time checks pass. Also run `node tests/pbr.mjs` and `node tests/gfx.mjs` → pass.
- [ ] **Step 6: Commit** `src/game/maps/city.js src/game/renderer/photo.js src/game/renderer/pbr.js tests/photo.mjs index.html` — "Photo textures: Ruined City surfaces".

### Task 4: Preset switching and memory

**Files:**
- Modify: `src/game/renderer/photo.js`
- Modify: `tests/photo.mjs` (part 3)

**Interfaces:**
- Consumes: `pbrOff`, `disposeWorld`/`gcSweep` (existing), `PHOTO`.
- Produces: `photoOff():void` — called from `pbrOff()`; drops photo copies (they are freed by the existing sweep since they leave the scene) and calls `.dispose()` on the photo textures (GPU only; the `Texture` objects and their images stay in `PHOTO.tex`, so returning to High re-uploads without a new download).

- [ ] **Step 1: Test part 3** — High page in `city`, wait `ready`; record `window.__tex` and request count; three times: `__duskPBR.setGfx('medium')` → wait 2.5 s → `n===0`, `on===false`; `setGfx('high')` → wait → `n>0`. Expect: no new `/assets/` requests after the first load; live textures at each High within +4 of the first High, at each Medium within +4 of each other (same rule as `pbr.mjs`).
- [ ] **Step 2: Run** → FAIL (textures not freed or re-requested).
- [ ] **Step 3: Implement `photoOff`, call it from `pbrOff`.**
- [ ] **Step 4: Run** `node tests/photo.mjs` and `node tests/memory.mjs .` → pass.
- [ ] **Step 5: Commit** `src/game/renderer/photo.js src/game/renderer/pbr.js tests/photo.mjs index.html` — "Photo textures: free on preset drop".

### Task 5: Offline cache, CI, docs

**Files:**
- Modify: `sw.js` (`CACHE` → `dusk-v32`; no new install entries)
- Modify: `.github/workflows/smoke.yml` (new job `photo`: checkout, node 20, Playwright, `node tests/assets.mjs && node tests/photo.mjs`, upload `tests/artifacts/` like `smoke`)
- Create: `docs/photo/` (street, facade, sidewalk: off/on pairs as one side-by-side JPG each, like `docs/pbr/`)
- Modify: `README.md` (new "Real photo textures (Ruined City, High)" section under Graphics, after "Ambient occlusion"; Poly Haven credit; code pointers; how to add sets with `tools/photo_textures.py`), `CHANGELOG.md` (new top entry dated 2026-12-15)

- [ ] **Step 1: Bump `CACHE`, add the CI job, make the side-by-side images** (Pillow, from the Task 3 artifacts).
- [ ] **Step 2: Write README section and CHANGELOG entry** in the project's plain style: what the player sees, where it applies (High/High- on a computer, Ruined City only), download size, fallback, cost numbers from the Task 3 run, credits.
- [ ] **Step 3: Verify** — `npm run check`, `node tests/assets.mjs`, `node tests/photo.mjs`, `SMOKE_MAPS=city npm test` → all pass.
- [ ] **Step 4: Commit** `sw.js .github/workflows/smoke.yml docs/photo README.md CHANGELOG.md` — "Photo textures: docs, CI, cache bump".
