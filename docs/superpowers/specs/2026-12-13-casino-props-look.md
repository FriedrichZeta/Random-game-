# Grand Casino props: look spec

Companion to `2026-12-13-casino-props-design.md` and `plans/2026-12-13-casino-props.md`. This is what the coder builds from. All sizes are in metres. Coordinates are **block-local** (`a`, `b`), the same numbers `cb()` takes in `casinoBlock`; world = `(X+a, y, Z+b)` with `X,Z` = casino centre (`CASB=[16,-16]`). `L` = floor level from `CASL=[.15, 5.15, 10.15]` (ground, 1st, VIP). The room is `I=7.4` half-size, floor-to-ceiling `FH=4.6`.

The mood: Las Vegas at night, classy and warm. Black lacquer, deep red, polished brass/gold, green felt, warm bulb light. Every prop must read clearly at 1 to 4 m, with silhouettes first and fine detail second.

---

## 0. Shared kit (build once, reuse everywhere)

### 0.1 Lighting rule (important)

The interior shell is an unlit `MeshBasicMaterial` with vertex colours, so it looks the same at noon and at midnight. The scene lights (`hemi` and the shadow-casting `sunL`) are dimmed by the day/night cycle, and the roof shadows the room. So a plain lit material would go dark at night. Rules:

- **Do not add lights** (no `PointLight` and no `SpotLight`: they would cost every lit material in the scene).
- Lit materials (`MeshLambertMaterial`, or `MeshStandardMaterial` on desktop) always get an **emissive floor**: `emissive = colour × 0.30` (0.40 for felt and fabric), so they never fall below the unlit walls. Check this against the noon and night screenshots.
- Lights, bulbs, screens and signs use `MeshBasicMaterial` registered with `GLOW.reg(mat, k)` (k = 2.6 for bulbs, 1.8 for panels, as the existing marquee does), so they bloom at night.
- Metals on desktop: `MeshStandardMaterial` with `envReg(mat, k)` (the city env map; `envReg` already does nothing on `TOUCH`). Wrap the values in `mm()` as `trMats` does. Phone: `MeshLambertMaterial` with the same colour and a stronger emissive floor (0.45).

### 0.2 Palette (use these hex values in every prop)

| Key | Hex | Use | Desktop material |
|---|---|---|---|
| `lacq` | `0x0d0a0c` | black lacquer: cabinets, plinths, rails | Standard, metal 0.1, rough 0.22, env 0.6, emissive `0x060406` |
| `red` | `0x8a0f1e` | deep casino red: slot bodies, leather, card backs | Standard, metal 0, rough 0.45 |
| `wine` | `0x4a0812` | dark red shadows, padding | Lambert |
| `gold` | `0xc9a046` | brass and gold trim (main accent) | Standard, metal 0.9, rough 0.28, env 1.0, emissive `0x2a1c04` |
| `goldHi` | `0xffd24a` | bright gold paint in textures and gold bulbs | Basic |
| `chrome` | `0xd8dce4` | slot trim, levers, taps, frets | Standard, metal 1.0, rough 0.15, env 1.2, emissive `0x202226` |
| `felt` | `0x0e5a2a` | table felt (the existing top colour) | Lambert, emissive ×0.40 |
| `feltHi` | `0x15703a` | felt print and lighter felt | in texture |
| `wood` | `0x4a2a1a` | walnut aprons, bar body (existing) | Standard, metal 0, rough 0.55 |
| `woodDk` | `0x2a1a10` | back bars, wheel board (existing) | Lambert |
| `leather` | `0x1a1214` | padded table rails | Standard, rough 0.6 |
| `velvet` | `0x5a2a8a` | VIP sofas (existing) | Lambert, emissive ×0.40 |
| `plum` | `0x3a1a4a` | VIP bar body (existing) | Standard, rough 0.4 |
| `bulb` | `0xffe2a0` | lit warm bulb | Basic + GLOW 2.6 |
| `bulbDim` | `0x5a3a10` | unlit bulb (same as the marquee `dim`) | via instance colour |
| `neonPk` | `0xff3a6a` | neon accent (marquee shadow colour) | Basic + GLOW 1.8 |
| `glass` | `0xbfe8ff` | glass panes | Standard, transparent, opacity 0.16, rough 0.05, env 1.4, `depthWrite:false` |

Roulette and textures: red `#b3121f`, black `#121212`, green `#127a3a`, gold lines `#d8b048`, white text `#f6efe0`.

### 0.3 Geometry helpers

- **`rbox(w,h,d,r,seg)`**: a rounded box. r128 core has no `RoundedBoxGeometry`. Build a `THREE.Shape` rounded rectangle `(w-2r)×(h-2r)` with corner radius `min(r, …)`, then use `ExtrudeGeometry(shape,{depth:d-2r, bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:seg, curveSegments:seg})` and centre it with `.center()`. Use seg = 2 on desktop and 1 on phone. This gives about 150 tris at seg 2.
- **Lathe**: `LatheGeometry(points, segs)`. The profiles below are `(r, y)` pairs from the bottom up. Use 24 segments on desktop and 12 on phone unless the spec says otherwise.
- **Merging**: static parts of repeated props are merged **per material across all copies** (the plan's rule). Per-copy colour differences go into **vertex colours** (`vertexColors:true` and a colour attribute), never into separate materials.
- **Repeats** with their own colour or motion use `InstancedMesh` (`setColorAt` / `setMatrixAt`): reels, bulbs, buttons, bottles, chips, pegs and frets.
- Every canvas becomes a `CanvasTexture`. Use `anisotropy = renderer.capabilities.getMaxAnisotropy()` on desktop for textures that lie flat (felt) and 1 on phones. Halve every canvas size on `TOUCH`.
- Fonts: `Georgia, serif` for titles and `Arial` for numbers (the fonts the casino signs already use). **Do not draw emoji in canvases.** Draw the slot symbols as vector paths (see 1.4).

### 0.4 Animation rules (all props)

- One `cpTick(dt)` loop. It runs only while `curBld` is the casino. Each animated prop only runs on `CAS.fl` (the player's floor).
- Phones: no bulb chasing and no idle motion. Game-result motion (reels, roulette ball, wheel disc) **still runs**, because it carries the result.
- Bulb timing reuses the marquee feel: step every 0.13 s and cycle `goldHi → neonPk → bulb`, with every 4th bulb dim.

---

## 1. Slot machines (16 normal + 4 VIP gold)

### 1.1 Existing footprint (must match)

From `slot(L,a,b,sz,cab,scr,top,k)` in `build.js`:

- Solid collision: `a±0.42` × `b±0.32` × `L..L+1.55`, so **0.84 W × 0.64 D × 1.55 H**.
- Today's visual top box reaches `L+1.92`, but it is not solid.
- Front face at `b + sz·0.32`. `sz` (= `face`) is ±1. The play spot is at `b + sz·1.05`, 0.73 m in front of the face.
- Ground floor (`L=.15`): two islands at `b0 = ±2.6`, with `a ∈ {-2.6,-.8,1,2.8}`. Each island is a pair of slots **back to back** at `b0-.33` (face −1) and `b0+.33` (face +1). Their collision boxes touch at `b0±.01`, so **the cabinet back must be flat and must not go past local z = −0.32.**
- VIP (`L=10.15`): `a ∈ {-4.6,-3.2,-1.8,-.4}`, `b = -7.07`, face +1, against the north wall.
- Today's colours: cabinets `CC=[0x8a1a2a,0x1a3a8a,0x6a1a8a,0x1a6a4a]`, toppers `TC=[0xffd24a,0xff5a8a,0x5ad8ff,0x9aff6a]`. VIP cabinet `0xb8902a`, screen `0xffe7a0`, toppers `[0xffffff,0xff5a8a,0x5ad8ff,0xffd24a]`. **Keep the same index pattern** so slots stay recognisable.

### 1.2 Local frame

Build in a local frame: origin at floor centre, **+z = front** (towards the player) and +x = the player's right, as they stand at the spot facing the machine. Place it with `rotation.y = face>0 ? 0 : π`. Then the lever (+x) is always on the player's right.

### 1.3 Parts (local coordinates)

| # | Part | Size / placement | Primitive | Material |
|---|---|---|---|---|
| 1 | **Shell** (body) | width 0.76 (x ±0.38), side profile below | `ExtrudeGeometry` of a side-profile `Shape` in (z,y), extruded along x, bevel 0.012 | per-slot vertex colour, `slotBody` material (Standard, rough 0.35, metal 0.2) |
| 2 | **Cheeks** (side panels) | 2 plates, 0.04 thick at x = ±0.40, same profile **without** the reel notch | `ExtrudeGeometry`, depth 0.04 | `lacq`; VIP: `gold` |
| 3 | **Cheek edge trim** | strip along the front edge of each cheek, 0.012 × profile front | thin `BoxGeometry` pieces following the profile, or a `TubeGeometry` r 0.008 along the profile's front polyline | `chrome`; VIP: `gold` |
| 4 | **Reel cavity back** | plate 0.72 × 0.28 at z 0.05, y 1.02..1.30 | `PlaneGeometry` | Basic `0x050505` |
| 5 | **Reels** ×3 | drum r 0.12, width 0.17, axis along x, centres x = −0.2, 0, +0.2, y 1.16, z 0.17 | `CylinderGeometry(.12,.12,.17,24,1,true)` rotated so its axis is x; **one `InstancedMesh` for all 60 drums** | Basic + reel strip texture (1.4), colour `0xfff6e8` |
| 6 | **Reel bezel** | frame outer 0.68 × 0.32, hole 0.60 × 0.24, centred y 1.16, z 0.30..0.33 | `ExtrudeGeometry` of a rounded rect (r 0.03) with a rounded-rect `hole`, depth 0.03, bevel 0.006 | `chrome`; VIP: `gold` |
| 7 | **Reel glass** | 0.60 × 0.24 at z 0.305 | `PlaneGeometry` | `glass` (opacity 0.10) plus a white diagonal highlight streak baked into a 64×32 canvas (alpha) |
| 8 | **Payline** | 0.60 × 0.006 red line across the middle of the window, z 0.31 | `PlaneGeometry` | Basic `0xff2a3a`, GLOW 1.8 |
| 9 | **Art glass** (above reels) | 0.64 × 0.14, y 1.31..1.45, z 0.302 | `PlaneGeometry` | Basic + art texture (1.4), GLOW 1.6 |
| 10 | **Meter strip** (below reels) | 0.64 × 0.06, y 0.95..1.01, z 0.302 | `PlaneGeometry` | Basic + meter texture (1.4) |
| 11 | **Button deck** | part of the shell profile (the 0.42 ledge). Lip trim: a chrome bar 0.76 × 0.015 × 0.015 along the front edge at y 0.80 | `BoxGeometry` | `chrome` |
| 12 | **Buttons** ×5 | caps r 0.026 (SPIN: r 0.036), h 0.014, on the deck slope at y ≈ 0.85, z ≈ 0.36, x = −0.26, −0.14, −0.02, 0.10 and SPIN at 0.24; tilted to match the slope (about 28°) | `CylinderGeometry(r,r,.014,12)`, **one `InstancedMesh`** for all 100 | Basic + instance colour (below), GLOW 2.0 |
| 13 | **Lever** | pivot boss r 0.045, length 0.06 along x, at (0.45, 1.00, 0.02); rod r 0.012 from the boss to (0.47, 1.40, 0.02); ball r 0.045 at the rod tip | boss and rod: `CylinderGeometry` (10 seg); ball: `SphereGeometry(.045,12,8)`. Merge boss+rod into one geometry, and use **two `InstancedMesh`**: rod and ball | rod `chrome`; ball Basic `0xe02a2a`, GLOW 1.4 (VIP: `goldHi`) |
| 14 | **Topper** (crown) | arch: base 0.80 × 0.26 rising to an elliptical crown 0.40 high at the centre, 0.48 deep (z −0.28..0.20), sitting on y 1.55 | `ExtrudeGeometry` of the arch `Shape` (rect plus `ellipse` top), depth 0.48, bevel 0.01, curveSegments 10 | per-slot vertex colour `slotBody` (same draw as the shell); VIP `gold` |
| 15 | **Topper marquee** | same arch shape inset 0.03, at z 0.205 (front face) | `ShapeGeometry` | Basic + marquee texture (1.4) + **instance colour**. Two `InstancedMesh` for normal slots (designs A and B, alternating `i%2`) and one for VIP |
| 16 | **Topper rim trim** | tube r 0.012 along the arch outline, front edge | `TubeGeometry` along the arch path, 24 tubular × 6 radial | `chrome`; VIP `gold` |
| 17 | **Candle light** | 2-tier cylinder on top of the crown: lower r 0.035 h 0.08 and upper r 0.028 h 0.08, at y 1.95..2.11 | merged `CylinderGeometry(…,10)`, **one `InstancedMesh`** | Basic + instance colour = the slot's `TC`, GLOW 2.6 |
| 18 | **Window bulbs** (desktop only) | 16 per slot on the bezel: 6 along the top, 6 along the bottom, 2 per side; r 0.014, at z 0.335 | `IcosahedronGeometry(.014,0)` (20 tris), **one `InstancedMesh`** (320) | Basic, instance colour, GLOW 2.6 |
| 19 | **Plinth kick** | gold strip 0.84 × 0.03 × 0.01 at y 0.10, z 0.335 | `BoxGeometry` | `gold` |

**Shell side profile**, as `(z, y)` points with the front at +z, closed back to the start. The notch is the reel cavity.

```
(-0.32,0.00) (0.33,0.00) (0.33,0.10) (0.30,0.12)        plinth and kick
(0.30,0.72) (0.42,0.77) (0.42,0.81) (0.30,0.90)         button deck: ledge out to 0.42 (old visual was 0.46)
(0.30,1.02) (0.05,1.02) (0.05,1.30) (0.30,1.30)         reel notch, closed in front by the bezel
(0.30,1.50) (0.26,1.55) (-0.32,1.55)                    top shoulder; back face flat at z=-0.32
```

The topper sits on the shell's top at y 1.55. The **visual top is 2.11**, which is fine because the ceiling is 4.6 above L.

**Gold VIP variant:** the same geometry. Shell and topper in the `gold` material (merged into their own mesh, so one extra draw call). Cheeks are `lacq` with `gold` edge trim, and the bezel and lever rod are gold. The lever ball is `goldHi`. The marquee uses design C. Candle colours are the VIP `top` list.

### 1.4 Canvas textures (shared by all slots)

**Reel strip** (`reelTex`): 768 × 128 on desktop, 384 × 64 on phone. Six cells of 128 × 128 from left to right, in **`SLS` order: 0 cherry, 1 lemon, 2 bell, 3 star, 4 diamond, 5 seven**. Cell background `#f6efe0`, with a 2 px `#c8bfae` separator line at the left of each cell. Drum UV u runs around the circumference, so **draw each symbol rotated −90°** about its cell centre. Check the first screenshot and flip the sign if symbols come out upside down or mirrored. The symbols are vector paths filling about 70% of the cell, with a 4 px dark outline `#1a0a10`:

- **Cherry**: two circles r 22 at (−18, +18) and (+20, +22), fill `#d0182a` with a white highlight dot r 5. Two stems as quadratic curves to a leaf at the top (stems `#2a7a2a`, 5 px; leaf ellipse `#3aa04a`).
- **Lemon**: an ellipse 44 × 32 with pointed ends (two small triangles), fill `#f2d22a`, highlight `#fff6a0`.
- **Bell**: a bell outline (two bezier sides, flat flared bottom), fill `#e8b020`, clapper circle r 7 at the bottom, highlight stripe `#fff0a0`.
- **Star**: a 5-point star, outer r 44 and inner r 19, fill `#2a6ad0`, inner smaller star `#5ad8ff`.
- **Diamond**: a gem shape (top trapezoid and bottom triangle), fill `#5ad8ff` with facet lines `#ffffff` at 2 px and darker facet `#2a8ad0`.
- **Seven**: bold `7` in `bold 104px Georgia`, fill `#d0182a`, stroke `#d8b048` 6 px, with a drop shadow `#1a0a10` offset (4, 4).

**Marquee** (`marqTex`): 512 × 256 per design, in one 512 × 768 atlas (designs A, B and C stacked). Each `InstancedMesh` gets the matching `uv` range, so remap the `ShapeGeometry` UVs to the design's band. Drawn **light on dark** so the instance colour tints it:

- Background: a vertical gradient from `#3a3a3a` to `#1a1a1a`. A row of 22 white dots r 6 along the arch edge (painted bulbs).
- **A**: `777` in `bold 150px Georgia`, fill `#ffffff`, with a 12 px white shadowBlur glow.
- **B**: `JACKPOT` in `bold 92px Georgia`, the same treatment, with a small star either side.
- **C** (VIP): `VIP` in `bold 120px Georgia` over `500×` in `bold 64px Arial`, white. VIP toppers use instance colour `goldHi`.

**Art glass** (`artTex`): 512 × 112. Normal: a gradient from `#2a0610` to `#000000`, with gold `#d8b048` text `GRAND CASINO` in `bold 44px Georgia` and below it `#f6efe0` `3 OF A KIND WINS` in `bold 22px Arial`. VIP: a separate 512 × 112 with `HIGH LIMIT` and `500× JACKPOT` in the same style. Two textures, two materials.

**Meter** (`meterTex`): 512 × 48, black `#050505`, three LED readouts in `bold 26px "Courier New"` red `#ff3030` with a red glow: `CREDIT 8888`, `BET 10`, `WIN 0`. Static.

### 1.5 Animation

**Spin, synced to `csSlotSpin`.** The game's `res[k]` (symbol index 0..5) is passed to `cpSpin(spot, dur, res)`. Reel k lands on the clunk tone at **t = 620 + k·380 ms** after the spin starts (620, 1000 and 1380 ms).

- t = 0: the lever is pulled. It rotates about the boss's x axis by +70° (top moves toward the player and down) in 0.12 s, then springs back in 0.25 s with an ease-out-back. The SPIN button instance flashes white for 0.2 s.
- 0 to 0.15 s: all reels ramp to **12 rad/s** (about 1.9 rev/s). The front surface moves **downward**, the way real reels do.
- Landing reel k: from `t_k − 0.28 s`, choose the target angle `θ*` that is ≥ current + 1.2 rad and equal (mod 2π) to `θ0 − (res[k]+0.5)·(2π/6)`. `θ0` is the constant that puts cell centre 0 facing the window (+z); fix it once by screenshot. Ease-out-cubic to `θ* + 0.10 rad` at `t_k`, then settle back to `θ*` in 0.10 s, which gives the mechanical bounce. The reel must show `res[k]` centred on the payline from `t_k` onward.
- Result flourish (computed from `res`, the same rule as the game): three of a kind means `m > 1`; two cherries means `m = 1`.
  - Win (`m > 1`): the candle and marquee flash at 6 Hz between `TC` and white for 2.5 s, and the window bulbs all flash gold together.
  - Jackpot (`m ≥ 60`, that is triple sevens): the candle and marquee cycle `goldHi → neonPk → 0x5ad8ff → 0x9aff6a` at 8 Hz for 4 s, and the window bulbs chase fast (every 0.04 s).
  - Two cherries: a single soft pulse.
- Desktop only: if the player leaves the menu mid-spin, the reels still finish. Reels keep the last result until the next spin.

**Idle.**

- Candle: blinks at 1 Hz with a per-slot random phase (on = `TC`, off = `TC × 0.35`).
- Marquee: breathes between 0.75 and 1.0 of its colour on a 2 s sine wave, with a per-slot phase.
- Window bulbs: chase one step every 0.13 s with the shared palette (desktop only).
- **Attract spin** (desktop only, optional): every 25 to 45 s, one random slot on the player's floor that the player is not using spins its reels for 1.2 s and lands on random symbols. This makes the floor feel busy.

### 1.6 Phone (TOUCH)

- The shell and topper extrude with bevel off and curveSegments 4.
- No cheek trim tubes, no topper rim tube, no window bulbs, no glass plane and no meter (paint it into the art texture).
- Drums use 12 radial segments, and buttons are one `InstancedMesh` with 8 segments.
- Lever: the rod and ball only, with a 6-segment sphere.
- Candle: steady, no blink. The marquee is static.
- Spin, landing and the win flash (2 Hz, not 6) still play.

**Triangle target:** desktop ≈ 1,300 per slot (about 26k for all 20), phone ≈ 300 per slot (about 6k).
**Draw calls for all 20:** about 18 on desktop (shell, VIP shell, cheeks, chrome, gold, cavity, reels, glass, art ×2, meter, buttons, lever ×2, marquee ×3, candle, bulbs; bezels merge into chrome and gold), about 10 on phone.

### 1.7 Sketch

```
   FRONT                      SIDE (+z = front, to the right)
     .-""""-.   o  candle         .--.
   .'  777   '.                 .'    | topper (arch)
  |____________|     1.55 ---- |______|____
  |#| GRAND  |#|               |      |   \  art glass
  |#|[7][*][o]#|-o  lever      |  [==]|    | reel notch + bezel
  |#| 8888 0 |#| |             |      |    |
  |#|_o_o_o_O|#|               |      |__  |  0.42 button deck
  |#|        |#|               |        |  |
  |#|________|#|               |________|__|
  '=-gold kick-='   0.84 W        back -0.32 .. +0.33 front
```

---

## 2. Roulette (wheel + table)

### 2.1 Existing footprint (1st floor, `L=5.15`)

- Table solid: `a 0.6..3.9`, `b −2.8..−1.2`, height `L..L+0.8`, so **3.3 × 1.6 × 0.8**, centred at (2.25, −2.0). Top colour `0x0e5a2a`.
- Old layout print: `a 0.8..2.6`, `b −2.55..−1.45`.
- Wheel today: a base cylinder r 0.62/0.66 at (3.2, L+0.86, −2.0), and a textured disc r 0.55 at L+0.925. That disc is `CAS.rw`, spun by `casinoTick` via `rotation.z`, with speed `CAS.rv` (14 rad/s on a spin, decaying at 0.45/s toward 0.35).
- Player spot (2.2, −0.45), looking −z. Dealer NPC at (2.2, −3.5). So the **player side is +z**, and the wheel sits at the player's right (+x) end.

Local frame: origin at (2.25, L, −2.0), x along the table, +z toward the player.

### 2.2 Table parts

| Part | Size / placement (local) | Primitive | Material |
|---|---|---|---|
| Base cabinet | 2.9 × 0.58 × 1.2, y 0.04..0.62 | `rbox(…, r .04)` | `lacq` |
| Plinth kick | 2.94 × 0.04 × 1.24 at y 0.02 | `BoxGeometry` | `gold` |
| Apron / top slab | 3.3 × 0.18 × 1.6, y 0.62..0.80, corner radius 0.12 | `ExtrudeGeometry` of a rounded rect (in xz), depth 0.18, bevel 0.02 | `wood` |
| Felt | 3.14 × 1.44 plane at y 0.802 | `PlaneGeometry` rotated −π/2 about x | `felt` + felt texture (2.4) |
| Padded rail | rounded-rect loop 3.22 × 1.52 (corner r 0.14) at y 0.83, tube r 0.045 | `TubeGeometry` along a closed `CurvePath` (4 lines + 4 quarter arcs), 64 × 8 | `leather` |
| Rail brass bead | the same path at y 0.80, outside the rail, tube r 0.008 | `TubeGeometry` 64 × 4 | `gold` |
| Dealer chip float | tray recessed on the dealer side: 0.7 × 0.03 × 0.14 at x −0.4, z −0.58 | `BoxGeometry` + chip stacks (2.5) | `lacq` |
| Chip stacks (decor) | 8 stacks scattered on number cells + 10 in the float | see 2.5 | |
| Win marker ("dolly") | a gold cylinder r 0.018, h 0.05 with a white top | `CylinderGeometry(…,12)` | `gold` |

### 2.3 Wheel parts

The wheel centre is at local (+0.95, 0), world (3.2, −2.0), and it sits on the felt at y 0.80. The outer radius must stay ≤ 0.66 so it stays inside the table edge at a = 3.9.

**Bowl** (static), `LatheGeometry`, 40 segments (phone 20). Profile `(r, y)` with y relative to the felt:

```
(0.660,0.000) (0.660,0.095)   outer wall          wood
(0.645,0.115) (0.620,0.120)   rim top             wood (gold torus on top)
(0.600,0.110) (0.570,0.098)   ball track (lip)    lacq
(0.520,0.075) (0.470,0.055)   sloped track        lacq
(0.455,0.050)                 edge under the head
```

Use two Lathe meshes (wood: the first 4 points; lacquer: the rest) or one with vertex colours.

- **Rim torus**: r 0.64, tube 0.012, at y 0.118. `gold`.
- **Deflectors** (desktop): 8 small gold diamonds (`OctahedronGeometry(.016)`, scaled y 0.6) on the track at r 0.52, y 0.08, every 45°. Merged.

**Wheel head** (rotating group, `CAS.rw` or its replacement):

- **Number disc**: `CircleGeometry(.45, 74)` at y 0.050, with the head texture (below).
- **Pocket frets** (desktop): 37 chrome dividers, each 0.004 × 0.014 × 0.07, running radially from r 0.33 to 0.40 at the borders between pockets. One `InstancedMesh`, or merge them into the head (they rotate with it anyway, so merging is better: one geometry).
- **Cone**: lathe `(0.33,0.050) (0.30,0.058) (0.14,0.090) (0.07,0.100) (0.00,0.102)`, 32 segments. `wood` `0x6a4020`, with 4 gold spokes painted into a small 256² texture, or as 4 thin gold boxes on the cone.
- **Turret**: a gold lathe `(0.050,0.10) (0.045,0.11) (0.018,0.13) (0.018,0.17) (0.030,0.185) (0.000,0.20)`, plus 4 cross arms (cylinder r 0.007, length 0.11, along ±x and ±z at y 0.175, each with a ball r 0.014 at the tip). `gold`.
- **Ball**: `SphereGeometry(.016,12,8)`, Basic `0xfafafa`. It is a child of the head group while settled (see 2.6).

**Head texture** (`roulTex`), 1024² (phone 512²), drawn in polar form with centre (512, 512) and R = 512 for the head radius of 0.45:

- Angle convention: pocket index `k` is the index into `ROUL_ORD`. **Pocket k's centre sits at head-local angle φk = k·2π/37**, measured about +y from local +x toward local −z. A `CircleGeometry` laid flat by `rotateX(−π/2)` maps head-local (cos φ, −sin φ) to canvas (512+R·cos φ, 512−R·sin φ). So in canvas arc terms (y down), sector k spans `[−φk − π/37, −φk + π/37]`.
- Band 1, number ring r 0.889R..R: colour by number (`0` green `#127a3a`, `REDS` red `#b3121f`, else black `#121212`). The number goes at radius 0.945R in `bold 34px Arial`, white `#f6efe0`, rotated so its baseline is tangent and its top points outward: `ctx.translate(...); ctx.rotate(-φk + π/2)`.
- Band 2, pockets r 0.733R..0.889R: the same colours darkened to 65% (`#740c14`, `#060606`, `#0b5226`).
- Gold `#d8b048` lines 2 px: the sector borders across both bands, plus circles at 0.733R, 0.889R and R.
- Inside 0.733R: wood `#6a4020` (it is hidden under the cone anyway).

### 2.4 Felt texture (`feltTex`)

2048 × 940 (phone 1024 × 470) covers the 3.14 × 1.44 felt. The canvas left edge is local x −1.57, the right edge +1.57, the top edge local z −0.72 (dealer side) and the bottom edge +0.72 (player side). Fill `#0e5a2a` with faint noise (2% random dots `#15703a`/`#0a4a22`, which reads as cloth). Everything is drawn in gold `#d8b048`, 3 px lines, with white `#f6efe0` text unless stated.

Layout, in local metres. Convert with `px = (x+1.57)/3.14·W` and `py = (z+0.72)/1.44·H`:

- **Zero cell**: x 0.03..0.15, z −0.36..0.18. A pentagon pointing toward +x, filled green `#127a3a`, text `0`.
- **Numbers**: 12 columns of 0.12 wide. Column c (numbers 3c+1..3c+3) spans x `0.03−(c+1)·0.12 .. 0.03−c·0.12`. Rows are 0.18 deep: z −0.36..−0.18 holds `3c+3`, −0.18..0 holds `3c+2`, and 0..0.18 holds `3c+1`. This matches the game's menu grid. Each cell gets a rounded-rect inset of 6 px filled red `#b3121f` or black `#121212`, with the number in `bold 48px Georgia`, upright for the player (canvas-normal).
- **Dozens**: z 0.18..0.32. Three cells 0.48 wide, from the zero end leftward: `1st 12`, `2nd 12`, `3rd 12`, in `bold 36px Georgia`.
- **Outside bets**: z 0.32..0.46. Six cells 0.24 wide, from the zero end leftward: `1-18`, `EVEN`, a red diamond, a black diamond, `ODD`, `19-36`.
- **Wheel ring**: a gold circle of r 0.69 around the wheel centre (+0.95, 0), as a 4 px ring.
- **Title**: `GRAND CASINO` in a gold `italic 40px Georgia` arc along the player-side edge at x −0.7, z 0.6.

### 2.5 Chip stacks (shared with blackjack and the cashier)

- One `InstancedMesh` of `CylinderGeometry(.02,.02,1,16)` (phone 8), translated so its base is at y 0. Each stack is one instance, `scale.y = 0.0035·n` with n from 2 to 12 chips.
- Material: Lambert with the **edge texture** (`chipTex`, 64 × 16): base `#ffffff`, with 6 evenly spaced 5 px light-grey `#9a9a9a` notches, repeated `(1, n)` vertically. Instance colour gives the chip colour: red `0xc01a2a`, green `0x1a8a3a`, black `0x1a1a1a`, blue `0x2a4ad0` or purple `0x7a2aa0` (500s).
- The top cap uses the same map, which is acceptable.
- Phone: no decor stacks on the roulette and blackjack tables. The cashier keeps 6.

### 2.6 Animation (synced to `csRSpin`)

- `csRSpin` picks n and runs 30 ticks. Their delays add up to about **2.98 s** (`Σ 30 + (i/30)³·260`). The coder computes `dur` with the same loop and calls `cpRoulSpin(dur, pos)` with `pos = ROUL_ORD.indexOf(n)`.
- Head: keep the existing speed model (`CAS.rv = 14` at spin start, decaying to 0.35). Now it rotates about **+y** (a group). Either change `casinoTick` to `rotation.y`, or keep a pivot rotated −π/2 about x so `rotation.z` still works.
- **The ball lives in the head's local frame for the whole spin, so it lands exactly.** With k = t/dur:
  - Angle: `φ(t) = φ_pos + S·(1−k)³`, where `|S| = 6·2π` and the sign of S is **opposite to the head's spin**. At the start the ball runs fast against the wheel; at k=1 it is exactly in pocket `pos`.
  - Radius and height:
    - k < 0.72: `r = 0.555`, `y = 0.090` (on the track).
    - 0.72 ≤ k < 0.86: r eases to 0.37 and y to 0.058, plus bounces `y += 0.02·|sin(4π·u)|·(1−u)` with `u = (k−0.72)/0.14`.
    - k ≥ 0.86: `r = 0.37`, `y = 0.058`, so it rides in the pocket.
  - Optional click: one `tone` per bounce peak.
- After landing, move the **dolly** to the winning number's cell centre (the zero cell for 0), in step with the menu showing `CS.rnum`. The ball stays in its pocket while the head idles, until the next spin.
- **Idle:** the head turns at 0.35 rad/s (as now), on every platform.

### 2.7 Phone

- The bowl uses 20 segments.
- No frets (the gold border lines in the texture stand in), no deflectors, no brass bead, no decor chips.
- Turret: the lathe only, no arms.
- Rail tube 32 × 6.
- Textures at half size.

**Triangle target:** desktop ≈ 5,000 and about 10 draw calls; phone ≈ 1,200 and about 6.

### 2.8 Sketch

```
 TOP (dealer at top, -z)                       SIDE (from +x)
 .-------------------------------------.         _|_ turret
 ( [float]                    .-----.   )       /___\ cone + head
 (  3 6 9 ... 36 |\          / head  \  )    __/_____\__ bowl
 (  2 5 8 ... 35 |0>        (   (o)   ) )   (===rail====)0.83
 (  1 4 7 ... 34 |/          \       /  )   |___apron___| 0.80
 (  1st12 2nd12 3rd12         '-----'   )     |  base  |
 (  1-18 EVEN <> <> ODD 19-36           )     |________|
 '-------------------------------------'     '=gold kick='
         player spot (+z) v                    3.3 x 1.6 x 0.8
```

---

## 3. Blackjack tables (×2)

### 3.1 Existing footprint (1st floor, `L=5.15`)

- Two tables at `(a,b) ∈ {(2.2, 2.6), (−3.4, 1.4)}`. Solid `a±1.3` × `b±0.6` × `L..L+0.8`, so **2.6 × 1.2 × 0.8**. Top `0x0e5a2a`.
- Old decor: a chip rack `b−0.55..−0.35` (dealer side) and 5 card spots at `x = a−1+k·0.5`, `b+0.2..+0.42`.
- Dealer NPC at `b−1.2` (−z), player spot at `b+1.25` (+z).

Local frame: origin at (a, L, b), +z toward the player.

### 3.2 Shape

A **half-moon**. The flat dealer edge is at z = −0.60, x ±1.30. The curved player edge is a half-ellipse with centre (0, −0.60), rx 1.30 and rz 1.20, so it reaches z = +0.60. The collision box is unchanged. Its two player-side corners are empty space; that is accepted, because they sit within 0.35 m of the table and the play spot is central.

### 3.3 Parts

| Part | Size / placement | Primitive | Material |
|---|---|---|---|
| Top slab | the half-moon `Shape` (`moveTo(-1.3,-.6)`, `lineTo(1.3,-.6)`, `absellipse(0,-.6,1.3,1.2,0,π)`), in xz, extruded 0.12 (y 0.66..0.78), bevel 0.015 | `ExtrudeGeometry`, curveSegments 24 | `wood` |
| Felt | the same shape inset 0.06, at y 0.782 | `ShapeGeometry` rotated flat | `felt` + BJ felt texture |
| Padded rail | along the curved edge only: an `EllipseCurve` rx 1.25, rz 1.15 (centre z −0.60), from 0 to π, at y 0.80; tube r 0.05; plus a cap sphere r 0.05 at each end | `TubeGeometry(curve,40,.05,8)` | `leather` |
| Brass bead | the same curve rx 1.31, rz 1.21 at y 0.76, tube r 0.008 | `TubeGeometry 40×4` | `gold` |
| Dealer edge strip | 2.6 × 0.04 × 0.04 along z −0.60, y 0.80 | `BoxGeometry` | `gold` |
| Pedestal | two tapered `CylinderGeometry` (r 0.25 → 0.15 → 0.30, h 0.66, 16 seg) at x ±0.6, z −0.15, with a foot ring torus r 0.30 tube 0.02 | Cylinder + Torus | `lacq`, ring `gold` |
| Chip rack | a 0.70 × 0.05 × 0.18 tray at x 0, z −0.47, y 0.78..0.83, with 6 channels: chips lying in rows. Use 6 instances of the chip cylinder, scaled long (r 0.02, length 0.16) and rotated so their axis is along z | `rbox` + chip `InstancedMesh` | `lacq` + chip colours: black, purple, green, red, blue, white `0xe8e8e8` |
| Card shoe | at x +0.85, z −0.38: a side profile trapezoid (bottom 0.22, top 0.16, height 0.10, front slope), extruded 0.11 wide, with a red card-back plane peeking at the sloped front | `ExtrudeGeometry` + `PlaneGeometry` | `lacq`; front lip `gold`; card back (3.5) |
| Discard holder | a 0.10 × 0.06 × 0.08 clear box at x −0.85, z −0.40 | `BoxGeometry` | `glass` |
| Cards (decor) | dealer: 2 cards at (−0.05, −0.25) and (0.05, −0.25), one face down. Each seat: 2 cards fanned, offset 0.02/0.03 and rotated ±8°, at the 5 seat positions | `PlaneGeometry(.063,.088)` flat at y 0.785; **one `InstancedMesh` per texture** (face-down and face-up atlas) | Basic + card textures, emissive floor not needed (Basic) |
| Chip stacks (decor) | 1 small stack in front of 3 random seats | shared chip `InstancedMesh` | |

**Seat positions** (betting circles and card spots): 5 on an arc of radius 0.82 around (0, −0.60), at angles 150°, 120°, 90°, 60° and 30° (`x = 0.82·cos θ`, `z = −0.60 + 0.82·sin θ`). Seat 3 is (0, +0.22), straight in front of the play spot.

### 3.4 Textures

**BJ felt** (1024 × 512, phone 512 × 256). This covers the shape's bounding box x −1.3..1.3, z −0.6..0.6 (`ShapeGeometry` UVs are the shape's own x/y, so set `uv = ((x+1.3)/2.6, (y+0.6)/1.2)` or use `texture.repeat/offset` equivalents). Fill `#0e5a2a` with cloth noise as in 2.4.

- 5 betting circles, r 0.075 at the seat positions, 3 px `#d8b048`, each with a faint inner ring of 1 px.
- Two arcs of text along circles centred on (0, −0.60): r 0.42 `BLACKJACK PAYS 3 TO 2` in `bold 30px Georgia` gold, and r 0.34 `Dealer must stand on 17` in `italic 22px Georgia` `#f6efe0`. Draw each letter rotated along the arc, reading upright from the player side.
- An insurance-style gold band: an arc at r 0.55, 2 px.

**Card back** (`cardBack`, 128 × 176): deep red `#8a0f1e`, a white 8 px border with rounded corners, a gold `#d8b048` diamond lattice (lines every 16 px at ±45°, 1.5 px), and a centre oval `#4a0812` holding `GC` in `bold 34px Georgia` gold.

**Card faces** (`cardFace`, an atlas of 4 cells, 512 × 176): A♠, K♥, 10♦ and 7♣. White `#fbf8f0` with a rounded border `#c8bfae`. The rank goes top-left in `bold 30px Georgia` and the suit glyph is drawn as a vector path (no emoji): spade and club `#121212`, heart and diamond `#c01a2a`. A large suit sits in the centre. Assign seats at random from the 4 cells. These cards are decor only; they do not show the game's real hand.

### 3.5 Animation

- None required. The game is menu-driven, and the cards are decor.
- Desktop nicety (optional): when the player starts a hand at this table (`csDeal`), the decor card stack at seat 3 hides, and 2 cards slide from the shoe to seat 3 in 0.25 s each. On `done` they return to the decor layout after 2 s. Skip this if it is costly.
- No idle motion.

### 3.6 Phone

- No bead, no discard holder, no decor chip stacks.
- Pedestal cylinders use 8 segments.
- Rail tube 24 × 6.
- The felt texture is at half size and keeps only the circles and the first arc text.
- Cards: only 2 at the dealer and 2 at seat 3.

**Triangle target:** desktop ≈ 2,500 per table (5k for both), phone ≈ 600 per table. Share all geometry between the two tables (instances, or one merged mesh per material holding both).

### 3.7 Sketch

```
 TOP                                  SIDE (from +x)
  dealer (-z)                            rail
  ===[rack]====[shoe]====  flat edge      __o___
  \  [] []  ~ ~ ~ ~ ~   /               /  felt \___ 0.80
   \ BLACKJACK PAYS 3:2/               |__ wood ___| 0.66
    \ o  o   o   o  o /  <- 5 circles     |    |
     \_______________/   padded rail      |____|  pedestal
          player (+z)                     '-==-'  gold ring
           2.6 x 1.2 x 0.8
```

---

## 4. Bars (Casino Bar and VIP bar, with stools)

### 4.1 Existing footprints

**Casino Bar** (ground, `L=.15`):

- Counter solid `a 5..5.6`, `b −3..3.6`, height `L..L+1.1`, so **0.6 × 6.6 × 1.1**. Body `0x4a2a1a`, top `0x2a1a10`.
- Back-bar panel `a 7.1..7.38`, `b −2.8..3.4`, `y L+1.2..L+2.7`, against the east wall (not solid).
- Bottles: 14 × 2 rows at `a 7.15..7.28`, `y L+1.25` and `L+1.95`, each 0.42 tall, at `b = −2.6 + k·0.42`.
- Stools (solid) **0.4 × 0.4 × 0.7** at `a 4.35..4.75`, `b ∈ {−2.2, −0.8, 0.6, 2.0}`, colour `0xa0142a`.
- Bartender NPC at (6.4, 0.3), facing −x. The customer stands at a < 4.35, facing +x.

**VIP bar** (`L=10.15`):

- Counter solid `a −6..−5.4`, `b −3..3`, height 1.1, so **0.6 × 6.0 × 1.1**. Body `0x3a1a4a`, top `0x1a0a24`.
- Back panel `a −7.38..−7.1`, `b −2.8..2.8`, `y L+1.2..L+2.7`.
- 13 bottles, one row at `y L+1.25`, colours white, gold and red.
- Stools at `a −5.1..−4.7`, `b ∈ {−2, −0.6, 0.8, 2.2}`, colour `0x6a2a9a`.
- Bartender NPC at (−6.8, 0), facing +x. The customer side is +x.

`cpBar(L,x0,x1,z,yaw,vip)` builds in a local frame where **+z = the customer side**, the counter runs along local x, the counter's back face is at local z −0.30 and its front at +0.30. The Casino Bar uses yaw = −π/2 (front faces −x); the VIP bar uses +π/2.

### 4.2 Counter parts (local; length `Lc` = 6.6 or 6.0)

| Part | Size / placement | Primitive | Material (Casino / VIP) |
|---|---|---|---|
| Body | `Lc` × 0.96 × 0.56, y 0.06..1.02, z −0.30..0.26 | `BoxGeometry` | `wood` / `plum` |
| Front panels | raised panels every 0.6 m on the customer face: 0.5 × 0.62 × 0.015 at y 0.22..0.84, z 0.27 | `rbox(r .01)` merged | Casino: tufted red leather (`red` with `tuftTex`); VIP: `velvet` with `tuftTex` |
| Pilasters | between the panels: 0.04 × 0.80 × 0.02 at z 0.275 | `BoxGeometry` merged | `gold` |
| Kick | `Lc` × 0.06 × 0.58, y 0..0.06, recessed z −0.30..0.22 | `BoxGeometry` | `lacq` |
| Top | `Lc+0.04` × 0.06 × 0.66; the cross-section is a rounded rect with a bullnose front of r 0.03; y 1.04..1.10; z −0.32..**0.34** (overhang 0.04 past the collision; fine at that height) | `ExtrudeGeometry` of the cross-section `Shape` (in zy) along x, depth `Lc` | `lacq`; on desktop this is glossy, with env reflection |
| Top edge trim | gold strip 0.01 × 0.02 along the front bullnose, y 1.02 | `BoxGeometry` | `gold` |
| Foot rail | brass bar r 0.022 along x at y 0.18, z 0.38, ends 0.15 in from the counter ends; brackets every 1.2 m: cylinder r 0.012 from the panel face to the rail | `CylinderGeometry(…,10)` merged | `gold` |
| Beer taps (Casino only) | a tower at local x 0.6: chrome T-bar (column r 0.04, h 0.28; crossbar r 0.025, length 0.36) with 3 handles (lathe, h 0.10, r 0.012 → 0.018) in red `0xc01a2a`, gold and black, plus a drip tray 0.40 × 0.02 × 0.10 | Cylinder + Lathe | `chrome`; handles Basic in their colours |
| Champagne (VIP only) | an ice bucket at local x −0.8: lathe `(0,0) (0.085,0) (0.095,0.18) (0.10,0.19) (0,0.19)` holding a bottle (bottle lathe, 4.4, scaled 1.1, colour `0x1a3a1a`, gold foil cap); 2 flutes (lathe `(0.03,0) (0.005,0.01) (0.004,0.08) (0.025,0.11) (0.03,0.20)`, 12 seg) | Lathe | bucket `chrome`; flutes `glass` |
| Glasses (decor) | 3 lowball glasses: cylinder r 0.035 h 0.08, 12 seg, open top | `CylinderGeometry` | `glass` |

`tuftTex` (256 × 256, repeat per panel): the base colour as a gradient, with diamond tufting (lines every 64 px at ±45°, 2 px, 30% darker) and button dots r 4 px at the crossings (50% darker plus a 2 px highlight). It is shared by both bars and the sofas; tint it with the material colour (draw the texture in greys).

### 4.3 Back bar (against the wall, local z −0.85..−1.1 in the counter frame)

Keep the old panel extents: Casino `b −2.8..3.4`, `y L+1.2..L+2.7`; VIP `b −2.8..2.8`.

| Part | Size / placement | Primitive | Material |
|---|---|---|---|
| Back panel / mirror | the panel extents, as a plane 0.01 off the wall | `PlaneGeometry` | Basic + `mirrorTex`: a vertical gradient from `#2a1a10` (Casino) or `#1a0a24` (VIP) to a warm glow `#6a4020` behind each shelf (a horizontal soft band, 40 px blur), with faint bevelled mirror tiles drawn as 1 px lines `#8a6a40` every 0.6 m |
| Shelves | 3 glass shelves at panel-local y 0.03, 0.72 and 1.40 (the last one only on desktop), depth 0.24, the panel's full length | `BoxGeometry` thin 0.015 | `glass` (opacity 0.3) |
| Shelf LED strips | under the front edge of each shelf: 0.012 × 0.012 along the length | `BoxGeometry` | Basic `0xffb050`, GLOW 2.2 |
| Uprights | gold posts 0.03 × 1.5 × 0.03 at the panel ends and every 2 m | `BoxGeometry` | `gold` |
| **Bottles** | Casino: 2 shelves × 14 (+ a 3rd row of 10 on desktop); VIP: 13 on the lower shelf + 10 on the second shelf on desktop. Spacing as now (0.42 along the panel, with a random jitter ±0.06). Heights scaled 0.85..1.15 | `LatheGeometry` bottle profile, 10 segments (phone 6), **one `InstancedMesh`** with instance colours | Basic `vertexColors`, see below |
| Bottle caps | cylinder r 0.014 h 0.03 at the neck top | **one `InstancedMesh`** | Basic, gold or chrome alternating via instance colour |
| Neon sign | above the back bar, centred, y L+3.1, 1.6 × 0.45 plane 0.02 off the wall. Casino: `Cocktails` in pink script; VIP: `Champagne` in gold script | `PlaneGeometry` | Basic + sign canvas, GLOW 2.2 |

**Bottle lathe profile** `(r,y)`, nominal height 0.36 (scaled per instance):

```
(0,0) (0.040,0) (0.043,0.01) (0.043,0.20) (0.040,0.23) (0.020,0.27) (0.014,0.29) (0.014,0.34) (0.017,0.345) (0.017,0.36) (0,0.36)
```

Vertex colours on the lathe: 0.55 at the base rising to 1.0 at the shoulder (y 0.23), then 0.8 on the neck. This gives a backlit glass look. Add a "label" band at y 0.07..0.17 at 1.25 by clamping the colour attribute (so the label reads brighter). Instance colours: Casino `[0x3a8a4a, 0xc8a040, 0x8a2a2a, 0xe8e8f0, 0x5a3a1a, 0x2a5ad0]`; VIP `[0xe8e8f0, 0xc8a040, 0x8a2a2a, 0x1a3a1a]` (champagne green-black). These are bright enough to "glow" against the dark mirror.

**Neon sign canvas** (512 × 144): transparent background (use `transparent:true` and `alphaTest 0.05`). The text is in `italic bold 84px Georgia`, drawn 3 times: blur 24 at alpha 0.6, blur 8, then a sharp 4 px stroke in white-ish `#ffe6f0`. Colour `#ff3a6a` for `Cocktails`; for the VIP `Champagne`, `#ffd24a` with core `#fff6d0`.

### 4.4 Stools (×4 per bar)

Footprint: the old solid 0.4 × 0.4 × 0.7 at the same centres (collision unchanged). Visual parts (stool-local, origin on the floor):

| Part | Size | Primitive | Material |
|---|---|---|---|
| Base | lathe `(0,0) (0.19,0) (0.19,0.015) (0.16,0.03) (0.05,0.045) (0,0.045)` | Lathe 24 (phone 10) | `chrome`; VIP `gold` |
| Column | r 0.028, y 0.045..0.62 | Cylinder 10 | `chrome`; VIP `gold` |
| Foot ring | torus r 0.15, tube 0.012 at y 0.26 | `TorusGeometry(.15,.012,6,24)` | `chrome`; VIP `gold` |
| Seat | lathe `(0,0.60) (0.17,0.60) (0.195,0.62) (0.20,0.66) (0.185,0.695) (0.12,0.705) (0,0.705)` | Lathe 24 (phone 12) | Casino `red` `0xa0142a` (rough 0.5); VIP `velvet` `0x6a2a9a` |
| Seat piping | torus r 0.198, tube 0.008 at y 0.64 | Torus 6×24 | `gold` |

All 8 stools merge per material (or use `InstancedMesh` per part).

### 4.5 Animation

- None tied to a game.
- Idle (desktop): each neon sign flickers once every 6 to 10 s (random). The colour goes off for 60 ms, on for 40 ms, then off for 80 ms. The shelf LED strips breathe from 0.85 to 1.0 on a 4 s sine wave.
- Phone: static.

### 4.6 Phone

- No front panels (paint the tufting on the body texture instead, or leave it plain `red`), no pilasters, no glasses, no flutes, and no third shelf.
- **Half the bottles** (every other one, as the plan requires), with the lathe at 6 segments.
- Stools: base, column and seat only (no foot ring, no piping).
- The neon sign is a single-pass draw.

**Triangle target:** Casino Bar desktop ≈ 8,500 (bottles ≈ 38 × 200 ≈ 7.6k is the bulk, so cap bottles at 200 tris), phone ≈ 2,000. VIP bar about the same. **Draw calls per bar:** about 12 on desktop, about 7 on phone.

### 4.7 Sketch

```
 FRONT (customer side)                          SIDE
        ~ Cocktails ~  (neon)                 |wall
  |gold|=b=b=b=b=b=b=b=b=b=b=|gold|  shelf+LED |=b|
  |    |=b=b=b=b=b=b=b=b=b=b=|    |  mirror    |=b|
  ________________T T___________________       |  |   top 1.10
 |=====================================|  ____ |__|__ bullnose
 |[##]|[##]|[##]|[##]|[##]|[##]|[##]|[##]|  [##]|   |  tufted panels
 |=o==================================o|  =o  |   |  foot rail .18
   _o_      _o_       _o_      _o_            ___
    |        |         |        |      stool  (_|_) seat .70
   _|_      _|_       _|_      _|_            _|_
```

---

## 5. VIP Wheel of Fortune and sofas

### 5.1 Wheel: existing footprint (`L=10.15`)

- Backing board `a 7.28..7.38`, `b −1.5..2.7`, `y L+0.3..L+4.3` (**0.1 × 4.2 × 4.0**, `0x2a1a10`, not solid) on the east wall.
- Pointer box `a 7.08..7.28`, `b 0.45..0.75`, `y L+4.02..L+4.32`.
- Disc `CAS.ww`: `CircleGeometry(1.8,64)` at (7.2, L+2.3, 0.6), facing −x (`rotation.y = −π/2`), spun by `rotation.z` from `CAS.w3` (5.2 s, ease-out cubic, ending on segment i at `i·2π/16` plus a ±0.3-segment jitter).
- Rim torus r 1.84, tube 0.07.
- 16 segments: `WSEG = [0,1,0,2,0,.5,0,0,0,.5,0,.5,0,1,0,10]`, colours `WCOL`.
- A tick sound plays every 2π/16.
- Spot (5.1, 0.6): the player faces +x.

Wheel-local frame: origin at the disc centre, +z = toward the player (world −x), y up.

**Keep the segment orientation, the disc rotation axis and `CAS.w3` exactly**, so the result stays right. Only the look changes.

### 5.2 Wheel parts

| Part | Size / placement | Primitive | Material |
|---|---|---|---|
| Board | 4.2 × 4.0 × 0.1 as now, with an inset bevel frame | `rbox(4.2,4.0,.1,.04)` | `lacq` |
| Board frame | a gold border 0.06 wide, 0.1 in from the board edge | 4 thin boxes, merged | `gold` |
| Starburst | behind the disc on the board face: a plane 4.0 × 3.9 with `burstTex` | `PlaneGeometry` | Basic, GLOW 1.4 |
| Disc | r 1.80, thickness 0.06 | `CylinderGeometry(1.8,1.8,.06,64)` rotated so its axis is z; the face material is the wheel texture and the side is `gold` (material array) | Basic + `wheelTex` |
| Rim | torus r 1.84, tube 0.07 (as now), rotating with the disc | `TorusGeometry(1.84,.07,10,96)` | `gold` |
| Pegs | 16 chrome pins at r 1.70 on the segment borders, cylinder r 0.022, length 0.10 sticking out toward +z, each with a ball head r 0.03; child of the disc | merged into one geometry under the disc | `chrome` |
| Hub | a lathe cone at the centre: `(0.34,0) (0.30,0.05) (0.16,0.12) (0.05,0.16) (0,0.165)` along +z, plus a 5-point star plate (`ShapeGeometry`, outer 0.16) on top | Lathe 32, Shape | hub `gold`; star Basic `goldHi` |
| **Rim bulbs** | 32 bulbs on a **static** ring r 1.96 (on the board, not rotating), z 0.06, r 0.045 each; plus a small gold socket ring per bulb (merged torus r 0.05 tube 0.01) | `SphereGeometry(.045,10,8)` **`InstancedMesh`**; sockets merged | Basic, instance colour, GLOW 2.6 |
| Pointer | a flapper hanging from the board's top centre: a pivot boss (cylinder r 0.05) at (0, 2.05, 0.10), then a red triangular blade (`Shape`: (−0.09,0) (0.09,0) (0,−0.30), extruded 0.03, bevel 0.01) pointing down into the peg circle so its tip sits at r 1.76; gold edge | `ExtrudeGeometry` | blade `red` + emissive `0x5a0a14`; boss `gold` |

The old pointer `cb` box and the old disc are replaced. The pointer position matches the old one (b 0.6, top of the wheel). **Fit check:** the bulb ring reaches y +2.005 (L+4.305), flush with the board top (L+4.3) and below the ceiling (L+4.6). The pointer boss at +2.05 overhangs the board top by 0.1, which is fine. There is no room for a title plaque on the board; do not add one (the floor's lift menu already names the lounge).

**`wheelTex`** (1024², phone 512²): keep today's drawing logic (`a0 = k/n·2π − π/2 − π/n`; colours `WCOL`; text `×m` or `0`), with these upgrades:

- Each segment gets a radial gradient: its colour at 0.3R, lightened 25% at 0.85R, and darkened 20% at R.
- Gold divider lines 6 px (`#d8b048`) with a 2 px `#fff0b0` highlight down the middle.
- Labels in `bold 64px Arial`, white with a 6 px `#1a0a10` stroke, at radius 0.74R, reading from the rim inward (rotate the label +90° so the letters run along the radius, the way game-show wheels do). ×10 uses `#ffd24a` text, with the label `×10` plus a small star.
- An outer ring band (0.96R..R) in `#1a0a10` with 16 gold dots (where the pegs are).

**`burstTex`** (512², phone 256²): 24 alternating rays from the centre, `#4a0812` and `#2a0610`, fading to `#0d0a0c` at the edges (radial alpha), so the wheel reads as the room's focal point.

### 5.3 Wheel animation

- **Spin** (unchanged maths): the disc (with rim, pegs and hub as children) follows `CAS.w3`.
- **Pointer flap:** on every peg pass (the existing `ti` change in `casinoTick`, where the tick tone already plays), kick the pointer: `angle = 22°·e^(−14·t)·cos(30·t)` about the boss's z axis, deflecting in the direction of spin. It is visibly busy early and gentle at the end. At rest it is 0°.
- **Bulbs during a spin:** a fast chase, one step every 0.06 s, with 2 of every 3 bulbs lit in the shared palette.
- **On stop** (the `setTimeout` at d+80 ms that shows the message; read `WSEG[i]`):
  - ×10: a rainbow strobe of all bulbs (cycle `goldHi, neonPk, 0x5ad8ff, 0x9aff6a` at 8 Hz) for 3.5 s, and the starburst pulses 1.0 → 1.6 → 1.0.
  - ×2 or ×1: all bulbs flash gold/white together at 4 Hz for 2 s.
  - ×0.5 or 0: bulbs go dim for 0.6 s, then return to idle.
- **Idle:** a slow chase (step every 0.25 s; 1 of 3 bulbs dim) only when `CAS.fl === 2`.
- **Phone:** bulbs are static (alternating `goldHi`/`bulb`, as the plan's test requires). The disc and pointer flap still animate.

**Triangle target:** desktop ≈ 3,500 (torus 96×10 ≈ 1.9k is the largest part; use 64×8 ≈ 1k if needed), phone ≈ 900 (torus 48×6, disc 32 seg, no sockets, no starburst plane; the board colour is enough). **Draw calls:** about 9 on desktop, about 6 on phone.

### 5.4 Wheel sketch

```
 FRONT (player looks +x)                 SIDE
  .------------------------------.        board |
  |                       v      |  ptr   v_   |
  |    o  o  o  o  o  o  o       |       ( |\  |
  |  o   .---------------.   o   |       ( | | |  disc 0.06
  | o   / x2 |0| x.5|0|   \   o  |  hub -(-|-| |
  | o  | 0 \  \ | /  / x1  |  o  |       ( | | |
  | o  |----- (*) ------ 0 |  o  |       ( |/  |
  |  o  \x10 / | \  0 \   /  o   |        bulbs on board
  |    o '-----------------' o   |
  '------------------------------'   4.2 W x 4.0 H
```

### 5.5 Sofas: existing footprints

- **VIP** (`L=10.15`): two sofas, solid `a 0.7..2.9`, `b±0.4` for `b ∈ {2.2, 4.6}`, height `L..L+0.45`, so **2.2 × 0.8 × 0.45**, colour `0x5a2a8a`. A gold coffee table between them, solid `a 1.3..2.3`, `b 3.1..3.7`, height 0.4.
  - The sofa at b 2.2 faces +z (its back is on the b 1.8 side).
  - The sofa at b 4.6 faces −z (its back is on the b 5.0 side).
- **1st floor** (`L=5.15`): one sofa, solid `a 6.6..7.3`, `b −2..2`, height 0.45, with a back `a 7.1..7.38`, `y L+0.45..L+1.0` (not solid), colour `0x7a1a2a`, facing −x. A coffee table, solid `a 5.2..6.0`, `b −0.6..0.6`, height 0.4, `0x4a2a1a`. Build it with the same `cpSofa` (len 4.0, depth 0.7 + 0.28 back = 0.78), and the table with `cpTable`.

`cpSofa(L,x,z,yaw,len)`: local origin at the floor centre of the footprint, +z = the seat front (facing), the back at local z −d/2.

### 5.6 Sofa parts (depth d = 0.8, length `len`)

| Part | Size / placement | Primitive | Material |
|---|---|---|---|
| Plinth | `len−0.06` × 0.08 × `d−0.06`, y 0.04..0.12 | `BoxGeometry` | `lacq` |
| Feet | 4 gold tapered cylinders r 0.03 → 0.02, h 0.06, at the corners | Cylinder 8 | `gold` |
| Base | `len` × 0.18 × d, y 0.12..0.30 | `rbox(r .04)` | sofa colour |
| Seat cushions | `n = len>3 ? 3 : 2` cushions, each `(len−0.36)/n − 0.02` × 0.15 × (d−0.24), y 0.30..0.45, from z −d/2+0.20 to the front | `rbox(r .05)` | sofa colour, slightly lighter (×1.1) |
| Back | `len` × 0.40 × 0.20, y 0.30..0.85 (top rounded), at z −d/2..−d/2+0.20, with the `tuftTex` front | `rbox(r .07)` | sofa colour + `tuftTex` (desktop) |
| Arms | rolled arms: a cylinder r 0.11 along z, length d−0.04, at x ±(len/2−0.11), y 0.52, over a block 0.22 × 0.22 × (d−0.04) at y 0.30..0.52 | `CylinderGeometry(.11,.11,…,16)` + `rbox` | sofa colour |
| Piping | gold piping along the top front edge of the back and the arm rolls: tube r 0.008 | `TubeGeometry` / thin cylinders | `gold` |
| Throw pillows (VIP, desktop) | 2 per sofa, 0.36 × 0.32 × 0.10, tilted 15° back, at x ±(len/2−0.45) | `rbox(r .05)`, scaled | `goldHi`-tinted Lambert `0xc9a046` (satin) |

- The visual top is 0.85, within the existing rules: only the 0.45 seat is solid. The back stays inside the footprint depth.
- Colours: VIP `velvet 0x5a2a8a` (Lambert, emissive ×0.40); 1st floor `0x7a1a2a` deep red leather (Standard, rough 0.5).
- The 1st-floor sofa's old back box (`a 7.1..7.38`) is replaced by the sofa's own back, at local z −0.39..−0.19 after rotation. Keep the visual inside `a 6.6..7.38`.

**Coffee tables** (`cpTable(L,a0,a1,b0,b1,h,style)`): a top slab with a 0.03 rounded edge over the full footprint, y h−0.04..h, plus a 0.02 gold edge band. Below, a lacquer drum base inset 0.12 (`rbox`), plus a gold kick.

- VIP: the top is black glass (`lacq`, rough 0.1, env 1.0) with a gold edge, and a champagne bucket (from 4.2) on it.
- 1st floor: a `wood` top with a gold edge, and a bowl of decor chips (3 small stacks).

### 5.7 Sofa animation and phone

- No animation.
- Phone: no feet, no piping, no pillows, no tufting texture. Arms are a single `rbox` each (no roll cylinder). seg = 1.

**Triangle target:** desktop ≈ 1,100 per sofa and 300 per table (about 3.5k for 3 sofas and 2 tables); phone ≈ 250 per sofa and 60 per table.

### 5.8 Sofa sketch

```
 FRONT                                   SIDE
   ______________________________         __
  ( o   o   o   o   o   o   o   )  back  /  )  0.85
 (|______________________________|)     |  |___
 ((  [cushion]  [cushion]  [cush] ))    |  |___) 0.45 seat
  |______________________________|      |______|
  '=====gold feet / plinth======='     '-'  '-'
              len x 0.8
```

---

## 6. Cashier

### 6.1 Existing footprint (ground, `L=.15`)

- Counter solid `a −7.4..−4.6`, `b 5..7.4`, height `L..L+1.1`, so **2.8 × 2.4 × 1.1**, in the south-west corner. Body `0x2a2a2a`, top `GOLD`.
- Grille today: 8 gold bars `a −4.65..−4.6`, `b 5.1 + k·0.3` (0.04 wide), `y L+1.1..L+2.6`, on the **east face** (a = −4.6).
- Play spot (−3.7, 6.2): the player stands east of the counter, facing −x.
- The sign `CASHIER · CHIPS` hangs on the south wall at (−6, 2.9, 7.35), facing −z.
- Open faces: east (a = −4.6, the service window) and north (b = 5, seen from the floor).

### 6.2 Parts

| Part | Size / placement (block-local) | Primitive | Material |
|---|---|---|---|
| Body | the footprint, y 0.06..1.04, inset 0.02 | `BoxGeometry` | `lacq` |
| Panels | raised panels on the east and north faces, 0.55 wide, y 0.18..0.90, 0.015 proud, with gold pinstripe edges (thin boxes 0.008) | `rbox` + `BoxGeometry`, merged | `red` panels + `gold` stripes |
| Kick | 0.06 tall gold plinth on the two open faces | `BoxGeometry` | `gold` |
| Top | a marble slab over the footprint plus 0.03 overhang on the open faces (stays near the box), y 1.04..1.10, bullnose front | `ExtrudeGeometry` cross-section, as for the bar top | Lambert + `marbleTex` (cream `#e8e0d0` with grey `#b8ae9a` and gold `#c9a046` veins: 12 random bezier curves of 1 to 3 px, alpha 0.5), emissive ×0.3 |
| Teller window frame | on the east face, from b 5.05 to 7.35: 3 posts 0.06 × 1.6 × 0.06 at b 5.05, 6.2 and 7.35 (y 1.10..2.70); a header beam 2.36 × 0.16 × 0.10 at y 2.62..2.78 | `BoxGeometry` / `rbox` | `gold` |
| Header sign | on the beam's east face: a plane 2.2 × 0.13 with `CHIPS · CASH` | `PlaneGeometry` | Basic + canvas (gold gradient text on `#14081e`, as the existing `sign()` style), GLOW 1.8 |
| Glass | 2 panes, 1.08 × 1.30, b 5.10..6.17 and 6.23..7.30, y 1.32..2.62, at a −4.62 | `PlaneGeometry` | `glass` |
| Pass-through slot | under each pane: a 0.22 tall gap (y 1.10..1.32) with a brass deal tray dipping into the top (a curved trough 0.40 × 0.03 × 0.20) | `ExtrudeGeometry` (a U-shape) | `gold` |
| Speaking grille | a round brass grille r 0.07 in each pane at y 1.75 | `CircleGeometry` + `ringTex` (concentric holes) | `gold` with alphaTest holes, or simply a brass disc with a dark dot pattern |
| **Brass grille** | in front of the upper glass: vertical bars r 0.009 every 0.10 m from b 5.1 to 7.3 (22 bars), y 1.95..2.62, plus a decorative top arch per pane (half-torus r 0.53, tube 0.01, in the pane plane) and a horizontal bar at y 1.95 | bars: one `InstancedMesh` of `CylinderGeometry(.009,.009,1,6)`; arches: `TorusGeometry(.53,.01,4,24,π)` merged | `gold` |
| North-face display | on the north face (b = 5): a recessed glass display, 1.8 × 0.5 at y 0.45..0.95, showing chip stacks on a red velvet shelf | `PlaneGeometry` glass + shared chip `InstancedMesh` (12 stacks) + a `velvet`-red `0x8a0f1e` box shelf | |
| Behind the glass | on the counter top behind the panes: 2 chip trays (`rbox` 0.40 × 0.04 × 0.25, `lacq`) with 10 stacks each; a green banker's lamp (a gold stem plus a half-cylinder shade `0x1a6a3a`, with an emissive `0xffe2a0` underside) | `rbox`, chip instances, Cylinder | |

- **Collision unchanged.** The frame, glass and grille sit at a ≥ −4.66 (inside or on the box face), so the spot at a −3.7 stays 0.9 m clear.
- The old 8 grille bars (`cb`) are removed from the visual and replaced by this window. They were never solid.

### 6.3 Animation

- No game motion.
- Idle (desktop): the banker's lamp is steady. On a buy or sell (`c_buy`/`c_sell` success), the chip stacks in the tray nearest the spot "hop": +0.02 y over 0.15 s and back, a small piece of feedback.
- Phone: none.

### 6.4 Phone

- No panels or pinstripes (plain `lacq` body with a `red` band), no speaking grilles, no arches, and no north display (a plain panel instead).
- Grille bars 11 (every 0.2 m).
- 6 chip stacks total. No lamp shade underside glow.

**Triangle target:** desktop ≈ 2,500, phone ≈ 600. **Draw calls:** about 8 on desktop, about 5 on phone.

### 6.5 Sketch

```
 FRONT (east face, player looks -x)        SIDE (from north)
  ._________________________________.        _____
  |######  CHIPS  ·  CASH  #########| 2.78   |##| header
  | /|||||||||||\ | /|||||||||||\   |        |  |
  ||||||||||||||| ||||||||||||||    | grille |  | glass
  |      ( o )    |     ( o )       | speak  |  |
  |_______________|_________________|        |__|
  |=====[tray]=========[tray]=======| 1.10  ======= marble top
  | [red] | [red] | [red] | [red]   |       |[chips]| display
  |_________________________________|       |_______|
  '=============gold kick==========='         2.4 D
                2.4 (b 5 .. 7.4)
```

---

## 7. Budget summary

| Prop | Desktop tris | Phone tris | Desktop draws | Phone draws |
|---|---|---|---|---|
| Slots (20) | 26k | 6k | ~18 | ~10 |
| Roulette | 5k | 1.2k | ~10 | ~6 |
| Blackjack (2) | 5k | 1.2k | ~10 | ~6 |
| Bars (2, incl. stools) | 17k | 4k | ~24 | ~14 |
| Wheel | 3.5k | 0.9k | ~9 | ~6 |
| Sofas and tables (3 + 2) | 3.5k | 0.9k | ~8 | ~4 |
| Cashier | 2.5k | 0.6k | ~8 | ~5 |
| **Total** | **≈ 63k** | **≈ 15k** | **≈ 87** | **≈ 51** |

Draw-call counts are for the whole casino (all three floors are in the scene at once). Everything shares one material set from 0.2. The phone total must stay well under the test's cap of 400 draws for the whole casino view, and below the desktop count.

## 8. Review checklist for screenshots (leader gate)

- Silhouettes read at 4 m: the slot arch toppers, the roulette turret, the half-moon tables, the bottle walls, the wheel and its bulbs.
- Nothing goes black at night or washes out at noon (the emissive floor rule in 0.1).
- Gold is the only metal accent colour, except slot chrome trim and bar taps. Red, black and green dominate.
- The play spots are unobstructed: stand on each spot and check that no new visual part pokes into the camera.
- Results: the slot reels show the menu's symbols, the roulette ball sits in the menu's number, and the wheel pointer sits on the message's segment.
