# Untitled RPG: arena, models, combat numbers, animation, HUD and FX notes (designer)

Companion to `2026-12-15-rpg-combat-design.md` (every "Hard constraint" there binds the numbers below) and
`../plans/2026-12-15-rpg-combat.md` (Task 1). Format follows the Zombie Ruins notes.

Units are studs. The R15 avatar is about 5.4 studs tall, walks at 16 studs/s and jumps 7.2 studs (JumpPower 50).
Colours are `Color3.fromRGB`, written `r,g,b`. Materials are `Enum.Material.<Name>` (Roblox has no leather: leather is
`Fabric`). Angles in degrees. No meshes, no SpecialMesh, no decals, no textures, no sounds. The scene is a stone
courtyard on a warm evening, deliberately **bright enough to read** (the zombie map was too dark): every lit
surface should land between about 90 and 200 on a 0-255 screenshot, never below 55.

Tokens used in the part tables (same as the guns notes): `Cyl` = Part with `Shape=Cylinder` (Size.X is the
length; Y and Z are the diameter); `Ball` = `Shape=Ball`; `Wedge` = `WedgePart` (tall face at +Z); `V` =
`CFrame.Angles(0,0,rad(90))` turns a Cylinder so its length lies along Y; `Y90` = `CFrame.Angles(0,rad(90),0)` turns
it so its length lies along Z; `rx(d) rz(d) ry(d)` = rotation about that axis in degrees. `part.CFrame = parent *
CFrame.new(x,y,z) * pose`. Offsets are `x, y, z`.

**Flags on every prop and model part** unless a table says otherwise: `Anchored` true for the arena, false (welded)
for worn and held parts, `CanTouch=false`, all surfaces Smooth. Held and worn parts also use `CanCollide=false,
CanQuery=false, CastShadow=false, Massless=true`. **All wall decoration** (torch brackets, banner rods and cloth, gate
bars, merlons' rims) is `CanCollide=false` so nothing on a wall can be stood on (see 1.9).

---

## 1. Arena ("Training Yard")

World origin is the centre of the courtyard; the floor top is y = 0; +Z is south (the safe zone), -Z is north.
Walkable interior is x, z in [-76, 76] (152 x 152). Outer size with walls is 160 x 160.

### 1.1 Layout (exact coordinates; y centres given where they matter)

| Item | Centre (x, z) | Size / notes |
|---|---|---|
| Floor slab (mortar) | 0, 0 (y -2.0) | 160 x 3 x 160, top at y -0.5. Slate 62,56,50 |
| Floor tile grid | x = 8i, z = 8j, i and j from -9 to 9 | 19 x 19 = 361 tiles, each 7.8 x 0.5 x 7.8; tile top y = 0 plus a seeded jitter of +/-0.04 (so tiles are not coplanar). 0.2-stud mortar gaps show the slab |
| North wall | 0, -78 (y 8) | 160 x 16 x 4 |
| South wall | 0, 78 (y 8) | 160 x 16 x 4 |
| West wall | -78, 0 (y 8) | 4 x 16 x 152 |
| East wall | 78, 0 (y 8) | 4 x 16 x 152 |
| Corner towers (4) | (+/-76, +/-76) (y 11) | 8 x 22 x 8, footprint x or z from 72 to 80; merlons make them 24 |
| Gates (4, closed, decorative) | N (0,-76), S (0,76), E (76,0), W (-76,0) | opening 12 wide x 12 tall, set into the wall (1.4); never open, fully solid |
| Safe spawn zone | x -20..20, z 52..76 | 15 flagstone tiles (see the note below); the server keeps this rectangle as the `SafeZone` attribute |
| Safe zone kerb | along z = 52 from x -20 to -4 and 4 to 20; along x = -20 and x = 20 from z 52 to 76 | 1.2 high, 1.0 thick; the 8-wide gap at x -4..4 is the road |
| Spawn pads (4) | (-13, 62), (-5, 62), (5, 62), (13, 62) | `SpawnLocation` 4 x 0.4 x 4, Neutral, Duration 0, pad colour 196,164,88 |
| Sign | (-9, 50) | "TRAINING YARD  -  SAFE ZONE" (6 parts, 1.7) |
| Training dummy | (-24, 44) | 1.8 |
| Roads (8 wide, Pavement tiles) | column x -4..4 for z -76..76; row z -4..4 for x -76..76 | 37 tiles (19 + 19 - 1 shared). They are the main 8-stud walkways |
| Centre medallion | 0, 0 | flat ring of 24 segments at radius 12 plus an 8-point star, y 0.08, no collision (1.6) |
| Enemy pits (7) | (56,24) (-56,24) (56,-56) (-56,-56) (0,-64) (64,0) (-64,0) | 8 x 8 on a tile, `Pit1..Pit7`; spawn point y 1.0 above the pit centre (1.5). Every pit centre is a grid tile centre, so its PIT tile replaces exactly one floor tile |
| Pillars (8) | radius 34 at 22.5 + 45k degrees: (31.4,13.0) (13.0,31.4) (-13.0,31.4) (-31.4,13.0) (-31.4,-13.0) (-13.0,-31.4) (13.0,-31.4) (31.4,-13.0) | 12 high, base 5 x 5 |
| Barrel clusters (5) | (-70,-32) 3 barrels, (70,-32) 3, (-70,34) 3, (70,34) 3, (-40,-70) 2 | 14 barrels; cluster radius 3.6 |
| Crate stacks (6) | (40,40) (-40,40) (40,-40) (-40,-40) (72,14) (-72,-14) | 3 crates each (2 below, 1 on top), stack radius 3.5, 6 high |
| Weapon racks (2) | (-17, 73.5) (17, 73.5) | in the safe zone, 4 wide, radius 2.2 |
| Torches (16) | N wall z = -75.6: x = -40, -6, 6, 40. S wall z = 75.6: same x. E wall x = 75.6: z = -40, -6, 6, 40. W wall x = -75.6: same z | flame centre y 8.0; they face into the courtyard |
| Banners (16) | each wall at 24, -24, 56 and -56 along it: N/S x = +/-24, +/-56 at z = -75.7 and 75.7; E/W z = +/-24, +/-56 at x = 75.7 and -75.7 | cloth centre y 10 |
| Rubble piles (6) | (-66,-70) (66,-70) (-66,70) (66,70) (-72,46) (72,-46) | 6 stones each, 0.6 to 1.4 high |

Note on the safe zone tiles: the 15 tiles are the grid tiles with i in -2..2 and j in 7..9 (centres x = -16..16 step 8,
z = 56, 64, 72); they span x -20..20, z 52..76. The tile at i = 0 is part of the road and keeps the road material.

### 1.2 Clearances (checked by `ArenaLayout.spec.luau`, Task 2)

A pit's footprint for clearances is its raised rim ring, radius 4.4 (12 blocks on a ring of radius 3.8, 1.2 deep); the 8 x 8
tile itself is flush with the floor. Props use the radii in 1.8 (pillar plinth half-diagonal 3.54, barrel cluster 3.6,
crate stack 3.5, dummy base half-diagonal 2.12, rack 2.2, sign 2.3, rubble pile 2.5, spawn pad half-diagonal 2.83). The
spec recomputes every number below from the layout data and fails if one drops under its limit.

| Check | Limit | Smallest value | Where |
|---|---:|---:|---|
| Pit rim to any prop's edge | 8 | 8.2 | pit (64,0) to the crate stack (72,14), and its mirror |
| Pit tile to a wall's inner face | 8 | 8.0 | pits (0,-64), (64,0), (-64,0) |
| Pit rim to another pit rim | 8 | 16.5 | (56,24) to (64,0) |
| **Pit rim to the safe-zone rectangle** | **40** | **41.2** | (56,24) and (-56,24) to the corners (+/-20, 52) |
| **Pit centre to a spawn pad's edge** | **50** (Archer aggro 45 + 5) | **54.6** | (56,24) to the pad at (13,62) |
| Spawn pad edge to any prop's edge | 6 | 7.2 | pad (13,62) to the weapon rack (17,73.5) |
| Prop edge to prop edge (walkways) | 8 | 10.9 | barrel cluster (-70,-32) to crate stack (-72,-14) |
| Prop edge to a road's edge | 0 (no prop on a road) | 2.7 | the sign (-9,50) |

The old southern pits at (+/-56, 56) were only 32 from the safe zone and 43 from the pad at (13,62), inside the Archer's
45 aggro; they moved to (+/-56, 24). Geometry alone is not the safety rule, though, because enemies chase. The server
also enforces a **SafeZone rule** (4.3): no enemy targets, damages or walks into the `SafeZone` rectangle.

### 1.3 Palette and materials

| Key | RGB | Material | Use |
|---|---|---|---|
| MORTAR | 62,56,50 | Slate | floor slab |
| TILE_A | 122,114,102 | Cobblestone | floor tiles (the 5 tints are picked at random) |
| TILE_B | 108,101,92 | Cobblestone | |
| TILE_C | 132,124,110 | Cobblestone | |
| TILE_D | 98,92,86 | Cobblestone | |
| TILE_E | 116,106,94 | Cobblestone | |
| ROAD | 150,142,128 | Pavement | road tiles (lighter, so the path reads) |
| FLAG | 156,150,140 | Slate | safe-zone flagstones (lightest floor: "safe") |
| PIT | 46,40,38 | Basalt | pit tiles |
| WALL_A | 128,122,114 | Slate | wall blocks (60%) |
| WALL_B | 118,112,106 | Granite | wall blocks (25%) |
| WALL_C | 138,132,122 | Cobblestone | wall blocks (15%) |
| WALL_D | 108,104,100 | Slate | darker blocks near the base |
| SOOT | 92,86,80 | Slate | base strip along the walls (0 to 2 high) |
| TOWER | 124,118,110 | Granite | towers, gate piers, pillars |
| MOSS | 82,104,62 | Grass | moss patches (flat discs and wall-base tufts) |
| CRACK | 44,40,38 | Slate | crack strips on the floor |
| PUDDLE | 70,82,90 | Glass, Reflectance 0.25, Transparency 0.25 | 14 shallow puddles (flat, y 0.03) |
| IRON | 46,46,50 | Metal | gate bars, grates, hoops |
| WOOD | 112,76,46 | WoodPlanks | barrels, crates, racks, signs |
| WOOD_D | 84,56,34 | WoodPlanks | crate battens, posts |
| ROPE | 176,150,104 | Fabric | straps |
| BANNER_RED | 140,34,38 | Fabric | banners (alternate) |
| BANNER_BLUE | 40,62,120 | Fabric | banners (alternate) |
| GOLD | 196,156,60 | Metal | banner trim, buckles, spawn pad ring |
| FLAME | 255,170,70 | Neon | torch flames (the only emissive stone-yard part besides the ember discs) |
| EMBER | 255,110,50 | Neon, Transparency 0.7 | pit ember discs |
| STRAW | 190,160,100 | Fabric | dummy |

### 1.4 How the surfaces vary (all from one seeded generator, `Random.new(1507)`)

- **Floor tiles:** tint chosen from TILE_A..E, then each channel jittered by +/-5; top height +/-0.04; yaw 0 (the
  tiles are axis aligned, the mortar gaps give the grid). Material 70% Cobblestone, 30% Slate (same colours).
- **Loose stones (240):** boxes 1.6 to 3.2 x 0.12 to 0.2 x 1.2 to 2.4, yaw uniform 0..360, y = 0.08 to 0.12, colour a
  TILE tint darkened or lightened by up to 12, scattered at random inside [-74,74]^2 but skipping the roads' centre
  line, the pits, the pads and the safe zone.
- **Moss (60):** flat Cylinders (diameter 2 to 6, height 0.06, y 0.1) on the floor within 6 of a wall, a pillar or a crate.
- **Cracks (60):** boxes 3 to 8 x 0.05 x 0.18, yaw random, y 0.05, CRACK colour.
- **Puddles (14):** Cylinders, diameter 3 to 7, height 0.04, y 0.03.
- **Walls:** 4 courses of blocks, each 4 studs tall (centres y = 2, 6, 10, 14), 8 long, 1.0 thick. Even courses start at the
  corner, odd courses are shifted 4 studs (a half block at each end). Each block's depth sticks out of the plane by
  0.0 to 0.25 (seeded), colour from WALL_A/B/C (WALL_D in the lowest course), +/-6 per channel. The wall core behind is
  one box in WALL_D so there are no see-through gaps. A SOOT strip 2 high, 0.1 proud, runs along each wall's foot, and 20
  moss tufts (80 parts overall, 0.4 to 0.9 wide, 0.2 high, MOSS) sit along the base. Merlons (3 wide, 2 tall, 1.4 thick
  sitting on the top, every 6 studs, colour WALL_A +/-6) make the wall read 18 tall.
- **Pillars:** shaft, bands, capital in TOWER with per-part +/-5; one has the abacus offset by 0.15 and a MOSS patch.
- **Banners:** alternate BANNER_RED / BANNER_BLUE along each wall; each cloth is 0.25 shorter or longer (9 +/-0.25).
- **Crates:** each stack member rotated (yaw random 0..20 degrees), colour WOOD +/-8, battens WOOD_D.
- **Barrels:** WOOD +/-8 per barrel; hoops IRON; 1 in 4 barrels is tipped (rotated 90 about X, resting on its side).

### 1.5 Pits

Each pit (name `Pit1..7`) is 22 parts at most: the 8 x 8 PIT tile (counted with the floor), a rim of 12 stone blocks
(2.4 x 0.5 x 1.2, Granite, TOWER +/-6) in a ring of radius 3.8, a grate of 3 + 3 crossing IRON bars (0.25 x 0.2 x 7)
at y 0.35 with `CanCollide=false`, 3 bone or rubble bits, and the ember disc (Cylinder, diameter 5, height 0.05,
y 0.06, EMBER). `PrimaryPart` is the ember disc; the `SpawnPoint` attribute is its position + (0, 1, 0). The grate is
visual only: enemies appear on it ("rising" is a fade-in, 0.4 s, no travel).

### 1.6 Centre medallion (flat, y 0.08, no collision)

24 boxes (4.4 x 0.1 x 1.2, TILE_C lightened by 14) placed on a ring of radius 12, each rotated to the tangent, plus 8
thin boxes (10 x 0.1 x 0.5, TILE_D darkened by 10) forming a star (rotated 0, 45, 90 and 135 degrees, 4 + 4 short
tips). That is 32 parts; the medallion's cap is 40. It marks the middle of the arena for orientation on a phone.

### 1.7 Wall gates (4, 18 parts each at most)

All offsets are along the wall's local frame: u across the wall (the wall's length direction), y up, v out from the
inner face into the courtyard.

| Part | Count | Size | Offset (u, y, v) | Colour, material |
|---|---|---|---|---|
| Door backing | 1 | 12 x 12 x 0.5 | 0, 6, 0.3 | 34,26,20 Wood |
| Pier | 2 | 2.4 x 14 x 1.4 | +/-7.2, 7, 0.7 | TOWER |
| Lintel | 1 | 16.8 x 2 x 1.4 | 0, 13, 0.7 | TOWER |
| Arch step | 3 | 15.2, 13.6 and 12.4 wide x 0.9 x 0.9 | 0, 12.4 / 13.3 / 14.2, 0.5 / 0.65 / 0.8 | WALL_A |
| Keystone | 1 | 1.6 x 2 x 1.6 | 0, 14.6, 0.8 | GOLD |
| Portcullis vertical bar | 7 | 0.35 x 11.4 x 0.35 | -4.5 to 4.5 step 1.5, 5.9, 0.9 | IRON |
| Portcullis cross bar | 3 | 11.4 x 0.35 x 0.35 | 0, 2.5 / 6 / 9.5, 1.0 | IRON |

The three arch steps are boxes 15.2, 13.6 and 12.4 wide, 0.9 thick in v, placed at y = 12.4, 13.3, 14.2 with v =
0.5, 0.65, 0.8. Total = 1 + 2 + 1 + 3 + 1 + 7 + 3 = 18. The wall blocks are skipped inside the opening (the gate sits in
a 12 x 12 hole; the blocks whose centres lie within |u| < 6 and y < 12 are not built). The opening is closed: the door
backing is `CanCollide=true`, everything else on the gate is `CanCollide=false`.

### 1.8 Props (part tables)

**Barrel** (4 parts, 2.4 wide x 3.2 high): Body Cyl (3.2, 2.4, 2.4) V, offset 0,1.6,0, WOOD; Hoop Cyl (0.2, 2.55, 2.55)
V at y 0.6 and Hoop2 at y 2.6 (IRON); Lid Cyl (0.12, 2.1, 2.1) V at y 3.2, WOOD_D. So Body + 2 hoops + lid = 4.

**Crate** (3 parts, 3 x 3 x 3): Body Box (3, 3, 3) WOOD; Batten A Box (3.1, 0.35, 3.1) at y +0.9, WOOD_D; Batten B at
y -0.9. Stack: two crates side by side at x +/-1.6, one on top at y 4.5.

**Torch** (5 parts): Bracket Box (0.3, 0.3, 1.4) IRON at (0, 7.2, 0.7 out from the wall); Ring Box (0.7, 0.2, 0.7) IRON
at the bracket's end; Stick Cyl (2.4, 0.3, 0.3) V, WOOD_D at (0, 7.9, 1.4); Wrap Cyl (0.8, 0.55, 0.55) V, 60,44,32
Fabric at y 8.9; Flame Ball (0.7, 1.0, 0.7) FLAME Neon at y 9.5, `CanCollide=false`. The light is NOT part of the
torch (2.4). The torch spans y 7.2 to 10.

**Banner** (3 parts): Rod Cyl (3.6, 0.15, 0.15) Rod Cyl (3.6, 0.15, 0.15) along the wall (no pose, X = length)
at y 14.2, v 0.35, IRON; Cloth Box (3, 9, 0.12) at y 9.5 (centre), v 0.3, BANNER_RED or BANNER_BLUE Fabric; Trim Box
(3.1, 0.5, 0.16) at y 5.2 (the hem), GOLD.

**Pillar** (8 parts): Plinth Box (5, 1, 5) TOWER at y 0.5; BaseRing Cyl (1.0, 4.4, 4.4) V at y 1.4; Shaft Cyl (8.6,
3.6, 3.6) V at y 5.9; BandLow Cyl (0.5, 4.0, 4.0) V at y 3; BandHigh Cyl (0.5, 4.0, 4.0) V at y 9; Capital Cyl (1.2,
4.6, 4.6) V at y 10.5; Abacus Box (5.2, 0.8, 5.2) at y 11.5 (top at 11.9, about 12); MossPatch Cyl (0.1, 2.2, 2.2) V,
a flat MOSS disc lying on the plinth top at y 1.05.

**Training dummy** (14 parts; attribute `Health`, `MaxHealth` = 500, resets after 4 s without damage): Base Box
(3, 0.6, 3) WOOD_D; Post Cyl (4.6, 0.5, 0.5) V at y 2.9; Crossarm Box (3.2, 0.4, 0.4) WOOD_D at y 4.2; Sack Box
(1.8, 2.2, 1.1) STRAW at y 3.5; Head Ball 1.2 STRAW at y 5.1; Cap Cyl (0.5, 1.3, 1.3) V at y 5.8, WOOD_D; Target
outer Cyl (0.06, 1.7, 1.7) pose Y90, on the sack front at z -0.62 (red 176,44,40), Target middle (0.07, 1.2,
1.2) at z -0.66 (white 226,220,206), Target inner (0.08, 0.6, 0.6) at z -0.70 (RED); Rope A and B Box (0.12, 0.12,
1.2) ROPE around the sack; 2 Stake Box (0.3, 0.8, 0.3) WOOD_D at the base corners. 14 in total. Plus an invisible
hitbox Part "DummyHit" (3 x 6.4 x 3, `CanQuery=true`, `Transparency=1`, so the dummy is 15 parts in the budget).

**Weapon rack** (10 parts): Base Box (4, 0.3, 1.2) WOOD_D; 2 Post (0.3, 4, 0.3); 2 Bar (4, 0.2, 0.2) at y 1.2 and 3;
3 Blade Box (0.25, 3, 0.06) IRON; 2 Haft Box (0.2, 0.7, 0.2) ROPE.

**Sign** (6 parts): 2 Post Cyl (4.4, 0.35, 0.35) V at x +/-1.5; Board Box (4.2, 1.8, 0.2) WOOD at y 3.8 with a
`SurfaceGui` (TextLabel, "TRAINING YARD" then a second line "SAFE ZONE", GothamBold, light 240,228,200); Trim Box
(4.4, 0.2, 0.3) GOLD at y 4.8 and 2.8 (2 parts) plus a Roof Box (4.6, 0.2, 0.6) WOOD_D.

**Rubble pile** (6 stones): Box 0.8 to 2.4, rotated at random, WALL_B +/-8, `CanCollide=true`, height at most 1.4.

### 1.9 Edge walls: no climbable route

- Wall height 16 (18 with merlons), vertical, no ledge on the inside. The highest standable thing near a wall is a
  crate stack at 6 high; 6 + the 7.2 stud jump = 13.2 < 16.
- **Wall decoration is `CanCollide=false`** (torch brackets, banner rods, the gate bars): there is no foothold to chain
  jumps, and the 14.2 rod height is never reachable (a jump from a bracket at 7.2 would reach 14.4).
- An invisible **WallCap** per wall (`CanCollide=true`, `Transparency=1`, 160 x 64 x 6 at y 48, covering the top 16 to 80
  and 3 studs inward from the inner face) means even a launch cannot clear the top.
- The roofs of the gatehouses and towers are inside the wall line (the towers are 22 tall, taller than the wall).
- A `KillPlane` is not needed; the floor slab extends under the walls to x, z = +/-80.

### 1.10 Part budget (caps; counts are at most these)

| Category | Cap | How it is made up |
|---|---:|---|
| Floor | 800 | slab 1, tiles 361, stones 240, moss 60, cracks 60, puddles 14, medallion 40 (776, 24 spare) |
| Walls | 420 | cores 4, blocks at most 300 (4 x 4 x 19.5 minus the gate holes), merlons 104, plinth strips 4, WallCap 4 |
| Towers | 48 | 4 x 12 (body, plinth, top slab, 8 merlons, flag) |
| Gates | 80 | 4 x 18 |
| Pits | 160 | 7 x 22 |
| Pillars | 64 | 8 x 8 |
| Torches | 80 | 16 x 5 |
| Banners | 48 | 16 x 3 |
| Barrels | 56 | 14 x 4 |
| Crates | 60 | 18 x 3 = 54 |
| Training dummy | 15 | 14 + the hitbox |
| Weapon racks | 20 | 2 x 10 |
| Sign | 6 | |
| Kerb | 8 | |
| Spawn pads | 4 | |
| Rubble | 40 | 6 piles x 6 = 36 |
| Wall-base moss tufts | 80 | |
| **Arena (static) total** | **1,989** | |
| Enemies (runtime, 24 at 40) | 960 | Grunt 31, Archer 39, cap 40 each |
| Player kits (12 at 40) | 480 | sword 12 + scabbard kit 7 + shield 6 + armour 13 = 38, cap 40 |
| Arrow pool (16 x 4) | 64 | 3.4 |
| FX parts | 16 | telegraph pool 8, level-up pool 4, spare 4 (7.3) |
| **Worst case in the world** | **3,509** | **under 4,000, 491 spare** |

(1,989 = 800+420+48+80+160+64+80+48+56+60+15+20+6+8+4+40+80. 1,989+960+480+64+16 = 3,509. The arrow pool is client-side (5.8); each client counts its own 64.)

---

## 2. Lighting

**Technology: Future** (set in `default.project.json` as the plain string `"Technology": "Future"`; scripts cannot
write it). The look is a warm evening: a low golden sun, soft long shadows, warm torch pools, light haze. Not dark.

| Lighting property | Value |
|---|---|
| ClockTime | 17.2 |
| GeographicLatitude | 38 |
| Brightness | 2.6 |
| Ambient | (96, 92, 104) |
| OutdoorAmbient | (140, 130, 138) |
| ColorShift_Top | (255, 198, 140) |
| ColorShift_Bottom | (60, 66, 92) |
| EnvironmentDiffuseScale | 0.6 |
| EnvironmentSpecularScale | 0.5 |
| ExposureCompensation | 0.3 |
| GlobalShadows | true |
| ShadowSoftness | 0.25 |
| FogStart / FogEnd | 0 / 100000 (the Atmosphere drives fog) |

| Atmosphere | Value |
|---|---|
| Density | 0.28 |
| Offset | 0.15 |
| Color | (214, 178, 150) |
| Decay | (112, 100, 120) |
| Glare | 0.2 |
| Haze | 1.6 |

| ColorCorrectionEffect | Value |
|---|---|
| Brightness | 0.02 |
| Contrast | 0.10 |
| Saturation | 0.08 |
| TintColor | (255, 240, 222) |

| BloomEffect | Value |
|---|---|
| Intensity | 0.30 |
| Size | 20 |
| Threshold | 1.0 |

Torch flames and the ember discs (Neon) bloom; lit stone stays under the threshold. If the walls glow on a phone, raise
Threshold in 0.05 steps up to 1.15.

| SunRaysEffect | Value |
|---|---|
| Intensity | 0.06 |
| Spread | 0.6 |

No DepthOfField. **Sky:** default textures, SunAngularSize 16, MoonAngularSize 9, StarCount 0, CelestialBodiesShown
true. No clouds. **Readability check:** take a phone screenshot at the centre; if the darkest wall region reads under
55/255, raise ExposureCompensation by 0.1 (to a maximum of 0.6) before touching anything else.

**Torch lights (the pool).** There are 16 torch props, but at most **6** dynamic lights exist at any time, ever. The
client keeps 6 `PointLight`s, each parented to an `Attachment` under `workspace.Terrain` (no extra parts), and every
0.5 s assigns them to the 6 torches nearest to the camera that are within 80 studs. A light's move is a 0.3 s tween,
so there is no pop.

| PointLight | Value |
|---|---|
| Color | (255, 172, 92) |
| Brightness | 1.9 (baseline) |
| Range | 32 |
| Shadows | true on the 2 lights nearest the camera, false on the other 4 |
| Offset from the flame | (0, 0.3, 1.0) into the yard |

**Flicker** (client, every Heartbeat, 20 Hz is enough): `B = 1.9 * (1 + 0.14 sin(2 pi 7 t + p) + 0.08 sin(2 pi 13 t
+ 2p))`, `Range = 32 * (1 + 0.03 sin(2 pi 5 t + p))`, `p` a random phase per light. So the brightness stays in
1.48 to 2.32 and the range in 31 to 33. Each of the 6 also carries a Fire-style particle emitter (rate 12, lifetime
0.5 to 0.8, size 0.9 to 0.2, colour (255,200,90) to (255,90,20), LightEmission 1, speed 2 to 4, up). Torches with
no light still show the Neon flame part, so the wall is never dark at a distance.

---

## 3. Models (primitive-part tables)

Common rules: parts are named as in the first column; each worn/held part gets one `WeldConstraint` to its parent
part; the flags in the opening apply; at most 40 parts per model (the counts are at the end of each table).
`RGB` entries use the palette key where there is one.

### 3.1 Player sword (arming sword, `Tool` "Sword", 12 parts)

Handle frame: the blade points along **-Z**, the flat faces of the blade are +/-Y, the cross-guard spans X. In the R15
right hand the tool's -Z axis follows the forearm (it extends the arm), so with the arm hanging the blade points down
and with the arm raised it points up. `Tool.Grip` = `CFrame.new(0, 0, 0.15)`, `RequiresHandle = true`. The sword is
about 1.4 times life size (a real arming sword is 0.8 m, about 2.4 studs; here the blade is 2.5 plus 0.7 hilt).

| # | Part | Shape, Size | Offset (x, y, z), pose | RGB | Material |
|---|---|---|---|---|---|
| 1 | Handle | Cyl (0.74, 0.30, 0.30) | 0, 0, 0; Y90 | 58,38,26 | Fabric |
| 2 | GripWrapA | Cyl (0.12, 0.34, 0.34) | 0, 0, -0.2; Y90 | 30,22,16 | Fabric |
| 3 | GripWrapB | same | 0, 0, 0; Y90 | 30,22,16 | Fabric |
| 4 | GripWrapC | same | 0, 0, 0.2; Y90 | 30,22,16 | Fabric |
| 5 | Pommel | Ball 0.5 | 0, 0, 0.55 | 172,174,178 | Metal |
| 6 | Guard | Box (1.0, 0.18, 0.2) | 0, 0, -0.46 | GOLD | Metal |
| 7 | GuardCapL | Ball 0.24 | -0.52, 0, -0.46 | GOLD | Metal |
| 8 | GuardCapR | Ball 0.24 | 0.52, 0, -0.46 | GOLD | Metal |
| 9 | Ricasso | Box (0.32, 0.10, 0.30) | 0, 0, -0.70 | 190,194,200 | Metal |
| 10 | Blade | Box (0.42, 0.08, 2.50) | 0, 0, -2.10 | 196,200,206 | Metal |
| 11 | Fuller | Box (0.08, 0.09, 2.00) | 0, 0, -1.95 | 150,154,160 | Metal |
| 12 | Tip | Box (0.30, 0.08, 0.30) | 0, 0, -3.35; ry(45) | 196,200,206 | Metal |

The blade runs from z = -0.85 to -3.35 and the diamond tip reaches z = -3.56. `Blade` carries `Attachment`
`TrailBase` at (0, 0, -0.9) and `TrailTip` at (0, 0, -3.5) for the sword trail (7.1).

### 3.2 Scabbard and belt kit (7 parts, on the player's LowerTorso, always visible)

The player's sword is the held Tool; the scabbard hangs empty on the left hip (the left side is -X). Parent frame
for the scabbard group is `LowerTorso * CFrame.new(-1.05, -0.1, 0.25) * rx(-25) * rz(-8)`: its long axis hangs
along local -Y, the tip swings back and out.

| # | Part | Size | Offset in the scabbard frame | RGB | Material | Welded to |
|---|---|---|---|---|---|---|
| 1 | Belt | Box (2.10, 0.30, 1.10) | on LowerTorso: 0, 0.12, 0 | 44,32,24 | Fabric | LowerTorso |
| 2 | Buckle | Box (0.36, 0.34, 0.08) | on LowerTorso: 0, 0.12, -0.58 | GOLD | Metal | LowerTorso |
| 3 | Pouch | Box (0.5, 0.55, 0.4) | on LowerTorso: 0.9, -0.1, -0.5 (right hip, front) | 80,56,36 | Fabric | LowerTorso |
| 4 | Body | Box (0.42, 2.80, 0.18) | 0, -1.5, 0 | 66,42,28 | Fabric | LowerTorso |
| 5 | Locket | Box (0.50, 0.30, 0.24) | 0, -0.15, 0 | GOLD | Metal | Body |
| 6 | StudBand | Box (0.48, 0.14, 0.22) | 0, -1.2, 0 | 44,32,24 | Fabric | Body |
| 7 | Chape | Box (0.40, 0.28, 0.22) | 0, -2.8, 0 | GOLD | Metal | Body |

### 3.3 Round shield on the back (6 parts, parent UpperTorso)

A 2.2-stud buckler carried on the back, face outwards (+Z). Parent frame `UpperTorso * CFrame.new(0, 0.1, 0.72)`.

| # | Part | Shape, Size | Offset, pose | RGB | Material |
|---|---|---|---|---|---|
| 1 | Rim | Cyl (0.16, 2.4, 2.4) | 0, 0, 0; Y90 | 116,118,124 | Metal |
| 2 | Face | Cyl (0.20, 2.1, 2.1) | 0, 0, 0.08; Y90 | BANNER_RED | WoodPlanks |
| 3 | Boss | Ball 0.7 | 0, 0, 0.26 | 150,152,158 | Metal |
| 4 | StripeH | Box (2.0, 0.34, 0.06) | 0, 0, 0.19 | 226,214,184 | SmoothPlastic |
| 5 | StripeV | Box (0.34, 2.0, 0.06) | 0, 0, 0.20 | 226,214,184 | SmoothPlastic |
| 6 | Strap | Box (0.22, 2.2, 0.10) | on UpperTorso front: 0, 0.1, -0.54; rz(35) | 60,40,28 | Fabric |

(The strap is welded to UpperTorso on the chest, not to the shield.) The shield's back plane sits at z = 0.72 - 0.08 =
0.64, outside the torso's back face at z = 0.5.

### 3.4 Leather armour overlay (13 parts, parented to the R15 rig)

| # | Part | Size | Offset | Welded to | RGB | Material |
|---|---|---|---|---|---|---|
| 1 | Chest | Box (2.16, 1.40, 0.16) | 0, 0.10, -0.58 | UpperTorso | 92,62,40 | Fabric |
| 2 | Laces | Box (0.06, 1.40, 0.18) | 0, 0.10, -0.60 | UpperTorso | 60,40,28 | Fabric |
| 3 | Collar | Box (2.10, 0.30, 1.14) | 0, 0.74, 0 | UpperTorso | 60,40,28 | Fabric |
| 4 | RibA | Box (2.20, 0.12, 0.20) | 0, 0.50, -0.58 | UpperTorso | 70,48,32 | Fabric |
| 5 | RibB | Box (2.20, 0.12, 0.20) | 0, -0.20, -0.58 | UpperTorso | 70,48,32 | Fabric |
| 6 | PauldronR | Box (1.25, 0.50, 1.25) | 0, 0.45, 0 | RightUpperArm | 82,56,38 | Fabric |
| 7 | PauldronL | Box (1.25, 0.50, 1.25) | 0, 0.45, 0 | LeftUpperArm | 82,56,38 | Fabric |
| 8 | RimR | Box (1.30, 0.10, 1.30) | 0, 0.22, 0 | RightUpperArm | GOLD | Metal |
| 9 | RimL | Box (1.30, 0.10, 1.30) | 0, 0.22, 0 | LeftUpperArm | GOLD | Metal |
| 10 | BracerR | Box (1.12, 0.70, 1.12) | 0, -0.15, 0 | RightLowerArm | 70,48,32 | Fabric |
| 11 | BracerL | Box (1.12, 0.70, 1.12) | 0, -0.15, 0 | LeftLowerArm | 70,48,32 | Fabric |
| 12 | BracerStrapR | Box (1.16, 0.12, 1.16) | 0, 0.1, 0 | RightLowerArm | 150,152,158 | Metal |
| 13 | BracerStrapL | Box (1.16, 0.12, 1.16) | 0, 0.1, 0 | LeftLowerArm | 150,152,158 | Metal |

Per player: sword 12 + scabbard kit 7 + shield 6 + armour 13 = **38 parts**, under the 40-part cap that binds every model
(the review counted the old kit at 46). Cut for it: the pommel nut, the scabbard frog and the six shield studs, all under
0.25 studs and unreadable on a phone. The kit is one budget: no player carries more than 40 kit parts, and anything a later
slice adds (gear) has to fit inside the 2 spare or replace a part.

### 3.5 Bandit Grunt (31 parts; tall 6.8 with the hood peak, wide 4.6 with arms)

Rig: `HumanoidRootPart` (invisible) at the centre of the torso, the other parts hang off it with Motor6Ds named
`RootJoint` (HRP to Torso), `Neck`, `RightShoulder`, `LeftShoulder`, `RightHip`, `LeftHip`. Feet are 3.35 below the
HRP centre. Silhouette: broad and low, hood peak drooping back, a club held forward at hip height, rust red.

**Joints (Motor6D pivots).** Every C0 and C1 has no rotation (`CFrame.new(x, y, z)` only), so the axis rules in 5.1 hold
as written. C0 is in Part0's frame, C1 in Part1's frame; the pivot is where they meet. The legs hang off the Torso (R6
style), so a `RootJoint` rotation turns the whole body about the torso centre, which the lean and death clips rely on.

| Motor6D | Part0 -> Part1 | Pivot (from HRP, rest) | C0 | C1 |
|---|---|---|---|---|
| RootJoint | HumanoidRootPart -> Torso | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| Neck | Torso -> Head | 0, 1.10, 0 (torso top) | 0, 1.10, 0 | 0, -0.75, 0 |
| RightShoulder | Torso -> RightArm | 1.65, 0.75, 0 | 1.65, 0.75, 0 | 0, 0.80, 0 |
| LeftShoulder | Torso -> LeftArm | -1.65, 0.75, 0 | -1.65, 0.75, 0 | 0, 0.80, 0 |
| RightHip | Torso -> RightLeg | 0.55, -1.10, 0 | 0.55, -1.10, 0 | 0, 1.10, 0 |
| LeftHip | Torso -> LeftLeg | -0.55, -1.10, 0 | -0.55, -1.10, 0 | 0, 1.10, 0 |

Welds (`WeldConstraint`, made after every part is placed at its rest offset): Belt, Buckle, Bandolier, FurCollar and Tabard
to Torso; HoodL/R/Back/Top/Peak, Mask and Eyes to Head; each Bracer, Hand and all club parts to their arm; each Boot to
its leg. Only the HRP is `Anchored=false` with physics; every other part is `Massless=true`, `CanCollide=false`,
`CanQuery=false` (the server's hit test uses the HRP capsule, 4.3).

| # | Part | Shape, Size | Offset from HRP, pose | RGB | Material |
|---|---|---|---|---|---|
| 1 | HumanoidRootPart | Box (2, 2, 1), Transparency 1 | 0, 0, 0 | - | - |
| 2 | Torso | Box (2.3, 2.2, 1.3) | 0, 0, 0 | 138,58,42 | Fabric |
| 3 | Belt | Box (2.42, 0.32, 1.42) | 0, -0.95, 0 | 50,36,26 | Fabric |
| 4 | Buckle | Box (0.40, 0.30, 0.10) | 0, -0.95, -0.73 | GOLD | Metal |
| 5 | Bandolier | Box (0.34, 2.5, 1.38) | 0.2, 0.05, 0; rz(32) | 60,42,30 | Fabric |
| 6 | FurCollar | Box (2.7, 0.4, 1.6) | 0, 1.2, 0 | 96,82,64 | Fabric |
| 7 | Tabard | Box (1.3, 1.2, 0.12) | 0, -1.7, -0.62 | 70,52,38 | Fabric |
| 8 | Head | Box (1.1, 1.1, 1.1) | 0, 1.85, 0 | 176,134,104 | SmoothPlastic |
| 9 | HoodL | Box (0.22, 1.35, 1.45) | -0.72, 2.0, 0.05 | 64,50,38 | Fabric |
| 10 | HoodR | Box (0.22, 1.35, 1.45) | 0.72, 2.0, 0.05 | 64,50,38 | Fabric |
| 11 | HoodBack | Box (1.66, 1.35, 0.26) | 0, 2.0, 0.70 | 64,50,38 | Fabric |
| 12 | HoodTop | Box (1.66, 0.26, 1.5) | 0, 2.7, 0.05 | 64,50,38 | Fabric |
| 13 | HoodPeak | Wedge (1.4, 0.8, 1.0) | 0, 3.2, 0.45 | 64,50,38 | Fabric |
| 14 | Mask | Box (1.14, 0.56, 0.12) | 0, 1.6, -0.60 | 36,30,28 | Fabric |
| 15 | Eyes | Box (0.80, 0.12, 0.10) | 0, 1.98, -0.58 | 255,214,150 | Neon |
| 16 | RightArm | Box (0.95, 2.0, 0.95) | 1.65, -0.05, 0 | 138,58,42 | Fabric |
| 17 | RightBracer | Box (1.02, 0.70, 1.02) | 1.65, -0.65, 0 | 50,36,26 | Fabric |
| 18 | RightHand | Box (0.70, 0.70, 0.70) | 1.65, -1.40, 0 | 176,134,104 | SmoothPlastic |
| 19 | LeftArm | Box (0.95, 2.0, 0.95) | -1.65, -0.05, 0 | 138,58,42 | Fabric |
| 20 | LeftBracer | Box (1.02, 0.70, 1.02) | -1.65, -0.65, 0 | 50,36,26 | Fabric |
| 21 | LeftHand | Box (0.70, 0.70, 0.70) | -1.65, -1.40, 0 | 176,134,104 | SmoothPlastic |
| 22 | RightLeg | Box (1.05, 2.2, 1.05) | 0.55, -2.2, 0 | 84,70,56 | Fabric |
| 23 | LeftLeg | Box (1.05, 2.2, 1.05) | -0.55, -2.2, 0 | 84,70,56 | Fabric |
| 24 | RightBoot | Box (1.15, 0.8, 1.35) | 0.55, -2.95, -0.1 | 46,36,30 | Fabric |
| 25 | LeftBoot | Box (1.15, 0.8, 1.35) | -0.55, -2.95, -0.1 | 46,36,30 | Fabric |
| 26 | ClubShaft | Cyl (2.0, 0.34, 0.34), pose V | club frame: 0, -0.70, 0 | 98,66,40 | WoodPlanks |
| 27 | ClubHead | Cyl (1.2, 0.9, 0.9), pose V | club frame: 0, -1.88, 0 | 84,56,34 | WoodPlanks |
| 28 | ClubBand | Cyl (0.18, 0.98, 0.98), pose V | club frame: 0, -1.35, 0 | IRON | Metal |
| 29 | Spike1 | Box (0.40, 0.16, 0.16) | club frame: 0.50, -1.88, 0 | IRON | Metal |
| 30 | Spike2 | Box (0.40, 0.16, 0.16) | club frame: -0.50, -1.88, 0 | IRON | Metal |
| 31 | Spike3 | Box (0.16, 0.16, 0.40) | club frame: 0, -1.88, 0.50 | IRON | Metal |

**Club frame** = `RightHand.CFrame * CFrame.Angles(rad(60), 0, 0)`: the club leaves the fist along the club frame's -Y,
tilted 60 degrees forward of the arm, so the shaft runs from 0.3 above the fist centre to 1.7 below it and the head
covers -1.28 to -2.48. (The old table hung the club straight down the arm, 5.5 studs from the shoulder, and its head went
about 1 stud into the floor in Idle and Walk.) A shoulder rotation swings it like a chop.

**Floor check** (feet at -3.35; every clip in 5.5 sampled every 0.01 s, the club's shaft ends, head rim and spike tips
tested; recomputed by `RigMath.spec.luau` in Task 2): lowest point above the floor in Idle +0.97, Walk +0.58, Attack
+0.17 (at the strike end, head low in front), Flinch and Stagger +0.97. In Death the body comes to rest with the torso on
the floor (+0.01) and the club at +0.15. The Grunt has no shield (design: "shield-less"). `Eyes` turns from amber to red-orange (255,70,40) during the
wind-up (4.3). The hit box is the Torso plus the legs (the server uses the HRP and a 2 x 6 x 1.5 capsule).

### 3.6 Bandit Archer (39 parts; tall 6.3 with the hood peak, narrow 3.4 with arms, bow 4.5 tall)

Same joint names as the Grunt plus a **`RightElbow`** (the draw arm is two parts, so the hand can reach the string; 5.6).
Feet are 3.3 below the HRP. Silhouette: slim, a tall pointed hood, a long cloak, a long bow held canted in front and
quiver feathers above the shoulder, forest green. (Next to the Grunt it is half as wide and carries a long diagonal line,
which reads at phone size.)

**Joints (Motor6D pivots).** All C0 and C1 are translations only, as for the Grunt; legs hang off the Torso.

| Motor6D | Part0 -> Part1 | Pivot (from HRP, rest) | C0 | C1 |
|---|---|---|---|---|
| RootJoint | HumanoidRootPart -> Torso | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| Neck | Torso -> Head | 0, 1.05, 0 | 0, 1.05, 0 | 0, -0.65, 0 |
| RightShoulder | Torso -> RightUpperArm | 1.12, 0.75, 0 | 1.12, 0.75, 0 | 0, 0.45, 0 |
| RightElbow | RightUpperArm -> RightLowerArm | 1.12, -0.30, 0 | 0, -0.60, 0 | 0, 0.375, 0 |
| LeftShoulder | Torso -> LeftArm | -1.12, 0.75, 0 | -1.12, 0.75, 0 | 0, 0.80, 0 |
| RightHip | Torso -> RightLeg | 0.40, -1.05, 0 | 0.40, -1.05, 0 | 0, 1.10, 0 |
| LeftHip | Torso -> LeftLeg | -0.40, -1.05, 0 | -0.40, -1.05, 0 | 0, 1.10, 0 |

Bone lengths for the IK in 5.6: shoulder pivot to elbow pivot 1.05, elbow pivot to hand centre 1.00; the bow arm's
shoulder pivot to the LeftHand centre is 2.05. Welds as for the Grunt (RightBracer and RightHand to RightLowerArm; the
bow parts to LeftHand; the strings and the nocked arrow are not welded, see 5.6).

| # | Part | Shape, Size | Offset from HRP, pose | RGB | Material |
|---|---|---|---|---|---|
| 1 | HumanoidRootPart | Box (2, 2, 1), Transparency 1 | 0, 0, 0 | - | - |
| 2 | Torso | Box (1.5, 2.1, 1.0) | 0, 0, 0 | 96,98,70 | Fabric |
| 3 | Cloak | Box (1.9, 2.7, 0.14) | 0, -0.3, 0.58 | 58,82,52 | Fabric |
| 4 | Mantle | Box (2.1, 0.55, 1.3) | 0, 1.0, 0 | 50,72,46 | Fabric |
| 5 | Belt | Box (1.58, 0.26, 1.08) | 0, -0.85, 0 | 70,50,34 | Fabric |
| 6 | Quiver | Cyl (1.7, 0.55, 0.55), pose V; rz(15) | 0.45, 0.55, 0.65 | 110,76,46 | WoodPlanks |
| 7 | QuiverStrap | Box (0.18, 2.5, 1.04) | 0, 0.05, 0; rz(30) | 70,50,34 | Fabric |
| 8 | Fletch1 | Box (0.10, 0.55, 0.10) | 0.25, 1.55, 0.65 | 178,52,40 | Fabric |
| 9 | Fletch2 | Box (0.10, 0.55, 0.10) | 0.45, 1.6, 0.65 | 226,214,184 | Fabric |
| 10 | Fletch3 | Box (0.10, 0.55, 0.10) | 0.65, 1.55, 0.65 | 178,52,40 | Fabric |
| 11 | Head | Box (1.05, 1.1, 1.05) | 0, 1.7, 0 | 176,134,104 | SmoothPlastic |
| 12 | HoodL | Box (0.20, 1.30, 1.35) | -0.65, 1.85, 0.05 | 58,82,52 | Fabric |
| 13 | HoodR | Box (0.20, 1.30, 1.35) | 0.65, 1.85, 0.05 | 58,82,52 | Fabric |
| 14 | HoodBack | Box (1.5, 1.3, 0.22) | 0, 1.85, 0.62 | 58,82,52 | Fabric |
| 15 | HoodTop | Box (1.5, 0.22, 1.35) | 0, 2.5, 0.05 | 58,82,52 | Fabric |
| 16 | HoodPeak | Wedge (1.3, 1.1, 1.0) | 0, 3.15, 0.45 | 58,82,52 | Fabric |
| 17 | Scarf | Box (1.12, 0.45, 1.12) | 0, 1.4, 0 | 58,82,52 | Fabric |
| 18 | Eyes | Box (0.70, 0.10, 0.10) | 0, 1.8, -0.54 | 255,214,150 | Neon |
| 19 | RightUpperArm | Box (0.72, 1.30, 0.72) | 1.12, 0.30, 0 | 96,98,70 | Fabric |
| 20 | RightLowerArm | Box (0.68, 0.85, 0.68) | 1.12, -0.675, 0 | 96,98,70 | Fabric |
| 21 | RightBracer | Box (0.78, 0.70, 0.78) | 1.12, -0.65, 0 | 70,50,34 | Fabric |
| 22 | RightHand | Box (0.55, 0.55, 0.55) | 1.12, -1.30, 0 | 176,134,104 | SmoothPlastic |
| 23 | LeftArm | Box (0.72, 2.0, 0.72) | -1.12, -0.05, 0 | 96,98,70 | Fabric |
| 24 | LeftBracer | Box (0.78, 0.70, 0.78) | -1.12, -0.65, 0 | 70,50,34 | Fabric |
| 25 | LeftHand | Box (0.55, 0.55, 0.55) | -1.12, -1.30, 0 | 176,134,104 | SmoothPlastic |
| 26 | RightLeg | Box (0.78, 2.15, 0.78) | 0.4, -2.15, 0 | 58,56,48 | Fabric |
| 27 | LeftLeg | Box (0.78, 2.15, 0.78) | -0.4, -2.15, 0 | 58,56,48 | Fabric |
| 28 | RightBoot | Box (0.88, 0.8, 1.15) | 0.4, -2.9, -0.1 | 50,38,30 | Fabric |
| 29 | LeftBoot | Box (0.88, 0.8, 1.15) | -0.4, -2.9, -0.1 | 50,38,30 | Fabric |

Bow (parts 30 to 39), welded to `LeftHand` with the bow frame `LeftHand.CFrame * CFrame.Angles(rad(-106.8), rad(22.7),
rad(6.6))`. That weld is solved from the full-draw bow arm `LeftShoulder = (105.4, 0, 23.6)` so that at full draw the
bow stands exactly upright with its -Z on the arrow line, pointing at the target, and +Z, the string side, back at the
archer. At Idle (`LeftShoulder = (60, 0, 20)`) the same weld holds the bow canted 47 degrees forward, tips 4.9 and 1.9
above the floor. All offsets are in the bow frame.

| # | Part | Size | Offset, pose | RGB | Material |
|---|---|---|---|---|---|
| 30 | BowGrip | Box (0.20, 0.90, 0.22) | 0, 0, 0 | 70,48,30 | Fabric |
| 31 | BowUpper1 | Box (0.14, 1.00, 0.20) | 0, 0.945, 0.070; rx(8) | 120,84,50 | WoodPlanks |
| 32 | BowUpper2 | Box (0.12, 0.85, 0.18) | 0, 1.834, 0.298; rx(22) | 120,84,50 | WoodPlanks |
| 33 | BowLower1 | Box (0.14, 1.00, 0.20) | 0, -0.945, 0.070; rx(-8) | 120,84,50 | WoodPlanks |
| 34 | BowLower2 | Box (0.12, 0.85, 0.18) | 0, -1.834, 0.298; rx(-22) | 120,84,50 | WoodPlanks |
| 35 | StringU | Box (0.03, 2.228, 0.03) | 0, 1.114, 0.457 (idle) | 230,224,206 | Fabric |
| 36 | StringL | Box (0.03, 2.228, 0.03) | 0, -1.114, 0.457 (idle) | 230,224,206 | Fabric |
| 37 | NockShaft | Cyl (2.2, 0.08, 0.08), Y90 | posed per frame: centre 1.1 in front of the nock along the bow's -Z (visible only while drawing) | 176,140,92 | Wood |
| 38 | NockHead | Box (0.2, 0.06, 0.36) | tip of the shaft, at z -0.65 (bow frame) | 190,194,200 | Metal |
| 39 | NockFletch | Box (0.28, 0.02, 0.4) | tail of the shaft | 178,52,40 | Fabric |

Bow geometry (checked): the grip is 0.9 tall (half 0.45). Upper limb 1 is 1.0 long tilted 8 degrees toward the archer: its
centre is (y, z) = (0.45 + 0.5 cos 8, 0.5 sin 8) = (0.945, 0.070) and its end is (1.440, 0.139). Limb 2 is 0.85 long
tilted 22 degrees: centre (1.440 + 0.425 cos 22, 0.139 + 0.425 sin 22) = (1.834, 0.298), end (2.228, 0.457). The tips are
2.228 above and below the grip centre, so the bow is 4.46 tall and the string at rest is two boxes of 2.228 at z = 0.457.
**String pull `d`** (0 at rest, **0.49** at full draw; the old 1.3 needed a draw hand the straight arm could not
reach). The nock N is the draw hand's centre while the arrow is nocked; at rest N is the bow-frame point (0, 0, 0.457),
at full draw (0, 0, 0.95). StringU and StringL are not welded: every rendered frame each is placed with its centre at the
midpoint of its tip (bow frame (0, +/-2.228, 0.457)) and N, its Y axis along N - tip and its length `|N - tip|` (2.228 at
rest, 2.282 at full draw, 12.5 degrees off the bow). NockShaft's centre is N plus 1.1 along the bow's -Z (its head pokes
1.25 past the grip at full draw); NockHead and NockFletch ride on it. The nocked arrow is shown (Transparency 0) from the
start of the draw to the release. The Archer has 29 + 10 = **39 parts** (cap 40).

### 3.7 Arrow (projectile, 4 parts, pool of 16)

The arrow flies along its own -Z. Root part `Shaft`; the rest are welded to it. Flags: `Anchored=true` (moved by
CFrame), `CanCollide=false`, `CanQuery=false`.

| # | Part | Shape, Size | Offset, pose | RGB | Material |
|---|---|---|---|---|---|
| 1 | Shaft | Cyl (2.4, 0.10, 0.10), Y90 | 0, 0, 0 | 176,140,92 | Wood |
| 2 | Head | Box (0.22, 0.06, 0.40) | 0, 0, -1.4 | 190,194,200 | Metal |
| 3 | FletchA | Box (0.02, 0.28, 0.50) | 0, 0, 1.0 | 178,52,40 | Fabric |
| 4 | FletchB | Box (0.28, 0.02, 0.50) | 0, 0, 1.0 | 178,52,40 | Fabric |

Length from the head tip to the fletching end is 2.85. `Shaft` carries `Attachment`s `TrailA` at (0, 0, 1.2) and `TrailB`
at (0, 0, -1.2) for the arrow trail (7.4).

---

## 4. Combat numbers

Base values: player walk speed 16, Humanoid hip height default, `JumpPower` 50. Attack requests carry a client
timestamp; the server accepts it if it is within 0.15 s of server time, clamps it, and runs everything on the
server clock. Attacks cost no stamina in this slice; stamina is for the dodge.

### 4.1 Player combo (sword)

All times are seconds from the swing's start. "Active" is the window in which the server arc test runs (every
Heartbeat in the window; each target can be hit once per swing, and a ray from the player's root to the target must
be clear). "Cancel" is the earliest moment the next swing may start. "Window" is how long after the swing's end a
tap still continues the combo.

| | Hit 1 | Hit 2 | Hit 3 (finisher) |
|---|---|---|---|
| Damage multiplier (on base 10) | 1.0 | 1.0 | 1.6 |
| Damage at level 1 | 10 | 10 | 16 |
| Range (from the root, flat distance) | 7.0 | 7.0 | 8.0 |
| Arc half-angle | 50 degrees | 50 degrees | 60 degrees |
| Duration (clip length) | 0.40 | 0.40 | 0.60 |
| Active window | 0.10 to 0.20 | 0.10 to 0.20 | 0.20 to 0.32 |
| Cancel point (next swing may start) | 0.30 | 0.30 | none (cooldown) |
| Combo window after the swing's end | 0.30 | 0.30 | - |
| Knock-back to the enemy | 2.0 studs over 0.15 s | 2.0 over 0.15 | 5.0 over 0.25 |
| Enemy reaction | flinch 0.18 | flinch 0.18 | stagger 0.50 |
| Hit-stop (attacker's pose freezes) | 0.06 s | 0.06 s | 0.10 s |
| Camera shake (4.4) | small | small | large |

- **Input buffer:** 0.25 s. A tap is queued and fires at the next allowed moment (the cancel point). A tap more than
  0.25 s before the cancel point is dropped, so taps before 0.05 s into hit 1 or hit 2 (or 0.. into hit 3, which has no
  cancel point) are ignored; spamming cannot bank more than one queued swing. The server accepts a swing request if
  the previous swing's cancel point minus a 0.05 s slack has passed.
- **Combo reset:** if no tap arrives within the window (0.30 s after the swing's end), the next tap starts hit 1.
  Taking a hit (hit-react) also resets the combo.
- **Cooldown after hit 3:** 0.50 s after its end (a 0.60 + 0.50 = 1.10 s lock from the swing's start). A tap in that
  time is buffered.
- **Hold:** holding ATTACK repeats the buffer, so a held button chains the combo (hit 1, 2, 3, wait for the
  cooldown, hit 1...).
- **Full combo at max speed:** hit 1 at 0, hit 2 at 0.30, hit 3 at 0.60 (ends 1.20), the cooldown ends 1.70: 36
  damage in 1.70 s, 21.2 damage per second at level 1.
- **Dodge cancel:** a dodge may start once the current swing's active window has ended (0.20, 0.20, 0.32 into
  hits 1, 2, 3).

### 4.2 Dodge and stamina

| Number | Value |
|---|---|
| Stamina max | 100 |
| Dodge cost | 30 (a dodge with less than 30 is rejected; stamina is never negative) |
| Dodge distance | 9 studs (stops early at a wall; ray-checked) |
| Dodge duration | 0.45 s |
| Dodge speed profile | quadratic ease-out: 40 studs/s at the start to 0 at the end (average 20) |
| I-frame window | 0.05 to 0.35 s from the server's start of the dodge (0.30 s long) |
| Dodge cooldown | 0.20 s after the dodge ends (so the earliest next dodge is 0.65 s after the last started) |
| Dodge direction | the move direction at the time of the tap; if standing still, backwards |
| Regen delay | 1.0 s after the last spend |
| Regen rate | 25 per second |
| Hit-react lock | 0.25 s on the player: attack locked for 0.25; dodge allowed after 0.15 |

Burst: 100 stamina is three dodges in a row (100, 70, 40, 10); the fourth needs 20 more, i.e. 1.0 + 0.8 = 1.8 s after
the third. Sustained: one dodge per 30/25 + 1.0 = 2.2 s, so the i-frame uptime on a long fight is 0.30 / 2.2 = 14%
(and at most 3 x 0.30 s in a 1.8 s burst).

### 4.3 Health, enemies, projectiles

| | Player (level 1) | Bandit Grunt | Bandit Archer |
|---|---|---|---|
| Health | 100 | 45 | 30 |
| Damage | (see 4.1) | 18 | 12 (arrow) |
| Move speed | 16 | 11 (chase and return) | 9 (walk), 12 (back away) |
| Aggro range (studs) | - | 28 | 45 |
| Leash from its pit | - | 55 | 70 |
| Wind-up (the telegraph) | - | 0.60 | 1.00 (draw) |
| Hit resolves at | - | 0.65 | 1.00 (release) |
| Whole attack clip | - | 1.20 | 1.30 |
| Attack cooldown (start to start) | - | 1.8 | 2.6 |
| Reach / range | - | 5.5, arc half-angle 55 degrees | arrow range 70 |
| Arrow speed | - | - | 60 studs/s |
| Preferred distance | - | melee (starts the wind-up inside 5.0) | 20 to 32; backs away if the target is within 12 |
| Knock-back to the player | - | 3.0 studs over 0.15 s | 1.0 stud over 0.10 s |
| Interrupted by | - | a finisher only (stagger 0.50); hits 1 and 2 only flinch | any hit (stagger 0.35: resets the draw) |
| EXP | - | 12 | 18 |
| Coins | - | 3 | 5 |

Grunt in detail: attacks when the target is within 5.0 and the wind-up starts; the arc test (5.5, 55 degrees, wall
ray) is done once at 0.65 (the resolve moment). If the target is out of arc or in a dodge i-frame at 0.65 the swing
misses. The aggro and leash use the straight distance from the pit; at the leash the Grunt returns to its pit and
heals to full in 3 s. The Archer shoots only with a clear ray; the aim line tracks the target until 0.75 s into the
draw, then locks; the arrow leaves along the locked direction. The arrow travels in a straight line at 60 studs/s up to 70
studs (1.17 s), is destroyed on a wall, a player or the end of its range; a player within an i-frame is passed through.
Arrow hit radius 0.6 (a capsule).

**SafeZone rule (server).** Enemies never fight in the safe zone: an enemy does not acquire, and drops, any target whose
HRP is inside the `SafeZone` rectangle grown by 2 studs (x -22..22, z 50..78), then walks back to its pit; every enemy move
goal is clamped to stay at least 6 studs outside the rectangle; a Grunt swing does not damage a player inside it; a server
arrow that enters the grown rectangle ends there. With the pits 41 studs from the zone and 54.6 from the nearest pad
(1.2), nothing reaches a player who has just respawned. **Enemy population:** at most 3 enemies live per pit (2 Grunts and 1 Archer), 21 in
total, with the server cap at 24; a dead enemy is replaced 10 s later.

**Dummy:** 500 health, no attack, no EXP, resets after 4 s without a hit; it rocks 8 degrees for 0.3 s when hit.

### 4.4 Feel numbers

| Effect | Number |
|---|---|
| Hit-stop (attacker's animation time scale to 0) | 0.06 s (hits 1, 2), 0.10 s (hit 3); only the local pose, the server clock is unchanged |
| Camera shake, you hit with 1 or 2 | amplitude 0.10 studs, 0.12 s |
| Camera shake, you hit with 3 | 0.30 studs, 0.20 s |
| Camera shake, you take damage | 0.35 studs, 0.25 s |
| Camera shake, you die | 0.50 studs, 0.40 s |
| Shake shape | offset on the camera X and Y, 24 Hz noise, amplitude x (1 - t/T)^2, roll 0.6 degrees per 0.1 stud of amplitude |
| Enemy hit flash | tint to (255, 240, 220) for 0.08 s on at most 8 parts |

### 4.5 Hits to kill (level 1)

| Who hits whom | Damage per hit | Hits to kill |
|---|---|---|
| Player (level 1) vs Grunt (45) | 10, 10, 16, 10 = 46 | **4** (one combo and one more hit) |
| Player (level 1) vs Archer (30) | 10, 10, 16 = 36 | **3** (exactly one full combo) |
| Grunt vs player (100) | 18 | **6** (6 x 18 = 108) |
| Archer vs player (100) | 12 | **9** (9 x 12 = 108) |

A Grunt on its own needs 6 hits at one per 1.8 s: it takes 9 s to kill a standing level-1 player; a level-1 player
takes about 2.4 s of combo time to kill it.

### 4.6 Level curve (levels 1 to 10)

Damage dealt = `round(base 10 x damageMultiplier x hitMultiplier)`. Max health = 100 + 12 x (level - 1). Level-up
restores health and stamina to full. Stamina stays at 100. EXP is awarded to every player who dealt at least 20% of
the enemy's health (the killer included). Enemies do not scale.

| Level | EXP to next level | Cumulative EXP | Max health (+gain) | Damage multiplier (+gain) | Hit 1 | Hit 3 | Hits to kill Grunt | Hits to kill Archer | Grunt hits to kill you | Archer hits to kill you |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 30 | 0 | 100 | 1.00 | 10 | 16 | 4 | 3 | 6 | 9 |
| 2 | 50 | 30 | 112 (+12) | 1.08 (+0.08) | 11 | 17 | 4 | 3 | 7 | 10 |
| 3 | 80 | 80 | 124 (+12) | 1.16 (+0.08) | 12 | 19 | 4 | 3 | 7 | 11 |
| 4 | 120 | 160 | 136 (+12) | 1.24 (+0.08) | 12 | 20 | 4 | 3 | 8 | 12 |
| 5 | 170 | 280 | 148 (+12) | 1.32 (+0.08) | 13 | 21 | 3 | 3 | 9 | 13 |
| 6 | 230 | 450 | 160 (+12) | 1.40 (+0.08) | 14 | 22 | 3 | 3 | 9 | 14 |
| 7 | 300 | 680 | 172 (+12) | 1.48 (+0.08) | 15 | 24 | 3 | 2 | 10 | 15 |
| 8 | 380 | 980 | 184 (+12) | 1.56 (+0.08) | 16 | 25 | 3 | 2 | 11 | 16 |
| 9 | 470 | 1,360 | 196 (+12) | 1.64 (+0.08) | 16 | 26 | 3 | 2 | 11 | 17 |
| 10 | max | 1,830 | 208 (+12) | 1.72 (+0.08) | 17 | 28 | 3 | 2 | 12 | 18 |

Kills to the first level-up: 30 EXP is 3 Grunts (36) or 2 Archers (36). Level 10 needs 1,830 EXP in total, about 150
Grunts, which is a long session, as intended for this slice. "Hits to kill" columns use the sequence hit 1, 2, 3, 1, 2, 3
(L1 to L4: 4 and 3; L5 to L6: 3 and 3; L7 on: 3 and 2).

---

## 5. Procedural animation

### 5.1 Conventions

- Clips are tables of keys. Each key row is `t | easing into this key | joint = (rx, ry, rz) degrees` (and an
  optional `+(x, y, z)` offset on `RootJoint`). The pose written at a key replaces the previous pose of that joint; joints not
  mentioned keep the **base pose** (Guard for the player, Idle for enemies). Between keys each joint's three angles and its
  offset are interpolated with the easing named on the destination key (`Linear`, `SineInOut`, `QuadOut`, `QuadIn`,
  `QuadInOut`, `CubicInOut`, `CubicOut`, `BackOut`).
- A joint's value is applied as `Motor6D.Transform = CFrame.new(offset) * CFrame.Angles(rad rx, rad ry, rad rz)`.
- Axes (the character faces -Z, +X is its right): a hanging limb swings **forward** with positive `rx`; the right
  arm lifts outward with positive `rz` (the left with negative `rz`); positive `ry` turns the body to the left; for
  the torso, positive `rx` is leaning **back** and negative `rx` leaning forward; knees bend with negative `rx`; a
  forward offset on `RootJoint` is negative `z`. These rules assume every Motor6D's C0 and C1 carry no rotation, which
  is true for the enemy rigs (3.5, 3.6) by construction and for the default R15 rig attachments. If a sign turns out
  wrong, flip it in one table (`AxisSign`, per joint and axis), never in the clips.
- **Axis-sign verification (two cheap checks, both required before Task 3 ships).**
  1. *Lune, every commit* (`RigMath.spec.luau`, Task 2). Lune's `@lune/roblox` gives the real `CFrame` and `Vector3`
     maths, so the spec builds each rig as Motor6D chains (`Part1 = Part0 * C0 * Transform * C1:Inverse()`) from the
     C0/C1 tables in 3.5 and 3.6, and an R15 chain from the default R15 attachment positions, then poses one joint at a
     time and asserts where a marker moves, in the HRP frame (character faces -Z):

     | Pose | Marker | Expected |
     |---|---|---|
     | `RightShoulder = (60, 0, 0)` | right hand | z < -0.8 and y higher than at rest (arm swings forward) |
     | `RightShoulder = (60, 0, 0)` then `RightElbow = (60, 0, 0)` | right hand | further forward and higher than with the elbow at 0 (forearm folds up) |
     | `RightShoulder = (0, 0, 60)` / `LeftShoulder = (0, 0, -60)` | each hand | x grows / x shrinks (arms lift outwards) |
     | `Waist = (0, 30, 0)` (enemy: `RootJoint`) | a point 1 stud in front of the chest | x < 0 (turns to its left) |
     | `Waist = (20, 0, 0)` (enemy: `RootJoint`) | head | z > 0 (leans back) |
     | `RightKnee = (-40, 0, 0)` (player only) | right foot | z > 0 (knee bends backwards) |
     | `RightHip = (30, 0, 0)` | right foot | z < 0 (leg swings forward) |
     | `RootJoint` offset `(0, 0, -0.9)` | lower torso | z = -0.9 (forward) |

     The same spec runs the Grunt club floor check (3.5) and the Archer IK check (5.6).
  2. *In game, once per avatar change* (the one thing Lune cannot see is a real avatar whose rig attachments are
     rotated). Setting `workspace:SetAttribute("PoseTest", true)` in the Studio command bar (or on the live server) makes
     each client step its own character, and the nearest Grunt and Archer, through the eight poses above for 2 s each.
     A label over the head names the pose and the expected motion, and the client prints one line per pose with the
     measured marker offset and `PASS` or `FAIL` from the same assertion code as the spec. A `FAIL` names the joint and
     axis to flip in `AxisSign`.
- Layers: legs and the base pose come from the walk/idle layer; combo clips drive the upper body (`Waist`, `Neck`,
  `RightShoulder`, `RightElbow`, `LeftShoulder`, `LeftElbow`) plus a visual-only `RootJoint` offset; the dodge, hit-react
  and death clips drive the whole body. A clip begins with a **0.06 s blend** (SineOut) from the current pose.
- Player R15 joints: `RootJoint` (LowerTorso), `Waist` (UpperTorso), `Neck`, `RightShoulder`, `RightElbow`,
  `RightWrist`, `LeftShoulder`, `LeftElbow`, `LeftWrist`, `RightHip`, `RightKnee`, `LeftHip`, `LeftKnee`. The default
  `Animate` script is disabled; legs are driven here (5.2).
- Enemy joints: `RootJoint`, `Neck`, `RightShoulder`, `LeftShoulder`, `RightHip`, `LeftHip` (no knees: one part per
  leg). The Grunt has no elbows; the Archer has a `RightElbow` on its draw arm only (3.6), driven by IK (5.6).

### 5.2 Player: Guard, idle and walk

**Guard** (the base pose): `Waist = (0, -10, 0)`, `Neck = (0, 10, 0)`, `RightShoulder = (45, 0, 12)`, `RightElbow =
(70, 0, 0)`, `LeftShoulder = (25, 0, -14)`, `LeftElbow = (40, 0, 0)`, `RightHip = (-10, 0, 0)`, `RightKnee = (-8, 0, 0)`,
`LeftHip = (12, 0, 0)`, `LeftKnee = (-14, 0, 0)`. (Forearm folded up 70 degrees puts the sword pointing forward and up.)

| Idle (loop, 2.4 s) | Easing | Pose |
|---|---|---|
| 0.0 | - | Guard |
| 1.2 | SineInOut | `Waist = (-3, -10, 0)`, `RightShoulder = (48, 0, 12)`, `RightElbow = (72, 0, 0)`, `RootJoint offset (0, -0.04, 0)` |
| 2.4 | SineInOut | Guard |

**Walk (light bob).** `f = speed / 7.5` Hz (2.13 Hz at 16 studs/s, 0.47 s per cycle), `phi = 2 pi f t`, evaluated every
frame, scaled by `min(speed / 16, 1)`. Only while on the ground and not in a combo, dodge or hit clip:

| Joint | Value |
|---|---|
| `RightHip` | `(30 sin phi, 0, 0)` |
| `LeftHip` | `(-30 sin phi, 0, 0)` |
| `RightKnee` | `(-(10 + 24 max(0, cos phi)), 0, 0)` |
| `LeftKnee` | `(-(10 + 24 max(0, -cos phi)), 0, 0)` |
| `LeftShoulder` | `(25 + 14 sin phi, 0, -14)` |
| `RightShoulder` | `(45 - 4 sin phi, 0, 12)` (the sword arm barely moves) |
| `Waist` | `(0, -10 + 4 sin phi, 0)` |
| `RootJoint offset` | `(0, 0.06 sin(2 phi), 0)` and `rz = 2.5 sin phi` |

### 5.3 Player: combo (durations equal the numbers in 4.1)

**Combo hit 1 (0.40 s, active 0.10 to 0.20): right high to left low slash**

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | Guard |
| 0.10 | SineInOut | `Waist = (-4, -40, 0)`, `Neck = (0, 40, 0)`, `RightShoulder = (118, 0, 52)`, `RightElbow = (34, 0, 0)`, `LeftShoulder = (30, 0, -30)`, `LeftElbow = (50, 0, 0)` (wind-up, sword up and right) |
| 0.20 | QuadOut | `Waist = (-8, 30, 0)`, `Neck = (0, -20, 0)`, `RightShoulder = (66, 0, -32)`, `RightElbow = (14, 0, 0)`, `LeftShoulder = (40, 0, -20)`, `LeftElbow = (60, 0, 0)` (strike end; the sweep of 70 degrees of waist turn takes the 0.10 s active window) |
| 0.40 | CubicInOut | Guard |

**Combo hit 2 (0.40 s, active 0.10 to 0.20): backhand, left low to right high**

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | the current pose (blend), normally near Guard |
| 0.10 | SineInOut | `Waist = (-6, 34, 0)`, `Neck = (0, -34, 0)`, `RightShoulder = (80, 0, -30)`, `RightElbow = (30, 0, 0)`, `LeftShoulder = (35, 0, -24)`, `LeftElbow = (45, 0, 0)` |
| 0.20 | QuadOut | `Waist = (-6, -36, 0)`, `Neck = (0, 30, 0)`, `RightShoulder = (96, 0, 62)`, `RightElbow = (10, 0, 0)`, `LeftShoulder = (28, 0, -18)`, `LeftElbow = (50, 0, 0)` |
| 0.40 | CubicInOut | Guard |

**Combo hit 3 (0.60 s, active 0.20 to 0.32): two-handed overhead chop with a lunge**

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | the current pose (blend) |
| 0.20 | SineInOut | `Waist = (14, -6, 0)`, `Neck = (-10, 6, 0)`, `RightShoulder = (172, 0, 18)`, `RightElbow = (58, 0, 0)`, `LeftShoulder = (150, 0, -20)`, `LeftElbow = (50, 0, 0)`, `RootJoint offset (0, 0, 0.2)` (rocks back) |
| 0.32 | QuadOut | `Waist = (-26, 0, 0)`, `Neck = (12, 0, 0)`, `RightShoulder = (52, 0, 4)`, `RightElbow = (10, 0, 0)`, `LeftShoulder = (44, 0, -8)`, `LeftElbow = (20, 0, 0)`, `RootJoint offset (0, 0, -0.9)` (lunge: visual only; the character's collision does not move) |
| 0.60 | CubicInOut | Guard, offset 0 |

The strike keys sit at the end of the active windows (0.20, 0.20, 0.32) and the wind-up keys at their starts (0.10,
0.10, 0.20), so the part of the animation that moves fastest is exactly the window in which the server tests the arc.
Hit-stop (0.06 s, 0.10 s) pauses the clip's clock at the moment the server reports the first hit; the clip then
resumes (the server's timers do not stop).

### 5.4 Player: dodge, hit-react, death

**Dodge roll (0.45 s, i-frames 0.05 to 0.35)**: the character faces the dodge direction at the start (the server sets
the facing), then rolls forward.

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | Guard |
| 0.05 | QuadOut | crouch: `Waist = (-30, 0, 0)`, `RightHip = (35, 0, 0)`, `LeftHip = (35, 0, 0)`, `RightKnee = (-70, 0, 0)`, `LeftKnee = (-70, 0, 0)`, `RightShoulder = (85, 0, 18)`, `LeftShoulder = (85, 0, -18)`, `RightElbow = (100, 0, 0)`, `LeftElbow = (100, 0, 0)`, `RootJoint = (0, 0, 0) offset (0, -0.5, 0)` |
| 0.22 | Linear (angle), SineInOut (offset) | `RootJoint = (-180, 0, 0)` offset `(0, -1.5, 0)` |
| 0.40 | Linear (angle), SineInOut (offset) | `RootJoint = (-360, 0, 0)` offset `(0, -0.5, 0)` (a full forward roll in 0.35 s, 1030 degrees per second) |
| 0.45 | CubicOut | Guard, offset 0 (stand up) |

**Hit-react (0.25 s)**

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | the current pose |
| 0.06 | QuadOut | `Waist = (16, -10, 0)`, `Neck = (14, 0, 0)`, `RightShoulder = (20, 0, 28)`, `LeftShoulder = (20, 0, -28)`, `RootJoint offset (0, 0, 0.15)` |
| 0.25 | QuadInOut | Guard |

**Death (0.90 s, then held until the respawn)**

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | the current pose |
| 0.20 | QuadOut | `Waist = (10, 0, 0)`, `Neck = (20, 0, 0)`, `RightShoulder = (30, 0, 40)`, `LeftShoulder = (30, 0, -40)` |
| 0.90 | QuadIn | `RootJoint = (88, 0, 0)` (fall backwards) offset `(0, -2.35, 0.5)` (tune on first playtest: the body ends flat on the floor), `RightShoulder = (150, 0, 25)`, `LeftShoulder = (110, 0, -25)`, knees `(-10, 0, 0)` |

### 5.5 Bandit Grunt

**Idle (loop 1.6 s):** 0.0: `RightShoulder = (20, 0, 8)` (the club points forward and down), `LeftShoulder = (15, 0, -8)`, `RootJoint = (-3, 0, 0)` (a forward lean); 0.8
(SineInOut): `RightShoulder = (24, 0, 8)`, `RootJoint offset (0, -0.05, 0)`; 1.6 (SineInOut): as 0.0.

**Walk (chase, 11 studs/s):** `f = speed / 8` Hz (1.38 Hz), `phi = 2 pi f t`: `RightHip = (34 sin phi, 0, 0)`, `LeftHip = (-34
sin phi, 0, 0)`, `RightShoulder = (20 - 10 sin phi, 0, 8)`, `LeftShoulder = (15 + 25 sin phi, 0, -8)`, `RootJoint = (-6, 0, 3
sin phi)`, offset `(0, 0.07 sin 2 phi, 0)`.

**Attack, club chop (1.20 s; wind-up 0.00 to 0.60; strike 0.60 to 0.70; the server tests at 0.65; recovery to 1.20):**

| t | Easing | Pose |
|---|---|---|
| 0.00 | - | Idle |
| 0.20 | SineInOut | `RightShoulder = (70, 0, 12)`, `RootJoint = (4, 0, 0)` |
| 0.60 | SineInOut | `RightShoulder = (165, 0, 10)` (club overhead), `LeftShoulder = (60, 0, -20)`, `RootJoint = (10, 0, 0)` offset `(0, 0, 0.3)`, `Neck = (8, 0, 0)` |
| 0.70 | QuadOut | `RightShoulder = (10, 0, 0)`, `LeftShoulder = (30, 0, -12)`, `RootJoint = (-14, 0, 0)` offset `(0, 0, -0.8)`, `Neck = (-10, 0, 0)` |
| 1.20 | CubicInOut | Idle |

At 0.65 (halfway through the 0.10 s strike) the QuadOut progress is `1 - (1 - 1/2)^2 = 0.75`, so the arm is at
`165 - 155 x 0.75 = 49` degrees and the body leans 8 forward; with the club's 60-degree tilt the club points 101 degrees
from straight down (just past horizontal), its head 2.1 above the floor and 4.0 in front of the Grunt: it is crossing the
target's chest at the moment the server resolves the hit. At 0.60 it points up and back over the shoulder (wind-up) and
at 0.70 down and forward at 56 degrees (follow-through). Telegraph: `Eyes` and the club head turn red-orange over 0.00 to 0.60 (the club head `Color` lerps
(84,56,34) to (255,90,50)), and the telegraph disc (7.2) fades in for the same 0.60 s.

**Hit-react (flinch 0.18 s):** 0.00 current; 0.06 QuadOut `RootJoint = (14, 0, 0)`, `Neck = (16, 0, 0)`, `RightShoulder` +20; 0.18 QuadInOut back to the
current action's pose (Idle).
**Stagger (0.50 s, only from a finisher):** 0.00 current; 0.10 QuadOut `RootJoint = (28, 0, 0)` offset `(0, 0, 0.5)`,
`RightShoulder = (40, 0, 35)`, `LeftShoulder = (40, 0, -35)`, `Neck = (20, 0, 0)`; 0.30 hold; 0.50 CubicInOut Idle.

**Death (1.0 s):** 0.00 current; 0.25 QuadOut `RightShoulder = (150, 0, 25)`, `LeftShoulder = (150, 0, -25)`, `RootJoint = (12, 0, 0)`;
0.70 QuadIn `RootJoint = (88, 0, 0)` offset `(0, -2.7, 0.8)`; 1.00 BackOut small settle (offset y -2.65). The body then lies 1.2 s,
fades over 0.6 s (Transparency 0 to 1 on the parts, 8 at a time) and is returned to the pool at 2.8 s after the start.

### 5.6 Bandit Archer

**Idle (loop 2.0 s):** 0.0: `LeftShoulder = (60, 0, 20)` (bow held canted in front), `RightShoulder = (12, 0, 6)`,
`RightElbow = (15, 0, 0)`, `RootJoint = (-2, 0, 0)`; 1.0 SineInOut: `LeftShoulder = (63, 0, 20)`, offset `(0, -0.04, 0)`;
2.0 SineInOut: as 0.0.

**Walk and retreat (9 studs/s; 12 when backing away, played in reverse direction):** `f = speed / 7` Hz,
`RightHip = (30 sin phi, 0, 0)`, `LeftHip = (-30 sin phi, 0, 0)`, `RightShoulder = (12 - 8 sin phi, 0, 6)`, `RightElbow =
(15, 0, 0)`, `LeftShoulder = (60, 0, 20)` (bow arm steady), offset `(0, 0.05 sin 2 phi, 0)`.

**Draw and release (1.30 s).** Square stance: the server keeps the HRP facing the target (tracking until 0.75, then
locked), the body does not turn side-on. The bow arm is keyed; the draw arm (`RightShoulder`, `RightElbow`) is solved
every frame by two-bone IK (`RigMath.twoBoneIK`, Task 2) so the hand always sits on the string. The old side-on keys
(`RootJoint = (0, 35, 0)`, "hand to the cheek" `RightShoulder = (86, 0, 78)`) are gone: with a one-part arm that pose put
the draw hand 1.5 studs right of the string.

| t | Easing | Bow arm, body | Draw hand target (the IK goal), string |
|---|---|---|---|
| 0.00 | - | Idle | Idle pose (IK weight 0); the nocked arrow appears, `d = 0` |
| 0.15 | QuadOut | `LeftShoulder = (105.4, 0, 23.6)` (bow up, upright, on the target), `Neck = (-4, 0, 0)` | IK weight 0 to 1 over 0.00 to 0.15; goal = the rest nock, bow frame (0, 0, 0.457) |
| 1.00 | SineInOut | unchanged | goal slides along the bow's +Z from 0.457 to 0.95 between 0.15 and 1.00: `d` 0 to 0.49 |
| 1.00 | release tick | - | server spawns the arrow; the nocked arrow hides; the string snaps to rest (`d` to 0 in 0.06 s, BackOut) |
| 1.06 | QuadOut | `LeftShoulder = (108, 0, 23.6)` | goal = the full-draw nock + (0.35, 0.10, 0) in the HRP frame (the hand flies out to the right) |
| 1.30 | CubicInOut | Idle | IK weight 1 to 0 over 1.06 to 1.30 |

IK set-up: shoulder = the RightShoulder pivot in world space, bone lengths 1.05 and 1.00, pole = `HRP.CFrame *
(3.0, 0.75, -1.0)` (out to the right and a little forward, so the elbow stays clear of the chest). The solver returns the
elbow point; the upper arm's rotation has -Y towards the elbow and -Z towards the forearm's side, `RightShoulder.Transform =
(Torso.CFrame * C0).Rotation:Inverse() * upperRotation`, and `RightElbow.Transform = CFrame.Angles(rad(e), 0, 0)` with `e`
the angle between the two bones. IK weight `w` blends `Transform = idleTransform:Lerp(ikTransform, w)`.

Checked numerically (HRP frame; target along -Z): bow grip at (-0.30, 1.25, -1.81); at the rest nock the elbow is at
(0.50, 1.02, -0.81), at full draw (0.69, 1.10, -0.89); the hand reaches its goal exactly for the whole pull; neither arm
bone's centreline enters the torso or head box beyond 0.35 from a joint; at full draw the hand is 0.09 in front of the
chest. The same numbers are asserted by `RigMath.spec.luau`.

Telegraph: the nocked `NockHead` turns Neon red-orange over t = 0.50 to 1.00, and the aim line (7.2) shows from t =
0.50 (it tracks the target until t = 0.75, then locks). The draw lasts the full 1.0 s that the numbers in 4.3 give.
**Hit-react (stagger 0.35 s, cancels the draw; the IK weight drops to 0 over the first 0.08 s):** 0.00 current; 0.08 QuadOut `RootJoint = (18, 0, 0)`, `RightShoulder = (30, 0, 40)`,
`LeftShoulder = (40, 0, -30)`, `Neck = (14, 0, 0)`; 0.35 CubicInOut Idle. **Death (0.90 s):** 0.00 current; 0.20 QuadOut `RootJoint =
(10, 0, 0)`, `RightShoulder = (140, 0, 30)`, `LeftShoulder = (100, 0, -30)`; 0.90 QuadIn `RootJoint = (88, 0, 0)` offset `(0, -2.65, 0.7)`.
The bow stays welded to the hand. Fade and pool return as for the Grunt.

### 5.7 Replication

- The server owns the action state. For a player it writes on the **Character** (and for an enemy on its Model):
  `Action` (string: `Idle`, `Attack1`, `Attack2`, `Attack3`, `Dodge`, `Hit`, `Stagger`, `Dead`, `Windup` for the
  Grunt, `Draw` for the Archer), `ActionTick` (the server's `workspace:GetServerTimeNow()` at the start), and for a dodge
  `ActionDir` (the angle in degrees, 0 to 360, as a number). One write per action start; at most about 2.5 per player
  per second.
- Every client animates every rig from those attributes: `t = GetServerTimeNow() - ActionTick`; if `t` is past the
  clip's length the rig returns to Idle/Walk. A client that joins or streams a rig in mid-action starts at `t`, not
  at 0. Walking is derived locally from `Humanoid.MoveDirection` and velocity.
- **Prediction:** the local player starts the clip the moment they tap (using their own clock) and shifts to the
  server's `ActionTick` when the attribute arrives; if the server rejects the request (no attribute change in 0.2 s),
  the local clip is cancelled with a 0.1 s blend.
- Distance culling: rigs within 45 studs update every frame, between 45 and 90 every third frame, beyond 90 not at all
  (the last pose is kept).


### 5.8 Network ownership and projectiles

- **Enemies are server-owned.** Each enemy Model has a `Humanoid` and an unanchored HRP (the only part with physics; the
  rest are welded, `Massless`, `CanCollide=false`). The server calls `HRP:SetNetworkOwner(nil)` every time it parents an
  enemy into the workspace (fresh or from the pool), and the 10 Hz AI loop re-asserts it if `HRP:GetNetworkOwner()` is
  ever not nil (a player standing on or pushing an enemy can otherwise be handed ownership automatically). Movement is
  `Humanoid:MoveTo` on the server, so clients see the server's interpolated position; clients never move enemies.
- **Poses are client-local.** Every client writes `Motor6D.Transform` on its own copy of every rig from the replicated
  `Action`/`ActionTick` attributes (5.7). Those writes do not replicate and the server never reads them: hit tests use the
  server's HRP positions and the numbers in section 4 only.
- **Players own their characters** (Roblox default). The dodge displacement is applied by the owning client; the server
  checks it: the HRP may move at most 9 + 2 studs (slack) during a dodge and at most `16 x dt + 4` otherwise, measured on
  the server's Heartbeat; a breach snaps the HRP back to its last accepted position and drops the action.
- **Arrows are simulated on the server only, with no Instance there.** On the release tick the server records
  `{id, origin, dir, t0 = workspace:GetServerTimeNow(), speed 60, range 70, shooter}`. Each Heartbeat it advances every
  live arrow from its previous point to `origin + dir x 60 x (now - t0)` with one `workspace:Raycast` against the world
  (filter: excludes enemies, players and FX), then a 0.6-radius capsule test against each player's HRP (players inside a
  dodge's i-frames are skipped). A hit ends the arrow and applies the damage on the server; a wall, the range or the
  SafeZone ends it without damage.
- **Clients draw an FX copy from replicated events.** The server fires `ArrowFired(id, origin, dir, t0, maxDist)` to
  every client (a reliable `RemoteEvent`: a lost start would leave the arrow invisible) and
  `ArrowEnded(id, point)` when it ends. A client takes an arrow from its own pool of 16 (3.7, created once at start-up),
  places it at `origin + dir x 60 x (now - t0)` so it is already where the server's arrow is despite latency, moves it on
  `RenderStepped`, and on `ArrowEnded` (or at `maxDist`) snaps it to the end point and returns it to the pool 0.15 s
  later. The FX arrow never deals damage and needs no collision. Load: at most 8 Archers x 1 shot per 2.6 s, so about
  3 `ArrowFired` and 3 `ArrowEnded` per second for the whole server.
- **Remote validation recap:** the only client-to-server remotes are `Attack(clientTime)` and `Dodge(clientTime, dir)`;
  both are rate limited (Attack 6 per second, Dodge 3 per second) and checked against server state (4.1, 4.2).
---

## 6. HUD

The HUD is one `ScreenGui` (`ResetOnSpawn=false`, `IgnoreGuiInset=true`) and every size is in pixels. `safe` is the
screen's safe area (left, right, top, bottom) and `T` is the top-bar inset (`GuiService:GetGuiInset().Y`, normally 36 on a
phone). Rectangles are `{x, y, w, h}` in absolute screen pixels from the top-left.

### 6.1 Bars (top left, safe-area aware)

| Element | Position and size (pixels) | Colours |
|---|---|---|
| Level badge | `x = safe.left + 16`, `y = T + 8`, 44 x 44 circle (`UICorner` 22), text "L" + level, 20 px | fill (36, 30, 28), stroke 2 px (252, 222, 120), text (252, 222, 120) |
| Health bar | `x = safe.left + 16 + 44 + 8`, `y = T + 8`, width `bw`, height 22 | back (30, 24, 22) transparency 0.35; fill (196, 48, 44); delayed "ghost" fill (255, 214, 190) catches up in 0.4 s; text "100 / 100" 14 px white |
| Stamina bar | same x, `y = T + 8 + 22 + 6`, width `bw`, height 14 | back (30, 24, 22) 0.35; fill (224, 178, 60); turns (150, 120, 40) while the delay timer runs; flashes (255, 90, 60) for 0.25 s when a dodge is rejected |
| EXP bar | same x, `y = T + 8 + 22 + 6 + 14 + 6`, width `bw`, height 10 | back (30, 24, 22) 0.35; fill (96, 150, 230); text "EXP 12 / 30" 11 px |

`bw = clamp(round(W x 0.30), 200, 360)`. Example (844 x 390, safe.left 47, T 36): badge at (63, 44); bars at x = 63 + 44 + 8 =
115, bar width `round(844 x 0.30) = 253`: health (115, 44, 253, 22), stamina (115, 72, 253, 14), EXP (115, 92, 253, 10); the block's
bottom edge is 102. The health, stamina and EXP bars have different heights and colours (red, gold, blue) so they are
distinguishable without colour.

### 6.2 ATTACK and DODGE buttons (touch)

Placed from the **real jump button rectangle** `J = {x, y, w, h}` (read from `PlayerGui.TouchGui.TouchControlFrame.JumpButton`'s
`AbsolutePosition` and `AbsoluteSize`, converted with a `toLocal`-style origin shift if this gui is not at (0, 0), the way
`GunHud.toLocal` does) and the safe area. It is a pure function of `(W, H, safe, J)`, tested with Lune.

```
GAP = 16;  MIN_ATTACK = 72;  MIN_DODGE = 64;  MAX_ATTACK = 104;  MAX_DODGE = 80
place(W, H, safe, J):
    jw     = max(J.w, J.h)
    a      = clamp(round(jw * 1.15), 72, 104)             -- ATTACK size
    d      = clamp(round(jw * 0.85), 64, 80)              -- DODGE size
    bottom = min(J.y + J.h + 3, H - safe.bottom - 8)      -- ATTACK bottom edge
    while a > 72 and bottom - a - GAP - d < safe.top + 8:  a -= 1
    ATTACK = { x = J.x - GAP - a,  y = bottom - a,        w = a, h = a }
    DODGE  = { x = ATTACK.x + a - d, y = ATTACK.y - GAP - d, w = d, h = d }
```

ATTACK sits 16 px to the left of the jump button, bottom-aligned with it; DODGE sits 16 px above ATTACK, right-aligned
with it, so it is up and to the left of the jump button and never above it (the thumb arc stays free). Neither rectangle
can overlap J: ATTACK's right edge is `J.x - 16` and DODGE's right edge equals ATTACK's. `round(v) = floor(v + 0.5)`.
**Why 16:** each button's invisible hit area is its rectangle grown by 8 px on every side, so two buttons need a gap of
at least 8 + 8 = 16 for their hit areas not to overlap (the old 14 overlapped by 2). With 16 the ATTACK and DODGE hit areas
meet exactly and never overlap, and ATTACK's hit area ends 8 px left of the jump button's own rectangle.

**Worked example 1: 844 x 390, safe = {left 47, right 47, top 0, bottom 21}, J = {697, 266, 88, 88}.**
`jw = 88`; `a = clamp(round(101.2) = 101, 72, 104) = 101`; `d = clamp(round(74.8) = 75, 64, 80) = 75`;
`bottom = min(266 + 88 + 3 = 357, 390 - 21 - 8 = 361) = 357`. The while-loop test: `357 - 101 - 16 - 75 = 165 >= 0 + 8`,
so no shrink. `ATTACK = {697 - 16 - 101 = 580, 357 - 101 = 256, 101, 101}`: right edge 681, bottom edge 357.
`DODGE = {580 + 101 - 75 = 606, 256 - 16 - 75 = 165, 75, 75}`: right edge 681, bottom edge 240.
Checks: ATTACK's right edge 681 is 16 left of J.x = 697; DODGE's bottom edge 240 is 26 above J.y = 266; ATTACK and DODGE
are 16 apart vertically (256 - 240), so their hit areas (grown by 8) touch at y = 248 and do not overlap. Sizes 101 and 75.

**Worked example 2: 667 x 375 (small phone), safe = {0, 0, 0, 0}, J = {565, 283, 72, 72}.**
`jw = 72`; `a = clamp(round(82.8) = 83, 72, 104) = 83`; `d = clamp(round(61.2) = 61, 64, 80) = 64` (raised to the minimum);
`bottom = min(283 + 72 + 3 = 358, 375 - 0 - 8 = 367) = 358`; the shrink test `358 - 83 - 16 - 64 = 195 >= 8` passes.
`ATTACK = {565 - 16 - 83 = 466, 358 - 83 = 275, 83, 83}` (right edge 549, bottom 358).
`DODGE = {466 + 83 - 64 = 485, 275 - 16 - 64 = 195, 64, 64}` (right edge 549, bottom 259).
Checks: 549 + 16 = 565 = J.x; DODGE bottom 259 is 24 above J.y 283; the two buttons are 16 apart (275 - 259). Both at least 64.

**Worked example 3 (short screen): 568 x 320, safe all 0, J = {478, 235, 64, 64}.** `jw = 64`; `a = clamp(round(73.6) = 74, 72, 104)
= 74`; `d = clamp(round(54.4) = 54, 64, 80) = 64`; `bottom = min(235 + 64 + 3 = 302, 320 - 8 = 312) = 302`; `302 - 74 - 16 - 64 = 148 >= 8`.
`ATTACK = {478 - 16 - 74 = 388, 228, 74, 74}`; `DODGE = {388 + 74 - 64 = 398, 228 - 16 - 64 = 148, 64, 64}` (bottom 212, 23 above J.y).
On any screen at least 320 high the shrink loop never has to run for J up to 90 px (the tallest block, 104 + 16 + 80,
is 200).

Hit areas are the rectangles grown by 8 px (invisible); with GAP 16 they never overlap each other, and `HudLayout.spec.luau` (Task 2) asserts that for the three examples and a sweep of J sizes 56 to 120 and screens 568 x 320 to 2778 x 1284.
Pressed: scale 0.92 for 0.05 s. **ATTACK** is a circle (`UICorner` 50%), fill (176, 40, 36) transparency 0.2, stroke 3 px (250,
220, 200), the text "ATTACK" in 20 px bold. **DODGE** is a circle, fill (46, 92, 150) transparency 0.2, same stroke, text "DODGE"
18 px; while stamina is below 30 the fill is dimmed to transparency 0.6 and a thin ring shows the regen progress; the
dodge cooldown shows as a dark sweep. Touch button label text is the only text (no icons, no images). On PC there are no
buttons: left mouse button or `F` is ATTACK, `Q` is DODGE (Space stays jump).

### 6.3 World-space and overlay elements

| Element | Spec |
|---|---|
| Floating damage number | `BillboardGui` (pool of 28, 7.2), a `TextLabel` 28 px bold, 36 px for a finisher; colour (255, 246, 220) dealt, (255, 98, 70) taken (shown to the victim only); rises 3.5 studs in 0.70 s (QuadOut), fades over the last 0.25 s, x jitter +/-0.8 studs; a thin dark outline `TextStrokeTransparency 0.4` |
| Enemy health bar | `BillboardGui` (pool of 24), 3.2 x 0.36 studs, `StudsOffset (0, 4.2, 0)` above the HRP (Grunt hood top 3.4 above the HRP, Archer 3.8, so 4.2 clears both), AlwaysOnTop false; back (30, 24, 22) with a 2 px border, fill (196, 60, 44) (the Archer the same, name label none); shown when damaged or within 40 studs, hidden after 4 s without damage |
| Death screen | full-screen frame (20, 10, 10) transparency 0.35 fading in over 0.6 s; "YOU DIED" 56 px (200, 40, 36) at 38% of the height; below it "Respawning in 5" 28 px (240, 228, 200) counting down each second; no buttons; at 0 the screen fades out over 0.4 s |
| Level-up banner | 320 x 56 pill (`UICorner` 28), fill (36, 30, 28) transparency 0.15, stroke 2 px (252, 222, 120); "LEVEL 3" 26 px (252, 222, 120) and below "+12 max health, +8% damage" 16 px (240, 228, 200); `y = max(bars bottom + 12, round(H x 0.30))` (bars bottom is 102 in the example, so y = max(114, 117) = 117 at H = 390), centred; slides down 24 px in 0.30 s (QuadOut), holds 2.0 s, fades out 0.40 s (2.7 s in all) |
| Hit vignette | a red-tinted full-screen edge frame, transparency 0.55 to 1 over 0.25 s when the player takes damage (a single `UIGradient`-free frame, no image) |

---

## 7. FX

All FX are pooled, created once at the start; nothing is created during play. Particle emitters live on `Attachment`s
under `workspace.Terrain` (no parts) except where a part is listed.

| FX | Pool and how | Numbers |
|---|---|---|
| Sword trail | one `Trail` per sword (12 in the worst case), `Enabled` from the wind-up peak to 0.08 s after the strike end (0.10 to 0.28 for hit 1 and 2, 0.20 to 0.40 for hit 3) | `Lifetime 0.18`, `MinLength 0.1`, `LightEmission 0.4`, `Color` (230,236,246) to (200,210,230), `Transparency` 0.15 to 1, `WidthScale` 1 to 0.3; attachments `TrailBase` and `TrailTip` (3.1) |
| Hit sparks | pool of 16 `Attachment` + `ParticleEmitter`, `Emit(n)` | n = 6 (hits 1, 2), 10 (hit 3), 4 for a hit on the player; lifetime 0.18 to 0.30, speed 18 to 30, size 0.25 to 0, colour (255,214,120) to (255,120,40), LightEmission 1, SpreadAngle 70, acceleration (0, -30, 0) |
| Damage numbers | pool of 28 `BillboardGui` (6.3) | life 0.70 s each |
| Arrow trail | one `Trail` per pooled arrow (16) | `Lifetime 0.22`, width 0.12, colour (240,232,210), transparency 0.5 to 1, `LightEmission 0.2`, enabled in flight only |
| Dodge dust | pool of 8 attachments with emitters | at the start and at the end of a roll `Emit(6)`; lifetime 0.5, speed 4 to 8, size 0.8 to 2.2, colour (178,164,140), transparency 0.55 to 1; also used for the enemy death puff (`Emit(6)`) |
| Level-up | pool of 2 effects: 1 emitter `Emit(24)` (gold (252,214,100), lifetime 0.9, speed 10 to 16 upward, size 0.35 to 0) + a ring part (Neon Cylinder, diameter 3 to 10 and Transparency 0.3 to 1 over 0.6 s, 0.2 thick) + a pillar part (Neon Cylinder 1.5 x 14, transparency 0.7 to 1 over 0.8 s) | 2 effects x 2 parts = 4 parts |
| Telegraph | pool of 8 flat parts (Neon, `CanCollide=false`, `CanQuery=false`) | Grunt: a disc, diameter 11 (radius 5.5 = its reach), height 0.06, colour (255, 64, 40), transparency 0.9 to 0.55 over its 0.60 s wind-up; Archer: a line 0.12 wide, up to 40 long, transparency 0.8 to 0.4 over t = 0.50 to 1.00; only the 8 nearest enemies to the camera telegraph |
| Hit flash | tween on at most 8 parts of the target | 0.08 s |
| Torch fire | 6 emitters (one per live torch light, 2.3) | rate 12, lifetime 0.5 to 0.8 |

### Worst case: 12 players and 24 enemies

| Quantity | Calculation | Count |
|---|---|---:|
| Hits on enemies per second | 12 players x 2.5 hits/s (one hit per 0.40 s) | 30 per s |
| Damage numbers alive | 30 per s x 0.70 s = 21, plus at most 3.5 for your own damage taken (5 per s x 0.70) | 24.5, pool 28 |
| Spark bursts alive | (30 + 12 hits on players) per s x 0.30 s (the longest lifetime) | 12.6 of 16 pool |
| Spark particles | 30 per s x 0.30 x 10 (as if every hit were a finisher) + 12 per s x 0.30 x 4 | 90 + 14.4 = **105** |
| Dodge dust | the whole pool of 8 bursts alive at once x 6 | **48** |
| Torch fire | 6 emitters x 12 per s x 0.8 s (the longest lifetime) | **58** |
| Level-up | 2 effects at once x 24 | **48** |
| **Particles, worst case** | 105 + 48 + 58 + 48 | **259 of a 320 cap, 61 spare (typical about 120)** |
| Trails | 12 swords + 16 arrows | 28 |
| Dynamic lights | torch pool | 6 |
| Telegraph parts | pool | 8 |
| `BillboardGui` | 28 damage numbers + 24 health bars | 52 |
| Arrows alive | 24 enemies, at most 8 Archers x 1 arrow per 2.6 s x 1.17 s flight, pool kept at | 16 |
| Animated rigs | 12 players (13 joints) + 16 Grunts (6 joints) + 8 Archers (7 joints) | 156 + 96 + 56 = 308 `Transform` writes per frame at the worst (near rigs only, 5.7) |

The old table used typical lifetimes and averaged burst sizes and came to 309 on paper (325 when recounted with the
longest lifetimes); this one uses the longest lifetime and the largest burst everywhere. On top of the arithmetic, the
client enforces the cap: `FxBudget` (a pure module, Lune-tested) keeps a running count of particles alive (each `Emit(n)`
adds n until `now + maxLifetime`; the 6 torch emitters reserve their 58), and an `Emit` that would take the total above
300 is cut to fit, or skipped if fewer than 2 would remain.

If the frame rate falls below 40 fps for 3 s the client halves every `Emit` count, drops trails of rigs beyond 45
studs and turns shadows off on the 2 torch lights; it restores them above 50 fps.

---

## 8. Budgets, what is left out, consistency

### 8.1 Budgets for a cheap phone

| Budget | Limit | Used (worst case) |
|---|---|---|
| Parts in the world | 4,000 | 3,509 (1.10) |
| Enemy parts, each | 40 | Grunt 31, Archer 39 |
| Player kit parts, each | 40 | 38 over all four items (sword 12, scabbard kit 7, shield 6, armour 13) |
| Dynamic lights | 6 | 6 (2 with shadows) |
| Particles alive | 320 | 259 worst case, hard-capped at 300 by `FxBudget` |
| Trails | 28 | 28 |
| Server AI rate | 10 Hz | 24 enemies |
| `StreamingEnabled` | on, `StreamingMinRadius` 128, `StreamingTargetRadius` 256 (the whole 160 x 160 arena is inside it) | - |
| Render | `CastShadow=false` on every part under 1 stud in any dimension; `Reflectance` 0 except puddles | - |

### 8.2 What is left out

No meshes, textures, decals or images; no sounds (the `Sfx` stub stays silent); no ragdoll, no physics debris, no cloth
(capes and banners are static parts); no per-enemy lights or shadows; no water or terrain; no animated clouds; no
blood; no gear models beyond the starting kit (the data model keeps `Gear` slots only); no bosses, gates that open
or other areas; no first-person view of the arms; no minimap; no lock-on (the arc test and auto-turn to the nearest enemy
within the arc of 60 degrees are enough on a phone).

### 8.3 Consistency table (for the reviewer)

| Check | Numbers | Result |
|---|---|---|
| Hit 1 and 2 clip length vs duration | clip keys end at 0.40; duration 0.40 | match |
| Hit 3 clip length vs duration | keys end at 0.60; duration 0.60 | match |
| Active windows vs strike keys | hits 1, 2: wind-up key 0.10, strike key 0.20, active 0.10 to 0.20; hit 3: 0.20 and 0.32, active 0.20 to 0.32 | match |
| Dodge clip vs numbers | clip 0.45; i-frames 0.05 to 0.35 inside the roll 0.05 to 0.40; distance 9 over 0.45 s | match |
| Full combo timing | 0 + 0.30 + 0.30 + 0.60 + 0.50 cooldown = 1.70 s | 36 damage / 1.70 = 21.2 per s |
| Buffer vs cancel point | buffer 0.25, cancel 0.30, so taps from 0.05 are queued; the window to continue is 0.30 after the end | consistent |
| Grunt wind-up vs telegraph | wind-up 0.60 = clip wind-up keys 0 to 0.60 = disc fade 0.60 = eyes colour 0.60; strike 0.60 to 0.70; resolve at 0.65 with the club crossing the target's chest (5.5) | match |
| Archer draw vs telegraph | draw 1.00 = bow up at 0.15, IK pull 0.15 to 1.00 (d 0 to 0.49); line shows 0.50 to 1.00; lock at 0.75; release 1.00 | match |
| Dodge timing vs telegraph | i-frames cover the 0.65 s Grunt resolve if the server receives the dodge between 0.30 and 0.60 s after the wind-up starts (`d + 0.05 <= 0.65 <= d + 0.35`): a 0.30 s window | feasible (reaction 0.25 + 0.05 latency) |
| Archer arrow vs dodge | impact at `range / 60` after release (0.42 s at 25 studs); the same 0.30 s window of tap times applies | feasible |
| Enemy cycle vs cooldown | Grunt 1.20 clip < 1.8 period (0.6 idle); Archer 1.30 clip < 2.6 period (1.3 idle) | consistent |
| Stamina costs vs regen | cost 30, rate 25 per s, delay 1.0: 1.2 s to refund one dodge, 2.2 s per sustained dodge; 100 stamina = 3 dodges | i-frame uptime 14% sustained |
| Hit-react vs dodge | player hit-react 0.25, dodge allowed after 0.15 | consistent with the dodge cancel |
| Hits to kill | player vs Grunt 45 / (10, 10, 16, 10) = 4; vs Archer 30 / (10, 10, 16) = 3; Grunt 6 hits on you, Archer 9 | matches 4.5 and 4.6 |
| EXP | Grunt 12, Archer 18; level 2 at 30 (3 Grunts or 2 Archers) | matches 4.6 |
| Part counts | sword 12, scabbard kit 7, shield 6, armour 13 = 38 (cap 40); Grunt 31, Archer 39 (cap 40); arrow 4 | match |
| Arena clearances | 1.2 table, recomputed by `ArenaLayout.spec.luau` | all pass; pit to safe zone 41.2, pit to pad 54.6 |
| Light count | 16 torches, 6 lights | at most 6 alive |
| Part total | 1,989 static + 960 + 480 + 64 + 16 | 3,509 under 4,000 |
| Damage number pool | 21 + 3.5 = 24.5 alive at 30 hits per s | pool 28 |
| Particle peak | 105 + 48 + 58 + 48 = 259 with the longest lifetimes | cap 320, runtime guard at 300 |
| HUD vs jump | ATTACK right edge = J.x - 16; DODGE bottom at least 23 above J.y in all three examples; ATTACK/DODGE gap 16 = 2 x the 8 px hit-area growth | no overlap of rectangles or hit areas |

### 8.4 Review fixes (the nine Important findings)

| # | Finding | Fix | Where |
|---|---|---|---|
| 1 | Pit-to-safe-zone clearance was 32, not 40; the Archer's 45 aggro reached the spawn pads | southern pits moved to (+/-56, 24): 41.2 from the zone, 54.6 from the nearest pad; plus the server SafeZone rule | 1.1, 1.2, 4.3 |
| 2 | Player kit was 46 parts against the 40-part rule | pommel nut, scabbard frog and shield studs cut: 38 | 3.1 to 3.4, 1.10, 8.1 |
| 3 | HUD hit-area gap 14 < 16 | GAP 16, examples recomputed, sweep in `HudLayout.spec.luau` | 6.2 |
| 4 | Particle total 325 > 320 | burst sizes and torch rate lowered, worst case recounted at the longest lifetimes (259), `FxBudget` hard cap at 300 | 7, 8.1 |
| 5 | Grunt club went about 1 stud into the floor | club tilted 60 degrees forward of the fist, shortened; strike re-keyed so the club crosses the chest at the 0.65 resolve; lowest point +0.17 | 3.5, 5.5 |
| 6 | Enemy Motor6D pivots missing | C0/C1 tables for both rigs, all rotation-free | 3.5, 3.6 |
| 7 | Axis-sign verification incomplete | eight per-axis assertions in `RigMath.spec.luau` plus the in-game `PoseTest` that prints PASS/FAIL per pose | 5.1 |
| 8 | Archer draw pose could not reach the string | `RightElbow` added (39 parts), square stance, two-bone IK on the draw arm, bow weld solved for an upright bow at full draw, strings posed per frame | 3.6, 5.6 |
| 9 | Network ownership and arrow replication unspecified | enemies `SetNetworkOwner(nil)` and re-asserted, poses client-local, player dodge checked, arrows simulated on the server with `ArrowFired`/`ArrowEnded` driving pooled client FX copies | 5.8 |

The numbers in rows 1, 5 and 8 were computed with a throwaway forward-kinematics script (Roblox CFrame conventions:
`CFrame.Angles = Rx * Ry * Rz`, `Part1 = Part0 * C0 * Transform * C1:Inverse()`); Task 2 ports the same checks to Lune so
they run on every commit.

