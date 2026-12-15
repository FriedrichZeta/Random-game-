# RPG: low-poly restyle (designer notes)

Status: design only. Nothing in the game has changed yet. After a play test the user said the "realistic" look
built from basic parts is ugly and the assets are trash, and chose a **clean low-poly style**. This note replaces
every look decision in `2026-12-15-rpg-combat-look.md` (sections 1.3, 1.4, 1.8, 2 and 3), the town note and the
world note where they conflict. Layout, coordinates, gameplay numbers, clearances and names that code looks up
(listed in 3.0) stay as they are.

What we can use: Parts (Block, Ball, Cylinder, Wedge, CornerWedge), Terrain, Lighting and code. No Studio, no
uploaded textures, meshes, decals, animations or marketplace assets, and no audio that loads.

Units are studs. Colours are `Color3.fromRGB`. Rotations are degrees for `CFrame.Angles(rx, ry, rz)`, the same
convention every layout uses today (`Rx * Ry * Rz`). Offsets are `x, y, z` from the asset's origin. The origin is
on the ground at the asset's centre unless a table says otherwise.

---

## 0. What the look is built from today (measured)

Counted with Lune from the generators at their seeds (temporary script, not committed):

| Area | Parts | Cast shadows | Materials in use |
|---|---|---|---|
| Training Yard (ArenaLayout) | 1,876 | 517 | Slate 829, Granite 252, Cobblestone 231, Metal 170, Grass 148, WoodPlanks 118, ... |
| Emberford (TownLayout) | 304 | 69 | Neon 54, Plaster 42, WoodPlanks 69, Metal 31, RoofShingles 14, Brick 8, ... |
| Land and Thornwood (WorldLayout) | 1,225 | 1,165 | Grass 833, Wood 283, Cobblestone 43, ... |
| **Map total** | **3,405** | **1,751** | 15 materials. 1,411 of the parts are Balls or Cylinders (smooth, many triangles) |

Plus 5 townsfolk (27 to 33 parts each), a 38-part kit on every player, and enemy pools of 1,932 parts (Grunt 31,
Archer 39, Bandit 33, Hunter 40, Brute 32, Warden 35). 170 Terrain boulders. Terrain grass blades are on.

Where Material, Colour and Lighting are set (the main places):

| What | File and line |
|---|---|
| Lighting, Atmosphere, ColorCorrection, Bloom, SunRays, Sky | `roblox-rpg/default.project.json` 19-110 (`Technology` "Future" on line 22) |
| Terrain boulders (`FillBall`) | `roblox-rpg/src/server/BuildArena.server.luau` 82-84 |
| Terrain colours (`SetMaterialColor`), water, grass blades | `BuildArena.server.luau` 85-97 |
| Terrain material choice per point | `roblox-rpg/src/shared/Logic/WorldLayout.luau` 192-222 (`surface`) |
| Town Terrain fills (Cobblestone street and plaza) | `roblox-rpg/src/shared/Logic/TownLayout.luau` 96-103 |
| Part Material, Color, CastShadow, sign text font | `roblox-rpg/src/shared/PartKit.luau` 30-64 (font line 57) |
| Yard palette, part builder, shadow rule, jitter | `roblox-rpg/src/shared/Logic/ArenaLayout.luau` 25-56, 282-329 |
| Yard builders | `ArenaLayout.luau` 372 (floor) to 806 (rubble) |
| Town palette, part builder | `TownLayout.luau` 37-61, 238-277 |
| Town builders | `TownLayout.luau` 290 (walls) to 524 (trees) |
| World palette, part builder | `WorldLayout.luau` 253-314 |
| World builders | `WorldLayout.luau` 317 (tree) to 469 (ruin), placement 473-580 |
| Enemy, arrow and player-kit tables | `roblox-rpg/src/shared/Logic/RigData.luau` 8-11, 39-232, variants 239-315 |
| Weapon models | `roblox-rpg/src/shared/Logic/Weapons.luau` 15-18, 85-127 |
| Townsfolk rigs, faces, hair, extras | `roblox-rpg/src/shared/Logic/NpcRig.luau` 33-37, 61-70, 113-212 |
| Townsfolk looks (colours) | `TownLayout.luau` 116-200 |
| Rig part creation (`CastShadow`, material), name tags | `roblox-rpg/src/shared/RigBuilder.luau` 27-54, 316, 359, 370 |
| Torch light pool numbers | `roblox-rpg/src/shared/Logic/TorchPool.luau` 7-13 |
| Torch light colour, fire particles | `roblox-rpg/src/client/TorchLights.client.luau` 37-53 |
| Loot pickups (Glass, Metal, PointLight) | `roblox-rpg/src/server/LootService.luau` 23-27, 53-70 |
| FX coins (Metal, Reflectance) | `roblox-rpg/src/client/Fx.client.luau` 669-676; Neon FX 406, 483, 643 |
| Grunt glow colour, nock material | `roblox-rpg/src/client/Animator.client.luau` 178-179, 196 |
| HUD colours | `roblox-rpg/src/client/Hud.client.luau` 95-124, 143-278, 388-420, 514-547 |
| Dialog, shop, banner and boss-bar colours | `roblox-rpg/src/client/Town.client.luau`, `roblox-rpg/src/client/World.client.luau` (`rgb(...)` literals) |

Why it looks bad: textured materials (Slate, Cobblestone, Granite, Grass, WoodPlanks, Plaster, RoofShingles,
Brick) tile visibly at this scale; per-part colour jitter makes everything noisy; hundreds of tiny parts
(cracks, tufts, rivets, laces, wraps) add clutter without shape; smooth Balls and Cylinders mixed with boxes read
as cheap, not stylised; grass blades and many shadow casters cost a lot on a phone.

---

## 1. Style guide

### 1.1 The palette (30 part colours, nothing else)

Every part colour in the map, the rigs, the weapons, the loot and the HUD is one of these, exactly (no jitter).
Variety comes from choosing between palette colours, never from random tints.

| # | Name | RGB | Used for |
|---|---|---|---|
| 1 | PATH | 206, 174, 128 | road and camp dirt (Terrain Mud) |
| 2 | SAND | 232, 214, 166 | lake shore, yard floor, straw, spawn pads |
| 3 | GRASS_LOW | 112, 164, 82 | low meadow (Terrain Grass) |
| 4 | GRASS_MID | 138, 180, 86 | mid ground (Terrain LeafyGrass), oak top crowns, flower bases, EXP bar |
| 5 | GRASS_HIGH | 178, 186, 100 | hills and road verges (Terrain Ground), birch leaves |
| 6 | LEAF | 84, 144, 72 | oak crowns, upper pine tier, meadow bushes |
| 7 | LEAF_DARK | 58, 112, 74 | pine cones, forest bushes, archer cloth, RUN button |
| 8 | SNOW | 242, 244, 248 | peaks (Terrain Snow), white hair and beards |
| 9 | STONE_LIGHT | 190, 184, 172 | copings, merlons, roads in the yard, kerbs, top rocks |
| 10 | STONE | 148, 144, 140 | walls, rocks, cliffs (Terrain Rock) |
| 11 | STONE_DARK | 100, 100, 106 | plinths, pit floors, big rock bases, chimneys |
| 12 | PLASTER | 238, 226, 200 | house walls, birch bark |
| 13 | WOOD_LIGHT | 196, 148, 96 | planks, crates, sign boards, rails, decks |
| 14 | WOOD | 146, 98, 62 | trunks, posts, barrels, handles, leather armour |
| 15 | WOOD_DARK | 94, 64, 46 | beams, doors, leather, pine trunks, boots |
| 16 | ROOF_RED | 194, 94, 70 | roofs, tower cones, autumn oaks, POTION button |
| 17 | SLATE_BLUE | 84, 98, 128 | slate roofs, bandit tunics, the elder's robe, DODGE button |
| 18 | WATER | 84, 168, 196 | Terrain water, well water, mana bar |
| 19 | FIRE | 255, 176, 72 | flames, lanterns, windows (Neon only) |
| 20 | EMBER | 255, 98, 50 | coals, pit glow, enemy eyes and visor (Neon only), warnings |
| 21 | IRON | 72, 76, 86 | dark metal: brackets, grates, helmets, braziers |
| 22 | STEEL | 200, 208, 218 | blades, pauldrons, spear heads |
| 23 | GOLD | 232, 186, 74 | trims, guards, crowns, keystones, coins, stamina bar |
| 24 | CLOTH_RED | 184, 60, 60 | banners, shields, tabards, grunts, health bar, ATTACK button |
| 25 | CLOTH_CREAM | 236, 222, 190 | tents, aprons, awning stripes, all UI text |
| 26 | SKIN_LIGHT | 244, 204, 168 | skin |
| 27 | SKIN_MID | 214, 160, 120 | skin |
| 28 | SKIN_DARK | 150, 102, 74 | skin, the Brute's bare arms |
| 29 | HAIR_BROWN | 120, 74, 46 | hair |
| 30 | INK | 40, 36, 46 | eyes, masks, black hair, UI panels, invisible parts |

Invisible parts (Transparency 1: WallCap, DummyHit, Edge, HumanoidRootPart) also use INK, so a palette test needs
no exceptions.

Light colours (lighting only, never on a part):

| Name | RGB | Used for |
|---|---|---|
| SUN_TOP | 255, 232, 200 | `Lighting.ColorShift_Top` |
| SHADE_BOTTOM | 96, 104, 132 | `Lighting.ColorShift_Bottom` |
| AMBIENT | 104, 100, 116 | `Lighting.Ambient` |
| OUTDOOR | 150, 144, 156 | `Lighting.OutdoorAmbient` |
| HAZE | 214, 224, 236 | `Atmosphere.Color` |
| HAZE_DECAY | 168, 180, 212 | `Atmosphere.Decay` |
| CC_TINT | 255, 250, 242 | `ColorCorrectionEffect.TintColor` |
| TORCH_LIGHT | 255, 180, 110 | torch and lamp `PointLight.Color` |
| CLOUD | 255, 250, 244 | `Clouds.Color` |

### 1.2 The material rule

- **Every part is `SmoothPlastic`.** The only other material is **`Neon`**, and only for things that give light:
  flames, coals, lantern glass, windows, the pit glow, enemy eyes and the Warden's visor, the potion on Mira's
  stall, the elder's staff top.
- Never Slate, Cobblestone, Granite, Basalt, Pavement, Grass, Wood, WoodPlanks, Plaster, RoofShingles, Brick,
  Concrete, Fabric, Metal or Glass on a part. Metal is shown by colour (IRON, STEEL, GOLD), not by material.
- `Reflectance` 0 everywhere. `Transparency` only on Neon glows (0 to 0.4) and the well water (0.15).
- **Shapes:** Blocks and Wedges in the map, nothing round. Faceted forms come from rotation:
  - `GEM` = rot `{54.74, 45, 0}`: a cube standing on a corner (its local diagonal (1, 1, -1) points up). A cube of
    side s is then 1.732 s tall and about 1.63 s wide. Used for tree crowns, flames, heads of dummies, potions.
  - `TILT` = rot `{a, yaw, b}` with a and b between 8 and 20: a block resting crookedly, for rocks and bushes.
  - `HEX` = three Blocks of size `(a, H, a * 1.732)` at the same centre with yaw 0, 60 and 120: a hexagonal
    prism (the union of the three is exactly a regular hexagon of side a). Same colour on all three, so the
    overlapping caps cannot flicker. Used for barrels, the well, the fort dais, the shield face.
  - `CONE(w, h)` = four WedgeParts of size `(w, h, w / 2)`, the same convention as today's town gables
    (`TownLayout.luau` 380-392: a Wedge's tall face is at local +Z, its slope falls toward -Z):
    `(0, h/2, -w/4)` yaw 0, `(0, h/2, +w/4)` yaw 180, `(-w/4, h/2, 0)` yaw 90, `(+w/4, h/2, 0)` yaw -90. From the
    side it is a triangle; from above a four-pointed star. Used for pines, tower roofs.
  - `TENT(L, h, d)` = the first two of those wedges only, size `(L, h, d/2)`: a ridge roof. Used for roofs,
    tents, hoods.
  - **Check once on the phone:** if every cone and roof shows a valley instead of a ridge, the wedge's tall face
    is at -Z after all; add 180 to the yaw of every wedge in `CONE` and `TENT` (one constant).
- Balls and Cylinders stay only where code needs them: the weapon `Handle` (a Cylinder, Weapons.spec and the
  trail attachments depend on it) and the Archer's posed `NockShaft`.
- **No detail parts.** Nothing whose largest side is under 0.5 stud, except eyes on faces (they carry the
  character). No cracks, tufts, rivets, laces, wraps, buckles, bones, puddles, moss patches.
- **Gradients by height:** darker at the bottom, lighter at the top, within one object and across the land:
  walls STONE_DARK plinth, STONE body, STONE_LIGHT coping; big rocks STONE_DARK, STONE, STONE_LIGHT; oaks LEAF
  then GRASS_MID; pines LEAF_DARK then LEAF; land GRASS_LOW, GRASS_MID, GRASS_HIGH, STONE, SNOW.

### 1.3 Lighting (in `default.project.json`; scripts can't set `Technology`)

Warm mid-afternoon, soft shadows, light haze. Bright enough to read: lit ground lands around 150-200 on a
screenshot, shadowed ground never below 70.

| Object | Property | Now | New |
|---|---|---|---|
| Lighting | Technology | Future | **ShadowMap** (crisp sun shadows, no local-light shadows, cheaper; phones fall back from Future anyway) |
| | ClockTime | 17.2 | 15.6 |
| | GeographicLatitude | 38 | 25 |
| | Brightness | 2.6 | 2.4 |
| | Ambient | 96,92,104 | AMBIENT 104,100,116 |
| | OutdoorAmbient | 140,130,138 | OUTDOOR 150,144,156 |
| | ColorShift_Top | 255,198,140 | SUN_TOP 255,232,200 |
| | ColorShift_Bottom | 60,66,92 | SHADE_BOTTOM 96,104,132 |
| | EnvironmentDiffuseScale | 0.6 | 0.4 |
| | EnvironmentSpecularScale | 0.5 | 0 (flat look, no reflections) |
| | ExposureCompensation | 0.3 | 0 |
| | GlobalShadows | true | true |
| | ShadowSoftness | 0.25 | 0.4 (gentle edges) |
| | FogStart / FogEnd | 0 / 100000 | unchanged (Atmosphere replaces fog) |
| Atmosphere | Density | 0.28 | 0.32 (light fog; also hides the streaming edge) |
| | Offset | 0.15 | 0.1 |
| | Color | 214,178,150 | HAZE 214,224,236 |
| | Decay | 112,100,120 | HAZE_DECAY 168,180,212 |
| | Glare | 0.2 | 0 |
| | Haze | 1.6 | 1.0 |
| ColorCorrection | Brightness / Contrast / Saturation | 0.02 / 0.1 / 0.08 | 0 / 0.06 / 0.1 |
| | TintColor | 255,240,222 | CC_TINT 255,250,242 |
| Bloom | Intensity / Size / Threshold | 0.3 / 20 / 1.0 | **0.2 / 10 / 1.2** (only Neon glows) |
| SunRays | | Intensity 0.06 | **delete the instance** |
| Sky | SunAngularSize / MoonAngularSize | 16 / 9 | 20 / 11 (a bigger, stylised sun) |
| | StarCount / CelestialBodiesShown | 0 / true | 0 / true; no skybox ids (none can be uploaded) |
| Clouds (new) | Cover / Density / Color | none | 0.5 / 0.45 / CLOUD 255,250,244. Created by `BuildArena` under `workspace.Terrain` (see 3.2). Stylised soft clouds that need no texture; Roblox turns them off at low quality |

Torch and lamp lights (`TorchPool.luau`, `TorchLights.client.luau`):

| Setting | Now | New |
|---|---|---|
| `TorchPool.MAX_LIGHTS` | 6 | **4** |
| `TorchPool.SHADOWED` | 2 | **0** (ShadowMap can't shadow local lights) |
| `TorchPool.RANGE` (pick radius) | 80 | 70 |
| `TorchPool.BRIGHTNESS` | 1.9 | 1.5 |
| `TorchPool.LIGHT_RANGE` | 32 | 18 |
| `PointLight.Color` | 255,172,92 | TORCH_LIGHT 255,180,110 |
| Fire particles | Rate 12, 255,200,90 to 255,90,20 | Rate 8, FIRE to EMBER, Size 0.8 to 0.1 |

### 1.4 Terrain colouring

Terrain materials always keep Roblox's built-in texture (only uploaded MaterialVariants could replace it), so
the land uses the calmest textures and every material is recoloured to the palette. Grass blades go off.

`BuildArena` calls `terrain:SetMaterialColor` for each:

| Terrain material | Where (from `WorldLayout.surface`, new rules in 3.4) | Colour |
|---|---|---|
| Grass | ground below y 6, the town's grass | GRASS_LOW 112,164,82 |
| LeafyGrass | ground from y 6 to 18 | GRASS_MID 138,180,86 |
| Ground | ground from y 18 to 40, and the road verge | GRASS_HIGH 178,186,100 |
| Mud | the road (within 0.5 x road width) and camp floors | PATH 206,174,128 |
| Sand | the lake shore | SAND 232,214,166 |
| Rock | steeper than 0.9, or above y 40 | STONE 148,144,140 |
| Snow | above y 92 | SNOW 242,244,248 |
| Pavement | the town street and plaza, the fort floor | STONE_LIGHT 190,184,172 |
| Cobblestone | (no longer written; set anyway in case) | STONE_LIGHT 190,184,172 |
| Slate | (no longer written; set anyway) | STONE_DARK 100,100,106 |

- `terrain.Decoration = false` (no grass blades: not low-poly, and costly on phones).
- No `FillBall` boulders: rocks are parts now (2.6).
- Bands follow height only (no noise speckle), so colour changes in clean contour lines.

### 1.5 Water

- Terrain water: `WaterColor` WATER 84,168,196, `WaterTransparency` 0.3, `WaterReflectance` 0.05,
  `WaterWaveSize` 0.05, `WaterWaveSpeed` 6. A flat, bright, slightly milky lake.
- Part water (the well): a SmoothPlastic Block in WATER, Transparency 0.15, no shadow.

---

## 2. Asset recipes

Table columns: Part (its Name), Shape, Size (x, y, z), Offset (x, y, z), Rot, Colour, Flags. Material is
SmoothPlastic unless the flags say Neon. `C` = CanCollide true (and CanQuery true). Everything else is
CanCollide false, CanQuery false. Shadows follow the rule in 4.2; `NS` marks a part that would otherwise cast one
and must not. `s` = the asset's scale.

### 2.1 Trees (3 variants)

Origin at the ground (`y0 = height - 0.6` in the world, as today). Every tree has exactly one part named
`Trunk` (WorldLayout.spec counts them).

**Oak** (3 parts). Autumn oak (14% of oaks): CrownLow ROOF_RED, CrownTop GOLD.

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Trunk | Block | 1.4s, 8.5s, 1.4s | 0, 4.25s, 0 | 0, 45, 0 | WOOD | C |
| CrownLow | Block | 5s, 5s, 5s | 0, 9.6s, 0 | GEM | LEAF | |
| CrownTop | Block | 3.4s, 3.4s, 3.4s | 1.2s, 13.6s, -0.8s | GEM | GRASS_MID | |

About 16.5s tall, 8s wide. Trunk top 8.5s (8 or more for the town tree test at s = 1.1).

**Pine** (5 parts; tall pine 9 parts).

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Trunk | Block | 1.2s, 4s, 1.2s | 0, 2s, 0 | 0, 45, 0 | WOOD_DARK | C |
| Cone (x4) | CONE(8s, 13s) | 8s, 13s, 4s | base at y 2.6s: centres y 9.1s, at (0, -2s) yaw 0, (0, 2s) yaw 180, (-2s, 0) yaw 90, (2s, 0) yaw -90 | see CONE | LEAF_DARK | |

Tall pine: Trunk (1.4s, 5s, 1.4s) at y 2.5s; lower CONE(10s, 10s) base y 3s (centres y 8s, offsets 2.5s) in
LEAF_DARK; upper CONE(6.5s, 9s) base y 10s (centres y 14.5s, offsets 1.625s) in LEAF. 1 + 4 + 4 = 9 parts, 19s
tall.

**Birch** (2 parts).

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Trunk | Block | 0.9s, 10s, 0.9s | 0, 5s, 0 | 0, 45, 0 | PLASTER | C |
| Crown | Block | 3.6s, 6.5s, 3.6s | 0, 11s, 0 | 15, 45, 10 | GRASS_HIGH | |

### 2.2 Rocks (3 sizes)

Scale s from 0.8 to 1.3; yaw random. Offsets are not turned by the yaw (rocks are random anyway).

| Size | Part | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Small (1) | RockA | 2.2s, 1.4s, 1.8s | 0, 0.35s, 0 | 18, yaw, 12 | STONE | C |
| Medium (2) | RockA | 3.6s, 2.4s, 3.0s | 0, 0.7s, 0 | 14, yaw, 10 | STONE | C |
| | RockB | 2.2s, 1.6s, 2.0s | 0.9s, 1.9s, 0.4s | -16, yaw + 40, 20 | STONE_LIGHT | |
| Large (3) | RockA | 6s, 4s, 5s | 0, 1.4s, 0 | 10, yaw, 8 | STONE_DARK | C |
| | RockB | 4s, 3s, 3.6s | 1.4s, 3.2s, -0.4s | 20, yaw + 35, -15 | STONE | C |
| | RockC | 2.4s, 1.8s, 2.2s | -0.6s, 4.6s, 0.5s | -12, yaw + 70, 22 | STONE_LIGHT | |

### 2.3 Bush and flower patch

| Asset | Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|---|
| Bush (1) | Bush | Block | 1.4b, 0.9b, 1.2b (b 2.4 to 4) | 0, 0.3b, 0 | 12, yaw, 8 | LEAF (meadow, town) or LEAF_DARK (Thornwood) | NS |
| Flower patch (3) | FlowerBase | Block | 2.4, 0.5, 2.0 | 0, 0.15, 0 | 0, yaw, 0 | GRASS_MID | |
| | BloomA | Block | 0.9, 0.9, 0.9 | -0.5, 0.75, 0.2 | GEM | set colour A | |
| | BloomB | Block | 0.8, 0.8, 0.8 | 0.6, 0.7, -0.3 | GEM | set colour B | |

Flower sets, in turn: (CLOTH_RED, GOLD), (CLOTH_CREAM, GOLD), (CLOTH_RED, CLOTH_CREAM).

### 2.4 Lantern and lamp post

Road lantern (3 parts; light at `y0 + 7.4`, as now):

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Post | Block | 0.6, 6.8, 0.6 | 0, 3.4, 0 | 0 | WOOD_DARK | C |
| Lantern | Block | 0.9, 1.1, 0.9 | 0, 7.4, 0 | 0 | FIRE | Neon, Transparency 0.1 |
| Cap | Block | 1.4, 0.4, 1.4 | 0, 8.15, 0 | 0, 45, 0 | WOOD_DARK | |

Town lamp post (4 parts; +X here is the arm direction `(ax, az)`; light at `(1.4, 8.9, 0)` = `LAMP_ARM`,
`LAMP_Y`, unchanged):

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Pole | Block | 0.6, 9.8, 0.6 | 0, 4.9, 0 | 0 | IRON | C (name stays `Pole`) |
| Arm | Block | 1.6, 0.3, 0.3 (0.3, 0.3, 1.6 when the arm runs along z) | 0.7, 9.6, 0 | 0 | IRON | |
| Lantern | Block | 0.9, 1.1, 0.9 | 1.4, 8.9, 0 | 0 | FIRE | Neon, Transparency 0.1 |
| Cap | Block | 1.3, 0.3, 1.3 | 1.4, 9.6, 0 | 0, 45, 0 | IRON | |

### 2.5 Fence (one run of n segments, each 8 long: n + 1 posts and 2n rails)

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| FencePost (n + 1) | Block | 0.5, 3.2, 0.5 | 8k, 1.6, 0 (k = 0..n) | 0 | WOOD | C |
| FenceRail (2 per segment) | Block | 8, 0.35, 0.25 | 8k + 4, 1.1 and 2.3, 0 | 0 | WOOD_LIGHT | C |

A 2-segment run is 3 + 4 = 7 parts.

### 2.6 Small house (any town building)

Keep the building code's two branches (ridge along X when the door is on the N or S face, along Z otherwise) and
its `onFace` / `slab` helpers. The table is the ridge-along-X case in the building's own axes: W = the width
along the door face, D = the depth, door on the -Z face, `hr = D/2 + 0.3` (the roof's half-span and its height),
`L = hr * 1.414 + 0.8`, `e = 12` (the eave). For the other branch swap x and z, use roof rot `{0, 0, +-45}` and
gable yaw `+-90`, exactly as `TownLayout.luau` 384-395 does today.

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Plinth | Block | W + 0.6, 1, D + 0.6 | 0, 0.5, 0 | 0 | STONE_DARK | C |
| Ground | Block | W, 6, D | 0, 4, 0 | 0 | PLASTER | C |
| Band | Block | W + 0.8, 0.6, D + 0.8 | 0, 7.3, 0 | 0 | WOOD_DARK | |
| Upper | Block | W + 0.6, 4.4, D + 0.6 | 0, 9.8, 0 | 0 | PLASTER | C |
| Gable (x2) | TENT | W + 0.6, hr, hr | 0, e + hr/2, -hr/2 and +hr/2 | yaw 0 and 180 | PLASTER | C |
| Roof (x2) | Block | W + 1.6, 0.6, L | 0, e + hr/2 + 0.2, -hr/2 and +hr/2 | -45, 0, 0 and 45, 0, 0 | roof colour | C |
| Chimney | Block | 1.6, hr + 2, 1.6 | W/4, e + (hr + 2)/2, hr/2 | 0 | STONE_DARK | C |
| ChimneyCap | Block | 2.2, 0.5, 2.2 | W/4, e + hr + 2.25, hr/2 | 0 | STONE_DARK | |
| Door | Block | 3, 5.4, 0.3 | 0, 3.7, -(D/2 + 0.15) | 0 | WOOD_DARK | |
| Step | Block | 3.6, 0.5, 1.2 | 0, 0.25, -(D/2 + 0.6) | 0 | STONE_LIGHT | C |
| Window (x4) | Block | 2, 2.2, 0.2 | +-W/4, 4.2, -(D/2 + 0.05); +-W/4, 9.8, -(D/2 + 0.35) | 0 | FIRE | Neon, Transparency 0.3 |
| Sign (shops only) | Block | 4.6, 1.4, 0.2 | 0, 8.6, -(D/2 + 0.5) | 0 | WOOD_LIGHT | text INK, font FredokaOne |

16 parts, 17 with a sign. Roof colour: SLATE_BLUE for the Hall and the three houses, ROOF_RED for the Shop, the
Inn and Garrick's Forge. Highest roof point plus a jump stays under the town walls (worst: the Inn, hr 8.3, roof
top 21.0, chimney top 22.3).

### 2.7 The town well (replaces the fountain at the plaza centre (0, 124); model `Well`)

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Ring (x3) | HEX | 3.4, 2.4, 5.89 | 0, 1.2, 0 | yaw 0, 60, 120 | STONE | C |
| Water | Block | 3.6, 0.1, 3.6 | 0, 2.45, 0 | 0 | WATER | Transparency 0.15 |
| WellPost (x2) | Block | 0.6, 5, 0.6 | +-2.6, 4.9, 0 | 0 | WOOD | |
| Crossbar | Block | 5.8, 0.4, 0.4 | 0, 6.6, 0 | 0 | WOOD | |
| WellRoof (x2) | TENT | 6.8, 2.2, 2.4 | 0, 8.5, -1.2 and +1.2 | yaw 0 and 180 | ROOF_RED | |
| Bucket | Block | 0.9, 0.9, 0.9 | 0, 5.4, 0 | 0 | WOOD_DARK | |

10 parts. Collidable top 2.4 (under `PROP_TOP` 4.6); posts and roof don't collide. 5.9 across, so the spawn
pads stay clear.

### 2.8 Market stall (Mira, in front of the shop; world coordinates as today)

| Part | Shape | Size | Position | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Counter | Block | 1.2, 3.4, 8 | -22.5, 1.7, 124 | 0 | WOOD | C |
| CounterTop | Block | 1.6, 0.2, 8.4 | -22.5, 3.5, 124 | 0 | WOOD_LIGHT | |
| StallPost (x4) | Block | 0.4, 7.6, 0.4 | x -21.9 and -26.4, z 119.8 and 128.2, y 3.8 | 0 | WOOD_DARK | |
| Awning (x3) | Block | 5.6, 0.2, 3.07 | -24.15, 7.7, z 120.93, 124, 127.07 | 0, 0, -12 | CLOTH_RED, CLOTH_CREAM, CLOTH_RED | |
| PotionDisplay | Block | 0.7, 0.7, 0.7 | -22.5, 4.0, 122.5 | GEM | CLOTH_RED | Neon |
| SwordDisplay | Block | 0.25, 0.15, 3.2 | -22.5, 3.68, 126.5 | 0 | STEEL | |

11 parts. The inn table (4): TableTop WOOD_LIGHT (2.4, 0.3, 4) at (21.5, 2.55, 116) C; TableLeg WOOD_DARK
(0.8, 2.4, 0.8) at (21.5, 1.2, 116) C; Bench (x2) WOOD (0.9, 1.5, 3.8) at (19.6 and 23.4, 0.75, 116) C.

Garrick's yard (14), positions as today: Hearth STONE_DARK (3.2, 2.8, 2.6) C; Coals EMBER Neon (2.4, 0.15, 1.8);
Hood TENT IRON (2.8, 1.2, 1.1 each) at (21.5, 4.8, 90.5 -+ 0.55) yaw 0 / 180; HoodPost IRON (0.3, 1.4, 0.3) at
(22.6, 3.5, 90.5); Stump WOOD (1.2, 1.2, 1.2) rot (0, 45, 0) C; Anvil IRON C; AnvilFace IRON C; RackPost (x2)
WOOD_DARK C; RackBar WOOD_DARK; DaggerDisplay STEEL; AxeHaft WOOD; AxeHead STEEL (sizes as today).
1 + 1 + 2 + 1 + 1 + 1 + 1 + 2 + 1 + 1 + 1 + 1 = 14.

### 2.9 Barrel and crate

Barrel (3 parts, origin at its base; tipped barrels keep today's frame logic):

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Body (x3) | HEX | 1.4, 3.2, 2.42 | 0, 1.6, 0 | yaw 0, 60, 120 | WOOD | the first one C |

Crate (2 parts, origin at its centre):

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Body | Block | 3, 3, 3 | 0, 0, 0 | 0 | WOOD_LIGHT | C |
| Band | Block | 3.1, 0.5, 3.1 | 0, 0.9, 0 | 0 | WOOD_DARK | |

### 2.10 Training Yard (walls, gate and everything inside)

Wall frame as today: origin on the inner face, +X along the wall (u), +Z into the courtyard (v).

**Walls** (N and S 19 parts each, E and W 16 each: 70):

| Part | Shape | Size | Offset | Colour | Flags |
|---|---|---|---|---|---|
| Core | Block | E/W: 152, 16, 4 at (0, 8, -2). N/S: two 74, 16, 4 at (+-43, 8, -2) and 12, 4, 4 at (0, 14, -2) | | STONE | C |
| Plinth | Block | E/W: 152, 2.4, 0.6 at (0, 1.2, 0.3). N/S: two 74, 2.4, 0.6 at (+-43, 1.2, 0.3) | | STONE_DARK | |
| Coping | Block | len + 0.8, 1, 4.8 at (0, 16.5, -2) (len 152 or 160) | | STONE_LIGHT | |
| Merlon (x12) | Block | 4, 2.4, 1.6 at (-66 + 12k, 18.2, -0.8), k = 0..11 | | STONE_LIGHT | |
| WallCap | Block | 160, 64, 6 at (0, 48, 0) | | INK | C, Transparency 1 (bottom stays at y 16) |

**Corner towers** (8 each, 32):

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Body | Block | 8, 22, 8 | 0, 11, 0 | 0 | STONE | C |
| TopSlab | Block | 9.6, 1.2, 9.6 | 0, 22.6, 0 | 0 | STONE_LIGHT | C |
| TowerRoof (x4) | CONE(10, 8) | 10, 8, 5 | base y 23.2 (centres y 27.2, offsets 2.5) | CONE | ROOF_RED | |
| FlagPole | Block | 0.3, 3, 0.3 | 0, 32.7, 0 | 0 | IRON | |
| Flag | Block | 1.8, 1.2, 0.12 | 1.05, 33.5, 0 | 0 | CLOTH_RED or SLATE_BLUE (by the seeded coin, as now) | |

**Gates** (open N and S gates 4 each, shut E and W gates 7 each: 22). Nothing but `DoorBacking` collides.

| Part | Shape | Size | Offset | Rot | Colour | Gates |
|---|---|---|---|---|---|---|
| Pier (x2) | Block | 2.4, 14, 1.4 | +-7.2, 7, 0.7 | 0 | STONE_LIGHT | all |
| Lintel | Block | 16.8, 2, 1.4 | 0, 13, 0.7 | 0 | STONE_LIGHT | all |
| Keystone | Block | 1.4, 1.4, 1.6 | 0, 14.2, 0.8 | 0, 0, 45 | GOLD | all |
| DoorBacking | Block | 12, 12, 0.5 | 0, 6, 0.3 | 0 | WOOD_DARK | E, W (C) |
| DoorBand (x2) | Block | 11.6, 0.6, 0.3 | 0, 3 and 9, 0.7 | 0 | IRON | E, W |

**Floor** (48): Slab SAND (160, 2.5, 160) at (0, -1.25, 0), C, `NS` (its top is now the floor at y 0). Road
strips STONE_LIGHT, no collision: north-south (8, 0.08, 128) at (0, 0.04, -12) (z -76..52), west (72, 0.08, 8)
at (-40, 0.04, 0), east (72, 0.08, 8) at (40, 0.04, 0). Safe-zone flagstones STONE_LIGHT (40, 0.08, 24) at
(0, 0.04, 64). Medallion (model `Medallion`): two STONE squares (10, 0.12, 10) at y 0.06 yaw 0 and
(10, 0.14, 10) at y 0.07 yaw 45 (an eight-point star), GOLD (3, 0.16, 3) at y 0.08 yaw 22.5. 40 paving stones
(`kind = "Stone"`) STONE, size (2.4..4, 0.12, 1.8..3) at y 0.06, random yaw, kept 6.5 or more off both road
lines, 2 off the safe zone and 6 from every pit. 1 + 3 + 1 + 3 + 40 = 48.

**Pits** (8 each, 56; model `PitN`, primary `Ember`, SpawnPoint y 1.06 unchanged):

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| Rim (x2) | Block | 8.8, 0.6, 1.2 | 0, 0.3, -+3.8 | 0 | STONE | C |
| Rim (x2) | Block | 1.2, 0.6, 6.4 | -+3.8, 0.3, 0 | 0 | STONE | C |
| PitFloor | Block | 7.6, 0.1, 7.6 | 0, 0.05, 0 | 0 | STONE_DARK | |
| Ember | Block | 4, 0.12, 4 | 0, 0.06, 0 | 0, 45, 0 | EMBER | Neon, Transparency 0.3 |
| Grate (x2) | Block | 7, 0.2, 0.5 and 0.5, 0.2, 7 | 0, 0.3, 0 and 0, 0.31, 0 | 0 | IRON | |

Floor overlays stack without z-fighting: road 0.08, pit floor 0.10, ember 0.12, medallion 0.12 / 0.14 / 0.16.

**Props:**

| Asset | Parts | Recipe |
|---|---|---|
| Pillar (x8) | 4 | Plinth STONE_DARK (5, 1, 5) y 0.5 C; Shaft STONE (3.2, 9, 3.2) y 5.5 rot (0, 45, 0) C; Capital STONE_LIGHT (4.2, 1, 4.2) y 10.5 rot (0, 45, 0) C; Abacus STONE_LIGHT (5.2, 0.8, 5.2) y 11.4 C |
| Torch (x16) | 3 | in the wall frame at u: Bracket IRON (0.4, 0.4, 1.4) at (0, 7.2, 0.7); Stick WOOD (0.5, 2.2, 0.5) at (0, 8.0, 1.4); Flame FIRE Neon (0.8, 0.8, 0.8) GEM at (0, 9.5, 1.4). Primary `Flame`, LightPos unchanged |
| Banner (x8, `BANNER_U = {-24, 24}`) | 3 | Rod IRON (3.6, 0.3, 0.3) at (0, 14.2, 0.35); Cloth (3, 8, 0.2) at (0, 10, 0.3), CLOTH_RED at u -24 and SLATE_BLUE at u 24; Trim GOLD (3.1, 0.5, 0.24) at (0, 6.25, 0.3) |
| Barrels (14, clusters as now) | 3 each | 2.9 |
| Crates (18, stacks of 3 as now) | 2 each | 2.9; the stack is still 6 high |
| Training dummy | 7 | Base WOOD_DARK (3, 0.6, 3) y 0.3 C; Post WOOD (0.6, 4.6, 0.6) y 2.9 C; Crossarm WOOD (3.2, 0.5, 0.5) y 4.2; Sack SAND (1.8, 2.2, 1.1) y 3.5 C; Head SAND (1.2, 1.2, 1.2) GEM y 5.3; Target CLOTH_RED (1.2, 1.2, 0.1) at (0, 3.5, -0.6) rot (0, 0, 45); DummyHit INK (3, 6.4, 3) y 3.2 Transparency 1, CanQuery true |
| Weapon rack (x2) | 6 | Base WOOD_DARK (4, 0.3, 1.2) y 0.15 C; Post (x2) WOOD (0.4, 4, 0.4) at (+-1.85, 2.15, 0); Bar WOOD (4, 0.3, 0.3) y 3; Blade (x2) STEEL (0.3, 3, 0.1) at (+-0.7, 1.9, -0.15) |
| Safe-zone sign | 5 | SignPost (x2) WOOD (0.4, 4.4, 0.4) at (+-1.5, 2.2, 0) C; Board WOOD_LIGHT (4.2, 1.8, 0.2) y 3.8, text INK; SignRoof TENT WOOD_DARK (4.6, 0.6, 0.4 each) at (0, 5.0, -+0.2) yaw 0 / 180 |
| Kerb (x4) | 1 | sizes as now, STONE_LIGHT, C |
| Pads (x4) | 1 | sizes as now, SAND, C |
| Rubble (x6) | 3 | three stones from the small-rock recipe, s 0.7 to 1.1, within 1.6 of the pile centre, STONE; only the biggest C |

### 2.11 Thornwood: camps, fort, ruins, road, bridge

**Bandit camp** (33 each):

| Part | Count | Recipe |
|---|---|---|
| Stake | 16 | WOOD (1.2, h, 1.2), h 5 to 7.5, on the ring as now, rot (0, 45, tilt -6..6), C |
| Tent | 2 x 3 | in the tent's frame (yaw = -a + 90): TentL / TentR TENT (8, 4.8, 3 each) at (0, 2.4, -+1.5) yaw +0 / +180, C; Ridge WOOD_DARK (8.6, 0.4, 0.4) at (0, 4.9, 0). Tent 1 CLOTH_CREAM, tent 2 CLOTH_RED. World offset of a local z: (sin yaw, cos yaw) times z |
| Fire | 4 | FireRing STONE_DARK (3.6, 0.5, 3.6) y 0.25 rot (0, 45, 0); Firewood (x2) WOOD_DARK (3.2, 0.6, 0.6) y 0.8 yaw 35 and -40; Flame FIRE Neon (1.3, 1.3, 1.3) GEM y 1.6. Light data unchanged |
| Crate | 3 | WOOD_LIGHT cube, side 2.2 to 3, C |
| SeatLog | 2 | WOOD (4, 1.1, 1.1) y 0.55, yaw a + 90, C |
| Banner | 2 | BannerPole WOOD_DARK (0.5, 10, 0.5) C; Banner CLOTH_RED (2.6, 3.2, 0.12) |

**Thornwatch Ruins** (43; FortWalls 25, FortKeep 18):

| Part | Count | Recipe |
|---|---|---|
| Wall | 19 | as now (20 around, the gate gap at 90 degrees), STONE for tall pieces, STONE_DARK for the low broken ones (k % 3 == 0), C. Moss removed |
| Tower | 4 | STONE_DARK (8, h, 8), h 14 to 20, rot (0, 45, 0), C |
| GatePillar | 2 | STONE_LIGHT (3, 16, 3), C |
| Brazier | 4 x 3 | BrazierStem IRON (1.2, 4, 1.2) y0 + 2 rot (0, 45, 0) C; BrazierBowl IRON (3, 0.8, 3) y0 + 4.4 rot (0, 45, 0); Flame FIRE Neon (1.6, 1.6, 1.6) GEM y0 + 5.4 |
| Dais | 3 | HEX STONE_DARK (12, 1, 20.78) at (F.x, y0 + 0.5, F.z - 30), C (20.8 across, the boss spot stays on it) |
| Throne | 3 | Throne STONE (8, 5, 3) and ThroneBack STONE (6, 4, 1.5) as now, C; Crest GOLD (1.6, 1.6, 1.6) rot (0, 0, 45) |

**Ruin in the woods** (4 each, up to 6): OldWall STONE (8..12, 3.5..6, 2) yaw, C; Pillar STONE_LIGHT
(2.4, 8, 2.4) yaw + 45, C; Rubble STONE (3, 1.2, 2) TILT, C; FallenBlock STONE_LIGHT (2.4, 2.4, 5) lying at
y0 + 1, rot (0, yaw + 70, 8) (replaces the moss).

**Signpost** (2 each, 2 of them): SignPost WOOD_DARK (0.5, 5.2, 0.5) C; SignBoard WOOD_LIGHT (6.5, 2, 0.3),
text INK.

**Road stones** (1 each, at most 46): one every 11 studs along the road line, pushed -3..3 across it: RoadStone
STONE_LIGHT (1.8..2.8, 0.6, 1.4..2.2) at y `height + 0.05` (half sunk, so Terrain's smoothing doesn't float it),
random yaw, no collision.

**Bridge** (13, reserved): the map has no stream today, so this is ready for the next map change and is counted
in the worst case. Origin at the middle of the span, the deck along Z.

| Part | Shape | Size | Offset | Rot | Colour | Flags |
|---|---|---|---|---|---|---|
| DeckMid | Block | 6, 0.6, 6 | 0, 1.6, 0 | 0 | WOOD_LIGHT | C |
| DeckN | Block | 6, 0.6, 5.4 | 0, 0.9, -5.6 | 15, 0, 0 | WOOD_LIGHT | C |
| DeckS | Block | 6, 0.6, 5.4 | 0, 0.9, 5.6 | -15, 0, 0 | WOOD_LIGHT | C |
| BridgePost (x6) | Block | 0.5, 3.2, 0.5 | (+-3.2, 1.6, -+8.2) at the ends; (+-3.2, 3.5, 0) on the deck | 0 | WOOD_DARK | |
| BridgeRail (x4) | Block | 0.3, 0.3, 8.42 | (+-3.2, 3.95, -4.1) and (+-3.2, 3.95, 4.1) | 13, 0, 0 north; -13, 0, 0 south | WOOD | |

### 2.12 Player kit and weapons (handle frame: blade along -Z; `Handle` stays a Cylinder at the origin)

**Iron Sword** (5, was 12):

| Part | Shape | Size | Offset | Rot | Colour |
|---|---|---|---|---|---|
| Handle | Cyl | 0.74, 0.30, 0.30 | 0, 0, 0 | 0, 90, 0 | WOOD_DARK |
| Pommel | Box | 0.42, 0.42, 0.42 | 0, 0, 0.55 | 45, 45, 0 | GOLD |
| Guard | Box | 1.1, 0.24, 0.3 | 0, 0, -0.46 | 0 | GOLD |
| Blade | Box | 0.44, 0.1, 2.5 | 0, 0, -2.1 | 0 | STEEL |
| Tip | Box | 0.31, 0.1, 0.31 | 0, 0, -3.35 | 0, 45, 0 | STEEL |

**Dagger** (5, was 9): Handle Cyl (0.50, 0.26, 0.26) WOOD_DARK; Pommel Box (0.3, 0.3, 0.3) at (0, 0, 0.36) rot
(45, 45, 0) CLOTH_RED; Guard Box (0.7, 0.18, 0.22) at (0, 0, -0.32) IRON; Blade Box (0.32, 0.08, 1.2) at
(0, 0, -0.98) STEEL; Tip Box (0.226, 0.08, 0.226) at (0, 0, -1.58) rot (0, 45, 0) STEEL.

**War Axe** (7, was 13): Handle Cyl (3.6, 0.26, 0.26) rot (0, 90, 0) WOOD; Wrap Cyl (0.5, 0.32, 0.32) at (0, 0, 1.2) rot
(0, 90, 0) WOOD_DARK; ButtCap Box (0.36, 0.36, 0.36) at (0, 0, 1.85) rot (45, 45, 0) IRON; Socket Box
(0.4, 0.4, 0.8) at (0, 0, -1.45) IRON; BitR and BitL Box (0.8, 0.14, 0.8) at (+-0.6, 0, -1.45) rot (0, 45, 0)
STEEL (two diamond blades reaching x +-1.17); Band Box (0.44, 0.44, 0.14) at (0, 0, -1.0) GOLD. Trail points
unchanged.

**Belt and scabbard** (3, was 7): Belt WOOD_DARK (2.10, 0.30, 1.10) as now; Pouch WOOD (0.5, 0.55, 0.4) as now;
ScabbardBody WOOD (0.42, 2.80, 0.18) as now. Buckle, Locket, StudBand, Chape removed.

**Shield on the back** (5, was 6; frame `Shield` as now): ShieldFace (x3) HEX in the shield's XY plane: Box
(1.2, 2.08, 0.2) at (0, 0, 0.08) rot (0, 0, 0), (0, 0, 60), (0, 0, 120), CLOTH_RED; ShieldBoss Box
(0.6, 0.6, 0.3) at (0, 0, 0.25) rot (0, 0, 45) GOLD; Strap WOOD_DARK as now.

**Leather armour** (6, was 13): Chest WOOD; Collar WOOD_DARK; PauldronR and PauldronL STEEL; BracerR and BracerL
WOOD_DARK; sizes and offsets as now. Laces, RibA, RibB, RimR, RimL, BracerStrapR, BracerStrapL removed.

Kit total 5 + 3 + 5 + 6 = 19 parts (was 38).

**Arrow** (4, as now): Shaft WOOD_LIGHT, Head STEEL, FletchA and FletchB CLOTH_RED, all SmoothPlastic.

### 2.13 Enemies (joints, body sizes, offsets and `clubPoints` unchanged; RigMath.spec still holds)

**Grunt** (21, was 31). Removed: Buckle, Bandolier, RightBracer, LeftBracer, Spike1-3. HoodL, HoodR, HoodBack
and HoodTop become one `Hood`.

| Part | Change | Colour |
|---|---|---|
| Torso, RightArm, LeftArm | as now | CLOTH_RED |
| Belt | as now | WOOD_DARK |
| Tabard | as now | WOOD |
| FurCollar | as now | STONE |
| Head, RightHand, LeftHand | as now | SKIN_MID |
| Hood | new Box (1.66, 1.5, 1.2) at (0, 2.05, 0.2), weld Head (the face shows 0.15 in front of it) | WOOD_DARK |
| HoodPeak | as now (Wedge) | WOOD_DARK |
| Mask | as now | INK |
| Eyes | as now | FIRE, Neon |
| RightLeg, LeftLeg | as now | WOOD_DARK |
| RightBoot, LeftBoot | as now | INK |
| ClubShaft | Box (0.34, 2.0, 0.34) at (0, -0.70, 0), rot 0 (was a Cylinder along Y) | WOOD |
| ClubHead | Box (0.9, 1.2, 0.9) at (0, -1.88, 0), rot (0, 45, 0) | WOOD_DARK |
| ClubBand | Box (0.98, 0.18, 0.98) at (0, -1.35, 0), rot (0, 45, 0) | IRON |
| HumanoidRootPart | as now | INK, Transparency 1 |

**Archer** (30, was 39). Removed: QuiverStrap, Fletch1-3, RightBracer, LeftBracer; the four hood parts become
one `Hood` Box (1.5, 1.45, 1.1) at (0, 1.85, 0.2), weld Head. Quiver becomes Box (0.55, 1.7, 0.55) rot
(0, 0, 15) at the same offset. Colours: Torso, RightUpperArm, RightLowerArm, LeftArm WOOD; Cloak, Mantle, Hood,
HoodPeak, Scarf LEAF_DARK; Belt, Quiver, BowGrip WOOD_DARK; Head and hands SKIN_LIGHT; Eyes FIRE Neon; legs and
boots INK; BowUpper1/2, BowLower1/2 WOOD; StringU/L CLOTH_CREAM; NockShaft WOOD_LIGHT; NockHead STEEL; NockFletch
CLOTH_RED. Bow and posed parts keep their sizes and offsets.

**Variants** (`RigData.VARIANTS`): `HOOD = { "Hood", "HoodPeak", "Mask" }`.

| Kind | Parts | Colours | Adds |
|---|---|---|---|
| Bandit | 23 | Torso and arms SLATE_BLUE; Hood, HoodPeak INK; Tabard CLOTH_RED; FurCollar STONE; legs INK | ShoulderPad IRON, Sash CLOTH_RED (as now) |
| Brute | 24 | hides HOOD; Torso WOOD; arms SKIN_DARK; Tabard WOOD_DARK; FurCollar SAND; legs WOOD_DARK; ClubHead IRON; ClubShaft WOOD_DARK | Helm IRON, HornL and HornR CLOTH_CREAM, PlateChest IRON, PadR and PadL IRON (HelmBrow removed) |
| Hunter | 31 | Torso and arms WOOD; Cloak, Hood, HoodPeak WOOD_DARK; Mantle INK; Scarf CLOTH_RED; legs INK | Feather CLOTH_CREAM |
| Warden | 26 | hides HOOD; Torso and arms IRON; Tabard CLOTH_RED; FurCollar, Belt, legs INK; Head STONE; Eyes EMBER; ClubHead IRON; ClubBand GOLD; ClubShaft WOOD_DARK | Helm IRON, Visor EMBER Neon (name kept: World.client finds it), Crown1-3 GOLD, Cape CLOTH_RED, PadR and PadL IRON (RimR, RimL removed) |

### 2.14 Townsfolk (`NpcRig.build`)

- Body: the 15 R15 parts as now, all SmoothPlastic (`bodyColor` returns SmoothPlastic for every part).
- Face: LeftEye and RightEye only (INK). LeftBrow, RightBrow and Mouth removed.
- Hair: `short` = Hair + HairBack (2); `long` = Hair + HairBack (2; the side pieces go); `bun` = Hair, HairBack,
  Bun as a Box (0.6, 0.6, 0.6) GEM (3); `spiky` as now (4); `bald` none.
- Extras: `belt` Belt only; `beard` Beard only; `longbeard` Beard (Wedge) only; `scarf` Headscarf only;
  `helmet` Helmet only; `tabard` Tabard only; `cape` Cape only; `quiver` Quiver as a Box (0.55, 2.0, 0.55)
  rot (0, 0, -20); `mug` Mug as a Box (0.5, 0.6, 0.5) (no Rag); `strawhat` HatBrim Box (2.2, 0.1, 2.2) rot
  (0, 45, 0) and HatTop Box (1.2, 0.5, 1.2), SAND; `staff` Staff Box (0.25, 6.2, 0.25) WOOD and StaffTop Box
  (0.55, 0.55, 0.55) GEM FIRE Neon; `hammer` Hammer Box (0.2, 1.7, 0.2) WOOD and HammerHead IRON; `spear`
  SpearShaft Box (0.22, 7.5, 0.22) WOOD and SpearHead (Wedge) STEEL; `scroll` Box (0.3, 0.3, 0.8) CLOTH_CREAM;
  `basket` Basket WOOD_LIGHT and Apples Box (0.6, 0.35, 0.5) CLOTH_RED; `apron`, `bandana`, `pauldrons`, `robe`
  (Robe and Sash), `glove`, `bow`, `hood` (Hood and HoodBack) keep their parts. Every Cylinder or Ball becomes a
  Box of the same extents.
- Module constants: `WOOD` = WOOD, `IRON` = IRON, `LEATHER` = WOOD_DARK, `DARK` = INK, `WHITE` = CLOTH_CREAM;
  default apron CLOTH_CREAM, default accent CLOTH_RED, default metal IRON.

Looks (data in `TownLayout.NPCS`):

| NPC | skin | shirt | pants | shoes | hair | other | Parts |
|---|---|---|---|---|---|---|---|
| Mira | SKIN_LIGHT | SLATE_BLUE | WOOD_DARK | WOOD_DARK | bun HAIR_BROWN | accent CLOTH_RED; apron CLOTH_CREAM (default); extras apron, scarf, basket | 17 + 3 + 2 + 1 + 2 = 25 |
| Garrick | SKIN_MID | CLOTH_RED | INK | INK | short WOOD_DARK | accent IRON; apron WOOD; extras apron, beard, bandana, glove, hammer | 17 + 2 + 2 + 1 + 1 + 1 + 2 = 26 |
| Bram | SKIN_MID | SAND | WOOD_DARK | WOOD_DARK | short HAIR_BROWN | apron CLOTH_CREAM; extras apron, moustache, mug | 17 + 2 + 2 + 1 + 1 = 23 |
| Oswin | SKIN_LIGHT | SLATE_BLUE | SLATE_BLUE | WOOD_DARK | long SNOW | accent GOLD; extras robe, longbeard, staff | 17 + 2 + 2 + 1 + 2 = 24 |
| Hale | SKIN_DARK | STONE | INK | INK | short INK | accent CLOTH_RED; metal STEEL; extras helmet, pauldrons, tabard, belt, spear | 17 + 2 + 1 + 2 + 1 + 1 + 2 = 26 |

17 = 15 body parts + 2 eyes. Townsfolk total 124 parts, plus 5 root parts. Name tags: name GOLD, title
CLOTH_CREAM, font FredokaOne.

### 2.15 Loot pickups and FX coins

- Potion (2): Flask Box (1, 1, 1) GEM CLOTH_RED; Neck Box (0.4, 0.4, 0.4) at +0.85 y, CLOTH_CREAM. Cork removed.
- Pouch (2): Pouch Box (1.3, 1.1, 1.3) rot (10, 30, 8) WOOD; Tie Box (1.0, 0.2, 1.0) at +0.5 y, GOLD Neon.
- Warden's hoard (2): Chest Box (2.2, 1.4, 1.5) WOOD_LIGHT; Band Box (2.3, 0.25, 1.6) at +0.2 y, GOLD Neon.
  Lock removed.
- **No PointLight** on pickups (the sparkle emitter and the Neon part carry the glow); sparkle colour CLOTH_RED
  for potions, GOLD for the rest.
- FX coins: Block (0.6, 0.12, 0.6) rot (0, 45, 0), SmoothPlastic, GOLD, Reflectance 0.

### 2.16 HUD (shapes and layout unchanged; colours only)

| Element | Now | New |
|---|---|---|
| Panels, bar backs, level badge, death screen, level-up banner | 30,24,22 / 36,30,28 / 20,10,10 | INK |
| All text, ghost bar, button strokes | 240,228,200 / 255,214,190 / 250,220,200 | CLOTH_CREAM |
| Gold text, stamina bar, dodge ring | 252,222,120 / 224,178,60 | GOLD |
| Health bar, ATTACK, YOU DIED, vignette | 196,48,44 / 176,40,36 / 200,40,36 / 200,20,20 | CLOTH_RED |
| Mana bar, skill strokes and costs | 70,120,235 / 160,190,255 / 150,190,255 | WATER |
| EXP bar | 96,150,230 | GRASS_MID |
| DODGE, skill short of mana | 46,92,150 / 90,100,140 | SLATE_BLUE |
| POTION | 150,40,60 | ROOF_RED |
| WEAPON | 84,70,56 | WOOD_DARK |
| Skill buttons | 40,34,52 | INK |
| RUN | 60,110,70 | LEAF_DARK |
| Stamina empty / warning, skill refused | 150,120,40 / 255,90,60 | WOOD / EMBER |
| Bold font | GothamBold | FredokaOne (built in, rounded, matches the style); body text stays GothamMedium |

Town.client (dialog, shop, quest pages) and World.client (place banner, tracker, boss bar) use the same mapping:
panels INK, text CLOTH_CREAM, headings and coins GOLD, buttons SLATE_BLUE or CLOTH_RED, boss bar CLOTH_RED.

### 2.17 Part counts and worst case

| Area | Today | New | How it adds up |
|---|---|---|---|
| Training Yard | 1,876 | **460** | Floor 48, Walls 70, Towers 32, Gates 22, Pits 56, Pillars 32, Torches 48, Banners 24, Barrels 42, Crates 36, Dummy 7, Racks 12, Sign 5, Kerb 4, Pads 4, Rubble 18 |
| Emberford | 304 | **280** | Walls and gate 8, buildings 7 x 16 + 4 signs = 116, well 10, spawns 4, stall 11, inn table 4, forge yard 14, lamps 8 x 4 = 32, trees 6 x 3 = 18, bushes 10, flowers 8 x 3 = 24, barrels 3 x 3 = 9, crates 3 x 2 = 6, fences 2 x 7 = 14 |
| Land and Thornwood (worst) | 1,225 | **1,212** | trees 638, bushes 120, rocks 140, flowers 60, road stones 46, lanterns 7 x 3 = 21, signposts 4, camps 3 x 33 = 99, fort 43, ruins 6 x 4 = 24, bridge 13, world edge 4 |
| **Map (worst)** | **3,405** | **1,952** | |
| Townsfolk | 154 | 129 | 124 + 5 root parts |
| Player kits (12 players) | 456 | 228 | 19 each |
| Enemy pools (all, worst) | 1,932 | 1,404 | Grunt 16 x 21, Archer 8 x 30, Bandit 14 x 23, Hunter 10 x 31, Brute 6 x 24, Warden 2 x 26 |
| **Everything at once** | **5,947** | **3,713** | |

Trees worst case: 150 trees (the test needs 150 trunks), at most 70 pines of which at most 12 tall, the rest
oaks or birches: 12 x 9 + 58 x 5 + 80 x 3 = 638. With the seeded mix it is about 585. Rocks: at most 50 small,
30 medium, 10 large: 50 + 60 + 30 = 140 (90 rocks, test needs 80). The Map has 0 Balls and 0 Cylinders (today
1,411), no textured material, no grass blades.

---

## 3. What to change in each builder

`[DATA]` = values in a table, no logic change. `[CODE]` = a function to rewrite. Names that other code finds
must stay: `Arena`, `Town`, `World`, `TrainingDummy`, `DummyHit`, `PitN` with primary `Ember`, `TorchN` with
primary `Flame`, `ClubHead`, `ClubBand`, `ClubShaft`, `Eyes`, `Visor`, `StringU`, `StringL`, `NockShaft`,
`NockHead`, `NockFletch`, the R15 body part names, `Head` (name tags), `SwordHandle` and its `TrailBase` /
`TrailTip`, `Pole`, `Trunk`, `Roof`, `Chimney`, `WallCap`, `DoorBacking`, `Sill`, `SouthWall`, `TownSpawnN`.

### 3.0 A palette per module, checked by one test

Logic modules don't require each other (Weapons.luau line 4 explains why), so each keeps its own `C` table, now
holding only names from 1.1 with exactly those values `[DATA]`. New `roblox-rpg/tests/Palette.spec.luau`
`[CODE]` lists the 30 colours and checks every part from ArenaLayout, TownLayout, WorldLayout, every
`RigData.forKind` kind plus `Kit` and `Arrow`, every weapon and every townsperson: colour in the palette,
material SmoothPlastic or Neon, no Ball or Cylinder in the three layouts, and the counts in 2.17.

### 3.1 `roblox-rpg/default.project.json` `[DATA]`

Lighting, Atmosphere, ColorCorrection, Bloom and Sky values from 1.3 (colours as 0-1 floats: divide by 255).
Remove the `SunRays` block (lines 94-100). `Technology` stays present (check.sh needs it) with the value
`"ShadowMap"`.

### 3.2 `roblox-rpg/src/server/BuildArena.server.luau`

- Lines 82-84 `[CODE]`: delete the `FillBall` loop (rocks are parts in `WorldLayout.generate` now).
- Lines 85-91 `[DATA]`: the `SetMaterialColor` table becomes the ten rows of 1.4.
- Lines 92-94 `[DATA]`: water values from 1.5 (add `WaterReflectance`, `WaterWaveSpeed`).
- Lines 95-97 `[CODE]`: `Decoration = false`.
- New, after the Terrain is written `[CODE]`: `local clouds = Instance.new("Clouds")`, Cover 0.5, Density
  0.45, Color CLOUD, parent `workspace.Terrain`.

### 3.3 `roblox-rpg/src/shared/PartKit.luau` `[CODE]` (small)

- `makePart`: force `CastShadow = false` when the material is Neon or `transparency > 0` (a guard on top of the
  layouts' rule); `Reflectance` is never set (drop lines 44-46 or leave them unused).
- Line 57: sign font `Enum.Font.FredokaOne`.
- No new shapes are needed (GEM, HEX, CONE and TENT are Blocks and Wedges).

### 3.4 `roblox-rpg/src/shared/Logic/WorldLayout.luau`

- `C` (294-313) `[DATA]`: palette names used here.
- `add` (263-284) `[CODE]`: the shadow rule of 4.2 instead of `small = min(...) < 1`.
- `surface` (192-222) `[CODE]`: lake shore Sand; road `rd < 0.5 * ROAD_WIDTH` Mud, `rd < 0.7 * ROAD_WIDTH`
  Ground; fort `d < F.r - 4` Pavement; camp `d < c.r - 6` Mud; `y > 92` Snow; `y > 40` or slope > 0.9 Rock;
  `y >= 18` Ground; `y >= 6` LeafyGrass; else Grass. No noise.
- `tree` (317-338) `[CODE]`: the three recipes of 2.1; `kind` is "oak", "pine", "tallpine" or "birch".
- `lantern` (340-347), `sign` (350-358) `[CODE]`: 2.4 and 2.11.
- `camp` (361-405), `fort` (408-454), `ruin` (457-469) `[CODE]`: 2.11.
- `generate` (473-580) `[CODE]`: trees stop at 150 trunks; in Thornwood a roll under 0.5 is a pine (tall if the
  tall count is under 12 and a second roll is under 0.2), under 0.86 an oak, else a birch; outside, under 0.15
  pine, under 0.65 oak, else birch; never more than 70 pines (an oak instead). Bushes: stop at 120 (not at the
  part budget). Rocks: keep the 90-rock placement loop and the `rocks` list (its entries gain `size`:
  "small" / "medium" / "large", with the caps in 2.17) and add their parts in a new `rock()`. New `flowers` (20
  patches, `open(x, z, 2)` and outside Thornwood) and `roadStones` (2.11). `MAX_PARTS` `[DATA]` 1450 to 1250.
- Edge walls `[DATA]`: colour INK.

### 3.5 `roblox-rpg/src/shared/Logic/ArenaLayout.luau`

- `C` (25-56) `[DATA]`: palette names; drop `jitter`/`shade` calls everywhere (exact colours).
- `add` (304-329) `[CODE]`: the shadow rule of 4.2 (flat = size y at most 0.6 and the frame's Y axis is
  straight up, `m[5] == 1`), and material "SmoothPlastic" unless the caller says "Neon".
- `buildFloor` (372-461) `[CODE]`: rewrite to the 48 parts of 2.10 (no tile grid, no 240 loose stones, no moss,
  cracks or puddles; keep `kind` "Road", "Flag", "Stone", "Medallion").
- `buildWalls` (465-536) `[CODE]`: the 70 parts of 2.10; no blocks or tufts (the `Tufts` category goes).
- `buildTowers` (538-554), `buildGates` (556-582), `buildPits` (586-611), `buildPillars` (615-633),
  `buildTorches` (635-652), `buildBanners` (654-671), `barrel` (673-680), `crate` (706-710), `buildDummy`
  (724-742), `buildRacks` (744-763), `buildSign` (765-779), `buildRubble` (793-806) `[CODE]`: the recipes in
  2.9 and 2.10. Placement loops (`buildBarrels`, `buildCrates`) stay.
- `BANNER_U` (79) `[DATA]`: `{ -24, 24 }`. `buildSafeZone` (781-791) `[DATA]`: STONE_LIGHT kerbs, SAND pads.
- `features()` and the clearances stay as they are.

### 3.6 `roblox-rpg/src/shared/Logic/TownLayout.luau`

- `C` (37-61) `[DATA]`; `add` (254-277) `[CODE]`: shadow rule of 4.2; no jitter.
- `TERRAIN` (96-103) `[DATA]`: the five Cobblestone fills become Pavement.
- `NPCS[].look` (116-200) `[DATA]`: the looks table in 2.14.
- `buildWalls` (290-323) `[CODE]`: three walls and three copings, the Sill and the TownSign; no base strips,
  no ivy.
- `building` (335-429) `[CODE]`: keep the branch structure and helpers, replace the parts with 2.6 (no corner
  posts, no braces).
- `buildPlaza` (433-446) `[CODE]`: the well of 2.7 (model `Well`) instead of the fountain; spawns SAND.
- `buildMarket` (448-474), `buildForge` (477-497), `buildLamps` (499-511), `buildTrees` (513-524, oak at
  s 1.1) `[CODE]`: 2.4, 2.8, 2.1.
- New `buildProps` `[CODE]` with these positions `[DATA]`:
  - Bushes (b 3, LEAF): (-44, 112), (-44, 136), (44, 112), (44, 136), (-12, 172), (12, 172), (-45, 86),
    (45, 86), (-4, 172), (4, 172).
  - Flower patches: (-40, 172), (-34, 172), (34, 172), (40, 172), (-16, 109), (16, 109), (-16, 139), (16, 139).
  - Barrels by the inn: (24, 136.5), (26.6, 137.2), (24.4, 139.4).
  - Crates by the forge (yaw 0, on the ground, never stacked: `PROP_TOP` 4.6): (27, 106.2), (30.2, 106.6),
    (28.6, 109.8).
  - Fences (2 segments each) along z 168: x -44 to -28 and x 28 to 44 (the gardens behind the south houses).
  These keep every town test: inside the walls, collidable tops at most 4.6, anything above 1.8 at least 5 from
  a Pole or Trunk, the gate road clear, building footprints untouched.

### 3.7 `roblox-rpg/src/shared/Logic/RigData.luau` `[DATA]`

The colour constants (8-11, 97, 239-240), every `P(...)` row's colour and material (SmoothPlastic, Neon for
Eyes and Visor), the removals and merges in 2.12 and 2.13, the Cylinder-to-Box changes (club, quiver), the kit
tables, `HOOD` (241) and the variant tables (243-315). Joints, `clubPoints`, the bow numbers and every body
part's size and offset stay.

### 3.8 `roblox-rpg/src/shared/RigBuilder.luau` `[CODE]` (small)

- `enemy` (70-153): after the parts are made, `CastShadow = true` on `Torso`, `RightLeg` and `LeftLeg` (every
  other part stays off, as `makePart` sets it).
- `npc` (295-377): keep line 316 (body parts cast, extras don't); name tag colours GOLD and CLOTH_CREAM, fonts
  FredokaOne and GothamMedium (359, 370).

### 3.9 `roblox-rpg/src/shared/Logic/Weapons.luau` `[DATA]`

Colour constants (15-18) and the Dagger and Axe `parts` (85-127) as in 2.12; `MAX_PARTS` 40 to 10. The sword
lives in `RigData.Kit.sword`.

### 3.10 `roblox-rpg/src/shared/Logic/NpcRig.luau`

Constants (33-37) and `MAX_PARTS` (30) 40 to 28 `[DATA]`; `bodyColor` (61-70) always SmoothPlastic `[CODE]`;
`build` (80-214) removes brows and mouth, the hair pieces and extra pieces named in 2.14, and turns every
Cylinder and Ball into a Box `[CODE]`.

### 3.11 Lights, loot, FX, HUD

- `TorchPool.luau` 7-13 `[DATA]`: 1.3. `TorchLights.client.luau` 37 and 44-53 `[DATA]`: TORCH_LIGHT, fire
  rate and colours.
- `LootService.luau` 23-27 `[DATA]` (looks) and 51-70 `[CODE]`: 2.15, delete the PointLight.
- `Fx.client.luau` 669-676 `[DATA]`: coin as in 2.15.
- `Animator.client.luau` 178-179 `[DATA]`: `GRUNT_RED` and `HOT` both EMBER; 196 `[DATA]`: Metal becomes
  SmoothPlastic.
- `Hud.client.luau`, `Town.client.luau`, `World.client.luau` `[DATA]`: 2.16.

### 3.12 Tests that must change with it

| Test | Change |
|---|---|
| `ArenaLayout.spec` CAPS (9-12) and "1,989 total" (96-113) | the per-category numbers of 2.17, total exactly 460; no `Tufts` |
| `ArenaLayout.spec` "361 floor tiles" (116-128) | replace: 1 slab, 3 road strips, 1 flagstone slab, 40 stones, 3 medallion parts |
| `ArenaLayout.spec` materials (186-199) | allowed: SmoothPlastic, Neon |
| `ArenaLayout.spec` shadows (178-184) | the rule of 4.2 (it is stricter, the old check still passes) |
| `TownLayout.spec` budget (35-44) | layout at most 300 parts; layout plus townsfolk at most 440 |
| `TownLayout.spec` "fountain" (114-125) | name it the well; same 6-stud keep-out |
| `WorldLayout.spec` materials (12-15, 79-90) | add Pavement; the fort is Pavement |
| `WorldLayout.spec` budget (101-106) | `MAX_PARTS` 1250; yard + town + world under 2,000 |
| `TorchPool.spec` | at most 4 lights; none shadowed; flicker 1.17..1.83 and 17.46..18.54 |
| `NpcRig.spec` / `Weapons.spec` | budgets 28 and 10 (they read the constants) |
| New `Palette.spec` | 3.0 |

---

## 4. Phone performance rules

### 4.1 Caps (checked by tests)

| Thing | Cap |
|---|---|
| Training Yard parts | 460 (test exact) |
| Emberford parts | 300 |
| World parts | 1,250 |
| Whole map | 2,000 |
| One model (camp, fort half, house, tree) | 40 |
| Townsperson | 28 |
| Enemy rig | 32 |
| Player kit | 20 |
| Weapon | 10 |
| Shadow-casting map parts | Yard 320, Town 200, World 980 (by the rule in 4.2 these come to about 302, 148 and 957 at worst; today 517, 69, 1,165) |
| Dynamic lights | 4 PointLights from the torch pool, nothing else; no light casts shadows |
| Neon parts | about 70 in the map (flames, lanterns, windows, embers) |
| Particle emitters | 4 torch fires (pool) plus loot sparkles (one per pickup) |
| SurfaceGuis | 8 signs |
| Post effects | Atmosphere, ColorCorrection, Bloom only (no SunRays, no DepthOfField, no Blur) |

### 4.2 The shadow rule (one function in each layout's `add`)

`CastShadow = false` when any of these holds; otherwise true:

- the part's **largest side is under 2 studs**;
- it is **flat on the ground**: size y at most 0.6 and not tilted (roof slabs are tilted, so they still cast);
- it is **Neon** or **Transparency > 0**;
- it is a **bush, flower, road stone, floor slab or overlay**, or the caller passes `shadow = false`.

All worn and held parts (kit, weapons, enemy extras, townsfolk extras) cast none; enemy Torso and legs and the
townsfolk's body parts do.

### 4.3 Other rules

- **Anchored** every map part (as now). **CanQuery = CanCollide** for map parts (as now); decoration never
  collides, so it is never queried. **CanTouch** false except spawn pads.
- **Blocks and Wedges only** in the map: a Ball or Cylinder draws far more triangles than a Block and reads as
  "realistic". All SmoothPlastic: no texture sampling, and identical materials batch well.
- No Transparency on big parts (the water slab is the only one), no Reflectance.
- No part created during play (unchanged rule).
- Terrain grass blades off. Streaming as now (`StreamingTargetRadius` 256); the haze (Density 0.32) hides the
  edge.

---

## 5. Acceptance checklist (on the phone)

1. **Colours:** flat, clean colour on every surface: no stone, brick, wood-grain, shingle or grass texture on
   any part. The ground still has Roblox's faint Terrain texture, recoloured.
2. **Light:** a warm afternoon with soft, clearly shaped sun shadows under trees, walls and people; a pale blue
   haze in the distance; a soft-clouded sky with a big sun. Nothing too dark to read, nothing glaring white.
3. **Glow:** torches, lanterns, windows and campfires glow orange with a small halo; nothing else blooms.
4. **Land:** meadows go from deeper green low down to lighter yellow-green on the hills, then grey rock and white
   peaks; the road is a clean tan path with flat stones; no grass blades.
5. **Trees:** three kinds you can tell apart at a glance: dark pointed pines, round faceted oaks (some orange),
   pale-trunked birches.
6. **Rocks and bushes:** chunky, angular rocks (big ones darker at the bottom, lighter on top) and blocky bushes;
   no round blobs anywhere.
7. **Roofs:** check that every roof, tower cone and pine has a **ridge or point on top**, not a valley. If they
   are inverted, apply the one-constant wedge fix in 1.2.
8. **Training Yard:** a sandy courtyard with pale paved roads and a star in the middle; grey walls with a
   darker base and lighter top; red-roofed corner towers; square pits glowing orange; no clutter on the floor.
9. **Emberford:** cream houses with red or blue-grey roofs, glowing windows, a stone well in the plaza, a
   red-and-cream striped awning at Mira's stall, fenced gardens and flowers; signs readable in dark text.
10. **People:** townsfolk with clear shirt, trouser and hair colours and two dark eyes; enemies read at a
    distance: grunts red, bandits blue-grey, archers green, brutes with horns, the Warden dark with a gold crown
    and glowing visor.
11. **Weapons:** the sword, dagger and axe are simple bold shapes (steel blade, gold guard); the shield on the
    back is a red hexagon with a gold boss.
12. **HUD:** dark panels, cream text, bars in red, gold, blue and green; rounded bold labels.
13. **Speed:** the game holds a steady frame rate walking through Thornwood on the phone, and feels at least as
    smooth as before the restyle (the map has about 43% fewer parts and no round ones).
