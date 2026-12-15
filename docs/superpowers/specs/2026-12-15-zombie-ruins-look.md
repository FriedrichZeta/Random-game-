# Zombie Ruins: look notes (designer)

These notes are binding for colours, materials and lighting (plan, Global Constraints).
Every number is exact. Where a range is given, draw from it with the seeded RNG
(uniform, unless the notes say otherwise). Colours are RGB 0–255
(`Color3.fromRGB`). Materials are `Enum.Material.<Name>`. Lengths are in studs, angles in degrees.

The target look is a real city block that has burned and fallen down. The
earlier attempt failed on three things, and every section below works against them:

1. **Flat tops and clean boxes.** No roofline is a straight line. Every
   "straight" piece leans 1–4°. Every broken edge shows rebar, I-beams or wedge
   breaks.
2. **Uniform grey.** Every part gets tint jitter. Soot darkens toward the tops
   and around windows. Scorch darkens walls near fires. Warm and cold colours
   are split on purpose: fire pools are orange and the ambient light is blue-grey.
3. **Flat floor.** The ground is in layers: asphalt, patches, cracks, lifted
   slabs, potholes, craters, puddles, kerbs and debris. Rubble piles up at wall bases.

---

## 0. Global rules for every part

- **Tint jitter.** Convert the base colour to HSV, then: H ± 0.006 (about 2°),
  S × U(0.90, 1.10), V × U(0.92, 1.08). Ground parts use V × U(0.94, 1.06).
- **Lean on "straight" pieces.** Walls, piers, slabs, kerbs, sandbags and crates get
  U(1, 4)° about one random horizontal axis, plus U(−3, 3)° of yaw.
  Exceptions:
  - Big structural walls (over 10 studs tall) lean only U(0, 1.5)°, so their
    corners stay closed.
  - Ground base tiles get 0°.
- **Soot toward the top.** Building colour V is multiplied by
  `1 − 0.35 · (y_top / building_height)^1.5`. That is up to 35% darker at the top.
- **Scorch near fires.** Any part whose centre is within 14 studs of a fire
  source has V × 0.55 and S × 0.7. Add 1–2 scorch plates on the nearest wall
  (§3 soot plate, scaled 4–7 × 3–6).
- **Surfaces.** All `TopSurface`/`BottomSurface` are `Enum.SurfaceType.Smooth`.
- **Small decorative parts.** Any part whose largest dimension is under 2.5, plus
  all cracks, puddles, soot plates, glass, rebar and cables, uses
  `CanCollide=false, CanQuery=false, CanTouch=false, CastShadow=false`.
  This is cheaper for phone shadows.
- **Shapes.** Use a mix to break the boxes:
  - `Part` with `Shape=Block`;
  - `WedgePart`;
  - `CornerWedgePart`;
  - `Part` with `Shape=Cylinder`, for rebar, barrels, wheels, poles, puddles and
    pothole centres. A cylinder's axis is its X axis.
- **No coplanar overlaps.** Where two parts share a face direction and overlap,
  their faces must differ by at least 0.02. Corner joints overlap by 0.2 in
  length, with the second wall 0.05 thinner.
- **Allowed materials.** Concrete, Slate, Asphalt, Brick, CorrodedMetal, Metal,
  DiamondPlate, WoodPlanks, Wood, Sand, Ground, Glass, Fabric, Basalt,
  Cobblestone, Pavement, Sandstone, SmoothPlastic and Neon. Don't use the newer
  materials (Plaster, CeramicTiles, RoofShingles, ClayRoofTiles), because they
  aren't safe across clients.

---

## 1. Layout (top-down)

The axes are +X = east and +Z = south (−Z is north). The arena spans −150..150 on
both axes, with ground top at y = 0. One character is 5 studs across and 10 studs down.

```
       x=-150              x=-50     x=0      x=+50              x=+150
 -150 #############################################################
 -140 #############################################################
 -130 ### fffffffffff .2.fffffffff fffffff.1.ffffffffffffffffff ###
 -120 ### fffffF1ffff ...ffffF2fff ffFF3ff...fffffF4fffffffF12f ###
 -110 ### fffffffffff ...fffffffff fffffff...ffffffffffffffffff ###
 -100 ### ffffff=========================================ffffff ###
  -90 ### ffffff=========================================ffFF5f ###
  -80 ### ffffff=== AAAAAAA      :+++++: BBBBBBB      ===ffffff ###
  -70 ### ffffff=== AAAA1AA      :+++++: BBBB1BB*  ~  ===ffffff ###
  -60 ### ffffff=== AAAAAAA    ~ :++c++: BBBBBBB      ===ffffff ###
  -50 ### ffffff===              :+++++:              ===ffffff ###
  -40 ### ffF10f===        CCCCCC:+++++:        DDDDD ===.......###
  -30 ### ffffff===        CCC1CC:+++++:        DDD1D ===.....3.###
  -20 ### ffffff===        CCCCCC:+++++:        DDDDD ===ffffff ###
  -10 ### ffffff===+++++++++++++++ooo ooo+++++++++++++===ffffff ###
    0 ### ffffff===+++++~+++++++++  P  +++++++++++~+L+===ffffff ###
   10 ### ffffff===+++++++++++++++ooo ooo+++++++++++++===ffFF6f ###
   20 ### ffffff=== CCCCC        :+++++:              ===ffffff ###
   30 ###.5.....=== CCC2C        :+++++: BBBBBBB      ===ffffff ###
   40 ###.......=== CCCCC        :+++++: BBBB2BB   U  ===ffffff ###
   50 ### ffffff===              :+++++: BBBBBBB    UU===ffffff ###
   60 ### ffffff===       AAAAAAA:++~++:        EEEEE ===ffffff ###
   70 ### ffF11f===       AAAA2AA:+++++:        EEE1E ===ffffff ###
   80 ### ffffff===       AAAAAAA:+++++:        EEEEE ===ffffff ###
   90 ### ffffff=========================================ffFF7f ###
  100 ### ffffff=========================================ffffff ###
  110 ### ffffffffffffffffff...ffffffffffffffffffffffffffffffff ###
  120 ### ffffffffF9ffffffff...ffffffffffffF8ffffffffffffffffff ###
  130 ### ffffffffffffffffff.4.ffffffffffffffffffffffffffffffff ###
  140 #############################################################
  150 #############################################################
```

Legend:

- `#`: edge wall band (|x| or |z| ≥ 136). Its silhouette tops are 18–26 high
  (see §7).
- `=`: ring street, a square annulus with 88 ≤ max(|x|,|z|) ≤ 102, 14 wide.
- `+`: avenues (|x| ≤ 10 or |z| ≤ 10, inside the ring), 20 wide.
- `:`: sidewalks, from 10 to 14 off the avenue centreline, with kerbs.
- `o`: base sandbag ring. `P`: `PlayerBase` and the SpawnLocation, at (0, 0).
- `.` and `1`–`5`: zombie alleys and their `ZombieSpawn` markers.
- `A`/`B`/`C`/`D`/`E`: inner buildings, by type (see §3).
- `f`/`F…`: edge facade ruins, which back onto the edge wall.
- `c`: burning car, at (−6, −62).
- `U`: crashed bus, in the SE lot. Its nose is in E1's NW corner and its tail is
  on the ring kerb.
- `*`: debris fire, inside B1's ground floor.
- `~`: craters, at (−62, 0), (60, −62), (0, 60) and (−72, −62).
- `L`: the flickering street lamp, at (72, 12).

**Footprints** (x1..x2, z1..z2):

| Building | x | z |
|---|---|---|
| A1 | −80..−48 | −84..−56 |
| A2 | −54..−20 | 52..84 |
| B1 | 20..54 | −84..−54 |
| B2 | 20..52 | 22..50 |
| C1 | −46..−20 | −42..−20 |
| C2 | −84..−58 | 20..46 |
| D1 | 58..84 | −42..−20 |
| E1 | 60..84 | 58..84 |

Facade ruins F1–F12 fill the belt from 102 to 136 between the alleys.

**Alleys** (12 wide; centre line, then the run). All run from the ring street to the edge wall.

| Alley | Centre line | Run |
|---|---|---|
| Z1 (north) | x = 35 | z −102 → −136 |
| Z2 (north-west) | x = −65 | z −102 → −136 |
| Z3 (east) | z = −35 | x 102 → 136 |
| Z4 (south) | x = −35 | z 102 → 136 |
| Z5 (west) | z = 35 | x −102 → −136 |

The last 14 studs of each alley widen to a **16-wide spawn pocket**.

`ZombieSpawn` markers (y = 3, 4 × 6 × 4 parts):

| Marker | Position |
|---|---|
| Z1 | (35, 3, −129) |
| Z2 | (−65, 3, −129) |
| Z3 | (129, 3, −35) |
| Z4 | (−35, 3, 129) |
| Z5 | (−129, 3, 35) |

Each has 8 studs of clearance to the side walls and 7 to the back wall, which
meets the 6-stud rule.

**Walk-in buildings:** C1, C2, B1 (ground floor only) and D1. Their openings face
an avenue or a sidewalk.

**Clear paths.** Each must be kept at least 8 wide, with no collidable parts in it:

- the avenue centre corridors (|x| ≤ 5 or |z| ≤ 5);
- the ring centre corridor (91 ≤ max ≤ 99);
- the alley centres (6 off the centre line each way, with collidable props only in
  the outer 2 studs).

Route from the base to Z1: north avenue, then the ring east to x = 35, then north
into Z1. Every other alley is reached the same way.

---

## 2. Lighting (`Lighting.Technology` in `default.project.json`)

**Technology: `Enum.Technology.Future`.** The whole mood rests on warm fire pools
against cold ambient light. Future is the only mode where PointLights give
per-pixel falloff and local shadows, so the pools read as light on brick
instead of a flat tint. On phones, Roblox scales Future down by graphics level:
local-light shadows and later local lights themselves are dropped on low quality.
So a weak phone gets roughly Voxel cost, and a mid-range one gets the full look.
Our hard cap of at most 12 lights, with only 4 shadowed, bounds the worst case.
Set it in the project file (`"Technology": {"Enum": "Future"}`), because scripts
can't write it.

| Lighting property | Value |
|---|---|
| ClockTime | 17.85 |
| GeographicLatitude | 38 |
| Brightness | 1.4 |
| Ambient | (34, 32, 40) |
| OutdoorAmbient | (88, 90, 106) |
| ColorShift_Top | (255, 168, 112) |
| ColorShift_Bottom | (36, 44, 66) |
| EnvironmentDiffuseScale | 0.4 |
| EnvironmentSpecularScale | 0.5 (puddles and glass pick up the sky) |
| ExposureCompensation | −0.2 |
| GlobalShadows | true |
| ShadowSoftness | 0.3 |
| FogStart / FogEnd | 0 / 100000 (Atmosphere drives the fog) |

| Atmosphere | Value |
|---|---|
| Density | 0.36 |
| Offset | 0.22 |
| Color | (176, 148, 126) — grey-orange |
| Decay | (86, 80, 94) — cold purple-grey at distance |
| Glare | 0.3 |
| Haze | 2.4 |

| ColorCorrectionEffect | Value |
|---|---|
| Brightness | −0.02 |
| Contrast | 0.14 |
| Saturation | −0.30 |
| TintColor | (255, 234, 214) |

| BloomEffect | Value |
|---|---|
| Intensity | 0.4 |
| Size | 20 |
| Threshold | 1.5 (only flames, Neon and the floodlight bloom) |

| SunRaysEffect | Value |
|---|---|
| Intensity | 0.05 |
| Spread | 0.55 |

Don't use a DepthOfFieldEffect; it costs too much on phones.

- **Sky.** Use a `Sky` with default built-in textures: SunAngularSize 16,
  MoonAngularSize 9, StarCount 0, CelestialBodiesShown true.
- **Clouds.** Optional, under `workspace.Terrain`: Cover 0.72, Density 0.6,
  Color (128, 110, 104). Cut them first if frame rate suffers.

**Alley mood.** This is done on the client in Task 3. When the camera is inside
an alley volume (the alley rectangle, y 0..30), tween over 1.2 s (Quad, InOut) to:

| Property | Alley value |
|---|---|
| ColorCorrection.Brightness | −0.08 |
| ColorCorrection.Saturation | −0.42 |
| ColorCorrection.TintColor | (214, 224, 240) |
| Atmosphere.Density | 0.46 |

Tween back on exit.

---

## 3. Ground

**Layer y-offsets.** These are the top faces. They are all distinct, which avoids
z-fighting.

| Layer | Top y | Notes |
|---|---|---|
| Asphalt base tiles | 0.00 | 6 × 6 grid of 50 × 2 × 50, centre y −1 |
| Scorch rings | 0.02 | Cylinder, 0.04 thick |
| Pothole/crater dark centres | 0.03 | Cylinder, 0.06 thick |
| Cracks | 0.045 | 0.09 thick |
| Road paint | 0.06 | 0.12 thick |
| Repair patches | 0.08 | 0.16 thick |
| Lifted slabs | varies | Tilted, so never coplanar |
| Puddles | 0.12 / 0.125 / 0.13 | 1–3 overlapping cylinders, each step 0.005 higher |
| Cobblestone alley floor | 0.05 | Alleys only, so cracks and paint never go there |
| Base plaza slab | 0.15 | |
| Sidewalk slabs | 0.60 | |
| Kerb stones | 0.62 | |

**Asphalt base tiles.** `Asphalt` (58, 56, 56), with V jitter ±6% per tile, so
the street is blotchy.

**Repair patches** (60). Rectangles 4–14 × 0.16 × 3–9, yaw 0 or 90 ± 4°.
`Asphalt` in two tones: (72, 70, 68) for newer patches and (46, 45, 46) for tar
seams.

**Road paint** (80 dashes). Faded lines on the avenue and ring centres: 0.6 wide
× 4 long, with an 8 gap. `Concrete` (168, 156, 112), V × U(0.75, 1.0). 40% of
the dashes are skipped and 20% are cut to 1.5–3 long.

**Cracks** (220 segments). Chains of 3–6 segments, each 0.3–0.7 wide × 0.09 ×
3–9 long. Each segment yaws ±15–35° from the last and starts where the last one
ended. `Basalt` (24, 23, 23). Spread them densely around craters and slab
edges, and more thinly elsewhere (1 chain per 300 sq studs).

**Lifted (cracked) slabs** (140). Asphalt plates 5–12 × 0.6 × 4–10 with centre
y 0.08, pitched 2–6° on one axis so one edge lifts 0.2–0.6. `Asphalt`
(66, 63, 61) ±8%. Put 3 cracks along each lifted edge. Slabs over 6 studs are
collidable; anyone can step onto them.

**Potholes** (18, on avenues and the ring, never in the 8-stud corridor centres;
8 parts each):

- a dark centre: Cylinder, diameter 3–6, `Basalt` (22, 21, 21);
- 6 rim chunks: WedgeParts 0.8–1.4 × 0.25–0.45 × 0.6–1.0, high edge on the rim
  and slope facing out, set on a circle at r = 0.5 × diameter, yaw toward the
  centre ± 15°, `Asphalt` (70, 67, 64);
- a puddle in 60% of them.

**Craters** (4, positions in §1; 27 parts each, all walkable):

| Part | Spec |
|---|---|
| Rim (12 segments) | Pairs of WedgeParts placed back-to-back to make a ridge. Each 3–4 wide × 0.8–1.4 high × 2.5 deep. Placed at r = 6–8, yaw toward the centre, random height so the rim is uneven. |
| Rim materials | `Asphalt` (64, 61, 58) for the inner wedge, `Ground` (74, 64, 54) for the outer, so dirt shows through. |
| Centre | Cylinder, diameter 10–14, `Slate` (30, 28, 27) |
| Scorch ring | Cylinder, diameter 22–26, `Basalt` (36, 33, 31) |
| Puddle | One, in the centre |

The rim wedges are at most 1.4 high, so they are collidable and walkable.

**Puddles** (30 sites). 1–3 overlapping cylinders, each 0.04 thick and 3–9 in
diameter, placed in pothole and crater centres, at kerb edges and in alleys.
`SmoothPlastic` (30, 34, 40), Reflectance 0.3, Transparency 0. Don't use Glass:
on low-quality phones Glass turns into a flat translucent sheet.

**Sidewalks.** These run along the avenues (from 10 to 14 off the centreline) and
along the inner edge of the ring.

- **Slabs.** `Pavement` (130, 126, 120), 4 × 0.6 × 8, with a 0.1 gap between.
  Each tilts 0–2°. 10% sink 0.2 and pitch 4° to read as heaved.
- **Kerbs.** `Concrete` (148, 144, 136), 0.8 × 0.62 × 6, on the road side.
  - 20% are missing; put a 1–1.5 chunk of the same material in the gutter instead.
  - 15% yaw 6–18° outward and drop 0.2.
  - 10% are cracked into two halves at a 3° angle.

---

## 4. Buildings

These rules apply to every building:

- **Storeys** are 12 high (B is 13).
- **Outer walls** are 2 thick and **floor slabs** 1.2 thick.
- **Facade bays** are 8 wide, made of a 4-wide pier and a 4-wide window.
- **Windows** are 4 wide × 5 high, with the sill 3.5 above the floor.
- **Walls are built from parts per bay per storey:** a pier (4 × 12 × 2), an
  under-sill panel (4 × 3.5 × 2) and a lintel panel (4 × 3.5 × 2). These leave
  real holes, not painted windows.
- **Non-walk-in buildings** get one **void box**, inset 2.5 from the outer walls,
  up to the top of the lowest unbroken storey. It is `Basalt` (16, 15, 15), so
  windows read black, not see-through.
- **Soot plates** sit above 30% of the windows and on 100% of top-storey
  windows. They are `Slate` (30, 28, 27), 4.6 × U(2, 3.2) × 0.15, at the outer
  face + 0.08, with a 0–6° tilt.
- **Broken tops:**
  - On the top two storeys, each pier's height is cut by U(0, 10) in 2-stud
    steps, so the steps follow the bays.
  - 40% of broken piers get a WedgePart cap (4 × U(1.5, 3) × 2), sloping down
    toward the collapse side.
  - Corners that are broken get a CornerWedgePart (2–3 cube).
  - Adjacent pier tops must never be equal: if two match, change one by 1–2.
- **Collapse cone.** Pick one corner. Remove bays where
  `storey_index ≥ 1 + floor(distance_from_corner / 8)`. This makes a V-shaped bite.
  - The rubble from the removed bays goes in a debris cone outside that corner
    (§5).
  - The cut floor slab at the collapse edge **hangs**: it hinges at the last
    standing wall line and rotates U(14, 28)° down. Size 12–20 × 1.2 × 8–12.
- **Exposed steel** at each broken slab edge:
  - 2 I-beams, each a web (0.3 × 1.4 × L) plus 2 flanges (1.2 × 0.2 × L).
    L is 4–9 of overhang; they droop 5–20°. `CorrodedMetal` (88, 62, 48).
  - A fringe of 4–6 rebar: Cylinders 0.2 in diameter × 1.5–4 long, 0.8 apart,
    each at U(3, 12)° off the slab plane and ±10° yaw.
    `CorrodedMetal` (96, 58, 40).
- **Interior floor (walk-in buildings).** `Concrete` (84, 80, 76), top y 0.3.
- **Doorways (walk-in buildings).** 8 wide × 9 high.
- **Interior columns** are spaced so there is an 8-wide clear route inside.

### Type A: Brick tenement (A1, A2; facades F1, F4, F9, F11)

| Item | Value |
|---|---|
| Footprint | 24–34 × 22–30 |
| Height | 3–4 storeys before damage |
| Walls | `Brick` (118, 62, 46). Per-part pick from (104, 56, 44), (118, 62, 46) and (138, 82, 62). |
| Sills and lintels | `Concrete` (150, 142, 128), 4.4 × 0.6 × 2.4, 0.2 proud |
| Cornice at each floor line | `Concrete` (140, 134, 124), 0.8 high, 0.3 proud; 40% of segments missing |
| Ground-floor base course | `Concrete` (92, 88, 84), 2 high, 0.2 proud |
| Floor slabs | `Concrete` (108, 104, 100) |
| Collapse | One corner cone; 1 hanging slab |
| Parts | About 150 |

### Type B: Concrete office frame (B1 walk-in ground floor, B2; facades F2, F5, F12)

| Item | Value |
|---|---|
| Footprint | 30–36 × 26–32 |
| Height | 3–5 storeys of 13 |
| Frame | Mostly frame, little wall |
| Columns | 2 × 2 at 8 spacing on the perimeter and 16 inside, `Concrete` (120, 116, 110) |
| Spandrel beams | 8 × 2.5 × 1.6, `Concrete` (126, 122, 116) |
| Slabs | 1.4 thick, 0.6 overhang past the columns, `Concrete` (110, 106, 102) |
| Pancaked top | The top slab breaks into 3–4 pieces, each tilted U(8, 30)° and resting on the slab below or on column stubs |
| I-beams | 3–4 sticking out of the roofline, 6–12 above the last slab, at 5–25° |
| Glass remnants | 20% of bays keep 2–3 shards: WedgeParts 0.8–2.5 × 1–3 × 0.1, `Glass` (70, 82, 88), Transparency 0.4, Reflectance 0.2, jagged up from the spandrel |
| Stair core | Block 8 × (full height − U(4, 12)) × 10, `Concrete` (100, 96, 92). It is the tallest silhouette spike. |
| B1 ground floor | Open plate, walk-in from the avenue. The debris fire is at (36, 0, −62). |
| Parts | About 160 |

### Type C: Collapsed shopfront (C1, C2, walk-in)

| Item | Value |
|---|---|
| Footprint | 22–28 × 20–24 |
| Height | 2 storeys |
| Ground floor | `Concrete` (98, 94, 90) |
| Shop openings | 2, each 16 wide × 9 high |
| Rolling shutters | One half-down: `CorrodedMetal` (86, 82, 78), 8 × 3 × 0.3, rolled at 6° tilt. The other is torn: 2 slats hang at 25°. |
| Sign board | `Metal` (60, 64, 70), 16 × 2.5 × 0.4, one end dropped (rolled 9°). Faded paint strip: `SmoothPlastic` (140, 52, 44) at V × 0.6, 12 × 0.8 × 0.05. |
| Upper storey | Render `Sandstone` (150, 132, 108), with brick showing through: 30% of panels are `Brick` (118, 62, 46) |
| Roof | Half has fallen into the shop as a slab 14 × 1.2 × 10, tilted 22° from the back wall down to the floor. It is collidable, interior only, and its high end stays 4 below the wall top so it can't be used as a ramp out. |
| Interior | A counter, `WoodPlanks` (96, 72, 50), 10 × 3.2 × 2. 2 shelves, `WoodPlanks` (84, 64, 46), 6 × 7 × 1.2, fallen at 20° and 70°. Paper and fabric scraps: `Fabric` (80, 74, 66), 1 × 0.05 × 1.5. |
| Light | 1 ember PointLight (§6) |
| Parts | About 120 |

### Type D: Burnt timber-and-brick house (D1, walk-in)

| Item | Value |
|---|---|
| Height | 1.5 storeys (18 to the ridge) |
| Lower walls | `Brick` (96, 52, 40), 5 high, sooted to V × 0.6 at the top edge |
| Upper frame | Posts `WoodPlanks` (44, 34, 28), 1 × 12 × 1 at 6 spacing, 30% snapped at U(4, 9) |
| Roof | Rafters `Basalt` (30, 27, 25), 0.6 × 0.6 × 14 at a 30° pitch; 3 rafters fallen into the interior at 40–60°. Roof panels `Slate` (54, 52, 56), 6 × 0.3 × 8 at 28–35°, with 40% missing. |
| Floor | Ash patch: `Ground` (46, 42, 40) at top y 0.32 |
| Parts | About 80 |

### Type E: Pancake collapse (E1; facades F3, F6, F7, F8, F10)

| Item | Value |
|---|---|
| Slabs | 3–5 stacked, `Concrete` (108, 104, 100), each 20–28 × 1.4 × 18–24, tilted U(3, 12)° and offset 1–3 |
| Between slabs | Crushed column stubs, 2 × U(1, 3) × 2 |
| Top slab | Overhangs and droops at 18° |
| Height | 10–18 as an inner block. As a facade on the edge, its lowest top is 18 (§7). |
| Extras | Rebar fringe on every slab edge facing a street; debris skirt (§5) |
| Parts | About 50 |

### Facade ruins (F1–F12)

These are the street-facing facades of types A, B or E, 1–3 storeys, with side
returns 8 deep. Their backs merge into the edge wall.

- **Not walk-in.** The ground openings get a void box or a rubble mound that
  fills the opening (§5).
- **Height.** The lowest silhouette point is 18.
- **Parts.** About 60 each.

---

## 5. Rubble kit

**Collision rule.** Pieces over 2.5 studs are collidable, unless they are inside
a clear-path corridor, where they aren't allowed at all. Within 10 studs of the
edge wall, collidable rubble tops out at 3 high.

| Piece | Size | Material / colour | Placement |
|---|---|---|---|
| Concrete chunk | 0.8–3.5 per axis, at most a 2:1 aspect | `Concrete` (118, 114, 108) ±10%, 25% `Slate` (96, 94, 92) | Shapes: 60% Block, 30% WedgePart, 10% CornerWedgePart. Small pieces (< 1.5) get fully random rotation. Large ones get random yaw, pitch and roll of 5–35°, and sink 25–40% into the ground. |
| Broken slab | 4–10 × 0.8–1.4 × 3–7 | `Concrete` (110, 106, 102) | Leans at 8–35° against a chunk or wall, the low edge buried 0.5; 2–4 rebar on the broken edge |
| I-beam | L 8–18 (web 0.3 × 1.4 plus 2 flanges 1.2 × 0.2) | `CorrodedMetal` (86, 60, 46); 30% `Metal` (70, 66, 62) | Lying at 3–15°, or leaning on a wall at 25–50° |
| Rebar bundle | 3–7 bars, each 0.2 diameter × 2–6 | `CorrodedMetal` (94, 56, 38) | Fans ±12° yaw. "Bent" bars are 2 segments joined at 15–40°. |
| Brick pile | Core: 2 WedgeParts back-to-back, 4–8 wide × 1.5–3 high (slope ≤ 35°, walkable). Bricks: 1–2 × 0.6–1 × 0.8–1.4. | `Brick` (118, 64, 48); core `Ground` (88, 70, 58) | 6–12 loose bricks on the core, random yaw, 0–25° tilt |
| Glass shards | WedgeParts 0.3–1.2 × 0.05 × 0.3–0.9 | `Glass` (90, 104, 108), Transparency 0.35, Reflectance 0.25 | Flat, at 0–10° tilt, centre y 0.07, under broken windows |
| Planks | 0.3 × 0.8 × 4–8 | `WoodPlanks` (92, 70, 50) | Crossed in piles, at 5–30° |
| Cloth/paper | 1–2 × 0.05 × 1–2 | `Fabric` (80, 74, 66) | Flat in the gutters |

**Clustering.** Rubble collects where walls fell.

- **Collapse cones** (30, one per collapse corner or missing facade run). Rubble
  extends out from the wall by 0.6–1.0 × the missing height.
  - Density falls off linearly with distance.
  - Piece size runs from 1.5–3.5 at the wall to 0.6–1.5 at the cone tip.
  - Each cone has 1–2 brick-pile cores, 1 slab and 1 beam.
- **Wall-base skirts.** Every standing wall run gets 1 chunk per 4 studs along
  its base, within 1.5 of the wall.
- **Scatter clusters** (40). 5 pieces each, at kerbs, around wrecks and on
  sidewalks.
- **Glass.** 40 shards, under B-type and C-type facades.

---

## 6. Fire, smoke, lights and flicker

### Light sources (11 of 12)

| # | Where | Type | Colour | Brightness | Range | Shadows |
|---|---|---|---|---|---|---|
| 1 | Burning car (−6, 3, −62) | PointLight | (255, 138, 62) | 2.8 | 24 | true |
| 2 | Base fire barrel (−9, 4, 9) | PointLight | (255, 138, 62) | 2.2 | 20 | true |
| 3 | Fire barrel (−92, 4, −6) | PointLight | (255, 138, 62) | 2.2 | 18 | false |
| 4 | Bus engine fire (SE lot) | PointLight | (255, 138, 62) | 2.5 | 22 | true |
| 5 | B1 debris fire (36, 3, −62) | PointLight | (255, 132, 56) | 2.0 | 20 | false |
| 6 | Base floodlight | SpotLight | (255, 238, 212) | 3.5 | 60 | true |
| 7 | Street lamp (72, 16, 12) | PointLight | (196, 210, 232) | 1.2 | 20 | false |
| 8 | C1 interior ember | PointLight | (255, 120, 60) | 1.2 | 14 | false |
| 9 | C2 interior ember | PointLight | (255, 120, 60) | 1.2 | 14 | false |
| 10 | Z1 dying lamp (wall, y 12) | PointLight | (150, 170, 200) | 0.6 | 14 | false |
| 11 | Z4 dying lamp (wall, y 12) | PointLight | (150, 170, 200) | 0.6 | 14 | false |

The floodlight SpotLight uses Angle 75 and Face Front. It aims from the tower
toward the south-east at a pitch of −40°.

### FX sources (11 of 12)

- **Sources 1–5:** the 5 fire parts. Each carries Fire, Smoke and an ember
  ParticleEmitter on the same part.
- **Sources 6–10:** 5 alley fog emitters, one per alley.
- **Source 11:** 1 client dust emitter.

### Fire settings

| Source | Fire.Size | Fire.Heat | Fire.Color | Fire.SecondaryColor | Smoke.Size | Smoke.Opacity | Smoke.RiseVelocity | Smoke.Color |
|---|---|---|---|---|---|---|---|---|
| Barrel (2, 3) | 5 | 9 | (255, 128, 48) | (255, 64, 16) | 5 | 0.14 | 5 | (46, 42, 40) |
| Car (1) | 9 | 13 | (255, 128, 48) | (255, 64, 16) | 10 | 0.22 | 7 | (34, 32, 31) |
| Bus (4) | 7 | 11 | (255, 128, 48) | (255, 64, 16) | 9 | 0.20 | 6 | (36, 34, 32) |
| Debris (5) | 6 | 8 | (255, 120, 44) | (240, 60, 14) | 7 | 0.12 | 4 | (48, 44, 42) |

Fire and Smoke both use TimeScale 1.

- **Fire barrels** are an open drum (§8) with a dark centre disc, `Basalt`
  (24, 22, 20). The fire part sits 0.3 below the rim.
- **The burning car's** fire sits in the engine bay.

**Ember ParticleEmitter** (one on each fire part):

| Property | Value |
|---|---|
| Texture | `rbxasset://textures/particles/sparkles_main.dds` |
| Rate | 5 |
| Lifetime | NumberRange(1.2, 2.6) |
| Speed | NumberRange(2, 5) |
| SpreadAngle | (20, 20) |
| EmissionDirection | Top |
| Size | NumberSequence {0: 0.18, 1: 0} |
| Transparency | {0: 0, 0.7: 0.2, 1: 1} |
| Color | ColorSequence (255, 170, 70) → (255, 70, 20) |
| LightEmission | 1 |
| LightInfluence | 0 |
| Acceleration | (0.8, 1.5, 0.4) |
| Drag | 0.8 |

### Flicker curve (client, Task 3)

Fire lights 1–5 and the embers 8–9 run this. Update at 30 Hz, accumulating dt.
Each light gets its own seeded phases φ1..φ3 ∈ [0, 2π).

```
f(t) = 0.80 + 0.09·sin(2π·1.7·t + φ1) + 0.06·sin(2π·4.3·t + φ2) + 0.05·sin(2π·9.1·t + φ3)
gust: every U(2.5, 6.0) s, multiply f by g, where g drops 1 → 0.6 over 0.06 s,
      then returns 0.6 → 1 over 0.30 s (Quad Out)
Brightness = base · f · g
Range      = baseRange · (0.94 + 0.06 · f)
Color      = lerp((255,112,40), (255,160,80), clamp((f·g − 0.6) / 0.5, 0, 1))
```

**Street lamp and alley lamps (sputter).**

1. On for U(0.8, 4) s.
2. Then a burst of 2–5 blinks. Each blink is on for U(0.04, 0.09) s and off for
   U(0.05, 0.15) s.
3. Every 4th cycle, stay off for U(1, 3) s.

Alley lamps run 2× slower and at half the on-time. While a lamp is on, its lens
part is `Neon` in the light colour. While it is off, the lens is `Glass`
(40, 44, 48).

**Floodlight.** It stays steady. Every U(8, 15) s it dips to 0.92 for 0.1 s (the
generator coughing).

### Alley fog emitter

The emitter is an invisible part (Transparency 1, CanCollide/CanQuery/CanTouch
false), 10 × 1 × 30, at y 0.5, along the alley centre.

| Property | Value |
|---|---|
| Shape | `Enum.ParticleEmitterShape.Box` |
| ShapeStyle | `Enum.ParticleEmitterShapeStyle.Volume` |
| Texture | `rbxasset://textures/particles/smoke_main.dds` |
| Rate | 2.5 |
| Lifetime | (9, 14) |
| Speed | (0.2, 0.6) |
| EmissionDirection | Top |
| SpreadAngle | (60, 60) |
| Acceleration | (0, 0.03, 0) |
| Drag | 0.4 |
| Size | {0: 6, 1: 14} |
| Transparency | {0: 1, 0.2: 0.8, 0.7: 0.86, 1: 1} |
| Color | (104, 108, 118) |
| LightInfluence | 1 |
| LightEmission | 0 |
| Rotation | (0, 360) |
| RotSpeed | (−6, 6) |

That is about 30 particles live per alley.

---

## 7. Edge walls (band |x| or |z| from 136 to 150)

**Lower course.** Continuous blocks 8–14 long × 14–18 high × 6–8 thick.

- Alternate `Concrete` (104, 100, 96) and `Brick` (102, 58, 44).
- Each block yaws U(−3, 3)° and rolls U(−2, 2)°.
- Neighbouring blocks overlap 1 stud in length, so there are no gaps.

**Upper course.** 1–2 blocks per lower block, 5–9 × 4–8 × 4–6.

- Each tilts U(4, 12)° and is offset ±1.5 along the wall.
- Material is `Concrete` (96, 92, 88) or `Slate` (80, 78, 76).
- The resulting tops are 18–26.

**Silhouette.** Add a CornerWedgePart or WedgePart cap at every step. No two
adjacent top heights may be within 1 stud of each other. Every 30 studs, one
I-beam or rebar fan sticks up 3–6 above the top at 10–30°.

**Inside face.**

- Talus: WedgeParts 6–10 wide × 2–3 high × 4–6 deep. They are collidable only if
  they are at most 3 high.
- Loose chunks are decorative.
- The tops stay ≥ 15 studs above any collidable surface within 10 studs. A
  default jump reaches about 7.2.

**Hidden barrier.** 4 invisible parts (Transparency 1, CanCollide true,
CanQuery false) at |coord| = 150, size 300 × 80 × 2, y 0..80. They are a
backstop if anyone climbs onto the rubble.

**Alley ends.** The back wall of each spawn pocket is part of this band.

---

## 8. Zombie alleys (×5)

| Item | Value |
|---|---|
| Width | 12, widening to 16 in the last 14 studs (spawn pocket) |
| Side walls | 22–30 high, taller than the avenue facades, so they read as a canyon. `Brick` (78, 46, 38) alternating with `Basalt` (48, 46, 46). The tint is V × 0.75 compared with the main streets. |
| Floor | `Cobblestone` (60, 58, 56), 12 × 0.1 × 34, top y 0.05. Plus 2 puddles. |
| Overhead | 2 sagging I-beams across at y 15–18, each tilted 4–8°. 1 tarp: `Fabric` (52, 58, 50), 12 × 0.2 × 8 at y 16, tilted 10°. It blocks sky light, which makes the alley darker. |
| Fire escape | 1, broken, on one wall. Platform: `DiamondPlate` (70, 66, 62), 6 × 0.3 × 3, hanging at 15°. 2 ladder rails: `CorrodedMetal` 0.2 × 8 × 0.2. |
| Cables | 3, each 2 drooping Cylinder segments, 0.15 in diameter, `Fabric` (20, 20, 22) |
| Props | Z2 and Z4 each get a dumpster against a wall. Collidable props stay in the outer 2 studs, so the 8-wide centre is clear. |
| Lighting | Z1 and Z4 have a dying lamp. All 5 have a fog emitter. |
| Parts | About 20 each |

---

## 9. Wrecks and props

### Burnt car (6 burnt plus 3 rusted-not-burnt; 20 parts each)

Burnt palette per part: rust (98, 56, 36), lerped toward char (38, 34, 32) by
U(0.3, 0.8). Heat-bleached roof patches are (150, 140, 128).

Rusted cars keep their paint: (92, 104, 112), (128, 112, 90) or (110, 46, 40),
at V × 0.7, `Metal`. They have Glass windows (60, 70, 72) with Transparency 0.5,
and 50% of those windows are missing.

| # | Part | Size | Material / colour / pose |
|---|---|---|---|
| 1 | Lower body | 13 × 1.6 × 6.2, centre y 1.5 | `CorrodedMetal`, burnt palette |
| 2 | Hood | 3.6 × 0.4 × 6 | Burnt palette; popped open 25° on 1 in 3 cars |
| 3 | Trunk lid | 3 × 0.4 × 6 | Burnt palette, tilted 4° |
| 4–5 | Bumpers | 0.6 × 0.8 × 6.4 | `Metal` (48, 46, 44); one end dropped 8° |
| 6–7 | A-pillars | 0.35 × 2.4 × 0.35 | Raked back 30° |
| 8–9 | C-pillars | 0.35 × 2.4 × 0.35 | Raked forward 20° |
| 10 | Roof | 6 × 0.3 × 5.8 | Dented: down 0.3, tilted 3° |
| 11–14 | Wheel rims (no tyres) | Cylinder 0.9 long × 2.2 diameter | `Metal` (44, 42, 40) |
| 15 | Door | 4 × 2 × 0.3 | Hanging open, yaw 35°, sagging 6° |
| 16–17 | Seat frames | 2 × 1.6 × 5 | `Basalt` (28, 26, 25) |
| 18 | Engine block | 2.4 × 1.4 × 3 | `Basalt` (32, 30, 28) |
| 19 | Windscreen shard | Small wedge in the lower frame | `Glass` (60, 70, 72), Transparency 0.5 |
| 20 | Grille bar | 0.4 × 0.8 × 5 | `Metal` (34, 32, 30) |

Pose: the body sits on its rims 0.4 lower on one side (roll 4°), with random yaw
off the street axis of U(10, 40)°.

### Crashed bus (46 parts)

| Item | Value |
|---|---|
| Size | 36 × 10 × 9 |
| Paint | Faded `Metal` (150, 118, 56), with rust `CorrodedMetal` (106, 62, 40) on 30% of panels. The front quarter is charred (40, 36, 34). |
| Parts | Floor, 2 side skirts, 18 window pillars (0.5 × 3.6 × 0.4), 3 roof sections, front, rear, 2 windscreen frames, 6 rims, 6 seat frames (`Basalt`), 2 bumpers, a destination box and 1 door folded out |
| Roof | One section is missing and one is peeled up 20° |
| Pose | Yaw 33° off the ring axis, roll 8°, nose pitched −4° and buried 4 studs into E1's debris cone. The engine fire is at the rear. |
| Path | Keep ≥ 8 clear on the ring. |

### Sandbag barricades

| Item | Value |
|---|---|
| Bag | 3.0 × 1.0 × 1.6 (each axis jittered ±0.15), `Fabric` (140, 122, 90) ±8% |
| Courses | Brick-stagger, offset half a bag. Course centres at y 0.65, 1.6 and 2.55. Each course is inset 0.15. |
| Per bag | Yaw ±5°, roll ±3°. Ends overlap 0.2. |
| Barricades | Base ring (§10), plus 2 abandoned checkpoints: on the N avenue at z −40 and the E avenue at x 40. Each is a 6-bag × 3-course arc with 2 loose bags (20 parts). They sit off-centre, so the 8-wide corridor stays open. |

### Barrels (24; 8 lying)

| Item | Value |
|---|---|
| Drum | Cylinder 2.8 long × 2 diameter, standing upright (roll 90°) |
| Rims | 2 rims, Cylinder 0.15 × 2.1, `Metal` (60, 58, 56) |
| Colours | `CorrodedMetal` in rust (104, 60, 38), faded blue (54, 70, 88) or faded red (110, 44, 36) |
| Lying barrels | Rotated onto their side, yaw U(0, 360), with a 6–20° roll |
| Fire barrels | 2 (§6) |

### Dumpsters (3; 7 parts each)

- **Body:** `CorrodedMetal` (52, 74, 58), 6 × 3.6 × 4.
- **Lid:** 6 × 0.2 × 4, open 35°.
- **Other parts:** 2 side handles, 3 casters (one missing, so the body tilts 3°).

### Street lights

**6 standing, dead** (4 parts each):

- pole: Cylinder 18 × 0.6, `Metal` (70, 72, 74), leaning 1–5°;
- arm: 4 × 0.3 × 0.3;
- lamp head: 2 × 0.6 × 1;
- dark lens: `Glass` (40, 44, 48).

**1 fallen** (5 parts): lying across the W sidewalk at 6° onto rubble, with a
snapped base stub 1.2 high.

**The flickering lamp** (light #7) is one of the standing six.

### Traffic lights (2, dead; 6 parts each)

These stand at the N and S avenue junctions with the ring.

| Part | Spec |
|---|---|
| Pole | 14 × 0.6 |
| Arm | 10 × 0.4 × 0.4, sagging 8° |
| Housing | 1.2 × 3.6 × 1.2, `Metal` (36, 38, 32) |
| Lenses | 3 dead `Glass` discs: (40, 12, 10), (44, 36, 10) and (10, 36, 20) |

---

## 10. Base (centre)

| Item | Value |
|---|---|
| Plaza slab | 40 × 0.3 × 40, top y 0.15, `Concrete` (96, 92, 88) ±6%. Plus 6 cracks (at y 0.17, so they sit above the slab). |
| Sandbag ring | Octagon, radius 17 to the bag centre line, 3 courses (§9). 40% of the ring gets a 4th course at the firing positions. 4 entrance gaps, each 10 wide, on the avenue axes. About 76 bags. |
| Floodlight tower | At (−8, 0, −8). 4 legs, `Metal` (74, 76, 78), 0.5 × 16 × 0.5, on a 3 × 3 square. 4 X-braces at 45°, 0.3 × 4.2. A platform, `DiamondPlate` (80, 80, 82), 4 × 0.4 × 4 at y 16. A lamp housing, `Metal` (40, 42, 44), 3 × 2 × 1.6. A lens, `Neon` (255, 240, 214), 2.6 × 1.6 × 0.2. |
| Generator | `Metal` (70, 82, 58), 4 × 3 × 2.6, plus a cable (Cylinder 0.2, `Fabric` (20, 20, 22)). The tower and generator together are about 16 parts. |
| Crates | 8 crates, `WoodPlanks` (126, 98, 64), 4 × 4 × 4 or 3 × 3 × 3, stacked 2 high with yaw ±12°. 4 ammo boxes, `Metal` (66, 76, 52), 2.6 × 1.2 × 1.2. 2 pallets, `WoodPlanks` (110, 86, 58), 4 × 0.5 × 4. 1 tarp, `Fabric` (70, 76, 60), 6 × 0.2 × 5 at 8° over a stack. 4 jerry cans, `Metal` (104, 40, 34), 1 × 1.4 × 0.6. All of it is placed inside the ring, against the sandbags, so a 6-stud clearance around the SpawnLocation stays free. |
| SpawnLocation | 6 × 1 × 6 at (0, 0.65, 4), `Concrete` (96, 92, 88), Neutral, no decal. |
| PlayerBase | At (0, 3, 0). |

---

## 11. Dust and ash (client, one emitter)

This is an anchored, invisible, non-colliding client part, 70 × 24 × 70. Every
0.5 s, move it so it is centred 6 studs above the camera focus.

| Property | Value |
|---|---|
| Shape | Box, Volume |
| Texture | `rbxasset://textures/particles/smoke_main.dds`. At this size it reads as soft specks. |
| Rate | 18 |
| Lifetime | (6, 10) |
| Speed | (0.2, 0.8) |
| SpreadAngle | (180, 180) |
| Acceleration | (0.5, −0.25, 0.2) |
| Drag | 0.6 |
| Size | {0: 0.07, 1: 0.10} |
| Transparency | {0: 1, 0.15: 0.45, 0.85: 0.55, 1: 1} |
| Color | (196, 178, 158) → (150, 146, 144), dust drifting to ash |
| RotSpeed | (−40, 40) |
| LightInfluence | 0.6 |
| LightEmission | 0 |
| LockedToPart | false |

That is about 145 particles live.

---

## 12. Part budget

| Category | Parts |
|---|---|
| Ground: 36 base tiles, 60 patches, 80 paint dashes, 220 cracks, 140 lifted slabs | 536 |
| Ground: potholes 18 × 8, craters 4 × 27, puddles 60 | 312 |
| Sidewalks (154) and kerbs (154) | 308 |
| Inner buildings: A × 2 at 150, B × 2 at 160, C × 2 at 120, D 80, E 50 | 930 |
| Facade ruins F1–F12, 12 × 60 | 720 |
| Edge wall: about 360 blocks and caps, plus 4 invisible barriers | 364 |
| Rubble: 30 cones × 14, 40 clusters × 5, 40 glass, wall skirts 60 | 720 |
| Cars 9 × 20, bus 46 | 226 |
| Barrels 24 × 3, dumpsters 3 × 7 | 93 |
| Street lights 6 × 4 + 5, traffic lights 2 × 6 | 41 |
| Checkpoints 2 × 20 | 40 |
| Base: plaza and cracks 7, sandbags 76, tower and generator 16, crates and so on 23, spawn 1 | 123 |
| Alleys 5 × 20 | 100 |
| FX carrier parts: 5 alley fog parts (the 5 fire parts are already counted in the barrels, car, bus and rubble). The client dust part is not in the map. | 5 |
| Markers: 5 ZombieSpawn and 1 PlayerBase | 6 |
| **Total** | **4,524** |

That leaves about 470 headroom under 5,000. If the builder goes over, cut in this
order:

1. cracks, down to 150;
2. paint dashes, down to 40;
3. scatter clusters, down to 25.

Never cut the broken tops, the rebar and beams, or the rubble cones. Those are
the look.

**Caps:** 11 of 12 lights and 11 of 12 FX sources. `Workspace.StreamingEnabled`
= true.
