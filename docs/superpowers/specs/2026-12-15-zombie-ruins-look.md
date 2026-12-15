# Zombie Ruins: look notes (designer)

These notes are binding for colours, materials and lighting (plan, Global
Constraints). Every number is exact. Where a range is given, draw from it with
the seeded RNG (uniform, unless the notes say otherwise). Colours are RGB 0–255
(`Color3.fromRGB`). Materials are `Enum.Material.<Name>`. Lengths are in studs,
angles in degrees.

Revision: round 1 fixes. The part budget was recounted, spawn clearance zones
added, placements moved out of the corridors, alley props made to fit, and the
layer offsets, Bloom and Rojo syntax corrected.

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

- **Anchored.** Every part is `Anchored = true`.
- **Tint jitter.** Convert the base colour to HSV, then: H ± 0.006 (about 2°),
  S × U(0.90, 1.10), V × U(0.92, 1.08). Ground parts use V × U(0.94, 1.06).
- **Lean on "straight" pieces.** Walls, piers, slabs, kerbs, sandbags and crates get
  U(1, 4)° about one random horizontal axis, plus U(−3, 3)° of yaw.
  Exceptions:
  - Big structural walls (over 10 studs tall) lean only U(0, 1.5)°.
  - Ground layers get 0°.
  - Alley side walls and the walls of spawn pockets may lean only *away* from the
    alley, and get no yaw, so their alley face stays on its line (§8).
  - Props listed as "no jitter" stay as placed.
- **Soot toward the top.** Building colour V is multiplied by
  `1 − 0.35 · (y_top / building_height)^1.5`.
- **Scorch near fires.** Any part whose centre is within 14 studs of a fire
  source has V × 0.55 and S × 0.7. Add 1–2 scorch plates on the nearest wall
  (§4 soot plate, scaled 4–7 × 3–6).
- **Surfaces.** All `TopSurface`/`BottomSurface` are `Enum.SurfaceType.Smooth`.
- **Thickness.** No part dimension is under 0.1. Thin layers are 0.1 thick and
  sunk into whatever is under them.
- **Small decorative parts.** Any part whose largest dimension is under 2.5, plus
  all cracks, puddles, soot plates, glass, rebar, cables and crater/pothole rims,
  uses `CanCollide=false, CanQuery=false, CanTouch=false, CastShadow=false`.
- **Shapes.** Use a mix to break the boxes:
  - `Part` with `Shape=Block`;
  - `WedgePart`;
  - `CornerWedgePart`;
  - `Part` with `Shape=Cylinder`. A cylinder's axis is its X axis.
- **No coplanar overlaps.** Where two parts share a face direction and overlap,
  their faces must differ by at least 0.02. Corner joints overlap by 0.2 in
  length, with the second wall 0.05 thinner.
- **Allowed materials.** Concrete, Slate, Asphalt, Brick, CorrodedMetal, Metal,
  DiamondPlate, WoodPlanks, Wood, Sand, Ground, Glass, Fabric, Basalt,
  Cobblestone, Pavement, Sandstone, SmoothPlastic and Neon. Don't use the newer
  materials (Plaster, CeramicTiles, RoofShingles, ClayRoofTiles).
- **Clear corridors and clearance zones** (§1) override every placement rule in
  these notes. A part that would break one is dropped, not nudged.

---

## 1. Layout (top-down)

The axes are +X = east and +Z = south (−Z is north). The arena spans −150..150 on
both axes, with ground top at y = 0. One character is 5 studs across and 10 studs down.

```
       x=-150              x=-50     x=0      x=+50              x=+150
 -150 #############################################################
 -140 #############################################################
 -130 ###rfffffffrrrrr.2.rrffffffrrffffffr.1.rrrffffffrrrfffffff###
 -120 ###rffF1fffrrrrr...rrffF2ffrrffF3ffr...rrrfF4fffrrrffF12ff###
 -110 ###rfffffffrrrrr...rrffffffrrffffffr...rrrffffffrrrfffffff###
 -100 ###rrrrrrr=========================================fffffff###
  -90 ###rrrrrrr=========================================fffffff###
  -80 ###rrrrrrr=== AAAAAAA       +++++ BBBBBBB       ===ffF5fff###
  -70 ###fffffff=== AAA1AAA       +++++ BBB1BBB   ~   ===fffffff###
  -60 ###ffF10ff=== AAAAAAA   ~   c++++ BBB*BBB       ===rrrrrrr###
  -50 ###fffffff===               +++++               ===rrrrrrr###
  -40 ###fffffff===        CCCCCC +++++         DDDDD ===....3..###
  -30 ###rrrrrrr===        CC1CCC +++++         DD1DD ===....3..###
  -20 ###rrrrrrrb==        CCCCCC +++++         DDDDD ===rrrrrrr###
  -10 ###rrrrrrr===++++++++++++++o+++++o++++++++++++++===rrrrrrr###
    0 ###rrrrrrr===+++++~+++++++++++P+++++++++++++++++===fffffff###
   10 ###rrrrrrr===++++++++++++++o+++++o++++++++++L+++===ffF6fff###
   20 ###rrrrrrr=== CCCCC         +++++               ===fffffff###
   30 ###..5....=== CC2CC         +++++ BBBBBBB     U ===rrrrrrr###
   40 ###..5....=== CCCCC         +++++ BBB2BBB   UU  ===rrrrrrr###
   50 ###rrrrrrr===               +++++ BBBBBBB  U    ===rrrrrrr###
   60 ###rrrrrrr===       AAAAAAA ++~++         UEEEE ===fffffff###
   70 ###fffffff===       AAA2AAA +++++         EE1EE ===ffF7fff###
   80 ###ffF11ff===       AAAAAAA +++++         EEEEE ===fffffff###
   90 ###fffffff=========================================rrrrrrr###
  100 ###rrrrrrr=========================================rrrrrrr###
  110 ###rrrrrrrrrrffffffrrr...rrrrrrrrrffffffrrrrrrrrrrrrrrrrrr###
  120 ###rrrrrrrrrrffF9ffrrr...rrrrrrrrrfF8fffrrrrrrrrrrrrrrrrrr###
  130 ###rrrrrrrrrrffffffrrr.4.rrrrrrrrrffffffrrrrrrrrrrrrrrrrrr###
  140 #############################################################
  150 #############################################################
```

Legend:

- `#`: edge wall band (|x| or |z| ≥ 136), with tops at 18–26 (§7).
- `=`: ring street, a square annulus with 88 ≤ max(|x|,|z|) ≤ 102, 14 wide.
- `+`: avenues, 20 wide (|x| ≤ 10 or |z| ≤ 10, inside the ring).
- Sidewalks run from 10 to 14 off the avenue centreline and along the ring's inner
  edge (84..88). They are too thin for the sketch to show.
- `o`: base sandbag ring. `P`: `PlayerBase` at (0, 0).
- `.` and `1`–`5`: zombie alleys and their `ZombieSpawn` markers.
- `A`/`B`/`C`/`D`/`E`: inner buildings, by type (§4).
- `f`/`F…`: edge facade ruins. `r`: rubble yards between them, in front of the edge
  wall.
- `c`: burning car. `b`: fire barrel on the ring. `*`: B1 debris fire.
- `~`: craters. `U`: crashed bus. `L`: flickering street lamp.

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

**Facade ruins** (each 32 long, its back on the edge wall):

| Facade | x | z |
|---|---|---|
| F1 | −132..−100 | −136..−102 |
| F2 | −48..−16 | −136..−102 |
| F3 | −8..24 | −136..−102 |
| F4 | 56..88 | −136..−102 |
| F5 | 102..136 | −100..−68 |
| F6 | 102..136 | −8..24 |
| F7 | 102..136 | 56..88 |
| F8 | 16..48 | 102..136 |
| F9 | −88..−56 | 102..136 |
| F10 | −136..−102 | −72..−40 |
| F11 | −136..−102 | 64..96 |
| F12 | 102..136 | −136..−104 |

The rest of the belt (102..136) is **rubble yards**: debris on asphalt in front of
the edge wall.

**Alleys.** All run from the ring street (at 102) to the edge wall (at 136).

| Alley | Centre line | Run |
|---|---|---|
| Z1 | x = 35 | z −102 → −136 |
| Z2 | x = −65 | z −102 → −136 |
| Z3 | z = −35 | x 102 → 136 |
| Z4 | x = −35 | z 102 → 136 |
| Z5 | z = 35 | x −102 → −136 |

- The alley is 12 wide (±6) from 102 to 120.
- The **spawn pocket** is 18 wide (±9) from 120 to 136.

**Markers.**

- `ZombieSpawn`: 4 × 6 × 4 at y = 3, placed at Z1 (35, 3, −127), Z2 (−65, 3, −127),
  Z3 (127, 3, −35), Z4 (−35, 3, 127) and Z5 (−127, 3, 35).
- `PlayerBase`: (0, 3, 0).
- SpawnLocation: 6 × 1 × 6 at (0, 0.7, 4).

**Clearance zones** (binding; the Task 2 clearance test pins them). Within each
zone, the only parts allowed are:

- ground layers whose top is ≤ 0.2;
- the marker itself;
- invisible FX carriers (Transparency 1, CanCollide false).

There must be no wall, talus, rubble, prop, wreck or decorative part, collidable
or not. The zones are:

- every `ZombieSpawn`: a horizontal radius of **8 from the marker centre** (the
  4-wide box plus 6), from y 0 to 12;
- the SpawnLocation: a radius of **9 from its centre** (the 6-wide box plus 6),
  from y 0 to 12.

Check the geometry with worst-case jitter:

- **Pocket side walls** are at 9 from the alley centre line.
- **Back wall.** Its inner face is nominally at 136, but jitter can bring it to
  135.2 (§7). That is 8.2 from the marker centre.
- **Pocket mouth corner.** The pocket starts at 120 and the alley walls there are
  at ±6. From the marker box's edge, that corner is √(5² + 4²) = 6.4 away.

**Walk-in buildings:** C1, C2, B1 (ground floor only) and D1.

**Clear corridors.** No collidable part may have any point of its jittered
footprint inside these below y 9:

- the avenue centres, |x| ≤ 5 or |z| ≤ 5, out to the ring;
- the ring centre, 91 ≤ max(|x|,|z|) ≤ 99;
- the alley centres, ±4 from the centre line, from 102 to 136.

They connect the base to every spawn at least 8 wide. Route from the base to Z1:
north avenue, then the ring east to x = 35, then north into Z1. Every other alley
is reached the same way.

---

## 2. Lighting (`Lighting.Technology` in `default.project.json`)

**Technology: Future.** The whole mood rests on warm fire pools against cold
ambient light. Future is the only mode where PointLights give per-pixel falloff
and local shadows, so the pools read as light on brick instead of a flat tint. On
phones, Roblox scales Future down by graphics level: local-light shadows and later
local lights themselves are dropped on low quality. So a weak phone gets roughly
Voxel cost, and a mid-range one gets the full look. Our cap of at most 12 lights,
with only 4 shadowed, bounds the worst case.

Scripts can't write Technology. Set it in the project file's `Lighting` node as a
plain enum-name string: `"Technology": "Future"`. Rojo resolves enum names from
its reflection database. Don't use `{"Enum": "Future"}`: Rojo's explicit form
takes a number, not a name.

**Fallback** (phone checklist): if frame rate drops, first remove the Clouds, then
set Shadows=false on lights 2 and 4.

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
| EnvironmentSpecularScale | 0.5 |
| ExposureCompensation | −0.2 |
| GlobalShadows | true |
| ShadowSoftness | 0.3 |
| FogStart / FogEnd | 0 / 100000 (Atmosphere drives the fog) |

| Atmosphere | Value |
|---|---|
| Density | 0.36 |
| Offset | 0.22 |
| Color | (176, 148, 126) |
| Decay | (86, 80, 94) |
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
| Intensity | 0.35 |
| Size | 18 |
| Threshold | 0.95 |

Flames, Neon and the floodlight lens are above 1, so they bloom. Lit walls stay
below the threshold. If walls glow on the phone, raise Threshold in 0.05 steps up
to 1.1.

| SunRaysEffect | Value |
|---|---|
| Intensity | 0.05 |
| Spread | 0.55 |

Don't use a DepthOfFieldEffect.

- **Sky:** a `Sky` with default textures: SunAngularSize 16, MoonAngularSize 9,
  StarCount 0, CelestialBodiesShown true.
- **Clouds:** optional, under `workspace.Terrain`: Cover 0.72, Density 0.6,
  Color (128, 110, 104).

**Alley mood** (client, Task 3). While the camera is inside an alley rectangle
(including its pocket), from y 0 to 30, tween over 1.2 s (Quad, InOut) to the
values below. Tween back on exit.

| Property | Alley value |
|---|---|
| ColorCorrection.Brightness | −0.08 |
| ColorCorrection.Saturation | −0.42 |
| ColorCorrection.TintColor | (214, 224, 240) |
| Atmosphere.Density | 0.46 |

---

## 3. Ground

**Layer stack** (top faces; every layer at least 0.02 from the next; all at least
0.1 thick, the excess sunk):

| Layer | Top y | Thickness | Notes |
|---|---|---|---|
| Asphalt base tiles | 0.00 | 2 | 6 × 6 grid of 50 × 50 |
| Scorch rings | 0.02 | 0.1 | |
| Crater and pothole centres | 0.04 | 0.1 | |
| Cracks | 0.06 | 0.1 | |
| Alley cobblestone floor | 0.06 | 0.1 | Alleys only. Cracks, paint and patches are never placed in alleys. |
| Road paint | 0.08 | 0.1 | |
| Repair patches | 0.10 | 0.2 | |
| Puddles | 0.14 / 0.16 / 0.18 | 0.1 | Overlapping cylinders, each one step higher than the last |
| Base plaza slab | 0.20 | 0.4 | |
| Plaza cracks | 0.22 | 0.1 | |
| Interior floors | 0.30 | | Walk-in buildings; the D1 ash patch sits at 0.34 |
| Sidewalk slabs | 0.60 | | |
| Kerb stones | 0.64 | | |

Lifted slabs and glass shards are always tilted at least 2°, so they are never
coplanar with anything.

**Asphalt base tiles.** `Asphalt` (67, 64, 64), 15% lighter than the first draft,
for phone screens. V jitter ±6% per tile.

**Repair patches** (50). Rectangles 4–14 × 3–9, yaw 0 or 90 ± 4°. `Asphalt` in two
tones: (78, 76, 74) and (50, 49, 50).

**Road paint** (60 dashes). Faded lines on the avenue and ring centres: 0.6 × 4,
with an 8 gap. `Concrete` (168, 156, 112), V × U(0.75, 1.0). 40% are skipped and
20% are cut to 1.5–3 long.

**Cracks** (180 segments). Chains of 3–6 segments, each 0.3–0.7 wide × 3–9 long.
Each segment yaws ±15–35° from the last. `Basalt` (24, 23, 23). Spread them densely
around craters and slab edges.

**Lifted slabs** (120). Plates 5–12 × 0.6 × 4–10, with centre y 0.08 and a pitch
of 2–6°. `Asphalt` (74, 71, 68) ±8%. Collidable if over 6 long. Every point of a
lifted slab stays below 0.7, so it is stepped over, never blocking.

**Potholes** (16, never inside a corridor; 8 parts each):

- a dark centre: Cylinder, diameter 3–6, `Basalt` (22, 21, 21);
- 6 rim WedgeParts, 0.8–1.4 × 0.25–0.45 × 0.6–1.0, at r = 0.5 × diameter, facing
  out, `Asphalt` (78, 75, 72), non-collidable;
- a puddle in 60% of them.

**Craters** (4; 27 parts each). The rim wedges are **non-collidable**, so they
never block a corridor.

Positions, each checked against the footprints (the scorch radius is at most 11):

| Crater | Where |
|---|---|
| (−62, 0) | W avenue |
| (0, 60) | S avenue |
| (−30, −62) | Lot between A1 and the N avenue sidewalk. Scorch spans x −41..−19, so it clears A1 (≤ −48), C1 (z ≥ −42) and the sidewalk (≥ −14). |
| (72, −66) | Lot east of B1. Scorch spans x 61..83 and z −77..−55, so it clears B1 (≤ 54), D1 (z ≥ −42) and the ring (≥ 88). |

| Part | Spec |
|---|---|
| Rim (12 segments) | Back-to-back WedgePart pairs, each 3–4 wide × 0.8–1.4 high × 2.5 deep, at r = 6–8 |
| Rim materials | `Asphalt` (74, 71, 66) inside, `Ground` (74, 64, 54) outside |
| Centre | Cylinder, diameter 10–14, `Slate` (30, 28, 27) |
| Scorch ring | Cylinder, diameter 18–22, `Basalt` (36, 33, 31) |
| Puddle | One, in the centre |

**Puddles** (30 sites, 1–3 cylinders each; budgeted at 60 parts). Diameter 3–9.
`SmoothPlastic` (30, 34, 40), Reflectance 0.3, Transparency 0.

**Sidewalks.** They run along the 8 avenue edges (each 68 long, from the plaza at
20 to the ring at 88) and along the ring's inner edge (4 × 176, minus 4 avenue
mouths of 28 = 592). That is 1,136 studs in total.

- **Slabs.** `Pavement` (130, 126, 120), 4 × 0.6 × 8, with a 0.1 gap. Each tilts
  0–2°. 10% sink 0.2 and pitch 4°.
- **Kerbs.** `Concrete` (148, 144, 136), 0.8 × 0.64 × 8.
  - 20% are replaced by a 1–1.5 gutter chunk.
  - 15% yaw 6–18° and drop 0.2.
  - Where a wreck straddles the kerb, its kerbs are omitted.

---

## 4. Buildings

These rules apply to every building:

- **Storeys** are 12 high (B is 13).
- **Outer walls** are 2 thick and **slabs** 1.2 thick.
- **Facade bays** are 8 wide (a 4-wide pier and a 4-wide window).
- **Windows** are 4 × 5, with the sill at 3.5.
- **Visible faces** (those facing an avenue, the ring, a lot or a sidewalk) are
  built per bay per storey from 3 parts: a pier (4 × 12 × 2), an under-sill panel
  (4 × 3.5 × 2) and a lintel panel (4 × 3.5 × 2). These leave real holes.
- **Back faces** (against another building, the edge wall or nothing visible) are
  **one solid slab per storey**, with a broken top.
- **Void box.** Non-walk-in buildings get one, inset 2.5 from the outer walls,
  `Basalt` (16, 15, 15).
- **Soot plates.** `Slate` (30, 28, 27), 4.6 × U(2, 3.2) × 0.15, at the outer face
  + 0.08. They go above 30% of windows and all top-storey windows, within the
  cap.
- **Broken tops:**
  - On the top two storeys, each pier is cut by U(0, 10) in 2-stud steps.
  - 40% of broken piers get a WedgePart cap (4 × U(1.5, 3) × 2) sloping toward
    the collapse.
  - Broken corners get a CornerWedgePart (2–3 cube).
  - Adjacent tops are never equal: if two match, change one by 1–2.
- **Collapse cone.** One corner. Remove bays where
  `storey_index ≥ 1 + floor(distance_from_corner / 8)`. The cut slab at the
  collapse edge **hangs**: it hinges at the last standing wall line and rotates
  U(14, 28)° down. Size 12–20 × 1.2 × 8–12.
- **Exposed steel** at each broken slab edge:
  - I-beams: web 0.3 × 1.4 × L plus 2 flanges 1.2 × 0.2 × L, with L 4–9 of
    overhang, drooping 5–20°. `CorrodedMetal` (88, 62, 48).
  - Rebar: Cylinders 0.2 × 1.5–4, 0.8 apart, at U(3, 12)° off the slab plane and
    ±10° yaw. `CorrodedMetal` (96, 58, 40).
- **Walk-in buildings.** Interior floor `Concrete` (84, 80, 76). Doorways 8 × 9.
  An 8-wide clear route inside.
- **Part caps.** Each building has a hard cap, and the cap counts everything in
  that building: walls, slabs, steel, soot, interior props, its fire or ember
  part, its void box. If the generator goes over, it drops parts in this order:
  1. soot plates;
  2. sills;
  3. cornice segments;
  4. wedge caps beyond 4.

  The breakdowns below are for a mid-range draw.

### Type A: Brick tenement (A1, A2; facades F1, F4, F9, F11). Cap 130.

| Item | Value |
|---|---|
| Footprint | 24–34 × 22–32 |
| Height | 3 storeys |
| Walls | `Brick` (118, 62, 46); per-part pick from (104, 56, 44), (118, 62, 46) and (138, 82, 62) |
| Sills and lintels | `Concrete` (150, 142, 128), 4.4 × 0.6 × 2.4, 0.2 proud. Front face only, upper storeys only. |
| Cornice | `Concrete` (140, 134, 124), 0.8 high, 0.3 proud, at the floor lines, with 40% of segments missing |
| Base course | `Concrete` (92, 88, 84), 2 high |
| Slabs | `Concrete` (108, 104, 100) |

Breakdown for 32 × 26 (4 + 3 + 3 visible bays per storey):

| Parts | Count |
|---|---|
| Visible walls: 10 × 3 storeys × 3, minus 18 for the collapse | 72 |
| Back wall, 1 per storey | 3 |
| Slabs: 2, plus 1 hanging | 3 |
| Void box | 1 |
| Sills | 8 |
| Cornice | 4 |
| Wedge caps | 6 |
| Corner wedges | 2 |
| Soot plates | 10 |
| I-beams, 2 × 3 | 6 |
| Rebar | 5 |
| Base course | 3 |
| **Total** | **123** |

### Type B: Concrete office frame (B1 walk-in ground floor, B2; facades F2, F5, F12). Cap 110.

| Item | Value |
|---|---|
| Footprint | 30–36 × 26–32 |
| Height | 4 storeys of 13 |
| Columns | 2 × 2, **one part per column, full height**, cut by the damage. 8 spacing on the perimeter, 16 inside. `Concrete` (120, 116, 110). |
| Spandrels | 8 × 2.5 × 1.6, `Concrete` (126, 122, 116) |
| Slabs | 1.4 thick, 0.6 overhang, `Concrete` (110, 106, 102) |
| Pancaked top | The top slab breaks into 3–4 pieces at U(8, 30)° |
| Glass remnants | 20% of bays keep 2–3 WedgePart shards, 0.8–2.5 × 1–3 × 0.1, `Glass` (70, 82, 88), Transparency 0.4, Reflectance 0.2 |
| Stair core | 8 × (height − U(4, 12)) × 10, `Concrete` (100, 96, 92) |
| B1 ground floor | Open, walk-in from the avenue. The debris fire is at (36, 0, −62): a fire part plus 4 chunks. |

Breakdown for 34 × 28:

| Parts | Count |
|---|---|
| Columns | 18 |
| Spandrels: 16 bays × 3, minus 12 | 36 |
| Slabs: 3 + 4 | 7 |
| Glass | 8 |
| Stair core | 1 |
| Roof I-beams, 3 × 3 | 9 |
| Edge I-beams, 2 × 3 | 6 |
| Rebar | 6 |
| B1 fire pile | 5 |
| **Total** | **96** |

### Type C: Collapsed shopfront (C1, C2, walk-in). Cap 90.

| Item | Value |
|---|---|
| Footprint | 22–28 × 20–26 |
| Height | 2 storeys |
| Ground floor | `Concrete` (98, 94, 90). 2 shop openings, each 16 × 9. |
| Shutters | One half-down: `CorrodedMetal` (86, 82, 78), 8 × 3 × 0.3, at 6°. The other is torn: 2 slats hang at 25°. |
| Sign | `Metal` (60, 64, 70), 16 × 2.5 × 0.4, rolled 9°. Paint strip `SmoothPlastic` (140, 52, 44) at V × 0.6, 12 × 0.8 × 0.1. |
| Upper storey | `Sandstone` (150, 132, 108), with 30% of panels `Brick` (118, 62, 46) |
| Roof | Half has fallen in as a slab 14 × 1.2 × 10 at 22°. Its high end is 4 below the wall top. |
| Interior | Counter `WoodPlanks` (96, 72, 50), 10 × 3.2 × 2. 2 shelves `WoodPlanks` (84, 64, 46), 6 × 7 × 1.2, at 20° and 70°. Scraps `Fabric` (80, 74, 66), 1 × 0.1 × 1.5. 1 ember pile part `Basalt` (40, 30, 26), 2 × 0.6 × 2, which carries the ember light. |

Breakdown:

| Parts | Count |
|---|---|
| Ground-floor walls: front 4, sides 2 × 9, back 1 | 23 |
| Upper walls: front 9, sides 18, back 1, minus 6 | 22 |
| Slab, fallen slab and remaining roof | 3 |
| Shutters and sign | 5 |
| Counter, shelves and scraps | 7 |
| Interior floor | 1 |
| Wedge caps | 4 |
| Soot plates | 4 |
| Steel: rebar 4 + I-beam 3 | 7 |
| Ember pile | 1 |
| **Total** | **77** |

### Type D: Burnt timber-and-brick house (D1, walk-in). Cap 60.

| Item | Value |
|---|---|
| Height | 18 to the ridge |
| Lower walls | `Brick` (96, 52, 40), 5 high, 2 segments per face around the door gap, sooted to V × 0.6 at the top |
| Posts | `WoodPlanks` (44, 34, 28), 1 × 12 × 1 at 6 spacing, 30% snapped at U(4, 9) |
| Rafters | `Basalt` (30, 27, 25), 0.6 × 0.6 × 14 at 30°, 3 of them fallen at 40–60° |
| Roof panels | `Slate` (54, 52, 56), 6 × 0.3 × 8 at 28–35°, 40% missing |
| Ash floor | `Ground` (46, 42, 40), top 0.34 |

Breakdown: 15 posts, 8 lower walls, 12 rafters, 7 panels, 3 fallen rafters,
1 ash floor and 6 interior chunks, for a total of **52**.

### Type E: Pancake collapse (E1; facades F3, F6, F7, F8, F10). Cap 40.

| Item | Value |
|---|---|
| Slabs | 4–5 stacked, `Concrete` (108, 104, 100), each 20–28 × 1.4 × 18–24, tilted U(3, 12)°, offset 1–3 |
| Column stubs | 2 × U(1, 3) × 2, between the slabs |
| Top slab | Droops at 18° |
| Height | 18–22 |
| Rebar | A fringe on the street-facing edges |

Breakdown: 5 slabs, 10 stubs, 1 droop and 12 rebar, for a total of **28**.

### Facade ruins (F1–F12). Cap 50 each.

Each is a 32-long street face of type A, B or E: 2 storeys (24 high), lowest
silhouette point 18. Returns are 8 deep, **one solid part per storey per side**.
Not walk-in; the ground openings are covered by the void box.

A-style breakdown:

| Parts | Count |
|---|---|
| Bays: 4 × 2 × 3 | 24 |
| Returns | 4 |
| Wedge caps | 4 |
| Corner wedges | 2 |
| Void box | 1 |
| Soot plates | 4 |
| Rebar | 4 |
| Cornice | 2 |
| **Total** | **45** |

The E style comes to 25.

---

## 5. Rubble kit

**Placement rules** (in priority order):

1. **Clearance zones and corridors.** Drop any piece that enters a clearance
   zone. Drop any collidable piece that enters a corridor (§1).
2. **Size.** Pieces over 2.5 are collidable. Within 10 studs of the edge wall,
   collidable rubble tops out at 3.
3. **Clipping.** A collapse cone is clipped at the first corridor edge and at any
   clearance zone. Pieces past the clip are not placed.

| Piece | Size | Material / colour | Placement |
|---|---|---|---|
| Concrete chunk | 1.0–3.5 per axis, at most a 2:1 aspect | `Concrete` (118, 114, 108) ±10%; 25% `Slate` (96, 94, 92) | Shapes: 60% Block, 30% WedgePart, 10% CornerWedgePart. Under 1.5: fully random rotation. Larger: random yaw and 5–35° pitch and roll, sunk 25–40%. |
| Broken slab | 4–10 × 0.8–1.4 × 3–7 | `Concrete` (110, 106, 102) | Leans at 8–35°, the low edge buried 0.5 |
| I-beam | L 8–18 (web plus 2 flanges, 3 parts) | `CorrodedMetal` (86, 60, 46); 30% `Metal` (70, 66, 62) | Lying at 3–15°, or leaning at 25–50° |
| Rebar | 0.2 diameter × 2–6 | `CorrodedMetal` (94, 56, 38) | Fans ±12° |
| Brick pile | Core: 2 WedgeParts back-to-back, 4–8 × 1.5–3 (slope ≤ 35°). 6 bricks, 1–2 × 0.6–1 × 0.8–1.4. | `Brick` (118, 64, 48); core `Ground` (88, 70, 58) | Bricks on the core at random yaw and 0–25° tilt |
| Glass shard | WedgePart 0.3–1.2 × 0.1 × 0.3–0.9 | `Glass` (90, 104, 108), Transparency 0.35, Reflectance 0.25 | Tilted 2–10°, under B and C facades |
| Planks | 0.3 × 0.8 × 4–8 | `WoodPlanks` (92, 70, 50) | Crossed, at 5–30° |
| Cloth/paper | 1–2 × 0.1 × 1–2 | `Fabric` (80, 74, 66) | In the gutters |

**Fixed counts** (these replace the per-stud density in the first draft):

- **Collapse cones** (14): one per inner building (8), plus 6 facades (F1, F3, F5,
  F8, F9, F11). Each has exactly 22 parts:
  - 1 brick pile (2 core + 6 bricks = 8);
  - 1 slab with 2 rebar (3);
  - 1 I-beam (3);
  - 8 chunks.

  Each cone reaches 0.6–1.0 × the missing height out from the wall, then is
  clipped. Chunk size runs from 1.5–3.5 at the wall to 1.0–1.5 at the tip.
- **Wall-base skirts:** 3 chunks per standing visible face, within 1.5 of the
  wall. That is 32 inner faces, 12 facade faces and 10 alley walls, for
  (32 + 12) × 3 + 10 × 2 = 152 parts.
- **Scatter clusters** (30): 5 pieces each, at kerbs, around wrecks, in rubble
  yards. 150 parts.
- **Glass:** 30 shards.

---

## 6. Fire, smoke, lights and flicker

### Light sources (11 of 12)

| # | Where | Type | Colour | Brightness | Range | Shadows |
|---|---|---|---|---|---|---|
| 1 | Burning car (−10, 3, −62) | PointLight | (255, 138, 62) | 2.8 | 24 | true |
| 2 | Base fire barrel (−10, 4, 10) | PointLight | (255, 138, 62) | 2.2 | 20 | true |
| 3 | Ring fire barrel (−100.5, 4, −16) | PointLight | (255, 138, 62) | 2.2 | 18 | false |
| 4 | Bus engine fire (81, 3, 30) | PointLight | (255, 138, 62) | 2.5 | 22 | true |
| 5 | B1 debris fire (36, 3, −62) | PointLight | (255, 132, 56) | 2.0 | 20 | false |
| 6 | Base floodlight | SpotLight | (255, 238, 212) | 3.5 | 60 | true |
| 7 | Street lamp (72, 16, 12) | PointLight | (196, 210, 232) | 1.2 | 20 | false |
| 8 | C1 ember pile | PointLight | (255, 120, 60) | 1.2 | 14 | false |
| 9 | C2 ember pile | PointLight | (255, 120, 60) | 1.2 | 14 | false |
| 10 | Z1 dying lamp (alley wall, y 12, at 110 along the alley) | PointLight | (150, 170, 200) | 0.6 | 14 | false |
| 11 | Z4 dying lamp (same placement) | PointLight | (150, 170, 200) | 0.6 | 14 | false |

The floodlight SpotLight uses Angle 75 and Face Front. It aims toward the
south-east at a pitch of −40°.

- The ring fire barrel sits on the ring's outer edge (corridor edge at 99, barrel
  radius 1).
- The base barrel's edge is 6.6 from the SpawnLocation box.

### FX sources (11 of 12)

- **Sources 1–5:** the 5 fire parts, each carrying Fire, Smoke and embers.
- **Sources 6–10:** 5 alley fog emitters.
- **Source 11:** the client dust emitter.

### Fire settings

| Source | Fire.Size | Fire.Heat | Fire.Color | Fire.SecondaryColor | Smoke.Size | Smoke.Opacity | Smoke.RiseVelocity | Smoke.Color |
|---|---|---|---|---|---|---|---|---|
| Barrel (2, 3) | 5 | 9 | (255, 128, 48) | (255, 64, 16) | 5 | 0.14 | 5 | (46, 42, 40) |
| Car (1) | 9 | 13 | (255, 128, 48) | (255, 64, 16) | 10 | 0.22 | 7 | (34, 32, 31) |
| Bus (4) | 7 | 11 | (255, 128, 48) | (255, 64, 16) | 9 | 0.20 | 6 | (36, 34, 32) |
| Debris (5) | 6 | 8 | (255, 120, 44) | (240, 60, 14) | 7 | 0.12 | 4 | (48, 44, 42) |

Fire and Smoke both use TimeScale 1.

- **Fire barrels** have a dark centre disc, `Basalt` (24, 22, 20). The fire part
  sits 0.3 below the rim.
- **The car's** fire sits in the engine bay.

**Ember ParticleEmitter** (one on each fire part):

| Property | Value |
|---|---|
| Texture | `rbxasset://textures/particles/sparkles_main.dds` |
| Rate | 5 |
| Lifetime | (1.2, 2.6) |
| Speed | (2, 5) |
| SpreadAngle | (20, 20) |
| EmissionDirection | Top |
| Size | {0: 0.18, 1: 0} |
| Transparency | {0: 0, 0.7: 0.2, 1: 1} |
| Color | (255, 170, 70) → (255, 70, 20) |
| LightEmission | 1 |
| LightInfluence | 0 |
| Acceleration | (0.8, 1.5, 0.4) |
| Drag | 0.8 |

### Flicker curve (client, Task 3)

This applies to lights 1–5, 8 and 9. Update at 30 Hz. Each light has seeded
phases φ1..φ3 ∈ [0, 2π).

```
f(t) = 0.80 + 0.09·sin(2π·1.7·t + φ1) + 0.06·sin(2π·4.3·t + φ2) + 0.05·sin(2π·9.1·t + φ3)
gust: every U(2.5, 6.0) s, g drops 1 → 0.6 over 0.06 s, then returns 0.6 → 1 over 0.30 s (Quad Out)
Brightness = base · f · g
Range      = baseRange · (0.94 + 0.06 · f)
Color      = lerp((255,112,40), (255,160,80), clamp((f·g − 0.6) / 0.5, 0, 1))
```

**Street and alley lamps (sputter).**

1. On for U(0.8, 4) s.
2. Then 2–5 blinks, each on for U(0.04, 0.09) s and off for U(0.05, 0.15) s.
3. Every 4th cycle, stay off for U(1, 3) s.

Alley lamps run at 2× the period and half the on-time. While a lamp is on, its
lens is `Neon` in the light colour. While it is off, the lens is `Glass`
(40, 44, 48).

**Floodlight.** It stays steady, and dips to 0.92 for 0.1 s every U(8, 15) s.

### Alley fog emitter

An invisible part (Transparency 1, CanCollide/CanQuery/CanTouch false), 10 × 1 ×
30, at y 0.5, along the alley centre.

| Property | Value |
|---|---|
| Shape | Box |
| ShapeStyle | Volume |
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

---

## 7. Edge walls (band |x| or |z| from 136 to 150)

**Position.** The **inner face** of the lower course is on the line |coord| = 136.
Blocks sit outward from it, toward 150. With jitter (yaw ±3° on an 11-long
block is ±0.3; roll ±2° on 16 high is ±0.56), the face never comes inside 135.2.

**Lower course.** Blocks 11 long (10 effective, overlapping 1) × 14–18 high ×
6–8 thick. They alternate `Concrete` (104, 100, 96) and `Brick` (102, 58, 44).
Perimeter: 4 × 272 = 1,088 studs, so **109 blocks**.

**Upper course.** **Exactly 1 block per lower block** (109). Size 5–9 × 4–8 ×
4–6, tilted U(4, 12)°, offset ±1.5 along the wall. Its inner face is at or
behind 136.5. Material is `Concrete` (96, 92, 88) or `Slate` (80, 78, 76). Tops
come out at 18–26.

**Silhouette.**

- One CornerWedgePart or WedgePart cap for every 2 blocks: **55**.
- No two adjacent tops within 1 stud of each other.
- Every 30 studs, one stub sticks up 3–6 at 10–30°: **36**. It is a single
  `CorrodedMetal` I-beam-proportioned block, 0.6 × 1.4 × 6.

**Talus.** One WedgePart per 24 studs on the inner face, 6–10 wide × 2–3 high ×
4–6 deep, collidable only if at most 3 high. **None in alleys or spawn
pockets**, and none in any clearance zone. (1,088 − 5 × 18) / 24 ≈ **42**.

The tops stay ≥ 15 above any collidable surface within 10 studs.

**Hidden barrier.** 4 invisible parts (Transparency 1, CanCollide true,
CanQuery false) at |coord| = 150, each 300 × 80 × 2.

**Edge wall total:** 109 + 109 + 55 + 36 + 42 + 4 = **355**.

---

## 8. Zombie alleys (×5)

| Item | Value |
|---|---|
| Plan | 12 wide (±6) from 102 to 120; spawn pocket 18 wide (±9) from 120 to 136 |
| Side walls | 22–30 high. `Brick` (78, 46, 38) alternating with `Basalt` (48, 46, 46), V × 0.75. **The alley face is fixed on its line:** no yaw, and lean only away from the alley. Each side is 3 blocks plus 3 cap wedges in the alley section, and 1 block in the pocket. |
| Floor | `Cobblestone` (60, 58, 56), 2 parts: 12 × 0.1 × 18 and 18 × 0.1 × 16, top 0.06. Plus 2 puddles. |
| Overhead (above y 14, outside the corridor rule) | 2 sagging I-beams across at y 15–18, tilted 4–8°. 1 tarp, `Fabric` (52, 58, 50), 12 × 0.2 × 8 at y 16, tilted 10°. |
| Fire escape | `DiamondPlate` (70, 66, 62) platform, 6 × 0.3 × **1.8**, at y 10–12, hanging at 15°, flush to the wall. 2 rails, `CorrodedMetal`, 0.2 × 8 × 0.2. |
| Cables | 3, each 2 segments, Cylinder 0.15, `Fabric` (20, 20, 22) |
| Skip bins (Z2 and Z4 only) | Replace the first draft's dumpsters. `CorrodedMetal` (52, 74, 58), 6 long × 3 high × **1.8 deep**, back face 0.1 off the wall, **no jitter**. Placed at 106–112 along the alley, outside the pocket. They occupy 0.1–1.9 from the wall, inside the outer 2. 4 parts: body, lid and 2 wheels. |
| Lamps | Z1 and Z4: a fixture and a lens (2 parts) |
| Fog | One emitter in every alley (an invisible carrier) |

Per alley: 2 floor + 2 puddles + 6 beam + 1 tarp + 3 fire escape + 6 cables +
12 side walls + 2 pocket walls = **34**. Plus 2 lamps × 2 = 4. Total
5 × 34 + 4 = **174**. (The skip bins are counted in §9.)

---

## 9. Wrecks and props

**Placement rule for every wreck:** its whole jittered footprint must lie outside
the corridors and clearance zones. Cars go on lots, in rubble yards, or straddle
a kerb. Their yaw off the street axis is U(10, 40)° on lots and U(0, 6)° when
straddling a kerb.

### Burnt car (6 burnt, 3 rusted; 20 parts each)

- **The burning car** is at (−10, 0, −62), straddling the N avenue's west kerb,
  with yaw U(0, 6)° and roll 4° off the kerb. Its nearest point is at x −6.2,
  outside the |x| ≤ 5 corridor.
- **Burnt palette per part:** rust (98, 56, 36), lerped toward char (38, 34, 32)
  by U(0.3, 0.8). Roof patches (150, 140, 128).
- **Rusted cars:** paint (92, 104, 112), (128, 112, 90) or (110, 46, 40) at
  V × 0.7, `Metal`. Glass (60, 70, 72), Transparency 0.5, with 50% missing.

| # | Part | Size | Material / colour / pose |
|---|---|---|---|
| 1 | Lower body | 13 × 1.6 × 6.2, centre y 1.5 | `CorrodedMetal`, burnt palette |
| 2 | Hood | 3.6 × 0.4 × 6 | Popped 25° on 1 in 3 cars |
| 3 | Trunk lid | 3 × 0.4 × 6 | Tilted 4° |
| 4–5 | Bumpers | 0.6 × 0.8 × 6.4 | `Metal` (48, 46, 44); one end dropped 8° |
| 6–7 | A-pillars | 0.35 × 2.4 × 0.35 | Raked 30° |
| 8–9 | C-pillars | 0.35 × 2.4 × 0.35 | Raked 20° |
| 10 | Roof | 6 × 0.3 × 5.8 | Down 0.3, tilted 3° |
| 11–14 | Wheel rims | Cylinder 0.9 long × 2.2 diameter | `Metal` (44, 42, 40) |
| 15 | Door | 4 × 2 × 0.3 | Open, yaw 35°, sagging 6° |
| 16–17 | Seat frames | 2 × 1.6 × 5 | `Basalt` (28, 26, 25) |
| 18 | Engine block | 2.4 × 1.4 × 3 | `Basalt` (32, 30, 28) |
| 19 | Windscreen shard | Small wedge | `Glass` (60, 70, 72), Transparency 0.5 |
| 20 | Grille bar | 0.4 × 0.8 × 5 | `Metal` (34, 32, 30) |

Pose: roll 4° on its rims.

### Crashed bus (46 parts) in the SE lot

| Item | Value |
|---|---|
| Size | 36 × 10 × 9 |
| Paint | `Metal` (150, 118, 56); 30% of panels rust `CorrodedMetal` (106, 62, 40); front quarter char (40, 34, 32) |
| Parts | Floor, 2 skirts, 18 pillars (0.5 × 3.6 × 0.4), 3 roof sections, front, rear, 2 windscreen frames, 6 rims, 6 seat frames, 2 bumpers, a destination box and 1 door |
| Roof | One section missing, one peeled up 20° |
| Pose | Centre (72, 4.5, 44). Its long axis runs from the tail at (82, 30) to the nose at (62, 59): yaw about 34° off the Z axis. Roll 8°, nose pitched −4°, nose in E1's NW debris cone. |
| Clearances | Its footprint stays inside x 57..87 and z 25..63, which clears B2 (x ≤ 52), the ring (≥ 88) and the E avenue corridor (\|z\| ≤ 5). |
| Fire | At the tail (81, 3, 30) |

### Sandbags

- **Bag:** 3.0 × 1.0 × 1.6 (±0.15 per axis), `Fabric` (140, 122, 90) ±8%.
- **Courses:** brick-stagger, with course centres at y 0.65, 1.6 and 2.55. Each
  course is inset 0.15. Yaw ±5°, roll ±3°, ends overlapping 0.2.
- **Checkpoints** (2; 20 parts each): 6 bags × 3 courses plus 2 loose bags.
  **They run parallel to the street**, centred 7.5 off the centreline. The N
  checkpoint is at (−7.5, z −40), running along z. The E checkpoint is at
  (40, 7.5), running along x. Each spans 6.7..8.3 off the centreline, so it is
  clear of the corridor.

### Barrels (24; 8 lying)

| Item | Value |
|---|---|
| Drum | Cylinder 2.8 × 2 |
| Rims | 2, Cylinder 0.15 × 2.1, `Metal` (60, 58, 56) |
| Colours | `CorrodedMetal` in rust (104, 60, 38), blue (54, 70, 88) or red (110, 44, 36) |
| Lying | Yaw U(0, 360), with a 6–20° roll |
| Fire barrels | (−10, 10) in the base and (−100.5, −16) on the ring's outer edge |

All barrels obey the placement rule.

### Dumpsters (3 full-size; 7 parts each)

- **Body:** `CorrodedMetal` (52, 74, 58), 6 × 3.6 × 4.
- **Lid:** 6 × 0.2 × 4, open 35°.
- **Other parts:** 2 handles and 3 casters (tilted 3°).

**Placed against walls, away from corridors:**

- (−33, 0, −45), against C1's north wall;
- (70, 0, −45), against D1's north wall;
- (36, 0, 53), against B2's south wall.

The 2 alley skip bins (§8) are 4 parts each.

### Street lights

**6 standing, dead** (4 parts each): a pole (Cylinder 18 × 0.6, `Metal`
(70, 72, 74), leaning 1–5°), an arm (4 × 0.3 × 0.3), a head (2 × 0.6 × 1) and a
dark lens (`Glass` (40, 44, 48)). They stand on the sidewalks.

**1 fallen** (5 parts): it lies along the W avenue's sidewalk, on rubble at 6°,
with a snapped stub 1.2 high. It stays out of the corridor.

**The flickering lamp** (light #7) is one of the standing six.

### Traffic lights (2, dead; 6 parts each)

These stand on the sidewalk corners at the N and S avenue/ring junctions.

| Part | Spec |
|---|---|
| Pole | 14 × 0.6 |
| Arm | 10 × 0.4 × 0.4, sagging 8°, out over the road (above y 9) |
| Housing | 1.2 × 3.6 × 1.2, `Metal` (36, 38, 32) |
| Lenses | 3 dead `Glass`: (40, 12, 10), (44, 36, 10) and (10, 36, 20) |

---

## 10. Base (centre)

| Item | Value |
|---|---|
| Plaza slab | 40 × 0.4 × 40, top 0.20, `Concrete` (96, 92, 88) ±6%, plus 6 cracks (top 0.22) |
| Sandbag ring | Octagon, radius 17 to the bag centre line, 3 courses. 40% of the ring has a 4th course. 4 gaps of 10 on the avenue axes. 76 bags. |
| Floodlight tower | At (−8, 0, −8). 4 legs, `Metal` (74, 76, 78), 0.5 × 16 × 0.5, on a 3 × 3 square. 4 X-braces. A platform, `DiamondPlate` (80, 80, 82), 4 × 0.4 × 4 at y 16. A housing, `Metal` (40, 42, 44), 3 × 2 × 1.6. A lens, `Neon` (255, 240, 214), 2.6 × 1.6 × 0.2. |
| Generator | `Metal` (70, 82, 58), 4 × 3 × 2.6, plus a cable (Cylinder 0.2, `Fabric` (20, 20, 22)). The tower and generator together are 16 parts. |
| Fire barrel | (−10, 4, 10) |
| Crates (19) | 8 crates, `WoodPlanks` (126, 98, 64), 4 or 3 cube, stacked 2 high with yaw ±12°. 4 ammo boxes, `Metal` (66, 76, 52), 2.6 × 1.2 × 1.2. 2 pallets, `WoodPlanks` (110, 86, 58), 4 × 0.5 × 4. 1 tarp, `Fabric` (70, 76, 60), 6 × 0.2 × 5. 4 jerry cans, `Metal` (104, 40, 34), 1 × 1.4 × 0.6. |
| Crate placement | Against the inside of the sandbags, ≥ 3 from any ring gap edge, and outside the SpawnLocation clearance zone (radius 9 around (0, 4)) |
| SpawnLocation | 6 × 1 × 6 at (0, 0.7, 4), `Concrete` (96, 92, 88), Neutral |
| PlayerBase | At (0, 3, 0) |

---

## 11. Dust and ash (client, one emitter)

This is an anchored, invisible, non-colliding client part, 70 × 24 × 70. Every
0.5 s, move it so it is centred 6 studs above the camera focus. It is not part
of the map count.

| Property | Value |
|---|---|
| Shape | Box, Volume |
| Texture | `rbxasset://textures/particles/smoke_main.dds` |
| Rate | 18 |
| Lifetime | (6, 10) |
| Speed | (0.2, 0.8) |
| SpreadAngle | (180, 180) |
| Acceleration | (0.5, −0.25, 0.2) |
| Drag | 0.6 |
| Size | {0: 0.07, 1: 0.10} |
| Transparency | {0: 1, 0.15: 0.45, 0.85: 0.55, 1: 1} |
| Color | (196, 178, 158) → (150, 146, 144) |
| RotSpeed | (−40, 40) |
| LightInfluence | 0.6 |
| LightEmission | 0 |
| LockedToPart | false |

---

## 12. Part budget (recounted from the rules above)

| Category | Arithmetic | Parts |
|---|---|---|
| Ground: tiles, patches, paint, cracks, lifted slabs | 36 + 50 + 60 + 180 + 120 | 446 |
| Ground: potholes, craters, puddles | 16 × 8 + 4 × 27 + 30 × 2 | 296 |
| Sidewalks and kerbs | 1,136 / 8 = 142 slabs + 142 kerbs | 284 |
| Inner buildings (at caps) | A 2 × 130 + B 2 × 110 + C 2 × 90 + D 60 + E 40 | 760 |
| Facade ruins (at caps) | 12 × 50 | 600 |
| Edge wall | 109 + 109 + 55 + 36 + 42 + 4 | 355 |
| Rubble | cones 14 × 22 + skirts 152 + scatter 30 × 5 + glass 30 | 640 |
| Cars and bus | 9 × 20 + 46 | 226 |
| Barrels, dumpsters, skip bins | 24 × 3 + 3 × 7 + 2 × 4 | 101 |
| Street and traffic lights | 6 × 4 + 5 + 2 × 6 | 41 |
| Checkpoints | 2 × 20 | 40 |
| Base | plaza and cracks 7 + bags 76 + tower 16 + crates 19 + spawn 1 | 119 |
| Alleys | 5 × 34 + 2 × 2 | 174 |
| Alley fog carriers | 5 | 5 |
| Markers | 5 ZombieSpawn + 1 PlayerBase | 6 |
| **Total** | | **4,093** |

Buildings are counted at their caps, not their mid-range breakdowns (123, 96, 77,
52, 28, 45). So 4,093 is the ceiling if every category stays at or under its row,
and it is 607 under the 4,700 target and 907 under 5,000.

The Task 2 budget test should assert each row as a per-category cap, not only the
total. If the builder still overflows, cut in this order:

1. cracks, down to 120;
2. scatter clusters, down to 20;
3. paint, down to 30.

Never cut the broken tops, the steel or the collapse cones.

**Caps:** 11 of 12 lights and 11 of 12 FX sources. `Workspace.StreamingEnabled`
= true.
