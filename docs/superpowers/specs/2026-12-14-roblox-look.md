# Dusk on Roblox, version 1: look notes

Companion to `2026-12-14-roblox-coop-design.md` (Task 0 of the plan). The coder builds from this. Everything is made of Parts in Luau: no meshes, no uploaded images or decals.

Units: studs (1 m = 3.5 studs). Colours are `Color3.fromRGB(r, g, b)` written as `r,g,b`. Materials are `Enum.Material.<Name>`. Unless a row says otherwise, every city part is `Anchored = true`. The web source a colour comes from is given in brackets, e.g. `(web 0x8b4a3a)`.

The mood is Dusk's Metro City: warm sky at dusk, dark wet asphalt, lit windows, shop signs in coloured neon, gold coins and dark blue police. Night should look rich, not black: the street lamps and windows carry the light.

## 0. Rules for every part

- Decoration (lane lines, window bands, pilasters, signs, roof details, lamp heads, puddles, coins): `CanCollide = false`, `CanTouch = false`, `CanQuery = false`, `CastShadow = false`. Only walls, block slabs, the ground, poles, trunks and cars collide.
- Two thin parts never share a face at the same height (z-fighting). Every layer on the asphalt sits at least 0.02 studs above the one below it (heights below).
- Materials allowed: `Asphalt`, `Concrete`, `Brick`, `Plaster`, `Limestone`, `SmoothPlastic`, `Glass` (always `Transparency = 0`), `Neon`, `Metal`, `Wood`, `WoodPlanks`, `Fabric`, `Grass`, `Slate`. If `Asphalt`, `Plaster` or `Limestone` errors or renders wrongly on the phone, use `Concrete`, `SmoothPlastic` and `Concrete` with the same colour. Do not use `ForceField`, transparent `Glass`, or `Reflectance` above 0.3 (all cost fill rate on low-end phones).
- Neon is the only "glow" in the city. It reads as a bright flat colour on low quality settings and blooms on higher ones, so it works on every phone.
- Text (shop names, POLICE) is a `SurfaceGui` with a `TextLabel`; no images. `SurfaceGui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud`, `PixelsPerStud = 20`, `Font = Enum.Font.GothamBlack`, `TextScaled = true`.

## 1. City grid, road, sidewalk, lane lines

### 1.1 Grid

| Item | Value |
|---|---|
| Blocks | 6 x 6 |
| Block slab (sidewalk + lot), one Part per block | Size `144, 0.8, 144`; top at y = 0.8 |
| Lot inside the sidewalk ring | 120 x 120 (the slab's outer 12 studs are sidewalk) |
| Road width between slabs | 40 (two lanes each way, 10 studs each) |
| Block pitch | 184 |
| City size | 6 x 184 + 40 = 1144 square, centred on (0, 0, 0) |
| Ground (asphalt) | one Part, Size `1144, 2, 1144`, top at y = 0 |
| City edge | 4 Parts of `Grass` 62,82,46, 60 wide, top at y = 0.2, around the asphalt; beyond them nothing (Atmosphere hides the edge) |

Block use: the 4 centre blocks are downtown (office towers, hotels). Of the other 32: 4 parks, 1 delivery depot, 1 police station, the rest mixed brick and shophouse blocks (section 2).

### 1.2 Surfaces

| Part | Material | Colour | Notes |
|---|---|---|---|
| Asphalt ground | `Asphalt` | 46,48,54 | `Reflectance = 0` by day, `0.06` at night (wet look; one property on one part) |
| Block slab (sidewalk) | `Concrete` | 148,144,136 | |
| Kerb strip | none | | the slab's 0.8 stud edge is the kerb; no extra parts |
| Puddles | `SmoothPlastic` | 20,22,28 | `Reflectance = 0.25`, `Shape = Cylinder`, Size `0.04, d, d` with d from 6 to 12, rotated so the flat face is up (`CFrame.Angles(0, 0, math.rad(90))`), centre y = 0.03. 40 of them, on the roads of the 4 downtown blocks and the two avenues, never in an intersection centre |

### 1.3 Lane lines

All lines: `SmoothPlastic`, height 0.05. Yellow lines and white dashes: centre y = 0.045 (bottom 0.02 above the asphalt top). Crosswalk stripes: centre y = 0.095 (bottom 0.07, the top of the other lines), so a stripe never shares a plane with the asphalt or a line. One road segment = the 144 studs between two intersections. x below is across the road, from the road's centre line.

| Line | Colour | Size | Where | Parts |
|---|---|---|---|---|
| Centre double yellow | 226,180,58 | `0.6, 0.05, 144` each | two lines at +-0.6 from the road centre, every segment | 84 segments x 2 = 168 |
| White lane dashes | 220,220,214 | `0.5, 0.05, 8` | only on the two avenues (the N-S and E-W roads through the city centre), at +-10 from the centre, 8 long with 16 gap, 6 per line per segment | 12 segments x 2 x 6 = 144 |
| Crosswalk stripes | 230,230,224 | `3, 0.05, 12` (12 along the road) | 8 stripes per crossing, centres at x = -17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5 (3 wide, 2 gap). These skip the yellow lines (x +-0.3 to +-0.9) and the dashes (x +-9.75 to +-10.25) even from above. Along the road the stripes run from 2 to 14 studs into the segment from the intersection end. One crossing on each arm of the 13 intersections that touch an avenue | 13 x 4 x 8 = 416 |

## 2. Buildings (4 styles)

### 2.1 The cheap window trick (all styles)

A window grid costs `floors + columns` parts, not `floors x columns`:

- **Body**: one Part, the full building, `W x Hb x D`.
- **Window band**, one per floor: Size `W + 0.4, 5, D + 0.4`, centred on the body, vertical centre at `floorBase + 7`. It sticks out 0.2 on all four faces, so one part draws the windows of a whole floor on all four sides. The ground floor has no band (it has the shopfront or lobby).
- **Pilasters** (the wall between windows): Parts in the body colour that cut the bands into windows. Along X: Size `2, Hb - 14, D + 1.0`, every 10 studs (office: every 8), starting 5 from the corner; along Z: Size `W + 1.0, Hb - 14, 2` with the same spacing. Bottom at the top of the ground floor. Each one shows on two opposite faces. They stick out 0.5, so they cover the bands.
- **Floor height** 12; ground floor 14. `Hb = 14 + 12 x (floors - 1)`.

Window bands by day: `Glass`, `Transparency = 0`, `Reflectance = 0.1`, colour per style below.
At night (section 4.3): a random 55% of bands (office 40%) switch to `Neon` with the **warm** colour 230,170,96 (84% of the lit ones) or the **cool** colour 130,165,230 (16%; office 30%) (web: lit windows 255,205,130 and 150,188,255, toned down because Neon brightens). The pick is a seeded random per band (seed = band position) so it is the same every night and on every client.

### 2.2 Style table

| | A. Brick walk-up | B. Shophouse (ruko) | C. Office tower | D. Stone hotel |
|---|---|---|---|---|
| Where | mixed blocks | mixed blocks, on street fronts | the 4 downtown blocks, 0 to 2 per avenue block | downtown and avenue blocks |
| Floors | 3 to 5 | 2 to 3 | 8 to 14 | 5 to 8 |
| Footprint W x D | 36-52 x 36-52 | 24-36 (street side) x 40-48 | 48-64 x 48-64 | 40-56 x 36-48 |
| Body material | `Brick` | `Plaster` | `Concrete` | `Limestone` |
| Body colour (pick one) | 139,74,58 (web 0x8b4a3a); 94,68,56 (web 0x5e4438) | 187,166,132 (web 0xbba684); 143,154,136 (web 0x8f9a88); 214,200,170 | 142,146,150 (web 0x8e9296) | 163,154,140 (web 0xa39a8c) |
| Pilasters | body colour | body colour | body colour, every 8 | body colour |
| Trim (cornice, ledge) | `Concrete` 201,187,168 (web 0xc9bba8) | `Plaster` 221,208,180 (web 0xddd0b4) | `Concrete` 176,180,182 (web 0xb0b4b6) | `Limestone` 236,230,220 |
| Window band (day) | 38,46,58 | 34,40,48 | 42,56,72, `Reflectance = 0.15` | 38,44,54 |
| Lit share at night | 55% | 55% | 40% (30% of lit are cool) | 60% |
| Ground floor | 50%: a shopfront (2.3) | always a shopfront (2.3) | lobby: `Glass` 42,56,72 Size `W - 6, 11, 0.4` on the street face, `Neon` 255,226,180 at night | entrance canopy (below) |
| Roof | cap `Slate` 72,70,68 Size `W - 1, 0.4, D - 1`; cornice Size `W + 1.2, 1.2, D + 1.2` in trim at the top; water tank: `Cylinder` Size `8, 6, 6` upright (`Angles(0,0,rad(90))`) `Wood` 120,84,56 on a stand `6, 3, 6` `Metal` 60,60,64, on 60% of roofs | parapet: trim Size `W + 0.6, 2, D + 0.6` at the top | crown: trim Size `W + 1, 3, D + 1` at the top; 2 AC boxes `8, 5, 6` `Metal` 120,124,128; stair hut `10, 9, 10` `Concrete` 110,112,116; on 10+ floors a red aviation light `1, 1, 1` `Neon` 255,32,32 blinking 1 s on, 1 s off | cornice as A in trim; vertical blade sign (below) |
| Parts each (about) | 15 to 20 | 13 to 15 | 26 to 36 | 18 to 23 |

**Hotel blade sign (D):** at the front corner of the street face, sticking out 3 from the wall. Board `SmoothPlastic` Size `1.2, h, 6` with `h = min(28, floors x 5)`, bottom at y = 18. A Neon frame Part behind it, Size `1.0, h + 0.8, 6.8`, colour = the sign's text colour, so it shows as a glowing outline. SurfaceGuis on both faces (`Left`, `Right`), one letter per line (`"H\nO\nT\nE\nL"`), `LightInfluence = 1` by day, `0` at night. Pick one:

| Text | Board | Text and frame |
|---|---|---|
| HOTEL | 58,16,16 | 255,207,90 |
| BAR | 20,12,28 | 255,74,200 |
| OBAT | 14,58,42 | 122,255,192 |
| MOTEL | 16,32,58 | 106,200,255 |

Entrance canopy: `SmoothPlastic` 58,16,16 Size `12, 0.6, 6` at y = 12, plus one `Neon` strip in the sign's text colour, Size `12, 0.3, 0.3`, along its front edge.

### 2.3 Shopfront (A and B ground floors)

| Part | Value |
|---|---|
| Shop window | `Glass` 24,30,38, Size `W - 4, 9, 0.4` on the street face, bottom at slab top + 1. At night `Neon` 255,214,150 (a lit shop) |
| Awning | `Fabric`, Size `W - 2, 0.4, 5`, top edge at y = 12.2, tilted down 15 degrees toward the street. Colour one of 168,32,28 / 42,74,52 / 42,74,122 / 224,96,26 (web awnings and city reds, greens, blues, orange) |
| Sign board | `SmoothPlastic` in the shop's background colour, Size `W - 2, 4, 0.6`, just above the awning, SurfaceGui on the street face with the shop name in the text colour, `LightInfluence = 1` by day and `0` at night |
| Neon tube | `Neon` in the text colour, Size `W - 2, 0.3, 0.3`, along the bottom edge of the sign. Always Neon (shop signs are lit by day too) |

Shop names (web `SHOPS`, background then text):

| Name | Background | Text |
|---|---|---|
| TOKO JAYA | 184,53,42 | 255,233,168 |
| APOTEK | 31,122,90 | 232,255,244 |
| KOPI SENJA | 58,36,24 | 255,179,90 |
| WARUNG 24 | 216,162,28 | 42,26,10 |
| BENGKEL | 42,63,106 | 255,255,255 |
| LAUNDRY | 43,138,192 | 255,255,255 |
| ROTI MANIS | 138,58,90 | 255,214,230 |
| PONSEL | 28,28,34 | 74,240,255 |
| BAR NEON | 20,12,28 | 255,74,200 |
| HOTEL KOTA | 74,26,26 | 255,207,90 |

Flicker: 1 in 8 Neon tubes and blade frames flicker: every 4 to 9 s (random) switch to `SmoothPlastic` for 0.08 s, back for 0.06 s, off again for 0.08 s. Done on the client, for signs within 200 studs only.

### 2.4 Parks, depot, police station

| Place | Parts |
|---|---|
| Park (4) | lawn `Grass` 70,92,50, Size `118, 0.4, 118` on the slab; cross paths `Concrete` 170,164,152 Size `6, 0.42, 118` and `118, 0.42, 6`; 6 trees: trunk `Cylinder` upright Size `10, 1.6, 1.6` `Wood` 58,46,38, canopy `Ball` 12 `Grass` 58,74,42 at trunk top + 4, second `Ball` 9 `Grass` 66,84,46 offset 3 sideways and 2 up; 4 benches `WoodPlanks` 120,84,56 Size `6, 0.5, 2` on a `Metal` 44,47,51 base `5, 1.5, 1.5`. About 30 parts |
| Delivery depot (1) | shed `Metal` 90,98,104 Size `60, 24, 40`; roller door `Metal` 60,64,70 Size `20, 16, 0.4`; sign "DEPOT" board 224,96,26 text 255,255,255, Size `24, 4, 0.6` above the door; pickup marker: flat `Cylinder` Size `0.2, 10, 10` `Neon` 255,170,40 `Transparency = 0.3` in front of the door. Drop points use the same marker in 74,240,255 plus a beam `Cylinder` upright Size `60, 4, 4` `Neon` 74,240,255 `Transparency = 0.7`, so a driver sees it over roofs |
| Police station (1) | body `Concrete` 220,224,230 Size `72, 28, 48`; band `SmoothPlastic` 29,52,102 Size `72.4, 3, 48.4` at y = 14; sign "POLICE" board 16,22,31 text 255,255,255 Size `30, 5, 0.6` over the door; 2 window bands as in 2.1 |

## 3. Street lights

Four per block, one at the middle of each side, on the sidewalk 2 studs in from the kerb, arm out over the road. To stagger lamps across the road: on the north and east sides of a block put the lamp at 1/4 of the side, on the south and west sides at 3/4.

| Part | Value |
|---|---|
| Pole | `Metal` 44,47,51 (web 0x2c2f33), Size `0.6, 18, 0.6`, base on the slab top. Collides |
| Arm | `Metal` 44,47,51, Size `0.4, 0.4, 5`, at the pole top, out over the road |
| Head | `Metal` 44,47,51, Size `1.2, 0.5, 2.2`, at the arm's end |
| Lens | `SmoothPlastic` 138,138,128 by day (web 0x8a8a80); `Neon` 255,213,154 at night (web 0xffd59a). Size `0.8, 0.15, 1.6`, under the head |
| Light | a `SpotLight` in the lens: `Face = Enum.NormalId.Bottom`, `Angle = 110`, `Range = 30`, `Brightness = 3`, `Color` 255,200,136 (web 0xffc888), `Shadows = false`, `Enabled` only at night |

36 blocks x 4 = 144 lamps, 576 parts, 144 SpotLights.

## 4. Lighting

### 4.1 Objects

In `Lighting`, created once: an `Atmosphere`, a `BloomEffect`, a `ColorCorrectionEffect` and a `Sky` (no texture IDs set, so it keeps Roblox's built-in sky; `StarCount = 3000`, `SunAngularSize = 11`, `MoonAngularSize = 11`). No `SunRaysEffect`, `BlurEffect` or `DepthOfFieldEffect` (phone cost).

Set in the Rojo project (not from a script): `Lighting.Technology = ShadowMap`, `GlobalShadows = true`, `GeographicLatitude = 12` (tropical, like the web city). Low-end phones drop to their own fallback by themselves.

The `Atmosphere` is the fog. While it exists Roblox ignores `FogStart`/`FogEnd`; the Fog values below are the fallback if the Atmosphere is removed (a "low graphics" switch later).

### 4.2 Keyframes

The coder blends between three keyframes by `ClockTime` (lerp every Color3 and number). Day and night are the two the brief asks for; dusk is the mood of the game and is where most play feels like Dusk.

| Property | Day (ClockTime 13.0) | Dusk (ClockTime 18.2) | Night (ClockTime 22.0) |
|---|---|---|---|
| `Brightness` | 2.2 | 1.6 | 1.0 |
| `Ambient` | 92,94,104 | 92,70,72 | 34,38,58 |
| `OutdoorAmbient` | 150,152,160 | 170,120,105 | 72,84,128 |
| `ColorShift_Top` | 255,247,232 | 255,153,79 | 140,173,255 |
| `ColorShift_Bottom` | 0,0,0 | 0,0,0 | 0,0,0 |
| `EnvironmentDiffuseScale` | 0.4 | 0.4 | 0.3 |
| `EnvironmentSpecularScale` | 0.4 | 0.5 | 0.6 |
| `ExposureCompensation` | 0 | 0.1 | 0.35 |
| `FogColor` / `FogStart` / `FogEnd` (fallback) | 199,214,227 / 250 / 1300 | 214,163,128 / 200 / 1100 | 10,18,36 / 120 / 800 |
| `Atmosphere.Density` | 0.28 | 0.34 | 0.36 |
| `Atmosphere.Offset` | 0.12 | 0.06 | 0 |
| `Atmosphere.Color` | 199,214,227 (web day fog) | 214,163,128 (web dusk fog) | 10,18,36 (web night fog) |
| `Atmosphere.Decay` | 104,118,140 | 120,70,95 | 28,34,64 |
| `Atmosphere.Glare` | 0 | 0.6 | 0 |
| `Atmosphere.Haze` | 0.8 | 2 | 1.2 |
| `Bloom.Intensity` | 0.4 | 0.8 | 1.0 |
| `Bloom.Size` | 24 | 28 | 30 |
| `Bloom.Threshold` | 1.8 | 1.2 | 0.85 |
| `ColorCorrection.Brightness` | 0 | 0 | 0 |
| `ColorCorrection.Contrast` | 0.05 | 0.08 | 0.12 |
| `ColorCorrection.Saturation` | 0.08 | 0.12 | -0.05 |
| `ColorCorrection.TintColor` | 255,252,246 | 255,236,222 | 214,224,255 |
| Asphalt `Reflectance` | 0 | 0.03 | 0.06 |

### 4.3 Cycle

- One day = 600 s (web `DN.len`). The server owns `Lighting.ClockTime` and advances it by `dt x 24 / 600`. A new server starts at `ClockTime = 16.8`, so the first minutes show dusk.
- Weights by ClockTime: 20.0 to 5.0 pure night; 5.0 to 6.5 night to dusk; 6.5 to 8.0 dusk to day; 8.0 to 16.5 pure day; 16.5 to 18.2 day to dusk; 18.2 to 20.0 dusk to night. Use smoothstep on each ramp.
- Each client lerps the Lighting properties of 4.2 locally every 0.2 s from `ClockTime` (smooth, and no replication traffic).
- **Lights on** when `ClockTime >= 18.6` or `< 5.6`; off otherwise. The server owns only the flag: `ReplicatedStorage:SetAttribute("Night", true/false)` when it changes. The world builder tags every part that changes (lamp lenses, window bands that light, shop windows, office lobbies; section 2, 3) with the CollectionService tag `Lit` and gives it the attributes `DayColor`, `DayMaterial`, `NightColor`, `NightMaterial` (Material as its name string) and `LitAtNight` (bool, from the seeded pick of 2.1). The lamp SpotLights are tagged `LitLight`.
- Each client switches the tagged parts it has: on a change of `Night` (`GetAttributeChangedSignal`), 60 parts per frame in a seeded shuffled order, so the city lights up over about 2 s, one by one (like the web lamps). **Streaming:** the client also listens to `CollectionService:GetInstanceAddedSignal("Lit")` (and `"LitLight"`), which fires when a part streams in, and sets that part at once to the current `ReplicatedStorage:GetAttribute("Night")` state. At start it runs the same apply over `CollectionService:GetTagged(...)`. So a part that streams in late is never in the wrong state, and the server sends no per-part changes.

## 5. People

Townsfolk and cops are R15 rigs from `Players:CreateHumanoidModelFromDescription(desc, Enum.HumanoidRigType.R15)` with a `HumanoidDescription` whose asset IDs are all 0 (Roblox's default body and face, nothing uploaded). Outfits are body colours only: `Shirt`/`Pants` need images, so they are not used. In a `HumanoidDescription` set `HeadColor`, `TorsoColor`, `LeftArmColor`, `RightArmColor`, `LeftLegColor`, `RightLegColor`.

### 5.1 Townsfolk

| Slot | Value |
|---|---|
| `HeadColor` | skin, one of 241,200,160 / 224,172,128 / 198,139,94 / 154,106,68 / 107,68,41 / 250,220,188 (web `NPC_SKIN`) |
| `TorsoColor` | shirt, one of 200,74,74 / 59,111,181 / 63,154,90 / 224,176,48 / 138,90,168 / 232,232,232 / 42,42,48 / 216,120,42 / 47,163,163 / 204,106,154 / 90,122,58 (web `NPC_SHIRT`) |
| `LeftArmColor`, `RightArmColor` | the shirt colour (long sleeves) for 55%, the skin colour (short sleeves) for 45% |
| `LeftLegColor`, `RightLegColor` | trousers, one of 42,53,80 / 58,58,62 / 90,74,58 / 30,42,68 / 106,106,112 / 122,106,80 (web `NPC_PANTS`) |
| Suit (1 in 8) | torso and arms one of 35,38,46 / 44,52,70 / 58,51,48 (web `NPC_SUIT`), legs the same colour |
| Hair (80%) | one Part welded to the Head: `SmoothPlastic`, Size `Head.Size.X x 1.06, 0.4, Head.Size.Z x 1.06`, at `Head.CFrame * CFrame.new(0, Head.Size.Y x 0.5 - 0.1, 0.04)`. Colour one of 32,24,16 / 74,48,32 / 138,106,58 / 200,160,80 / 102,102,102 / 176,74,42 / 17,17,17 (web `NPC_HAIR`). Long hair (25% of those): a second Part Size `Head.Size.X x 1.0, Head.Size.Y x 0.8, 0.3` at the back of the head |
| Height | `desc.HeightScale` random 0.94 to 1.06, `desc.WidthScale` 0.92 to 1.08 (HumanoidDescription properties; `BodyHeightScale`/`BodyWidthScale` are the Humanoid's NumberValues, not these) |

### 5.2 Cop on foot

| Slot | Value |
|---|---|
| `HeadColor` | any townsfolk skin |
| `TorsoColor`, `LeftArmColor`, `RightArmColor` | 29,52,102 (web 0x1d3466) |
| `LeftLegColor`, `RightLegColor` | 11,16,32 (web 0x0b1020) |
| Cap | crown Part `SmoothPlastic` 10,15,30 (web 0x0a0f1e), Size `Head.Size.X x 1.1, 0.45, Head.Size.Z x 1.1` at `Head.CFrame * CFrame.new(0, Head.Size.Y x 0.5, 0)`; brim Part same colour, Size `Head.Size.X x 1.0, 0.1, 0.5` at the front, `CFrame.new(0, Head.Size.Y x 0.5 - 0.15, -Head.Size.Z x 0.6)`. No hair |
| Badge | Part `Metal` 242,201,76, Size `0.3, 0.35, 0.06`, welded on the left chest (`UpperTorso.CFrame * CFrame.new(-0.35, 0.3, -UpperTorso.Size.Z x 0.5 - 0.03)`) |
| Build | `desc.HeightScale` 1.0 to 1.06, `desc.WidthScale` 1.06 (a little broader than townsfolk) |
| Gun flash | tracer `Neon` 255,58,42 (web 0xff3a2a), Size `0.15, 0.15, length`, lives 0.06 s; muzzle flash `PointLight` 255,176,80 Range 8 Brightness 4 for 0.06 s (client effect) |

Player characters keep their own Roblox avatars.

### 5.3 Coin pile

Coins are flat `Cylinder` Parts, Size `0.2, 1.2, 1.2`, lying flat: `CFrame.new(pile + offset) * CFrame.Angles(0, yaw, 0) * CFrame.Angles(tilt, 0, 0) * CFrame.Angles(0, 0, math.rad(90))` (turn, then tip the disc about a horizontal axis, then stand the cylinder's X axis up so the flat face is up; a tilt after the 90 degree turn would spin the coin about its own axis and show nothing), with a random `yaw` and a random `tilt` of +-0.08 rad (plus the listed tilt). `Material = Neon`, all decoration flags of section 0 off. The pile centre is on the ground (y = slab or asphalt top); offsets are from it.

| Colour | RGB |
|---|---|
| Gold (normal) | 242,201,76 (web 0xf2c94c) |
| Bright gold (rich top coins) | 255,226,122 (web 0xffe27a) |
| Silver (cop piles) | 223,228,238 (web 0xdfe4ee) |

| Pile | Coins and offsets (x, y, z) |
|---|---|
| Normal (40 to 145) | 5: (0.75, 0.1, 0), (-0.38, 0.1, 0.65), (-0.38, 0.1, -0.65); (0, 0.3, 0); (0.25, 0.5, 0.15) tilt 0.3. All gold |
| Rich (200 to 410) | 9: ring of 6 at radius 1.3, y 0.1, every 60 degrees; (0.4, 0.3, 0), (-0.4, 0.3, 0.25); (0, 0.5, 0) tilt 0.25. The upper 3 bright gold, the rest gold |
| Cop (20 to 60) | 7: ring of 5 at radius 1.05, y 0.1, every 72 degrees; (0.15, 0.3, 0), (-0.25, 0.3, 0.25). Ring coin 2 and top coin 2 silver, the rest gold: **5 gold + 2 silver on purpose**, the same mix as the web game's cop pile (`0xdfe4ee` for 2 of the 7 coins), not an all-silver pile |

Glow: one `PointLight` in the pile centre part, Color 255,192,64, `Range = 10`, `Brightness` = `1.2 + 0.5 x sin(t x 3)` (client), `Shadows = false`; plus a column: `Cylinder` upright Size `6, 2.4, 2.4`, `Neon` 255,192,64, `Transparency = 0.8`, centre y = 3, no collide. Life 60 s; in the last 6 s every coin blinks between `Transparency` 0 and 0.6 at 4 Hz. At most 24 piles live (oldest removed first): up to 11 parts each (9 coins, light holder, column), 264 parts at worst.

## 6. Cars

Front is -Z (the `VehicleSeat`'s look direction). Heights are from the ground with the car at rest.

| Part | Size | Centre (x, y, z) | Material, colour |
|---|---|---|---|
| Chassis | `7, 2.2, 15` | 0, 2.4, 0 | `SmoothPlastic`, body colour |
| Cabin (windows) | `6.2, 2.8, 7.4` | 0, 4.9, 0.8 | `Glass` 25,32,42, `Reflectance = 0.15` |
| Roof | `6.4, 0.35, 6.6` | 0, 6.475, 1.0 | body colour |
| Bumpers (2) | `7.2, 0.9, 0.6` | 0, 1.8, -7.6 and 0, 1.8, 7.6 | `SmoothPlastic` 28,29,32 |
| Headlights (2) | `1.4, 0.7, 0.2` | +-2.3, 2.9, -7.55 | `SmoothPlastic` 138,138,128 when off; `Neon` 255,240,200 when someone drives at night |
| Tail lights (2) | `1.4, 0.6, 0.2` | +-2.3, 2.9, 7.55 | `Neon` 255,32,16 |
| Wheels (4) | `Cylinder` `1.2, 3, 3` | +-3.3, 1.5, +-4.8 | `SmoothPlastic` 20,20,20 |
| Driver seat | `VehicleSeat` `2, 1, 2`, `Transparency = 1` | -1.4, 2.2, 1.0 | |
| Passenger seat | `Seat` `2, 1, 2`, `Transparency = 1` | 1.4, 2.2, 1.0 | |
| Headlight beam | a `SpotLight` in the chassis, `Face = Front`, `Angle = 60`, `Range = 40`, `Brightness = 3`, Color 255,230,176 (web 0xffe6b0) | | on only at night while driven |

13 visible parts, 15 with seats. Overall 7.2 x 6.65 x 15.8 studs (about 2 x 1.9 x 4.5 m; sized for Roblox avatars, which are about 5 studs tall).

Head room: the cabin runs from the chassis top (y 3.5) to y 6.3, the roof from 6.3 to 6.65. Seat tops are at y 2.7 (inside the chassis; seated parts are welded to the car, so they do not collide with it). A seated R15 avatar reaches about 3 studs above its seat, so the head top is at about 5.7: **0.6 studs under the roof's underside** (at least 0.5 required). If a big avatar still pokes through on the phone, lower both seats by 0.3 rather than raising the roof again.

Colours:
- Parked townsfolk cars (web `carCols`): 122,42,34 / 42,58,90 / 138,138,128 / 58,74,58 / 42,42,44 / 176,138,48.
- Player cars, by the player's join slot 1 to 6 so friends find their own: 179,38,30 (web player car 0xb3261e) / 32,120,200 / 240,180,30 / 40,150,90 / 150,70,190 / 230,230,225.

### 6.1 Police car

Same shape, with:

| Part | Value |
|---|---|
| Chassis and roof | `SmoothPlastic` 233,236,242 (web 0xe9ecf2) |
| Door band | `SmoothPlastic` 20,23,28 (web 0x14171c), Size `7.1, 1.0, 7`, centre 0, 2.6, 0.5; a SurfaceGui on each side (`Left`, `Right`) "POLICE", text 255,255,255 on 16,22,31 |
| Cabin | `Glass` 29,42,58 (web 0x1d2a3a) |
| Light bar base | `SmoothPlastic` 20,23,28, Size `5, 0.4, 1.4`, centre 0, 6.85, 1.0 (on the roof top, 6.65) |
| Light bar red half | Size `2.3, 0.6, 1.2`, centre -1.25, 7.35, 1.0. Lit: `Neon` 255,42,42; unlit: `SmoothPlastic` 120,20,20 |
| Light bar blue half | Size `2.3, 0.6, 1.2`, centre 1.25, 7.35, 1.0. Lit: `Neon` 42,106,255; unlit: `SmoothPlastic` 20,40,110 |
| Flashing | while chasing: red lit 0.25 s, blue lit 0.25 s, repeat. A `PointLight` in the bar, `Range = 16`, `Brightness = 3`, colour follows the lit half. Client side, only for police cars within 300 studs |

16 visible parts. Overall height 7.65.

## 7. HUD and touch buttons

### 7.1 Screen setup

One `ScreenGui` "HUD": `ResetOnSpawn = false`, `IgnoreGuiInset = true`, `ScreenInsets = Enum.ScreenInsets.None`, so (0, 0) is the physical top-left and the numbers below are screen pixels. `W, H` = `HUD.AbsoluteSize`. Recompute positions when `AbsoluteSize` changes. Nothing of ours goes in the top-left 0.35W x 0.1H (Roblox menu and chat icons) or the top 64 px.

Shared style:

| Token | Value |
|---|---|
| Panel | `BackgroundColor3` 12,14,22, `BackgroundTransparency = 0.35`, `UICorner` 12 px |
| Text | 255,240,200 (cream), `Font = Enum.Font.GothamBlack`, `UIStroke` 0,0,0 thickness 2 transparency 0.3 on numbers |
| Gold | 242,201,76 |
| Round button | `UICorner` `UDim.new(0.5, 0)`, `BackgroundColor3` 15,18,28, `BackgroundTransparency = 0.35`, `UIStroke` 255,255,255 thickness 2 transparency 0.5; label text in cream, `TextScaled`, with a `UITextSizeConstraint` `MaxTextSize = 0.3 x size`. Pressed: `BackgroundTransparency = 0.05`, `UIScale = 0.92` |

### 7.2 Keep-out zones (Roblox's own controls)

| Zone | Area |
|---|---|
| Thumbstick | `x < 0.4W` and `y > 0.5H` |
| Jump button | the box `x >= W - max(0.30H, 115)`, `y >= H - max(0.32H, 115)`. It holds the jump circle, centre (W - 0.12H, H - 0.2H), radius 0.1H (from x W - 0.22H, y H - 0.3H), and Roblox's real layouts: the 70 px button on screens under 500 px tall (from about x W - 115, y H - 90; on 800 x 360, x 685-755, y 270-340) and the 120 px button on bigger screens (from about x W - 210; on 1600 x 720, x 1390) |

### 7.3 Buttons (anchor 0.5, 0.5; position = centre)

`S(k) = max(64, round(k x H))` px.

| Button | Label | Size | Centre | On 1600 x 720 (box) |
|---|---|---|---|---|
| Shoot | FIRE, ammo `12/60` small under it; fill 200,48,40 at transparency 0.25 | `S(0.17)` | (W - max(0.42H, 160), H - 0.22H) | 122 px; centre (1298, 562); x 1237-1359, y 501-623 |
| Reload | RELOAD | `S(0.11)` | (W - max(0.42H, 160), H - 0.47H) | 79 px; centre (1298, 382); x 1258-1337, y 342-421 |
| Car (enter / leave) | CAR / EXIT | `S(0.11)` | (W - 0.13H, H - 0.47H) | 79 px; centre (1506, 382); x 1467-1546, y 342-421 |
| Interact (pick up, take parcel, deliver) | TAKE / DELIVER; stroke gold; shown only when something is in reach | `S(0.13)` | (W - max(0.66H, 250), H - 0.22H) | 94 px; centre (1125, 562); x 1078-1172, y 515-609 |

Checks on 1600 x 720 (jump keep-out from x 1384, y 490; thumbstick to x 640): Shoot to keep-out 25 px; Car above keep-out 69 px; Reload to Shoot 80 px; Reload to Car 130 px; Interact to Shoot 65 px; Interact to thumbstick 438 px. On 800 x 360 (keep-out from x 685, y 245) all buttons are 64 px: Shoot at x 608-672, Reload 608-672, Car 721-785 (y 159-223, 22 px above the keep-out), Interact 518-582; smallest gap 13 px (Shoot and Reload to the keep-out), buttons 26 px apart. On 1334 x 750 the smallest gap is 26 px, on 2400 x 1080 38 px. On 4:3 (1024 x 768) Interact's left edge is at 467, right of the thumbstick (410); Shoot to keep-out 27 px. Nothing overlaps on any of these. Task 8's layout test should check these boxes for 1600x720, 800x360, 1334x750, 2400x1080 and 1024x768.

Crosshair: screen centre (0.5W, 0.5H); four `Frame`s 2 x 8 px (and 8 x 2), white at transparency 0.1, 6 px from the centre, plus a 2 x 2 centre dot. Turns 255,80,80 for 0.12 s on a hit.

### 7.4 Coins, stars, delivery arrow

| Element | Value | On 1600 x 720 |
|---|---|---|
| Coins panel | anchor (1, 0), right edge at W - 0.04W, top at max(64, 0.09H); Size 0.30H x 0.085H; gold disc `Frame` 0.055H with `UICorner` 0.5 and `UIStroke` 168,128,30 at the left; number in cream, right-aligned, thousands with commas (`12,345`) | right 1536, top 65, 216 x 61 |
| Coin change | "+145" in gold (or "-1,234" in 255,90,80) rising 0.03H and fading over 1.2 s, under the panel | |
| Loading failed | number replaced by "loading failed" in 160,160,160, gold disc greyed to 110,110,110 | |
| Wanted stars | 5 `TextLabel` "★" (U+2605), each 0.06H square, 6 px apart, right-aligned under the coins panel 8 px below it. Lit 255,214,74, unlit 255,255,255 at `TextTransparency = 0.75`. While the level is rising, lit stars blink to 255,80,80 every 0.5 s for 3 s | 43 px each, x 1297-1536, y 134-177 |
| Delivery arrow | `AnchorPoint` (0.5, 0), top centre at (0.5W, max(72, 0.11H)), so it stays below the top 64 px on small screens (on 800 x 360: top 72; on 1600 x 720: top 79); "▲" `TextLabel` 0.09H, `Rotation` = direction to the target relative to the camera; distance under it ("320 m", 0.035H). Colour 255,170,40 to the parcel, 74,240,255 to the drop point | |
| Messages | centre (0.5W, 0.24H), width 0.5W, text 0.045H, panel style, 2.5 s | |

### 7.5 WASTED and BUSTED cards

| Part | WASTED | BUSTED |
|---|---|---|
| Screen tint | full-screen `Frame` 0,0,0, transparency 1 to 0.45 | same |
| ColorCorrection while shown | `Saturation = -0.8` (local) | `Saturation = -0.4`, `TintColor` 200,215,255 |
| Title | "WASTED", 178,24,24, `UIStroke` 0,0,0 thickness 4 | "BUSTED", 70,140,255, `UIStroke` 0,0,0 thickness 4 |
| Title size, place | text height 0.16H, centre (0.5W, 0.42H), width 0.9W | same |
| Line under it | "-1,234 coins" in cream, 0.05H, centre (0.5W, 0.55H) | "Fine: 1,234 coins" |
| Timing | fade in 0.3 s, hold 2.6 s, fade out 0.6 s; all touch buttons hidden while shown | same |

## 8. Part budget

| Item | Parts |
|---|---|
| Ground, city edge | 5 |
| Block slabs | 36 |
| Lane lines, dashes, crosswalks | 168 + 144 + 416 = 728 |
| Puddles | 40 |
| Street lights | 576 |
| Buildings (about 90, average 24) | 2,160 (hard cap 2,400) |
| Parks | 120 |
| Depot, police station, markers | 80 |
| Parked cars (10) | 150 |
| **City total** | **about 3,900; must stay under 4,500** |
| Runtime: 6 player cars, 4 police cars, 24 coin piles, 24 townsfolk, 6 foot cops | 90 + 64 + 264 + 24 x 17 + 6 x 19 = about 940 |
| **Everything** | **about 4,840, under the 6,000 budget** |

The world builder prints the city part count at startup (`City parts: N`) so the player can check it in `/console`. `Workspace.StreamingEnabled = true`, `StreamingMinRadius = 128`, `StreamingTargetRadius = 512`. Each block is a `Model`; leave `ModelStreamingMode` at its default.
