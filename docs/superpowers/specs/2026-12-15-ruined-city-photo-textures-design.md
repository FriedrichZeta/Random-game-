# Ruined City: real photo textures (design)

Date: 2026-12-15. Status: approved in conversation (owner chose "real photo textures, start with Ruined City").

## Intent and why

The owner wants the game's graphics to look more realistic, "like Call of Duty". The lighting is already advanced (PBR, cascaded shadows, SSAO, bloom, puddles, DoF). What still reads as "game" is mostly the surfaces: every texture is a small canvas drawn in code, too clean and too uniform, with relief guessed from brightness. The owner picked the biggest available jump: **real photo-scanned textures** (CC0, from Poly Haven), tried first on **Ruined City** so they can judge the result before other maps follow.

Success: standing in Ruined City at High on a PC, roads, sidewalks, walls, concrete and wood look like photographed materials (grain, pores, cracks, wear, real relief that catches the sun), while the map keeps its mood and brightness and the game stays smooth.

## Goals

- Photo albedo + normal + roughness on Ruined City's main surfaces at **High and High-** on a computer (the same gate as PBR: `pbrWant()`).
- Building facades keep their windows, shop signs and lit-window glow; only the bare wall between them becomes photo brick, plaster, stone or concrete panel.
- The perimeter concrete wall keeps its graffiti, slogan and hazard stripes painted over the photo concrete.
- No visible stretching: texel density is the same on a 0.3 m curb and a 9 m tower.
- Same mood and brightness as today (within about 10% in the test screenshots, as the PBR phase did).
- Loads in the background; the map is playable immediately with today's textures and switches when the photos are ready.

## Non-goals (this phase)

- Other maps (Desert, Hospital, Docks, Colosseum, Metro City). Port and Metro share Ruined City's materials (`CM`) and must look **exactly** as today.
- New geometry (building shapes, window recesses, rubble meshes), new 3D models, zombies, weapons, cars, lamps.
- Phones, Medium and Low graphics: unchanged, never download the files.

## Anti-goals (a failure even if it "works")

- The game stops working offline or as a single file: `index.html` must still run on its own with no `assets/` folder.
- A noticeable FPS drop at High (budget: ≤ 10% frame time in the software-rendered test, ≤ 1 extra draw call).
- Seams, stretching, tiling that is obvious from 20 m, or a map that is suddenly much brighter, darker or more saturated.
- Any change on phones, Medium/Low, or on the other maps.

## Constraints found in the code

- `index.html` is built from `src/` by `build.mjs`; three.js r128. All textures today are canvases (`cvT` in `maps/city.js`).
- Ruined City is `MAPS.city` (in `maps/desert.js`), built from `CM` (`cityInit()` in `maps/city.js`). `CM` is reused by Rustport Docks and Metro City.
- `renderer/pbr.js` swaps each Lambert/Phong source material for a cached `MeshStandardMaterial` copy at High, tags each by surface kind (`PBK`: brick, stucco, concrete, asphalt, pave, wood, metal, sand, ...) and builds a normal map from the colour texture. The copy reuses the source's `onBeforeCompile` (AO wall shading via `aoMat`, CSM) when present.
- Building shells use `boxGeo(w,h,d,u)`: UVs in world metres / `u` (facades `u=8`: one facade texture = 8 m = 2 floors × 4 windows). Most street furniture and roof parts are unit boxes scaled by a matrix and merged (`bAdd`/`mergeG`), so their UVs are 0..1 per face (stretched). Almost all geometry is axis-aligned.
- Tests serve the game over `http://127.0.0.1` (`tests/lib.mjs`), so loading files works there. A page opened as `file://` cannot upload images to WebGL (tainted), so it must fall back.
- `sw.js` already caches any same-origin GET on first fetch; bump `CACHE`.
- Poly Haven 1k JPG sets are about 2.5 MB each raw (diffuse ~0.7, normal ~1.2, rough ~0.5 MB).

## Approaches considered

1. **Embed the photos in `index.html` (base64).** Keeps one file, but every player (phones included) downloads ~8-10 MB more before the game starts, and the file grows 5×. Rejected: hurts phones and first load, against the anti-goals.
2. **Separate `assets/textures/` folder, loaded only at High on a PC in Ruined City, with the current canvases as fallback.** `index.html` stays ~2 MB and self-contained; only PCs that want them download ~6-8 MB once (then cached by the service worker). **Chosen** (my call; the owner talked outcomes, not delivery).
3. **Procedural "photo-like" textures in code.** Stays tiny, but cannot reach the realism the owner asked for. Rejected by the owner (option A in conversation).

Within approach 2, how the photo is laid on the geometry:
- **UV mapping** would stretch on the merged unit boxes. Rejected.
- **World-space projection (chosen):** the photo is sampled from world position on the plane facing the surface normal's dominant axis (one sample per map, not three: the geometry is axis-aligned). Fixed metres per tile per surface, no stretching, no UV work, independent of the canvas UVs. The canvas texture is still read by UV, only for the overlay mask (windows, signs, graffiti).

## The design

### Assets

- `assets/textures/<set>/` with `albedo.jpg` (1024², sRGB), `normal.jpg` (1024², OpenGL convention, linear), `rough.jpg` (512², greyscale, linear). Re-encoded from Poly Haven 1k JPGs (quality ~82) to keep the total about **6-8 MB**.
- About 9 sets. Starting picks (the builder confirms each on a contact sheet and may swap for a better-looking CC0 set of the same kind):

| Surface (PBR kind / CM material) | Poly Haven candidate | Tile size |
|---|---|---|
| road (`asphalt`) | `asphalt_02` | 4 m |
| sidewalk (`walk`) | `concrete_pavers` or `concrete_pavement` | 2.5 m |
| concrete: curbs, planters, parapets, balconies (`conc`, `curb`, `par`) | `concrete_wall_006` / `dirty_concrete` | 2 m |
| perimeter wall (`cwall`) | `concrete_slab_wall` | 4 m |
| brick facades (FSTY brick ×2) | `brick_wall_02` / `brick_wall_006` | 2 m |
| plaster facades (FSTY stucco ×2) | `beige_wall_001` / `damaged_plaster` | 3 m |
| stone facade (FSTY stone) | `concrete_block_wall` | 3 m |
| panel facade (FSTY panel) | `concrete_panels` | 4 m |
| roofs (`roof`) | `bitumen` or `concrete_floor_worn_001` | 4 m |
| wood: benches, crates, water tanks (`wood`) | `brown_planks_04` (weathered) | 1.5 m |
| tree pits / dirt (`dirt`) | `dirt` / `brown_mud_dry` | 1.5 m |

- `assets/textures/CREDITS.md` lists every set with its Poly Haven page and the CC0 licence; the README credits Poly Haven.

### Loading and fallback

- A new module (e.g. `renderer/photo.js`, added to `order.txt` after `pbr.js`) owns a manifest of sets and a loader. It starts loading only when **all** of these hold: `pbrWant()`, `mapId==='city'`, not `TOUCH`, page protocol is `http:`/`https:`.
- Textures load in the background (`THREE.TextureLoader`), with anisotropy `ANI`, repeat wrapping, mipmaps. Until every set needed is ready, the map shows today's look; then it switches in one frame (no half-photo state).
- Any failure (404, offline without cache, `file://`, WebGL error) logs one console line and keeps today's textures for the session. No error overlay, no retry loop.
- Loaded textures are kept while the preset stays High/High- (switching maps and back does not re-download; the browser and service worker cache the files anyway). They are disposed when the preset drops below High-, through the existing dispose path.

### Applying them

- Hook into the PBR copy step. For Ruined City only, the PBR copy of a tagged source material gets the photo maps and a small shader patch (`onBeforeCompile`, **chained** after the existing AO/CSM patch, never replacing it; distinct `customProgramCacheKey`).
- Port and Metro use the same source materials, so the photo version must be a **separate cached copy** (per source material, per "photo on/off"), selected when `mapId==='city'`. Leaving the city returns the plain PBR copy.
- Shader patch (fragment): from world position and world normal, pick the dominant axis, project to 2D, scale by the set's tile size; sample albedo, normal, roughness.
  - **Albedo:** photo × a per-material tint (so the six facade styles keep their colours: red brick vs dark brick, beige vs green-grey plaster). The tint is computed once so the photo's average colour matches the old canvas wall colour (this is what keeps the mood and brightness).
  - **Overlay mask:** facades and `cwall` get a second small canvas, drawn in the same pass as today's texture (`facadeHD`, `cwall` draw): white where the pixel is bare wall, black where it is window, frame, sill, sign, graffiti or stripes. Final albedo = mix(canvas colour, photo, mask). Window glow (`emissiveMap`) is untouched. Surfaces without painted content (asphalt, walk, conc, wood, roof, dirt) use the photo alone, with today's dirt decals, cracks, stains and puddles still drawn on top as they are now (they are separate meshes).
  - **Normal:** the photo normal, rotated into the projection plane's world axes, then to view space; strength from the existing `PBRK[kind].n`. Masked-out (painted) areas keep today's generated normal.
  - **Roughness:** the photo roughness remapped into the kind's range around `PBRK[kind].r`; the wet-night logic only exists in Metro, so nothing to keep here.
- Draw calls, geometry and shadows do not change.

### Service worker and build

- `sw.js`: bump `CACHE` (it already caches same-origin files on first fetch). Do not add the textures to the install list (phones must never fetch them).
- `build.mjs` / `npm run check`: unchanged behaviour; `assets/` is a plain folder next to `index.html`.

### Checks

- New `tests/photo.mjs` (and a CI job, like the other phases):
  - Ruined City at High: all sets load, the photo copies are in use (a `window.__duskPhoto` state hook like `__duskPBR`), no page or shader errors.
  - Before/after screenshots from fixed spots (street level, a facade close-up, a rooftop): mean brightness within ~10%, saved as `IMG` lines and under `docs/photo/`.
  - Frame time before/after (software renderer, median of several runs) within budget; draw calls unchanged.
  - Fallback: with `assets/` returning 404 the map still renders with today's textures and no errors.
  - Medium and a phone: no texture request to `assets/` at all.
  - Rustport Docks and Metro City at High: no photo material in use.
- Existing tests keep passing (`smoke`, `pbr`, `gfx`, `memory`: the memory test must show the photo textures freed when the preset drops).

### Docs

- README: a "Real photo textures (Ruined City, High)" section in the Graphics part, with credits; CHANGELOG entry.

## Left to the builder

- Final texture set picks (contact sheet first), exact tile sizes and tints.
- Shader details: blending at axis changes on the rare rotated pieces (tilted lamp arms, awnings), normal-strength tuning, mip bias.
- Whether the roof and dirt sets earn their download size; drop them if the difference is not visible.
