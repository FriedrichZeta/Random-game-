# Dusk on Roblox: gun polish, look and sound notes

Companion to `2026-12-14-roblox-look.md`. This replaces that file's gun rows: section 5.2 "Gun flash", the red tracer and the plain block guns built in `GunService.server.luau`.

What the player said: "The gun ugly, there no sound, the gun just shoot red, not realistic." The fixes:

1. Guns that look like a real handgun and a real assault rifle (section 1).
2. A short yellow-white streak that flies, a star-shaped muzzle flash, sparks and dust where the bullet lands, bullet holes, a camera kick and a hand kick (section 2).
3. Sounds rendered offline from the web game's own recipes (section 3).
4. Limits so that six players firing at once still runs on a cheap Android phone (section 4).

Units are studs. Colours are `Color3.fromRGB(r, g, b)`, written `r,g,b`. Materials are `Enum.Material.<Name>`. Angles are written `rad(x)`, meaning `math.rad(x)`. No meshes, no SpecialMesh, no uploaded images or decals. Sounds are the only uploads.

---

## 1. Gun models

### 1.0 Rules for both guns

- **Axes.** The Handle's `-Z` points out of the muzzle, `+Y` is up and `+X` is the gun's right side, the side the ejection port is on. Every CFrame below is an offset from the Handle: `part.CFrame = handle.CFrame * offset`. This is the same as the current `attach()`.
- **Flags.** Keep `gunPart()` as it is: `Anchored = false`, `CanCollide = false`, `CanTouch = false`, `CanQuery = false`, `CastShadow = false`, `Massless = true` and smooth surfaces. Each part gets one `WeldConstraint` to the Handle, as `attach()` does now.
- **Classes.** "Part" means `Instance.new("Part")`. "Cyl" means a Part with `Shape = Enum.PartType.Cylinder`. A cylinder's axis is its local X, so `Size.X` is its length. Every barrel-type cylinder is turned with `* CFrame.Angles(0, rad(90), 0)`, which points its local `+X` along the Handle's `-Z` (out of the muzzle). "Wedge" means `Instance.new("WedgePart")`. Extend `gunPart()` with an optional class argument for these.
- **The Handle is the frame or receiver block, not the grip.** It stays square to the barrel. The grip is its own part, raked back like a real one. The hand holds the grip through `Tool.Grip`, given for each gun below.
- **Why the grip CFrame works.** The R15 `RightGrip` weld is `C0 = RightGripAttachment.CFrame` and `C1 = Tool.Grip`, so `Tool.Grip = CFrame.new(p)` puts Handle-space point `p` in the palm. In the tool-hold pose the attachment's `-Z` points forward and its `+Y` points up, which is why the current `CFrame.new(0, -0.1, 0)` already points the barrel forward. Keep the rotation as identity. If a playtest shows the gun tipped, add only `* CFrame.Angles(rad(a), 0, 0)` with `a` between -10 and 10.
- **Muzzle.** The part named `Barrel` keeps an Attachment named `Muzzle` (the client already looks for `Barrel.Muzzle`). Because the barrel is a turned cylinder, the Muzzle's `Position` is along the barrel's local `+X`. Each gun's value is in its table.
- **Ejection port.** Add an Attachment `Eject` to the part named `EjectionPort` at `Position = Vector3.new(0.02, 0, 0)`. It is used for shell casings.
- **Muzzle distance.** The client falls back to the head when the muzzle is more than 5.5 studs from it. The server (`Combat.shotOrigin`) accepts a muzzle within 6 studs of its view of the head, plus `speed * 0.3 s` (at most 8 more) because that view lags behind a moving shooter; past that it draws the tracer from the head instead of dropping the shot. Both guns are sized so the muzzle stays about 3 studs in front of the palm. After building, check it once: print `(muzzle.WorldPosition - head.Position).Magnitude` with the gun held. It must be under 5.5.

Palette, shared by both guns:

| Key | RGB | Material | Use |
|---|---|---|---|
| GUNMETAL | 43,46,52 (web 0x2b2e34) | `Metal` | slide, lower receiver |
| UPPER | 34,36,41 | `Metal` | rifle upper receiver |
| POLY | 37,39,44 (web 0x25272c) | `SmoothPlastic` | pistol frame, trigger guard |
| BLACK | 20,21,24 (web 0x141518) | `Metal` | barrel, sights, rail, small parts |
| STEEL | 150,156,164 (web 0xa4aab2, a little darker) | `Metal` | barrel hood in the ejection port, trigger |
| KNURL | 26,28,32 | `DiamondPlate` | slide serrations, top rail (the plate pattern reads as ridges) |
| GRIPTEX | 34,35,38 | `Concrete` | pistol grip (the Concrete grain reads as stippling; use `Fabric` if Concrete looks too light) |
| FDE | 118,100,76 | `SmoothPlastic` | rifle furniture: handguard, stock |
| FDE_TEX | 110,93,70 | `Concrete` | rifle pistol grip |
| MAG | 28,29,33 | `Metal` | rifle magazine |
| PAD | 18,18,20 | `Fabric` | rifle butt pad |
| LENS | 26,58,96 (web 0x1a3a60) | `SmoothPlastic`, `Reflectance = 0.25` | optic lens |
| DOT | 255,42,42 (web 0xff2a2a) | `Neon` | pistol front-sight dot |

The rifle's tan furniture is deliberate. On a small phone screen it tells the rifle apart from the all-black pistol at a glance.

### 1.1 Pistol (15 parts, about 1.07 studs long)

`Tool.Grip = CFrame.new(0, -0.22, 0.25)`

| # | Name | Class | Size (X, Y, Z) | Offset from Handle | Colour |
|---|---|---|---|---|---|
| 1 | `Handle` (frame) | Part | 0.20, 0.13, 0.84 | `CFrame.new(0, 0, 0)` | POLY |
| 2 | `Slide` | Part | 0.22, 0.18, 0.98 | `CFrame.new(0, 0.155, -0.02)` | GUNMETAL |
| 3 | `Serrations` | Part | 0.226, 0.12, 0.16 | `CFrame.new(0, 0.15, 0.36)` | KNURL |
| 4 | `EjectionPort` | Part | 0.012, 0.07, 0.20 | `CFrame.new(0.108, 0.19, -0.04)` | STEEL |
| 5 | `Barrel` | Cyl | 0.10, 0.10, 0.10 | `CFrame.new(0, 0.17, -0.53) * CFrame.Angles(0, rad(90), 0)` | BLACK |
| 6 | `Rail` | Part | 0.16, 0.04, 0.22 | `CFrame.new(0, -0.085, -0.28)` | BLACK |
| 7 | `Grip` | Part | 0.19, 0.44, 0.26 | `CFrame.new(0, -0.26, 0.26) * CFrame.Angles(rad(-15), 0, 0)` | GRIPTEX |
| 8 | `MagBase` | Part | 0.21, 0.05, 0.29 | `CFrame.new(0, -0.495, 0.32) * CFrame.Angles(rad(-15), 0, 0)` | BLACK |
| 9 | `GuardBottom` | Part | 0.06, 0.035, 0.32 | `CFrame.new(0, -0.215, -0.04)` | POLY |
| 10 | `GuardFront` | Part | 0.06, 0.17, 0.035 | `CFrame.new(0, -0.14, -0.20)` | POLY |
| 11 | `Trigger` | Part | 0.04, 0.11, 0.035 | `CFrame.new(0, -0.12, -0.02) * CFrame.Angles(rad(15), 0, 0)` | STEEL |
| 12 | `FrontSight` | Part | 0.04, 0.05, 0.05 | `CFrame.new(0, 0.27, -0.46)` | BLACK |
| 13 | `FrontDot` | Part | 0.022, 0.022, 0.01 | `CFrame.new(0, 0.275, -0.432)` | DOT |
| 14 | `RearSight` | Part | 0.18, 0.05, 0.05 | `CFrame.new(0, 0.27, 0.42)` | BLACK |
| 15 | `SlideStop` | Part | 0.02, 0.03, 0.14 | `CFrame.new(-0.112, 0.05, -0.08)` | BLACK |

- `Barrel.Muzzle.Position = Vector3.new(0.07, 0, 0)`, which puts the muzzle at Handle z = -0.60.
- What the parts do:
  - The serrations are slightly wider than the slide, so the DiamondPlate ridges show on both sides, at the back where real cocking serrations are. Their top is below the slide top, so it stays hidden.
  - The steel ejection-port strip shows the barrel hood on the right side.
  - The barrel pokes 0.07 out of the slide's front face as a dark ring.
  - The grip is raked 15 degrees, with its bottom further back. It overlaps the frame by 0.015 at the top, so no gap shows.
  - The magazine base plate follows the grip's angle.
  - The trigger leans 15 degrees, with its tip forward.
  - The red front-sight dot sits on the back face of the front sight, so the player sees it from behind the character.

### 1.2 Assault rifle (24 parts, about 4.0 studs long)

`Tool.Grip = CFrame.new(0, -0.27, 0.35)`

| # | Name | Class | Size (X, Y, Z) | Offset from Handle | Colour |
|---|---|---|---|---|---|
| 1 | `Handle` (lower receiver) | Part | 0.22, 0.20, 0.90 | `CFrame.new(0, 0, 0)` | GUNMETAL |
| 2 | `UpperReceiver` | Part | 0.24, 0.22, 1.20 | `CFrame.new(0, 0.21, -0.05)` | UPPER |
| 3 | `TopRail` | Part | 0.14, 0.05, 1.00 | `CFrame.new(0, 0.345, -0.05)` | KNURL |
| 4 | `Handguard` | Part | 0.26, 0.26, 0.95 | `CFrame.new(0, 0.21, -1.12)` | FDE |
| 5 | `HandguardSlots` | Part | 0.27, 0.06, 0.70 | `CFrame.new(0, 0.21, -1.12)` | BLACK |
| 6 | `Barrel` | Cyl | 0.62, 0.09, 0.09 | `CFrame.new(0, 0.21, -1.90) * CFrame.Angles(0, rad(90), 0)` | BLACK |
| 7 | `FrontSight` | Part | 0.05, 0.16, 0.05 | `CFrame.new(0, 0.42, -1.55)` | BLACK |
| 8 | `FlashHider` | Cyl | 0.20, 0.13, 0.13 | `CFrame.new(0, 0.21, -2.30) * CFrame.Angles(0, rad(90), 0)` | 30,31,35 `Metal` |
| 9 | `Mag1` | Part | 0.17, 0.32, 0.30 | `CFrame.new(0, -0.239, -0.274) * CFrame.Angles(rad(5), 0, 0)` | MAG |
| 10 | `Mag2` | Part | 0.17, 0.30, 0.30 | `CFrame.new(0, -0.525, -0.322) * CFrame.Angles(rad(15), 0, 0)` | MAG |
| 11 | `Mag3` | Part | 0.17, 0.26, 0.30 | `CFrame.new(0, -0.770, -0.408) * CFrame.Angles(rad(25), 0, 0)` | MAG |
| 12 | `MagBase` | Part | 0.20, 0.05, 0.32 | `CFrame.new(0, -0.906, -0.471) * CFrame.Angles(rad(25), 0, 0)` | BLACK |
| 13 | `Grip` | Part | 0.18, 0.46, 0.24 | `CFrame.new(0, -0.296, 0.359) * CFrame.Angles(rad(-20), 0, 0)` | FDE_TEX |
| 14 | `GuardBottom` | Part | 0.05, 0.035, 0.43 | `CFrame.new(0, -0.235, 0.015)` | BLACK |
| 15 | `Trigger` | Part | 0.035, 0.10, 0.03 | `CFrame.new(0, -0.15, 0.10) * CFrame.Angles(rad(15), 0, 0)` | STEEL |
| 16 | `BufferTube` | Cyl | 0.50, 0.12, 0.12 | `CFrame.new(0, 0.21, 0.75) * CFrame.Angles(0, rad(90), 0)` | 30,31,35 `Metal` |
| 17 | `Stock` | Part | 0.20, 0.30, 0.60 | `CFrame.new(0, 0.17, 1.20)` | FDE |
| 18 | `StockSlope` | Wedge | 0.20, 0.16, 0.60 | `CFrame.new(0, -0.06, 1.20) * CFrame.Angles(0, 0, rad(180))` | FDE |
| 19 | `ButtPad` | Part | 0.22, 0.48, 0.06 | `CFrame.new(0, 0.09, 1.53)` | PAD |
| 20 | `OpticMount` | Part | 0.12, 0.06, 0.20 | `CFrame.new(0, 0.40, -0.10)` | BLACK |
| 21 | `OpticBody` | Cyl | 0.34, 0.18, 0.18 | `CFrame.new(0, 0.52, -0.10) * CFrame.Angles(0, rad(90), 0)` | BLACK |
| 22 | `OpticLens` | Cyl | 0.01, 0.14, 0.14 | `CFrame.new(0, 0.52, -0.275) * CFrame.Angles(0, rad(90), 0)` | LENS |
| 23 | `ChargingHandle` | Part | 0.18, 0.035, 0.08 | `CFrame.new(0, 0.335, 0.60)` | BLACK |
| 24 | `EjectionPort` | Part | 0.015, 0.09, 0.26 | `CFrame.new(0.122, 0.21, 0.08)` | STEEL |

- `Barrel.Muzzle.Position = Vector3.new(0.54, 0, 0)`, which puts the muzzle at Handle z = -2.44, just past the flash hider.
- **The curved magazine** is three blocks chained along an arc, tipped 5, 15 and 25 degrees with their bottoms forward, like a STANAG mag. Each block overlaps the one above it by 0.02 along its own axis, which closes the seams. The centres in the table are already worked out along that chain. Do not round them.
- **The stock** is a block with a wedge under it. The wedge is turned upside down, so the stock's underside slopes up toward the buffer tube and the butt end is the deep part. A `WedgePart`'s full-height face is at its `+Z`. If the deep end comes out at the front in the playtest, use `CFrame.Angles(rad(180), 0, 0)` instead.
- The handguard slots are a black band 0.005 wider than the handguard on each side, so they read as M-LOK slots on both sides. The DiamondPlate top rail reads as Picatinny ridges. The red-dot optic is a cylinder on a mount, with a blue lens on its front face.
- The trigger guard's bottom bar runs into the back of the magazine. On a real AR the guard hangs off the magwell, so there is no separate front post.

### 1.3 Remove

- The `WOOD` colour and the old `Body`, `Stock`, `Mag`, `Sight` and `Slide` blocks.
- The old `barrelLen` maths. The Muzzle positions are fixed numbers now.

Six held guns at the worst case is 6 x 24 = 144 parts. Guns in a Backpack are not in Workspace and cost nothing. Add 150 to the runtime line of the part budget in look notes section 8.

---

## 2. Shot effects (all on the client)

Everything here is drawn by each client in a local folder, `workspace.GunFx`. The server sends no effect parts.

### 2.0 Remote change, needed for the effects and sounds of other players' shots

`Remotes.Tracer` currently carries `(from, to)`. Change it to `(gunId: string, from: Vector3, to: Vector3, normal: Vector3?, hit: Instance?)`. On the server, fill `normal = result and result.Normal` and `hit = result and result.Instance`.

The receiving client uses:

- `gunId` to pick the flash size and the sound,
- `normal` to orient sparks and the bullet hole,
- `hit` to decide between sparks, dust, a body puff or metal.

The shooter's own client works out the same values from its own raycast. Police NPC shots should go through the same remote, with `gunId = "pistol"`, so cops get the same tracer, flash and sound. That retires the red tracer in look notes section 5.2.

### 2.1 Muzzle flash

The flash is a pooled rig of three Anchored Neon parts and a PointLight. Each part has all the decoration flags off (`CanCollide`, `CanTouch`, `CanQuery`, `CastShadow` = false). There is one rig for the local player and 4 rigs for other players, used in turn. Hide a rig with `Transparency = 1` and `light.Enabled = false`. Never destroy rigs.

| Part | Pistol | Rifle | Colour, Material, Transparency |
|---|---|---|---|
| `Core` (Part, `Shape = Ball`) | 0.30, 0.30, 0.30 | 0.38, 0.38, 0.38 | 255,240,200, `Neon`, 0 |
| `PlateA` | 0.04, 0.32, 0.55 | 0.04, 0.42, 0.80 | 255,180,80, `Neon`, 0.15 |
| `PlateB` | the same as PlateA, rolled 90 degrees | the same | the same |
| `PointLight` (in Core) | `Range = 9`, `Brightness = 3` | `Range = 12`, `Brightness = 4` | 255,190,110, `Shadows = false` |

On each shot:

```lua
local s = 0.8 + math.random() * 0.35           -- size jitter, 0.8 to 1.15
local roll = math.random() * math.pi / 2        -- random roll, 0 to 90 degrees
local base = CFrame.lookAt(muzzlePos, endPos) * CFrame.Angles(0, 0, roll)
core.CFrame = base
plateA.Size = Vector3.new(0.04, h * s, len * s)
plateA.CFrame = base * CFrame.new(0, 0, -len * s / 2)
plateB.Size = plateA.Size
plateB.CFrame = base * CFrame.Angles(0, 0, math.pi / 2) * CFrame.new(0, 0, -len * s / 2)
```

- The two crossed plates read as a four-point star from the side and as a cross from behind. The random roll keeps every shot different.
- The flash is visible for **0.05 s (pistol)** or **0.035 s (rifle)**. At 9 shots a second the rifle flickers instead of glowing steadily.
- For other players' shots, show the flash only within 250 studs of the camera. Their PointLight is on only within 60 studs, and at most 2 of their lights are on at once.

### 2.2 Tracer: a short streak that flies

This is a pooled `Beam` between two Attachments parented to `workspace.Terrain`. It needs no part and no texture, it always faces the camera, and it tapers.

| Property | Value |
|---|---|
| `Attachment0` / `Attachment1` | tail / head (both in `workspace.Terrain`) |
| `Texture` | `""` (a solid ribbon) |
| `Color` | `ColorSequence.new(Color3.fromRGB(255, 200, 120), Color3.fromRGB(255, 246, 220))`: warm at the tail, white-hot at the head (web 0xffe0a0) |
| `Transparency` | `NumberSequence.new({NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(0.35, 0.55), NumberSequenceKeypoint.new(1, 0.05)})` |
| `Width0` / `Width1` | 0.02 / 0.08 (pistol), 0.02 / 0.09 (rifle) |
| `FaceCamera` | true |
| `LightEmission` / `LightInfluence` | 1 / 0 |
| `Segments` | 4 (so the 0.35 transparency keypoint shows; 1 may sample only the ends) |
| `CurveSize0`, `CurveSize1` | 0 |

| | Pistol | Rifle |
|---|---|---|
| Streak length `L` | 4 studs | 6 studs |
| Speed | 450 studs/s | 600 studs/s |

Every `RenderStepped`, with `d = (to - from).Magnitude`, `dir = (to - from).Unit` and `t` = time since the shot:

```lua
local front = L + t * speed                     -- the head starts L in front of the muzzle, so a full streak shows on frame 1
local headDist = math.min(d, front)
local tailDist = math.min(d, math.max(0, front - L)) -- from the unclamped front, or the tail parks at d - L and never ends
head.WorldPosition = from + dir * headDist
tail.WorldPosition = from + dir * tailDist
-- when tailDist >= d: disable the beam and return it to the pool
```

- The pool holds **24 tracers**. When it is empty, reuse the oldest.
- Draw other players' tracers only when `from` or `to` is within 400 studs of the camera.
- **Fallback**, only if an untextured Beam does not render on a test phone: an Anchored `Neon` Part with Size `0.07, 0.07, L`, Colour 255,236,180, `Transparency = 0.2`, moved the same way. Do not go back to the 0.15-thick full-length red beam.

### 2.3 Impact (where the ray ends on something)

Use **one** Attachment, `ImpactFx`, in `workspace.Terrain`, holding three ParticleEmitters, all with `Enabled = false`, `Rate = 0` and `LockedToPart = false`. For each impact:

1. Set `ImpactFx.WorldCFrame = CFrame.lookAt(pos, pos + normal) * CFrame.Angles(-math.pi / 2, 0, 0)`. This makes the attachment's `+Y` point along the surface normal.
2. Call `:Emit(n)`.

Particles that were already emitted stay where they are, so one attachment serves every impact.

Both textures are built into the client: they are local content, not uploads.

| Property | `Sparks` | `Dust` | `Puff` (body hit) |
|---|---|---|---|
| `Texture` | `rbxasset://textures/particles/sparkles_main.dds` | `rbxasset://textures/particles/smoke_main.dds` | `rbxasset://textures/particles/smoke_main.dds` |
| `Color` | 255,236,180 to 255,150,60 | see below | 110,18,18 |
| `LightEmission` / `LightInfluence` | 1 / 0 | 0 / 1 | 0 / 1 |
| `Size` (NumberSequence, 0 to 1) | 0.14 to 0 | 0.3 to 1.1 | 0.25 to 0.6 |
| `Transparency` | 0 to 0.3 | 0.55 to 1 | 0.3 to 1 |
| `Lifetime` | 0.12 to 0.28 | 0.35 to 0.6 | 0.18 to 0.3 |
| `Speed` | 14 to 28 | 2 to 5 | 3 to 6 |
| `SpreadAngle` | 40, 40 | 25, 25 | 30, 30 |
| `Acceleration` | 0, -50, 0 | 0, 1.5, 0 | 0, -4, 0 |
| `Drag` | 5 | 3 | 4 |
| `EmissionDirection` | `Top` | `Top` | `Top` |
| `Orientation` | `VelocityParallel` | `FacingCamera` | `FacingCamera` |
| `Rotation` / `RotSpeed` | 0 / 0 | 0 to 360 / -60 to 60 | 0 to 360 / 0 |

The Dust colour is the hit part's `Color:Lerp(Color3.fromRGB(150, 140, 125), 0.6)`: grey with a little of the surface in it.

What to emit, by what was hit:

| Hit | Emit | Bullet hole |
|---|---|---|
| A part inside a Model with a Humanoid | `Puff:Emit(3)` | no |
| `Material` is `Metal`, `DiamondPlate`, `CorrodedMetal` or `Foil` (cars, poles) | `Sparks:Emit(12)` | yes |
| `Grass`, `Wood`, `WoodPlanks`, `Fabric`, `Sand` | `Dust:Emit(3)` | yes |
| Anything else (asphalt, concrete, brick, plaster) | `Sparks:Emit(5)`, `Dust:Emit(2)` | yes |
| Nothing (the ray ran out of range) | nothing | no |

### 2.4 Bullet hole

| Property | Value |
|---|---|
| Class | Part, `Shape = Cylinder`, Anchored, all decoration flags off |
| Size | `0.02, s, s` with `s` random 0.13 to 0.17 |
| Colour, Material | 22,20,18, `SmoothPlastic` |
| CFrame | `CFrame.lookAt(pos + normal * 0.012, pos + normal * 2) * CFrame.Angles(0, rad(90), 0)` (the cylinder's axis lies along the normal: a flat disc on the surface) |
| Life | 8 s. For the last 1.5 s, one `TweenService` tween takes `Transparency` from 0 to 1. Then `Destroy` |
| Cap | at most **30** alive, first in, first out (destroy the oldest). At most 10 new ones a second |
| Only on | hit parts that are `Anchored` and not inside a Humanoid model, or Terrain. Never on moving cars (an unanchored hit makes no hole) |

### 2.5 Shell casing (optional, the local player only)

| Property | Value |
|---|---|
| Part | Size `0.05, 0.05, 0.12` (pistol) or `0.05, 0.05, 0.18` (rifle). 208,160,64 (web brass 0xd0a040), `Metal` |
| Flags | `CanCollide = true`, `CanQuery = false`, `CanTouch = false`, `CastShadow = false`, not Anchored |
| Start | at `EjectionPort.Eject.WorldCFrame` |
| Velocity | `AssemblyLinearVelocity = R * U(6, 9) + Up * U(6, 9) + B * U(0, 2) + rootPart.AssemblyLinearVelocity`, where R, Up and B are the gun's right, up and back vectors |
| Spin | `AssemblyAngularVelocity`: each axis random from -25 to 25 |
| Life | 1.5 s (`Debris:AddItem`). At most 8 alive |

### 2.6 Camera recoil

Run this at `RenderStepped` priority `Enum.RenderPriority.Camera.Value + 1`.

The default camera (PlayerModule ClassicCamera) reads its look direction back from `workspace.CurrentCamera.CFrame` every frame, so anything written to the CFrame stays. Apply only the change since the last frame:

```lua
camera.CFrame = camera.CFrame * CFrame.Angles(rad(pitch - lastPitch), rad(yaw - lastYaw), 0)
lastPitch, lastYaw = pitch, yaw
```

Never apply the whole offset every frame: that adds it again each frame, and the view climbs for good (about 60 degrees a second with the rifle held). The deltas add up to the current offset, so as `pitch` and `yaw` decay to 0 the aim comes back to where the player pointed it. (Corrected in fix round 1; `Logic/FxMath.takeRecoilDelta`.)

On each shot:

- `targetPitch = math.min(cap, targetPitch + kick)`
- `targetYaw += U(-yawJ, yawJ)`

Every frame:

```lua
pitch += (targetPitch - pitch) * math.min(1, dt / rise)
yaw += (targetYaw - yaw) * math.min(1, dt / rise)
targetPitch *= math.exp(-dt / tau)
targetYaw *= math.exp(-dt / tau)
```

| | kick (degrees up) | yawJ (degrees) | rise (s) | tau (s), recovery | cap (degrees) |
|---|---|---|---|---|---|
| Pistol | 1.6 | 0.4 | 0.035 | 0.09 (back by about 0.3 s) | 3 |
| Rifle | 0.75 | 0.3 | 0.03 | 0.10 (holding fire settles near 1.1 degrees) | 3 |

Firing reads the camera after this kick, so a held rifle climbs a little. That is intended, and the cap keeps it accurate.

### 2.7 Hand and tool kick (the local player only)

Change the `RightGrip` Weld in `RightHand` on the client. When the tool is equipped, save `baseC0 = RightGrip.C0`. On each shot set `k = 1`. Every frame:

```lua
k = math.max(0, k - dt / T)
local e = k * k
RightGrip.C0 = baseC0 * CFrame.new(0, 0, back * e) * CFrame.Angles(rad(up * e), 0, 0)
```

The kick is in the grip attachment's space, where `+Z` is back toward the shoulder and a positive X angle lifts the muzzle. When `k` reaches 0, set `C0 = baseC0` once and stop writing it. When the tool is unequipped, restore `baseC0`.

| | back (studs) | up (degrees) | T, return time (s) |
|---|---|---|---|
| Pistol | 0.12 | 7 | 0.12 |
| Rifle | 0.08 | 2.5 | 0.07 |

If the muzzle dips instead of lifting in the playtest, flip the sign of `up`. Other players' guns get no hand kick, to save cost.

---

## 3. Sounds

### 3.0 Files and upload

Render 8 files offline with Python (numpy, plus `soundfile` for the `.ogg`). Each file is **44100 Hz, mono, peak normalised to -1 dBFS (0.891)**, written with:

```python
sf.write(path, x, 44100, format="OGG", subtype="VORBIS")
```

Upload them with the account (or group) that owns the place: Creator Dashboard, then Audio. Uploads count against a monthly audio limit, and 8 files stays well under it. Put the IDs in a new `roblox/src/shared/SoundIds.luau` table (written by `roblox/tools/sounds/upload_sounds.py`), for example `pistolShot = "rbxassetid://123"`. Leave an ID as `""` until it is uploaded. The code must skip a sound with an empty ID, so the game works before the upload.

| File | Length (s) | Recipe |
|---|---|---|
| `pistol_shot.ogg` | 0.80 | 3.2, web voice `p`, plus 3.4 slapback |
| `rifle_shot.ogg` | 0.90 | 3.2, web voice `a`, plus 3.4 slapback |
| `reload_pistol.ogg` | 1.40 | 3.3 timeline P |
| `reload_rifle.ogg` | 2.00 | 3.3 timeline R |
| `empty_click.ogg` | 0.09 | 3.3 `dry` |
| `hit_tick.ogg` | 0.06 | 3.3 `hit` |
| `hit_head.ogg` | 0.22 | 3.3 `hitH` (optional: without it, play `hit_tick` at `PlaybackSpeed = 1.3`) |
| `impact_concrete.ogg` | 0.37 | 3.5 |

Notation for the recipes:

- `U(a, b)` is `rng.uniform(a, b)`. Use one fixed seed per file, so a re-render gives the same file.
- `ft(x)` is a soft clip: `x * (27 + x²) / (27 + 9x²)` for `|x| < 3`, otherwise `sign(x)`.
- `t0` and every time below are in seconds. Layers are added into one float buffer.
- Per-sample Python loops are fine: these files are under 2 s of audio.

### 3.1 Primitives for the gunshots (from `src/game/audio/gun-voice.js`)

**N(t0, amp, att, dec, f0, f1, fT, Q, type)** is filtered white noise (uniform in -1 to 1):

- The filter is a TPT state-variable filter. Its cutoff glides as `f(t) = min(0.45·sr, f1 + (f0 - f1)·exp(-t/fT))`. Recompute the coefficients every 32 samples:
  - `g = tan(π f/sr)`, `k = 1/Q`
  - `a1 = 1/(1 + g(g + k))`, `a2 = g·a1`, `a3 = g·a2`
- For each sample:
  - `v3 = x - ic2`
  - `v1 = a1·ic1 + a2·v3`
  - `v2 = ic2 + a2·ic1 + a3·v3`
  - `ic1 = 2v1 - ic1`
  - `ic2 = 2v2 - ic2`
- The output is LP `v2`, BP `k·v1` or HP `x - k·v1 - v2`.
- The envelope rises linearly over `att`, then is multiplied each sample by `exp(-1/(dec·sr))`. The layer lasts `att + 6·dec`.
- Output is `amp · env · filtered`.

**T(t0, amp, att, dec, f0, f1, fT, drive, wave = sine)** is a pitch-dropping thump:

- The phase advances by `(f1 + df)/sr` each sample. `df` starts at `f0 - f1` and is multiplied each sample by `exp(-1/(fT·sr))`.
- The wave is a sine, or a triangle where marked `tri`.
- The envelope is the same as N's.
- Output is `amp / ft(drive) · ft(drive · wave · env)`.

**M(t0, amp, freqs, tau)** is metal action clicks, a damped resonator for each frequency:

- For entry `i`:
  - `w = 2π·f·U(0.92, 1.08)/sr`
  - `r = exp(-1/(tau·U(0.7, 1.3)·sr))`
  - `a = amp` for `i = 0`, otherwise `amp·0.7/i`
- `y[n] = 2r·cos(w)·y[n-1] - r²·y[n-2]`, with `y[0] = a·sin(w)`. It runs for `9·tau`.

**C(t0, amp, w)** is the supersonic crack, an N-wave. For `j < W = max(2, w·sr)` samples, add `amp·(1 - 2j/W)`.

**Finish a gunshot:**

1. A DC block: `y = x - x1 + R·y1`, with `R = 1 - 2π·25/sr`.
2. Glue: `z = ft(y·gl)`.
3. Normalise to a peak of 1.
4. A 4 ms linear fade-out.
5. The 3.4 slapback.
6. Normalise again to -1 dBFS.

### 3.2 Gunshot recipes (copied from web `GVR.p` and `GVR.a`, at the desktop tail length, T = 1)

**Pistol** (glue `gl = 1.6`):

```
C(0, .9, U(.0004,.0006))
N(0, .8,  .0003, U(.004,.007), 7000, 3500, .01, .7, HP)      # snap
N(0, .95, .0008, U(.024,.034), U(1600,2000), 500, .03, 1, BP) # blast body
T(0, .95, .001,  U(.03,.04), U(180,205), 60, .025, 2.6)      # thump
M(U(.012,.02), .13, [2300, 3700, 5900], .006)                # slide cycling
N(.005, .22, .004, .09, 2500, 300, .12, .6, LP)              # tail
T(.004, .16, .01, .12, 75, 45, .1, 1)                        # low tail
```

**Rifle** (glue `gl = 1.8`):

```
C(0, .95, U(.0005,.0007))
N(0, .8, .0003, U(.005,.007), 7000, 3000, .01, .7, HP)
N(0, 1,  .0008, U(.035,.045), U(1300,1600), 400, .035, .9, BP)
T(0, 1,  .001,  U(.045,.055), U(140,160), 50, .03, 3)
T(0, .3, .001,  .03, 220, 80, .03, 2, tri)
M(U(.013,.018), .12, [1900, 3100, 4600], .006)               # bolt carrier
N(.006, .3, .005, .16, 2000, 250, .2, .6, LP)
T(.006, .2, .015, .2, 62, 40, .15, 1)
```

### 3.3 Foley primitives and recipes (from `src/game/audio/gun-foley.js`)

**B(t, tau, amp, hp = 0, lp = 0)** is a noise burst:

- Noise times `amp·exp(-t'/tau)`, lasting `7·tau`.
- With `hp`, apply a one-pole high-pass: `y = a(y + x - x1)`, with `a = exp(-2π·hp/sr)`.
- With `lp`, apply a one-pole low-pass: `yl += (1 - exp(-2π·lp/sr))·(x - yl)`.

**Mo(t, ex, [[f, tau, a], ...], amp = 1)** is a struck bank of modes:

- The excitation `E` lasts `m = max(1, ex·sr)` samples: `E[0] = 1` and `E[i] = noise·0.6/sqrt(m)`, all times `exp(-3i/m)`.
- Each mode is a 2-pole resonator:
  - `r = exp(-1/(tau·sr))`
  - `y = 2r·cos(w)·y1 - r²·y2 + E[i]·a·amp·sin(w)`, with `w = 2πf/sr`
- Each mode rings for `5·tau`. Skip modes with `f ≥ 0.45·sr`.

**K(t, amp, freqs, dec)** is a click:

```
B(t, .0005, amp·.5, hp=2500) + Mo(t, .0004, [[f·U(.96,1.04), dec·U(.75,1.25), amp·U(.45,1)] for f in freqs])
```

**Th(t, f0, f1, d, amp)** is a body thump:

- A sine at `f = f1 + (f0 - f1)·exp(-t'/(0.3d))`.
- Amplitude `amp·exp(-5t'/d)`, with a 0.5 ms linear attack. It lasts `d`.

**S(t, d, f0, f1, Q, amp, grit)** is friction (a mag or slide scraping):

- **Filter.** Noise through an RBJ band-pass (constant 0 dB peak) at `f = f0·(f1/f0)^(t'/d)` with that Q. Update it every 16 samples.
- **Input.** `x = z·(1 - grit)`, plus `noise2·grit·5` whenever `z > 0.96` (sparse grit grains).
- **Roughness.** Every 16 samples, `rg += (0.4 + rand·1.2 - rg)·0.5`.
- **Envelope.**
  - `u = t'/(0.2d)` while `t' < 0.2d`; that rising part's envelope is `u`.
  - After that, `u = 1 - (t' - 0.2d)/(0.8d)` and the envelope is `u·sqrt(u)`.
- **Output.** `envelope · rg · amp · 1.6·sqrt(Q)`.

**Finish a foley piece:**

1. A 30 Hz one-pole DC block.
2. A 3 ms fade-out.
3. Normalise to a peak of 1.

Pieces (each is rendered into its own buffer of the listed length, then finished):

```
rus      .30  S(0,.25,U(700,900),U(1500,1900),.7,.6,.15); S(.03,.18,U(2500,3000),U(3500,4200),.9,.25,.3)
magRel   .09  K(.002,1,[2900,4300,6100,8200],.012); Mo(.002,.0003,[[U(5000,5400),.05,.06]]); Th(.002,420,300,.02,.2)
magOut   .26  S(0,.15,U(1500,1900),U(1100,1300),2,.6,.5); K(.15,.7,[1500,2600,3900],.02); Th(.15,260,190,.05,.45)
              Mo(.15,.002,[[U(380,450),.035,.35],[U(900,1000),.025,.25]])
magDrop  .25  b=U(.06,.09); Th(0,150,95,.12,.8); Mo(0,.003,[[U(480,560),.04,.4],[U(1200,1400),.025,.25]])
              B(0,.008,.4,lp=1200); Th(b,140,95,.08,.35); Mo(b,.003,[[U(480,560),.03,.15]])
magIn    .30  c=.055; s=c+U(.028,.045); S(0,c,U(1300,1500),U(2000,2400),2,.45,.6); Th(c,200,140,.07,.85)
              Mo(c,.0015,[[U(400,450),.035,.5],[U(950,1050),.028,.45],[U(1700,1800),.02,.35]])
              K(c,.75,[2600,4100,5900],.02); B(c,.004,.35,lp=3000); K(s,.55,[3300,5200,7400],.012); Th(s,320,240,.03,.25)
slideBack .20 e=.07; K(.002,.4,[3500,5600],.008); S(.004,.065,U(2300,2700),U(3500,4000),3,.5,.6)
              Mo(e,.0008,[[U(1200,1300),.05,.6],[U(2300,2400),.04,.7],[U(3600,3700),.03,.5],[U(5000,5200),.02,.4]])
              Th(e,300,220,.04,.3); B(e,.0015,.4,hp=2000)
slideFwd .24  e=.026; S(0,e,U(3400,3800),U(2400,2800),3,.45,.5)
              Mo(e,.0008,[[U(860,900),.07,.6],[U(1620,1680),.06,.7],[U(2700,2800),.05,.6],[U(4250,4400),.03,.5],[U(6100,6300),.015,.3]])
              Th(e,150,90,.08,.75); B(e,.002,.6,hp=1500)
dry      .09  t=U(.012,.018); K(.001,.25,[3800,6000],.006); B(t,.0006,.8,hp=3000)
              Mo(t,.0004,[[U(2600,2800),.018,.7],[U(4200,4400),.012,.6],[U(6800,7000),.008,.4],[U(1450,1550),.025,.25]]); Th(t,380,300,.02,.25)
hit      .06  B(0,.0012,1,hp=3000); Mo(0,.0004,[[U(1950,2050),.012,.6],[U(3150,3250),.009,.5],[5200,.006,.4]]); Th(0,700,480,.018,.3)
hitH     .22  B(0,.0012,1,hp=3000); Mo(0,.0004,[[U(1950,2050),.012,.5],[U(3150,3250),.009,.4]])
              Mo(.003,.0003,[[U(2950,3050),.09,.6],[U(4650,4750),.06,.45],[U(7250,7350),.03,.3]]); Th(0,500,300,.03,.4)
```

`empty_click`, `hit_tick` and `hit_head` are `dry`, `hit` and `hitH` on their own, normalised to -1 dBFS.

**Reload files.** Mix each piece into the file at the given start time, at its web level times its normalised peak. Where a piece has a rate `r`, play it at that rate: resample it to `len/r` samples with `numpy.interp`, which also raises its pitch. Then normalise the whole file to -1 dBFS.

| Piece | web level | P (pistol, 1.4 s, r = 1.12) start | R (rifle, 2.0 s, r = 1.0) start |
|---|---|---|---|
| `rus` | 0.06 | 0.00 | 0.00 |
| `magRel` | 0.16 | 0.14 | 0.20 |
| `magOut` | 0.20 | 0.18 | 0.26 |
| `magDrop` (rate x U(0.9, 1.1)) | 0.06 | 0.56 | 0.80 |
| `magIn` | 0.26 | 0.79 | 1.145 |
| `slideBack` (the pistol's slide, the rifle's charging handle) | 0.24 | 1.03 | 1.47 |
| `slideFwd` | 0.25 | 1.10 | 1.574 |

These are the web game's fractions of the reload time (0.10, 0.13, 0.40, 0.60, 0.735 and 0.80) scaled to this game's reload times of 1.4 s and 2.0 s (`Guns.luau`). The rack lands just before the server refills the magazine.

### 3.4 Slapback (gunshots only, for street echo)

Roblox has no reverb send in this setup, so bake a short city echo into the gunshot files. After the gunshot finish step, add three delayed, low-passed copies of the dry shot `x`:

```
y = x + 0.22·LP1(x, 2000 Hz) delayed 0.075 s
      + 0.12·LP1(x, 1500 Hz) delayed 0.16 s
      + 0.06·LP1(x, 1000 Hz) delayed 0.29 s
```

`LP1` is a one-pole low-pass. Then apply a 4 ms fade at the end of the file and normalise to -1 dBFS. This is what stops the shots sounding like a dry click.

### 3.5 Impact on concrete (from `src/game/audio/impact-voice.js`, `concrete`)

Let `fb = U(0.85, 1.2)`. The buffer is 0.37 s long.

```
Nz(0, dur .016, HP, 3600 -> 3600, Q .7, amp 1,   atk .0002, dec .0018)   # crack
Nz(0, dur .15,  BP, 2700·fb -> 1100, Q 1, amp .7, atk .0004, dec .022)   # gritty body
Sn(0, dur .10, 190·fb -> 90, tau .02, amp .3, atk .0005, dec .022)        # small thump
Ck(.012, dur .30, rate U(110,170)/s, tau .08, 2000..7000 Hz, amp .22, decay .0007..003)   # crumbs
Nz(.004, dur .30, HP, 4200 -> 4200, Q .7, amp .07, atk .012, dec .07)    # dust breath
```

- **Nz** is the 3.1 state-variable filter. Its cutoff sweeps exponentially, `f0·(f1/f0)^(i/n)`, over the layer. The level is compensated by `0.87·sqrt((sr/2)/bw)`, with `bw = fc` for LP, `fc/Q` for BP and `sr/2 - fc` for HP. The envelope is a linear attack, then exponential decay.
- **Sn** is a sine gliding `f1 + (f0 - f1)·exp(-t/tau)`, with the same envelope.
- **Ck** is crackle:
  - Poisson events at a rate of `rate·exp(-(t - t0)/tau)`; stop when the rate drops below 0.5.
  - Each event is one damped resonator (as in M) with a log-uniform frequency in the range.
  - Its amplitude is `amp·exp(-(t - t0)/tau)·U(.25, 1)`, with a random sign, and its decay is `U(d0, d1)`.
- **End:** normalise to -1 dBFS and fade the last 12% with a squared curve.

### 3.6 Sound objects in Roblox

All sounds are played by clients. The server never plays a gun sound, so the shooter never hears a doubled or late copy.

- **2D** (the local player's own sounds): the Sound is parented to `SoundService`. This plays without position and is not replicated.
- **3D** (other players' sounds): the Sound is in an Attachment in `workspace.Terrain`, placed at the position first, then `:Play()`.

Put all gun sounds in `SoundGroup` "Guns" (`Volume = 1`), so the mix can be turned down in one place.

| Sound | Where it plays | Volume | RollOffMode, Min, Max | PlaybackSpeed (random per play) | Voices |
|---|---|---|---|---|---|
| Pistol shot, own | 2D | 0.8 | n/a | 0.95 to 1.05 | 2, used in turn |
| Pistol shot, others | 3D at `from` (the muzzle) | 1.0 | `InverseTapered`, 8, 300 | 0.95 to 1.05 | shared pool of 8 |
| Rifle shot, own | 2D | 0.7 | n/a | 0.97 to 1.03 | 4, used in turn (9 shots a second; the overlap keeps the tails) |
| Rifle shot, others | 3D at `from` | 1.0 | `InverseTapered`, 8, 400 | 0.97 to 1.03 | the shared pool of 8 |
| Reload, own | 2D, when the local tool's `Reloading` attribute turns true | 0.55 | n/a | 1.0 (fixed: the timing matters) | 1 |
| Reload, others | 3D at their tool's `Handle`, started by `GetAttributeChangedSignal("Reloading")` on their tool (no new remote) | 0.6 | `InverseTapered`, 4, 50 | 1.0 | 1 per player |
| Empty click | 2D, own only, once per trigger press on an empty magazine | 0.6 | n/a | 0.95 to 1.05 | 1 |
| Hit tick | 2D, own only, on `Remotes.Hit` (`hit_head` when `isHead`) | 0.5 | n/a | 0.97 to 1.03 | 2 |
| Impact on concrete | 3D at the hit point, on every non-body impact within 80 studs of the camera | 0.6 | `InverseTapered`, 4, 70 | 0.88 to 1.12 | pool of 4 |

- **Distant shots.** When another player's shot is more than 150 studs from the camera, multiply its PlaybackSpeed by 0.9 so it sounds duller.
- **Stopping the reload.** If the local player swaps guns or dies during a reload, `:Stop()` the reload sound.

---

## 4. Phone limits (caps per second, client side)

| Effect | Cap |
|---|---|
| Own shots | every shot gets flash, tracer, sound and kick (at most 9 a second, from the rifle's rate) |
| Other players' flashes | at most 12 a second in total, within 250 studs. At most 2 of their PointLights on at once, within 60 studs |
| Tracers | a pool of 24. Other players' tracers within 400 studs |
| Impact emits (`:Emit` calls) | at most 20 a second. When over the cap, skip the Dust first, then the Sparks |
| Impact sounds | at most 6 a second, within 80 studs |
| Other players' shot sounds | at most 10 starts a second in total, from the pool of 8 voices |
| Bullet holes | at most 30 alive, at most 10 new a second |
| Shell casings | at most 8 alive, own shots only (optional) |
| Hand kick | own gun only |

Keep a timestamp list per cap (`os.clock()` values from the last second) and skip the effect when the list is full. Nothing here creates an Instance per shot except bullet holes and casings. Flash rigs, tracers, impact emitters and sounds are all pooled.
