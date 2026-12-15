# Zombie Ruins: gun look, sound and feel notes (designer)

Companion to `2026-12-15-zombie-ruins-look.md` (map palette and mood). It replaces the v1 gun notes
(`git show 53d7047:docs/superpowers/specs/2026-12-14-roblox-gun-polish.md`), whose pistol and rifle tables,
sound primitives and FX pipeline it keeps where they worked, and fixes what the player disliked
("ugly, no sound, red tracer, not realistic"): more detailed, recognisable models, layered sound with
concrete recipes, warm yellow-white tracers only, and measured recoil.

Units are studs. The R15 avatar is about 5.4 studs tall (about 3 studs per metre for a 1.8 m person), so the guns are deliberately about 1.4 to 1.5 times life size (a real 0.85 m rifle is 4.0 studs here, not 2.6) so that they read on a phone; the two long guns are kept shorter than the avatar (Sniper 4.3, Rocket 4.65) for the muzzle limit in 1.0. Colours are
`Color3.fromRGB`, written `r,g,b`. Materials are `Enum.Material.<Name>`. Angles in degrees. No meshes, no
SpecialMesh, no uploaded images or decals; sounds are the only uploads. The scene is a ruined city at dusk
(cold blue-grey ambient, orange fire pools), so guns are mostly dark with one clear accent colour each.

The 8 weapons, exact names (from `ChestLogic`): Pistol, Revolver, SMG, Shotgun, Assault Rifle, Sniper Rifle,
Plasma Gun, Rocket Launcher. Ids used in code and file names: `pistol revolver smg shotgun ar sniper plasma rocket`.

---

## 1. Models

### 1.0 Rules for every gun

- **Axes.** Handle `-Z` points out of the muzzle, `+Y` is up, `+X` is the gun's right side (ejection side).
  `part.CFrame = handle.CFrame * offset`. Offsets below are `x, y, z`; the Pose column adds a rotation.
- **Pose tokens.** `rx(d)` = `CFrame.Angles(rad(d), 0, 0)`; `rz(d)` likewise. `Y90` = `CFrame.Angles(0, rad(90), 0)`:
  turns a Cylinder so its length (Size.X) lies along Z (barrels, tubes). `V` = `CFrame.Angles(0, 0, rad(90))`:
  turns a Cylinder so its length lies along Y. Pose is applied after the offset: `CFrame.new(x,y,z) * pose`.
- **Flags** on every part: `Anchored=false, CanCollide=false, CanTouch=false, CanQuery=false, CastShadow=false,
  Massless=true`, all surfaces Smooth, one `WeldConstraint` to the Handle.
  "Cyl" is a Part with `Shape=Cylinder` (size X = length, Y and Z = diameter). "Ball" is `Shape=Ball`.
  "Wedge" is a `WedgePart` (its tall face is at +Z; turn with `rx(180)` if it comes out backwards).
- **Names.** The barrel-type part is named `Barrel` and holds an Attachment `Muzzle` (Position along the barrel's
  local +X, which points out of the muzzle after `Y90`). The part `EjectionPort` holds Attachment `Eject`
  at `Position = (0.02, 0, 0)`. Both are on every gun, except where a gun says otherwise.
- **Muzzle reach (assumption stated).** The client fires from the muzzle only if it is within 5.5 studs of the head, else it
  falls back to the head; the server accepts a muzzle within 6 of its view of the head (plus a moving allowance, section 2.1).
  The head-to-palm distance of an R15 avatar holding a tool is assumed to be **2.3 studs at most** (arm held forward; an
  estimate, to be measured in the first playtest by printing `(RightHand.Position - Head.Position).Magnitude`). Worst case
  the arm points straight at the target, so `head-to-muzzle <= 2.3 + palm-to-muzzle`, with the palm-to-muzzle length in 3D
  from `Tool.Grip` to the `Muzzle` (offset Y included). The long barrels and the grip points are set so every gun stays under 5.5:

  | Gun | Pistol | Revolver | SMG | Shotgun | Assault Rifle | Sniper | Plasma | Rocket |
  |---|---|---|---|---|---|---|---|---|
  | Palm to muzzle (3D) | 0.94 | 1.63 | 1.99 | 2.90 | 2.79 | 3.06 | 1.87 | 3.03 |
  | Plus 2.3 (worst head to muzzle) | 3.24 | 3.93 | 4.29 | 5.20 | 5.09 | 5.36 | 4.17 | 5.33 |

  The tightest margin is 0.14 (Sniper). If the playtest measures a head-to-palm distance over 2.3 (for example 2.5 would
  put the Sniper at 5.56), that gun just fires from the head: **the client falls back to the head as the origin for any gun whose
  measured muzzle is over 5.5 studs away**, with no loss of function (the tracer then starts at the head). The numbers in this
  table are checked by a Lune test from the model tables (`Tool.Grip` and `Muzzle` positions).
- **Part cap.** At most 40 parts per gun; the biggest is 26. Six held guns at the worst case (all Sniper) are 156 parts.
- **Part budget.** Guns in a Backpack cost nothing. Add at most 160 to the runtime line of the map's part budget.
- **Scale.** The Pistol is 1.1 long, the Revolver 1.7, the Plasma Gun 2.2, the SMG 2.8, the Shotgun 4.0, the Assault
  Rifle 4.0, the Sniper Rifle 4.3 and the Rocket Launcher 4.65. Size alone separates the small guns from the long ones;
  the Shotgun and the Assault Rifle (and the Sniper) are told apart by colour and shape (wood and a tube magazine vs tan with a curved
  magazine and an optic vs olive with a big scope), not by length.

### 1.1 Palette

| Key | RGB | Material | Use |
|---|---|---|---|
| GUNMETAL | 43,46,52 | Metal | receivers, slides |
| BLACK | 20,21,24 | Metal | barrels, sights, small parts |
| BLUED | 32,36,44 | Metal | shotgun and sniper steel (a touch blue) |
| POLY | 37,39,44 | SmoothPlastic | pistol frame, grips |
| STEEL | 150,156,164 | Metal | triggers, ports, bright details |
| KNURL | 26,28,32 | DiamondPlate | serrations, rails (the plate pattern reads as ridges) |
| GRIPTEX | 34,35,38 | Concrete | stippled grips |
| NICKEL | 176,180,186 | Metal | Revolver frame and barrel (the only silver gun) |
| WALNUT | 98,62,38 | WoodPlanks | Revolver grip, Shotgun stock and pump |
| AMBER | 196,108,36 | SmoothPlastic | SMG magazine and foregrip (accent) |
| FDE | 118,100,76 | SmoothPlastic | Assault Rifle furniture (accent) |
| FDE_TEX | 110,93,70 | Concrete | rifle pistol grip |
| MAG | 28,29,33 | Metal | rifle magazine |
| PAD | 18,18,20 | Fabric | butt pads |
| LENS | 26,58,96 | SmoothPlastic, Reflectance 0.25 | optic lenses |
| OLIVE | 74,82,58 | SmoothPlastic | Sniper stock, Rocket Launcher tube (accent) |
| SHELL_RED | 190,50,40 | SmoothPlastic | shotgun shells |
| BRASS | 208,160,64 | Metal | casings |
| DOT | 240,240,230 | SmoothPlastic | white sight dots |
| PEARL | 206,210,216 | SmoothPlastic | Plasma Gun body (accent) |
| GRAPHITE | 52,56,64 | Metal | Plasma Gun shell, Rocket Launcher dark parts |
| GLOW | 60,255,190 | Neon | Plasma Gun core and cell (accent) |
| WARN | 230,170,30 | SmoothPlastic | Rocket Launcher warning bands |
| WARHEAD | 170,52,38 | SmoothPlastic | rocket nose |

At-a-glance key: Pistol all black and tiny; Revolver silver with a wooden grip; SMG black with an amber magazine
and foregrip; Shotgun wood and long black barrel with red shells on the stock; Assault Rifle tan and black with a
curved magazine and red-dot optic; Sniper Rifle olive stock, very long, with a big scope; Plasma Gun pearl-white
chunk with a glowing cyan-green barrel; Rocket Launcher fat olive tube with a wooden heat shield and a yellow band.

### 1.2 Pistol (21 parts, 1.1 long)

`Tool.Grip = CFrame.new(0, -0.22, 0.25)`. `Barrel.Muzzle.Position = (0.07, 0, 0)` (muzzle at z -0.60).

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (frame) | Part | 0.20, 0.13, 0.84 | 0, 0, 0 | | POLY |
| 2 | `Slide` | Part | 0.22, 0.18, 0.98 | 0, 0.155, -0.02 | | GUNMETAL |
| 3 | `SlideRib` | Part | 0.10, 0.02, 0.90 | 0, 0.255, -0.02 | | BLACK |
| 4 | `Serrations` | Part | 0.226, 0.12, 0.16 | 0, 0.15, 0.36 | | KNURL |
| 5 | `FrontSerr` | Part | 0.226, 0.12, 0.10 | 0, 0.15, -0.36 | | KNURL |
| 6 | `EjectionPort` | Part | 0.012, 0.07, 0.20 | 0.108, 0.19, -0.04 | | STEEL |
| 7 | `Barrel` | Cyl | 0.10, 0.10, 0.10 | 0, 0.17, -0.53 | Y90 | BLACK |
| 8 | `Rail` | Part | 0.16, 0.04, 0.22 | 0, -0.085, -0.28 | | BLACK |
| 9 | `Grip` | Part | 0.19, 0.44, 0.26 | 0, -0.26, 0.26 | rx(-15) | GRIPTEX |
| 10 | `MagBase` | Part | 0.21, 0.05, 0.29 | 0, -0.495, 0.32 | rx(-15) | BLACK |
| 11 | `GuardBottom` | Part | 0.06, 0.035, 0.32 | 0, -0.215, -0.04 | | POLY |
| 12 | `GuardFront` | Part | 0.06, 0.17, 0.035 | 0, -0.14, -0.20 | | POLY |
| 13 | `Trigger` | Part | 0.04, 0.11, 0.035 | 0, -0.12, -0.02 | rx(15) | STEEL |
| 14 | `FrontSight` | Part | 0.04, 0.05, 0.05 | 0, 0.27, -0.46 | | BLACK |
| 15 | `FrontDot` | Part | 0.022, 0.022, 0.01 | 0, 0.275, -0.432 | | DOT |
| 16 | `RearSight` | Part | 0.18, 0.05, 0.05 | 0, 0.27, 0.42 | | BLACK |
| 17 | `RearDotL` | Part | 0.022, 0.022, 0.01 | -0.05, 0.275, 0.447 | | DOT |
| 18 | `RearDotR` | Part | 0.022, 0.022, 0.01 | 0.05, 0.275, 0.447 | | DOT |
| 19 | `SlideStop` | Part | 0.02, 0.03, 0.14 | -0.112, 0.05, -0.08 | | BLACK |
| 20 | `Hammer` | Part | 0.04, 0.07, 0.05 | 0, 0.19, 0.50 | rx(25) | BLACK |
| 21 | `BeaverTail` | Part | 0.16, 0.05, 0.12 | 0, 0.10, 0.45 | rx(-10) | POLY |

The grip is raked 15 degrees, bottom back; it overlaps the frame by 0.015 so no gap shows. The front dot sits on
the sight's back (muzzle-opposite) face and the two rear dots on the rear sight's back face (z 0.447), so a three-dot sight picture shows from behind the
character (white, never red).

### 1.3 Revolver (18 parts, 1.7 long)

`Tool.Grip = CFrame.new(0, -0.38, 0.42)`. `Barrel.Muzzle.Position = (0.40, 0, 0)` (muzzle at z -1.13).

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (frame) | Part | 0.22, 0.30, 0.60 | 0, 0, 0 | | NICKEL |
| 2 | `Drum` | Cyl | 0.36, 0.34, 0.34 | 0, 0.04, -0.15 | Y90 | 120,124,132 Metal |
| 3 | `Flutes` | Part | 0.355, 0.08, 0.22 | 0, 0.04, -0.15 | | BLACK |
| 4 | `TopStrap` | Part | 0.14, 0.07, 0.63 | 0, 0.185, -0.015 | | NICKEL |
| 5 | `Barrel` | Cyl | 0.80, 0.13, 0.13 | 0, 0.12, -0.73 | Y90 | NICKEL |
| 6 | `BarrelRib` | Part | 0.06, 0.05, 0.75 | 0, 0.21, -0.73 | | NICKEL |
| 7 | `Shroud` | Part | 0.13, 0.11, 0.45 | 0, 0.0, -0.555 | | NICKEL |
| 8 | `FrontSight` | Part | 0.04, 0.07, 0.05 | 0, 0.265, -1.08 | | BLACK |
| 9 | `RearSight` | Part | 0.10, 0.05, 0.08 | 0, 0.245, 0.22 | | BLACK |
| 10 | `Hammer` | Part | 0.05, 0.12, 0.09 | 0, 0.20, 0.33 | rx(30) | BLACK |
| 11 | `Trigger` | Part | 0.03, 0.10, 0.03 | 0, -0.20, 0.04 | rx(15) | STEEL |
| 12 | `GuardBottom` | Part | 0.05, 0.035, 0.34 | 0, -0.285, 0.08 | | NICKEL |
| 13 | `GuardFront` | Part | 0.05, 0.15, 0.035 | 0, -0.215, -0.09 | | NICKEL |
| 14 | `Grip` | Part | 0.20, 0.54, 0.30 | 0, -0.38, 0.42 | rx(-22) | WALNUT |
| 15 | `GripCap` | Part | 0.22, 0.04, 0.32 | 0, -0.665, 0.50 | rx(-22) | NICKEL |
| 16 | `Backstrap` | Part | 0.04, 0.50, 0.05 | 0, -0.37, 0.575 | rx(-22) | NICKEL |
| 17 | `GripScrew` | Cyl | 0.02, 0.06, 0.06 | 0.101, -0.32, 0.42 | | STEEL |
| 18 | `EjectionPort` | Part | 0.012, 0.07, 0.18 | 0.112, 0.05, 0.12 | | STEEL |

The dark flutes read as the cylinder's slots on both sides. The revolver has no per-shot casings (they stay in the
drum); the `Eject` attachment is used on reload start only (section 5.6).

### 1.4 SMG (21 parts, 2.8 long)

`Tool.Grip = CFrame.new(0, -0.34, 0.30)`. `Barrel.Muzzle.Position = (0.34, 0, 0)` (muzzle at z -1.66, past the flash hider).

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (receiver) | Part | 0.24, 0.30, 1.00 | 0, 0, 0 | | GUNMETAL |
| 2 | `TopCover` | Part | 0.20, 0.06, 0.96 | 0, 0.18, -0.02 | | BLACK |
| 3 | `TopRail` | Part | 0.12, 0.04, 0.80 | 0, 0.23, -0.02 | | KNURL |
| 4 | `Shroud` | Part | 0.26, 0.26, 0.60 | 0, 0.03, -0.80 | | BLACK |
| 5 | `ShroudSlots` | Part | 0.27, 0.10, 0.40 | 0, 0.03, -0.80 | | KNURL |
| 6 | `Barrel` | Cyl | 0.45, 0.09, 0.09 | 0, 0.03, -1.32 | Y90 | BLACK |
| 7 | `FlashHider` | Cyl | 0.22, 0.13, 0.13 | 0, 0.03, -1.55 | Y90 | 30,31,35 Metal |
| 8 | `FrontSight` | Part | 0.04, 0.14, 0.05 | 0, 0.23, -1.00 | | BLACK |
| 9 | `RearSight` | Part | 0.14, 0.07, 0.05 | 0, 0.255, 0.42 | | BLACK |
| 10 | `Mag` | Part | 0.17, 0.80, 0.28 | 0, -0.55, -0.12 | | AMBER |
| 11 | `MagFloor` | Part | 0.20, 0.05, 0.32 | 0, -0.975, -0.12 | | BLACK |
| 12 | `Grip` | Part | 0.20, 0.46, 0.26 | 0, -0.36, 0.30 | rx(-15) | GRIPTEX |
| 13 | `GuardBottom` | Part | 0.05, 0.035, 0.40 | 0, -0.19, 0.12 | | BLACK |
| 14 | `Trigger` | Part | 0.035, 0.10, 0.03 | 0, -0.12, 0.06 | rx(15) | STEEL |
| 15 | `Foregrip` | Part | 0.16, 0.42, 0.18 | 0, -0.28, -0.80 | | AMBER |
| 16 | `StockRodL` | Cyl | 0.60, 0.04, 0.04 | -0.07, 0.05, 0.80 | Y90 | BLACK |
| 17 | `StockRodR` | Cyl | 0.60, 0.04, 0.04 | 0.07, 0.05, 0.80 | Y90 | BLACK |
| 18 | `ButtPlate` | Part | 0.22, 0.34, 0.05 | 0, 0.0, 1.13 | | PAD |
| 19 | `ChargingHandle` | Part | 0.06, 0.05, 0.12 | 0.15, 0.12, 0.0 | | BLACK |
| 20 | `EjectionPort` | Part | 0.014, 0.10, 0.28 | 0.127, 0.07, 0.15 | | STEEL |
| 21 | `MagWindow` | Part | 0.175, 0.05, 0.22 | 0, -0.30, -0.12 | | BLACK |

Silhouette: short, boxy, a long straight amber stick magazine hanging forward of the grip, a vertical amber
foregrip and a thin wire stock. Nothing else on the map is amber, so it reads at a glance.

### 1.5 Shotgun (21 parts, 4.0 long, pump action)

`Tool.Grip = CFrame.new(0, -0.25, 0.48)`. `Barrel.Muzzle.Position = (0.975, 0, 0)` (muzzle at z -2.40).

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (receiver) | Part | 0.24, 0.30, 0.90 | 0, 0, 0 | | BLUED |
| 2 | `RecTop` | Part | 0.20, 0.05, 0.80 | 0, 0.175, 0.0 | | BLACK |
| 3 | `Barrel` | Cyl | 1.95, 0.15, 0.15 | 0, 0.08, -1.425 | Y90 | BLUED |
| 4 | `MagTube` | Cyl | 1.70, 0.13, 0.13 | 0, -0.10, -1.30 | Y90 | BLUED |
| 5 | `MagCap` | Cyl | 0.08, 0.15, 0.15 | 0, -0.10, -2.17 | Y90 | STEEL |
| 6 | `Rib` | Part | 0.05, 0.04, 1.90 | 0, 0.175, -1.40 | | BLACK |
| 7 | `Bead` | Part | 0.04, 0.05, 0.04 | 0, 0.20, -2.38 | | STEEL |
| 8 | `Forend` | Part | 0.28, 0.24, 0.90 | 0, -0.10, -1.25 | | WALNUT |
| 9 | `ForendRingF` | Part | 0.30, 0.26, 0.04 | 0, -0.10, -1.70 | | BLACK |
| 10 | `ForendRingB` | Part | 0.30, 0.26, 0.04 | 0, -0.10, -0.82 | | BLACK |
| 11 | `Stock` | Part | 0.22, 0.28, 0.70 | 0, 0.03, 0.80 | | WALNUT |
| 12 | `StockHeel` | Part | 0.22, 0.40, 0.45 | 0, -0.03, 1.30 | | WALNUT |
| 13 | `ButtPad` | Part | 0.23, 0.46, 0.06 | 0, -0.03, 1.56 | | PAD |
| 14 | `Grip` | Part | 0.20, 0.34, 0.24 | 0, -0.30, 0.50 | rx(-18) | WALNUT |
| 15 | `GuardBottom` | Part | 0.05, 0.035, 0.40 | 0, -0.22, 0.18 | | BLACK |
| 16 | `Trigger` | Part | 0.035, 0.10, 0.03 | 0, -0.15, 0.12 | rx(15) | STEEL |
| 17 | `EjectionPort` | Part | 0.014, 0.09, 0.30 | 0.127, 0.07, 0.05 | | STEEL |
| 18 | `ShellHolder` | Part | 0.03, 0.34, 0.34 | 0.125, 0.0, 0.80 | | BLACK |
| 19 | `Shell1` | Cyl | 0.30, 0.09, 0.09 | 0.16, 0.10, 0.80 | Y90 | SHELL_RED |
| 20 | `Shell2` | Cyl | 0.30, 0.09, 0.09 | 0.16, 0.0, 0.80 | Y90 | SHELL_RED |
| 21 | `Shell3` | Cyl | 0.30, 0.09, 0.09 | 0.16, -0.10, 0.80 | Y90 | SHELL_RED |

Silhouette: long thin barrel over a tube magazine, a fat wooden pump forend and a straight wooden stock. The
pump forend (`Forend` and both rings) slides 0.35 back and forward on the shot (client only): back over 0.12 s starting 0.46 s after
the shot, forward over 0.16 s starting 0.62 s, ending 0.78 s (the pump sounds in section 4.2); at full travel the rear ring is still 0.05 in front of the receiver.

### 1.6 Assault Rifle (24 parts, 4.0 long)

Same as v1 (it already reads well); copied here so the build is complete.
`Tool.Grip = CFrame.new(0, -0.27, 0.35)`. `Barrel.Muzzle.Position = (0.50, 0, 0)` (muzzle at z -2.40, the flash hider's end).

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (lower) | Part | 0.22, 0.20, 0.90 | 0, 0, 0 | | GUNMETAL |
| 2 | `UpperReceiver` | Part | 0.24, 0.22, 1.20 | 0, 0.21, -0.05 | | 34,36,41 Metal |
| 3 | `TopRail` | Part | 0.14, 0.05, 1.00 | 0, 0.345, -0.05 | | KNURL |
| 4 | `Handguard` | Part | 0.26, 0.26, 0.95 | 0, 0.21, -1.12 | | FDE |
| 5 | `HandguardSlots` | Part | 0.27, 0.06, 0.70 | 0, 0.21, -1.12 | | BLACK |
| 6 | `Barrel` | Cyl | 0.62, 0.09, 0.09 | 0, 0.21, -1.90 | Y90 | BLACK |
| 7 | `FrontSight` | Part | 0.05, 0.16, 0.05 | 0, 0.42, -1.55 | | BLACK |
| 8 | `FlashHider` | Cyl | 0.20, 0.13, 0.13 | 0, 0.21, -2.30 | Y90 | 30,31,35 Metal |
| 9 | `Mag1` | Part | 0.17, 0.32, 0.30 | 0, -0.239, -0.274 | rx(5) | MAG |
| 10 | `Mag2` | Part | 0.17, 0.30, 0.30 | 0, -0.525, -0.322 | rx(15) | MAG |
| 11 | `Mag3` | Part | 0.17, 0.26, 0.30 | 0, -0.770, -0.408 | rx(25) | MAG |
| 12 | `MagBase` | Part | 0.20, 0.05, 0.32 | 0, -0.906, -0.471 | rx(25) | BLACK |
| 13 | `Grip` | Part | 0.18, 0.46, 0.24 | 0, -0.296, 0.359 | rx(-20) | FDE_TEX |
| 14 | `GuardBottom` | Part | 0.05, 0.035, 0.43 | 0, -0.235, 0.015 | | BLACK |
| 15 | `Trigger` | Part | 0.035, 0.10, 0.03 | 0, -0.15, 0.10 | rx(15) | STEEL |
| 16 | `BufferTube` | Cyl | 0.50, 0.12, 0.12 | 0, 0.21, 0.75 | Y90 | 30,31,35 Metal |
| 17 | `Stock` | Part | 0.20, 0.30, 0.60 | 0, 0.17, 1.20 | | FDE |
| 18 | `StockSlope` | Wedge | 0.20, 0.16, 0.60 | 0, -0.06, 1.20 | rz(180) | FDE |
| 19 | `ButtPad` | Part | 0.22, 0.48, 0.06 | 0, 0.09, 1.53 | | PAD |
| 20 | `OpticMount` | Part | 0.12, 0.06, 0.20 | 0, 0.40, -0.10 | | BLACK |
| 21 | `OpticBody` | Cyl | 0.34, 0.18, 0.18 | 0, 0.52, -0.10 | Y90 | BLACK |
| 22 | `OpticLens` | Cyl | 0.01, 0.14, 0.14 | 0, 0.52, -0.275 | Y90 | LENS |
| 23 | `ChargingHandle` | Part | 0.18, 0.035, 0.08 | 0, 0.335, 0.60 | | BLACK |
| 24 | `EjectionPort` | Part | 0.015, 0.09, 0.26 | 0.122, 0.21, 0.08 | | STEEL |

The curved magazine is three blocks along an arc (5, 15, 25 degrees, bottoms forward); do not round the centres.
The red dot of v1 is dropped: the optic has only the blue lens.

### 1.7 Sniper Rifle (26 parts, 4.3 long)

`Tool.Grip = CFrame.new(0, -0.28, 0.30)` (the palm sits on the grip's upper part, 0.15 ahead of its centre). `Barrel.Muzzle.Position = (1.29, 0, 0)` (muzzle at z -2.74, the brake's end).

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (action) | Part | 0.24, 0.26, 1.00 | 0, 0, 0 | | GUNMETAL |
| 2 | `Barrel` | Cyl | 1.90, 0.12, 0.12 | 0, 0.05, -1.45 | Y90 | BLACK |
| 3 | `Handguard` | Part | 0.22, 0.22, 1.30 | 0, 0.02, -1.15 | | OLIVE |
| 4 | `Brake` | Cyl | 0.34, 0.17, 0.17 | 0, 0.05, -2.57 | Y90 | BLACK |
| 5 | `Stock` | Part | 0.22, 0.30, 1.00 | 0, -0.02, 1.00 | | OLIVE |
| 6 | `Cheek` | Part | 0.20, 0.10, 0.55 | 0, 0.19, 1.05 | | 56,64,44 SmoothPlastic |
| 7 | `ButtPlate` | Part | 0.22, 0.42, 0.08 | 0, -0.06, 1.54 | | PAD |
| 8 | `Grip` | Part | 0.19, 0.44, 0.24 | 0, -0.33, 0.45 | rx(-20) | OLIVE |
| 9 | `GuardBottom` | Part | 0.05, 0.035, 0.40 | 0, -0.20, 0.16 | | BLACK |
| 10 | `Trigger` | Part | 0.035, 0.10, 0.03 | 0, -0.13, 0.10 | rx(15) | STEEL |
| 11 | `MagBox` | Part | 0.17, 0.34, 0.36 | 0, -0.30, -0.10 | | BLACK |
| 12 | `BoltHandle` | Part | 0.35, 0.05, 0.05 | 0.30, 0.08, 0.28 | rz(-20) | BLACK |
| 13 | `BoltKnob` | Ball | 0.13, 0.13, 0.13 | 0.48, 0.03, 0.28 | | STEEL |
| 14 | `EjectionPort` | Part | 0.014, 0.10, 0.30 | 0.127, 0.07, 0.10 | | STEEL |
| 15 | `ScopeRail` | Part | 0.12, 0.04, 1.00 | 0, 0.15, -0.05 | | BLACK |
| 16 | `RingA` | Cyl | 0.14, 0.26, 0.26 | 0, 0.31, -0.40 | Y90 | BLACK |
| 17 | `RingB` | Cyl | 0.14, 0.26, 0.26 | 0, 0.31, 0.20 | Y90 | BLACK |
| 18 | `ScopeTube` | Cyl | 1.30, 0.20, 0.20 | 0, 0.31, -0.10 | Y90 | BLACK |
| 19 | `ObjBell` | Cyl | 0.35, 0.30, 0.30 | 0, 0.31, -0.90 | Y90 | BLACK |
| 20 | `EyeBell` | Cyl | 0.30, 0.24, 0.24 | 0, 0.31, 0.67 | Y90 | BLACK |
| 21 | `ObjLens` | Cyl | 0.01, 0.26, 0.26 | 0, 0.31, -1.08 | Y90 | LENS |
| 22 | `EyeLens` | Cyl | 0.01, 0.20, 0.20 | 0, 0.31, 0.825 | Y90 | LENS |
| 23 | `Turret` | Cyl | 0.12, 0.12, 0.12 | 0, 0.45, -0.10 | V | BLACK |
| 24 | `BipodMount` | Part | 0.12, 0.08, 0.10 | 0, -0.12, -1.05 | | BLACK |
| 25 | `BipodL` | Part | 0.04, 0.05, 0.80 | -0.08, -0.11, -1.35 | | BLACK |
| 26 | `BipodR` | Part | 0.04, 0.05, 0.80 | 0.08, -0.11, -1.35 | | BLACK |

Silhouette: the longest gun, a thin barrel with a brake, two-bell scope and an olive stock. `BoltHandle` and
`BoltKnob` together (right side, +X) slide back 0.35 and forward again on the shot cycle (client, own gun only): back over 0.15 s
starting at 0.55 s after the shot, forward over 0.15 s starting at 0.80 s, which matches the bolt sounds in section 4.2 (back at 0.55,
forward at 0.80, cycle ends 0.90). The handguard still overlaps the barrel; the barrel is shortened to 1.90 so the muzzle stays near the hand.

### 1.8 Plasma Gun (21 parts, 2.2 long)

`Tool.Grip = CFrame.new(0, -0.34, 0.28)`. `Barrel.Muzzle.Position = (0.60, 0, 0)` (muzzle at z -1.55, the nozzle's front; 1.87 from the palm).
`Barrel` is the glowing tube. It is the only gun with Neon parts, so it is the only one that blooms.

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (body) | Part | 0.34, 0.36, 0.90 | 0, 0, 0 | | PEARL |
| 2 | `TopShell` | Part | 0.30, 0.12, 0.70 | 0, 0.24, 0.05 | | GRAPHITE |
| 3 | `SightFin` | Part | 0.05, 0.10, 0.30 | 0, 0.35, -0.20 | | GRAPHITE |
| 4 | `Barrel` (glow tube) | Cyl | 0.90, 0.16, 0.16 | 0, 0.04, -0.95 | Y90 | GLOW |
| 5 | `Coil1` | Cyl | 0.10, 0.34, 0.34 | 0, 0.04, -0.62 | Y90 | GRAPHITE |
| 6 | `Coil2` | Cyl | 0.10, 0.34, 0.34 | 0, 0.04, -0.82 | Y90 | GRAPHITE |
| 7 | `Coil3` | Cyl | 0.10, 0.34, 0.34 | 0, 0.04, -1.02 | Y90 | GRAPHITE |
| 8 | `Coil4` | Cyl | 0.10, 0.34, 0.34 | 0, 0.04, -1.22 | Y90 | GRAPHITE |
| 9 | `Nozzle` | Cyl | 0.16, 0.22, 0.22 | 0, 0.04, -1.47 | Y90 | GRAPHITE |
| 10 | `CellTube` | Cyl | 0.35, 0.20, 0.20 | 0, 0.535, 0.28 | V | GLOW, Transparency 0.35 |
| 11 | `CellCapTop` | Cyl | 0.06, 0.26, 0.26 | 0, 0.74, 0.28 | V | GRAPHITE |
| 12 | `CellCapBottom` | Cyl | 0.06, 0.26, 0.26 | 0, 0.33, 0.28 | V | GRAPHITE |
| 13 | `Grip` | Part | 0.22, 0.46, 0.28 | 0, -0.38, 0.28 | rx(-18) | POLY |
| 14 | `GuardBottom` | Part | 0.05, 0.035, 0.40 | 0, -0.21, 0.08 | | GRAPHITE |
| 15 | `Trigger` | Part | 0.035, 0.10, 0.03 | 0, -0.14, 0.04 | rx(15) | STEEL |
| 16 | `RearVent` | Part | 0.30, 0.30, 0.20 | 0, 0.0, 0.55 | | GRAPHITE |
| 17 | `StripL` | Part | 0.02, 0.05, 0.40 | -0.18, 0.0, -0.05 | | GLOW |
| 18 | `StripR` | Part | 0.02, 0.05, 0.40 | 0.18, 0.0, -0.05 | | GLOW |
| 19 | `FinL` | Part | 0.04, 0.28, 0.30 | -0.19, 0.14, 0.30 | | PEARL |
| 20 | `FinR` | Part | 0.04, 0.28, 0.30 | 0.19, 0.14, 0.30 | | PEARL |
| 21 | `EjectionPort` | Part | 0.014, 0.12, 0.24 | 0.177, -0.08, 0.20 | | STEEL |

The plasma gun ejects no casings. `Eject` (on `EjectionPort`) is where a pooled cyan vent puff is emitted on reload
start and on the last cell. `CellTube` shows the charge: client sets `Transparency = 0.85 - 0.5 * mag / magSize`
on each ammo change only (not per frame), so a full cell is bright and an empty one is dim.

### 1.9 Rocket Launcher (17 parts, 4.65 long)

`Tool.Grip = CFrame.new(0, -0.28, 0.18)`. `Barrel` is the tube; `Barrel.Muzzle.Position = (2.525, 0, 0)` (z -2.75, the
warhead's tip, which is where the rocket spawns, subject to the wall rule in 2.1). `Backblast` attachment on `RearFlare` at `Position = (-0.20, 0, 0)`,
the rear face, for the backblast puff. There is no `EjectionPort`.

| # | Name | Class | Size X, Y, Z | Offset | Pose | Colour |
|---|---|---|---|---|---|---|
| 1 | `Handle` (trigger housing) | Part | 0.26, 0.30, 0.80 | 0, 0, 0 | | BLACK |
| 2 | `Barrel` (tube) | Cyl | 3.45, 0.74, 0.74 | 0, 0.50, -0.225 | Y90 | OLIVE (Metal) |
| 3 | `FrontFlare` | Cyl | 0.30, 0.88, 0.88 | 0, 0.50, -2.10 | Y90 | 56,64,44 Metal |
| 4 | `RearFlare` | Cyl | 0.40, 1.00, 1.00 | 0, 0.50, 1.70 | Y90 | GRAPHITE |
| 5 | `HeatShield` | Cyl | 0.90, 0.82, 0.82 | 0, 0.50, -0.90 | Y90 | 112,76,48 WoodPlanks |
| 6 | `Band1` | Cyl | 0.12, 0.76, 0.76 | 0, 0.50, -1.50 | Y90 | WARN |
| 7 | `Band2` | Cyl | 0.12, 0.76, 0.76 | 0, 0.50, -1.70 | Y90 | WARN |
| 8 | `WarheadBody` | Cyl | 0.50, 0.56, 0.56 | 0, 0.50, -2.20 | Y90 | WARHEAD |
| 9 | `WarheadTip` | Cyl | 0.30, 0.34, 0.34 | 0, 0.50, -2.60 | Y90 | 90,90,94 Metal |
| 10 | `Pad` | Part | 0.34, 0.30, 0.70 | 0, 0.0, 0.95 | | PAD |
| 11 | `ForeGrip` | Part | 0.18, 0.44, 0.20 | 0, -0.07, -1.60 | | BLACK |
| 12 | `Grip` | Part | 0.20, 0.44, 0.24 | 0, -0.30, 0.18 | rx(-15) | POLY |
| 13 | `GuardBottom` | Part | 0.05, 0.035, 0.40 | 0, -0.20, -0.02 | | BLACK |
| 14 | `Trigger` | Part | 0.035, 0.10, 0.03 | 0, -0.13, -0.08 | rx(15) | STEEL |
| 15 | `SightBase` | Part | 0.10, 0.08, 0.50 | 0, 0.91, -0.55 | | BLACK |
| 16 | `RearSight` | Part | 0.12, 0.20, 0.05 | 0, 1.02, -0.30 | | BLACK |
| 17 | `FrontSight` | Part | 0.04, 0.22, 0.05 | 0, 0.98, -1.80 | | BLACK |

`WarheadBody` and `WarheadTip` are visible only while the launcher is loaded: the client sets their `Transparency = 1`
on the shot and back to 0 when the reload finishes (a free "is it loaded" read for the player and other players).
Silhouette: the fat tube, the wooden heat shield and the yellow bands make it the one gun that looks like a
tube at any distance.

**Rocket projectile visual** (client, one per live rocket, 6 parts, welded to an invisible `Root`): `Body` Cyl 1.30 x 0.34 x
0.34 `Y90` OLIVE Metal; `Nose` Cyl 0.30 x 0.30 x 0.30 `Y90` at z -0.80 WARHEAD; `Band` Cyl 0.10 x 0.36 x 0.36 at z -0.2 WARN;
`FinA`, `FinB`, `FinC` Wedge 0.04 x 0.40 x 0.45 at z +0.52, 0, 120 and 240 degrees around the axis, GRAPHITE. `Trail`
Attachment at z +0.70 for the particles. The server simulates the rocket with a point and a ray per step, never with these
parts.

---

## 2. Stats

Zombies have about 100 to 150 HP early on, players 100 HP. "Hits to kill" is for 120 HP (body, no headshot).
Spread is the half-angle of a cone around the aim ray, in degrees, uniform over the disc (`GunLogic.spreadSample`).
The moving bloom is added to the spread: `spread = base + moveBloom * min(1, speed / 16)`, where `speed` is the
horizontal speed of the root part (walk speed 16), and `+ airBloom` of `moveBloom` more while in the air.
Rate is the *minimum interval* the server accepts, minus 15% tolerance (`interval * 0.85`).

| Weapon | Dmg | Rate (shots/s) | Interval (s) | Mode | Mag | Reserve | Reload (s) | Range (studs) | Spread | Move bloom | Pellets | Head x | Hits to kill |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Pistol | 24 | 4.0 | 0.250 | semi | 12 | 120 | 1.3 | 150 | 1.0 | +1.0 | 1 | 2.0 | 5 |
| Revolver | 58 | 1.6 | 0.625 | semi | 6 | 42 | 2.6 | 220 | 0.5 | +1.0 | 1 | 2.0 | 3 |
| SMG | 15 | 14 | 0.0714 | auto | 32 | 192 | 1.7 | 120 | 2.0 | +2.0 | 1 | 1.5 | 8 |
| Shotgun | 12 per pellet (96 if all hit) | 1.1 | 0.90 (pump) | semi | 6 | 42 | 3.2 | 60 (falloff) | 5.0 cone | +1.0 | 8 | 1.5 | 2 close |
| Assault Rifle | 22 | 10 | 0.100 | auto | 30 | 240 | 2.0 | 250 | 1.0 | +1.6 | 1 | 2.0 | 6 |
| Sniper Rifle | 135 | 0.8 | 1.25 (bolt) | semi | 5 | 30 | 3.0 | 600 | 0.05 | +4.0 | 1 | 2.5 | 1 |
| Plasma Gun | 34 | 6 | 0.1667 | auto | 40 | 200 | 2.2 | 180 | 0.7 | +1.2 | 1 | 1.5 | 4 |
| Rocket Launcher | 160 direct, 140 splash | 0.36 (one per reload) | 0.50 min, reload 2.8 | semi | 1 | 8 | 2.8 | 390 flight | 0.0 | 0 | 1 | none | 1 |

Notes on the numbers (so the balance can be checked):

- **Damage per second** (steady fire, body): Pistol 96, Revolver 93, SMG 210, Shotgun 106 close (8 pellets), Assault Rifle 220,
  Sniper 108, Plasma 204, Rocket 160 plus splash on a crowd. DPS with reloads (full mag plus one reload) is lower for
  the SMG (32 x 15 = 480 dmg per 2.3 s plus 1.7 s reload = 120 per s). That keeps the SMG and Assault Rifle
  as the workhorses and the Pistol weak but free: a Pistol clears about 25 zombies of 120 HP per 120 reserve.
- **Chest odds** are 22, 18, 18, 14, 12, 8, 5, 3: so the strong ones are the rare ones. Plasma
  (204 dps, 40-shot cell) and Rocket (area damage) are the prizes.
- **Pistol** reserve 120 is 10 magazines. Everyone spawns with it, and it is refilled to full reserve at respawn.
  Other guns arrive with a full magazine and their full reserve. Ammo is kept per gun when swapping (plan).
- **Headshots.** A hit on a part named `Head` multiplies the damage (the Head x column). Shotgun pellets use 1.5.
  The Sniper's headshot is 337, a kill on every early zombie, and its body shot (135) kills most 100 HP zombies.
  The Rocket has no headshot.
- **Shotgun falloff.** Per pellet: full damage out to 20 studs, linear to 35% at 60 studs, nothing past 60. The 8
  pellets are fanned inside the 5 degree cone with the cone sampler (`GunLogic.pelletFan`); every pellet is its own ray and
  its own wall check. At 10 studs a 120 HP zombie takes 2 shots.
- **Reload.** The server refills the magazine at the *end* of the reload time, and cancels it on swap or death.
  The Shotgun's 3.2 s is the whole fill from empty (0.4 s open, 6 shells at 0.38 s, 0.5 s pump); a shot
  is rejected while reloading (the FIRE button is disabled). A swap or a death cancels the reload with **no change to the ammo**: the
  magazine keeps what it had, and shells are never partly loaded. The server tops up all shells at the end. A reload at a full magazine is refused.
- **Rocket.** Flight speed 140 studs/s from the muzzle along the aim ray (with the aim spread 0); the server moves it
  by raycast each Heartbeat step. Armed after 6 studs of flight (a rocket that hits something closer explodes with
  its splash scaled by 0.5 and no self damage, so a point-blank shot into a wall does not kill the shooter). Explodes
  on the first hit, or at 2.8 s (390 studs), or on a Humanoid. Splash: radius 14 studs. Splash damage is
  `140 * (1 - 0.75 * d / 14)` (so 140 at the centre and 35 at the edge), where `d` is the distance from the explosion
  to the target root part. A target takes splash only if a ray from the explosion centre (moved 1 stud out along
  the surface normal) to the target root is not blocked by collidable geometry: no splash through walls, which
  also covers the shooter. The shooter takes 30% of the splash, capped at 40, never lethal at full health. A direct hit on a
  Humanoid adds 160 on that one target. Zombies get splash in full; **other players take no rocket damage** (no friendly fire), only the shooter's
  own 30%. At most 8 rockets alive at once in the world (6 players, each with at most one rocket in flight because the flight of up to
  2.8 s equals the reload, plus margin), so the cap never rejects a legitimate shot; if it ever did, the server rejects the shot before it
  uses ammo or starts a reload, and the client keeps the warhead visible. Reload 2.8 s, magazine 1, and 8 spare rockets.
- **Plasma.** Hit-scan like the other guns (the visual bolt is cosmetic, section 5.3). It does not pierce. Cell charge
  is the magazine.
- **Bloom.** Only the weapons' own table values apply; there is no shot-by-shot spread growth, so the full-auto guns stay
  predictable on a phone where the aim cannot be corrected. The recoil kick (section 3) moves the camera instead.

### 2.1 Shot origin and walls (client and server)

- **Client.** The shot starts at the muzzle if it is within 5.5 studs of the head, else at the head (section 1.0). It sends the origin it used and the aim direction.
- **Server.** It accepts an origin within 6 studs of its view of the head, plus `speed x 0.3 s` (at most 8 more) while the shooter moves (that view lags);
  a farther origin is replaced by the head, the shot is not dropped.
- **Wall rule.** Before the shot ray, the server casts a short ray from the head to the accepted origin (collidable parts only, ignoring the shooter).
  If it hits a part, the shot starts at that hit point moved back 0.05 along the cast (so a gun poked through a wall cannot fire through it). Every shotgun pellet
  and the rocket spawn use the same corrected origin; the rocket's 6 stud arming distance is measured from that point.

---

## 3. Recoil and feel

### 3.1 Camera kick (client, per-frame deltas only)

Run at `RenderStepped` with priority `Enum.RenderPriority.Camera.Value + 1`. This is an engine constraint: the default
camera reads its look direction back from `workspace.CurrentCamera.CFrame` every frame, so only the change since the
last frame may be written:

```lua
camera.CFrame = camera.CFrame * CFrame.Angles(rad(pitch - lastPitch), rad(yaw - lastYaw), 0)
lastPitch, lastYaw = pitch, yaw
```

Never write `camera.CFrame = base * offset`, and never store a base CFrame of your own to rebuild the camera from. As `pitch` and `yaw`
decay to 0 the deltas sum to 0, so the aim returns to where the player pointed it (no drift). Clamp `dt` to at most 0.1 s.

On each shot (own gun only): `targetPitch = min(cap, targetPitch + kick)`, `targetYaw += U(-yawJ, yawJ)`.
Every frame:

```lua
pitch += (targetPitch - pitch) * math.min(1, dt / rise)
yaw   += (targetYaw   - yaw)   * math.min(1, dt / rise)
targetPitch *= math.exp(-dt / tau)
targetYaw   *= math.exp(-dt / tau)
```

| Weapon | kick (deg up) | yawJ (deg) | rise (s) | tau (s), recovery | cap (deg) | Steady state while held |
|---|---|---|---|---|---|---|
| Pistol | 1.5 | 0.4 | 0.035 | 0.09 | 3.0 | 1.6 (back in 0.3 s per tap) |
| Revolver | 4.0 | 0.8 | 0.040 | 0.20 | 6.0 | 4.2 per shot (nearly back before the next, 0.625 s) |
| SMG | 0.55 | 0.35 | 0.025 | 0.10 | 3.5 | 1.1 |
| Shotgun | 5.0 | 0.6 | 0.040 | 0.25 | 7.0 | 5.1 per shot |
| Assault Rifle | 0.75 | 0.30 | 0.030 | 0.10 | 3.5 | 1.2 |
| Sniper Rifle | 6.0 | 0.5 | 0.050 | 0.30 | 8.0 | 6.1 per shot (recovers in about 1.2 s) |
| Plasma Gun | 0.50 | 0.25 | 0.030 | 0.09 | 2.5 | 0.6 |
| Rocket Launcher | 7.0 | 1.0 | 0.050 | 0.35 | 9.0 | 7.0 per shot (about 1.5 s) |

The caps are deliberately far above the steady states (1.3x to 4x), and the held full-auto climb is only about 0.6 to 1.2 degrees: mild by
design, because a phone player cannot pull the aim back down.

The steady state for automatic guns is `kick / (1 - exp(-interval / tau))` (SMG: 0.55 / (1 - e^-0.714) = 1.08; AR:
0.75 / (1 - e^-1) = 1.19; Plasma 0.5 / (1 - e^-1.85) = 0.59): the cap is never reached by one gun on its own, it only
bounds the sum of burst kicks. Total camera climb is therefore bounded by the cap on any phone frame rate,
and the camera never drifts, because the deltas return to zero.

Yaw jitter is random each shot with equal chance left or right, and is limited by decay as above. The guns are
accurate from the muzzle (the server shot origin is the muzzle or head, aim is the camera ray), so recoil moves
the next shot's aim (the camera ray) without extra spread.

### 3.2 Explosion shake (client)

Within 45 studs of an explosion the camera gets a decaying shake, again as per-frame deltas of
`shake(t) = A * exp(-t / 0.18) * (sin(2 pi 13 t) * 0.6 + sin(2 pi 21 t + 1.3) * 0.4)` on pitch, and the same with
a 2 radian phase offset on yaw, with `A = 1.6 * (1 - d / 45)` degrees. Lasts 0.5 s. Your own rocket shot also gets the
recoil kick above.

### 3.3 Hand and tool kick (the local player only)

Change the `RightGrip` weld in `RightHand` on the client. Save `baseC0 = RightGrip.C0` when the tool is equipped. On
each shot `k = 1`; every frame:

```lua
k = math.max(0, k - dt / T)
local e = k * k
RightGrip.C0 = baseC0 * CFrame.new(0, 0, back * e) * CFrame.Angles(rad(up * e), 0, 0)
```

`+Z` is back toward the shoulder in the grip attachment's space, and a positive X angle lifts the muzzle. When `k` reaches 0, set
`C0 = baseC0` once and stop writing. Restore on unequip. If the muzzle dips instead of lifting in a playtest,
flip the sign of `up`. Other players' guns get no hand kick.

| Weapon | back (studs) | up (deg) | T return (s) | T vs interval |
|---|---|---|---|---|
| Pistol | 0.12 | 7 | 0.12 | 0.12 < 0.25 |
| Revolver | 0.20 | 14 | 0.30 | 0.30 < 0.625 |
| SMG | 0.06 | 2 | 0.06 | 0.06 < 0.0714 |
| Shotgun | 0.30 | 12 | 0.35 | 0.35 < 0.90 |
| Assault Rifle | 0.08 | 2.5 | 0.07 | 0.07 < 0.10 |
| Sniper Rifle | 0.35 | 10 | 0.45 | 0.45 < 1.25 |
| Plasma Gun | 0.05 | 1.5 | 0.08 | 0.08 < 0.1667 |
| Rocket Launcher | 0.45 | 9 | 0.50 | 0.50 (the real interval is the 2.8 s reload; 0.50 is the minimum) |

Each T is shorter than the gun's interval (the Rocket's 0.50 equals its 0.50 minimum, and its real interval is 2.8 s), so the hand is back at rest before the next shot and a held auto
gun shows a clean per-shot flick instead of a smeared tremble.

---

## 4. Sound recipes

All sounds are synthesised offline with plain Python (`math`, `random`, `array`, `wave`; no numpy) and encoded with ffmpeg.
25 files, each mono, 44100 Hz, peak -1 dBFS (0.891), one fixed `random.Random(seed)` per file (seed = a hash of the file
name) so a re-render gives the same file. Per-sample loops are fine: the longest file is 3.2 s (141 k samples) and a file
is a few dozen layers.

```
ffmpeg -y -i name.wav -ac 1 -ar 44100 -c:a libvorbis -q:a 4 name.ogg     # each file is about 3 KB (0.06 s) to 45 KB (3 s)
```

`tools/sounds/make_sounds.py` writes `name.wav` with `wave` (16-bit), then calls ffmpeg. `U(a, b)` is `rng.uniform(a, b)`.
Layers are added into one float buffer at their start time `t0` (seconds). Every primitive and every foley piece used below is
defined in this file (4.1 and 4.7); nothing has to be fetched from git history.

### 4.1 Primitives

- `ft(x)` soft clip: `x(27 + x^2) / (27 + 9x^2)` for `|x| < 3`, else `sign(x)`.
- **`N(t0, amp, att, dec, f0, f1, fT, Q, type)`** filtered white noise (uniform -1..1) through a TPT state-variable filter
  (`g = tan(pi f / sr)`, `k = 1/Q`, `a1 = 1/(1 + g(g + k))`, `a2 = g a1`, `a3 = g a2`; per sample
  `v3 = x - ic2; v1 = a1 ic1 + a2 v3; v2 = ic2 + a2 ic1 + a3 v3; ic1 = 2 v1 - ic1; ic2 = 2 v2 - ic2`). Output LP = `v2`,
  BP = `k v1`, HP = `x - k v1 - v2`. Cutoff glides `f(t) = min(0.45 sr, f1 + (f0 - f1) exp(-t/fT))`, recomputed every
  32 samples. Envelope: linear rise over `att`, then `*= exp(-1/(dec sr))` per sample. It lasts `att + 6 dec`.
- **`T(t0, amp, att, dec, f0, f1, fT, drive, wave=sin)`** pitch-dropping thump: phase advances `(f1 + df)/sr` with `df`
  starting at `f0 - f1` and multiplied by `exp(-1/(fT sr))`; output `amp / ft(drive) * ft(drive * wave * env)`
  (`tri` = triangle wave); same envelope as N.
- **`M(t0, amp, freqs, tau)`** metal clicks: for each freq `i` a damped resonator `y[n] = 2r cos(w) y[n-1] - r^2 y[n-2]`,
  `w = 2 pi f U(.92, 1.08)/sr`, `r = exp(-1/(tau U(.7, 1.3) sr))`, `y[0] = a sin w`, `a = amp` for `i = 0` else `amp 0.7/i`; it
  runs `9 tau`.
- **`C(t0, amp, w)`** supersonic crack (N-wave): for `j < max(2, w sr)` add `amp (1 - 2j / W)`.
- **`B(t0, tau, amp, hp=0, lp=0)`** noise burst `amp exp(-t/tau)` lasting `7 tau`, optional one-pole high-pass
  (`a = exp(-2 pi hp/sr)`, `y = a (y + x - x1)`) and low-pass (`yl += (1 - exp(-2 pi lp/sr))(x - yl)`).
- **`Mo(t0, ex, [[f, tau, a], ...], amp=1)`** struck modes: excitation of `max(1, ex sr)` samples (`E[0] = 1`, then noise
  `0.6/sqrt(m)`, all times `exp(-3 i / m)`) into 2-pole resonators `y = 2 r cos w y1 - r^2 y2 + E[i] a amp sin w`,
  `r = exp(-1/(tau sr))`; each rings `5 tau`; skip `f >= 0.45 sr`.
- **`K(t0, amp, freqs, dec)`** click = `B(t0, .0005, amp .5, hp=2500)` plus `Mo(t0, .0004, [[f U(.96, 1.04), dec U(.75, 1.25), amp U(.45, 1)] ...])`.
- **`Th(t0, f0, f1, d, amp)`** body thump: sine gliding `f1 + (f0 - f1) exp(-t/(0.3 d))`, amplitude `amp exp(-5 t / d)`, 0.5 ms attack, lasts `d`.
- **`S(t0, d, f0, f1, Q, amp, grit)`** friction scrape. Per sample: `z` = uniform white noise in -1..1, `z2` = a second independent noise,
  `x = z (1 - grit)`, and `x += z2 grit 5` whenever `z > 0.96` (sparse grit grains). `x` goes through an RBJ band-pass (constant 0 dB
  peak) at `f = f0 (f1/f0)^(t'/d)` with quality `Q`, coefficients updated every 16 samples (`t'` = time since `t0`). A roughness
  `rg` follows `rg += (0.4 + rand 1.2 - rg) 0.5` every 16 samples. Envelope: `u = t'/(0.2 d)` while `t' < 0.2 d` (envelope `u`), then
  `u = 1 - (t' - 0.2 d)/(0.8 d)` (envelope `u sqrt(u)`). Output `env rg amp 1.6 sqrt(Q) band-passed x`.
- **NEW `Z(t0, amp, f0, f1, fT, dur, fm, fmd)`** synth zap: a sine whose frequency is `f(t) = f1 + (f0 - f1) exp(-t/fT)`
  times `(1 + fmd sin(2 pi fm t))`; amplitude `amp`, 2 ms attack, `exp(-5 t / dur)` decay, lasts `dur`. The phase is the running
  sum of `2 pi f / sr` (do not compute `sin(2 pi f t)` directly).
- **NEW `W(t0, amp, att, dec, f0, f1, fT, Q)`** whoosh = `N(t0, amp, att, dec, f0, f1, fT, Q, BP)` (it is the same call,
  named so the rocket recipes read clearly).
- **`Ck(t0, dur, rate, tau, fLo, fHi, amp, d0, d1)`** crackle: Poisson events at `rate exp(-t/tau)` per second, each a damped
  resonator (as in M) with a log-uniform frequency in `[fLo, fHi]`, amplitude `amp exp(-t/tau) U(.25, 1)` with a random sign, decay `U(d0, d1)`.
- **`Rs(x, r)`** resample by rate `r` with linear interpolation (pure python), used for pitch changes in reload pieces.

**Finish a gunshot:** DC block (`y = x - x1 + R y1`, `R = 1 - 2 pi 25/sr`), glue `ft(y gl)`, normalise to peak 1,
slapback (4.3), cut to the file length with a **30 ms linear fade-out**, normalise to -1 dBFS.
**Finish a foley piece:** 30 Hz one-pole DC block, 3 ms fade-out, normalise to peak 1.

### 4.2 Shot sounds

Each shot file contains, in order: the mechanical cycle that happens *after* the bang (slide, pump, bolt, hammer) and then
only reverb tail. The cycle always ends before the next shot is allowed (`interval`), and the tail is down by at
least 30 dB by the time the file is cut, so overlapping shots do not pile up.

| File | Length (s) | Interval (s) | Cycle ends (s) | Own voices = ceil(length / interval) | Glue |
|---|---|---|---|---|---|
| `pistol_shot` | 0.60 | 0.250 | 0.04 | 3 | 1.6 |
| `revolver_shot` | 0.90 | 0.625 | 0.30 | 2 | 1.9 |
| `smg_shot` | 0.30 | 0.0714 | 0.03 | 5 | 1.5 |
| `shotgun_shot` | 1.00 | 0.90 | 0.76 | 2 | 2.0 |
| `ar_shot` | 0.45 | 0.100 | 0.04 | 5 | 1.8 |
| `sniper_shot` | 1.60 | 1.25 | 0.90 | 2 | 2.0 |
| `plasma_shot` | 0.40 | 0.1667 | 0.12 | 3 | 1.4 |
| `rocket_launch` | 1.20 | (reload 2.8) | 0.40 | 1 | 1.8 |

Recipes (amp, attack, decay in seconds; frequencies in Hz):

```
pistol_shot  (seed pistol)
  C(0, .9, U(.0004,.0006))
  N(0, .8,  .0003, U(.004,.007), 7000, 3500, .01, .7, HP)          # snap
  N(0, .95, .0008, U(.024,.034), U(1600,2000), 500, .03, 1, BP)    # blast body
  T(0, .95, .001,  U(.03,.04), U(180,205), 60, .025, 2.6)          # thump
  M(U(.012,.02), .13, [2300,3700,5900], .006)                      # slide cycling (ends 0.04)
  N(.005, .22, .004, .09, 2500, 300, .12, .6, LP)                  # tail
  T(.004, .16, .01, .12, 75, 45, .1, 1)                            # low tail

revolver_shot  (deep, long barrel boom)
  C(0, .95, U(.0005,.0007))
  N(0, .8, .0003, U(.005,.008), 6500, 3000, .01, .7, HP)
  N(0, 1,  .0008, U(.05,.065), U(1100,1400), 350, .04, .9, BP)
  T(0, 1,  .001, U(.07,.09), U(130,150), 48, .035, 3.2)
  T(0, .35, .001, .04, 210, 70, .03, 2, tri)
  N(.008, .35, .006, .22, 1800, 220, .25, .6, LP)
  T(.008, .25, .02, .25, 58, 38, .18, 1)
  M(.17, .10, [1800,2900,4300], .007)                              # hammer and cylinder rotate (ends 0.30)

smg_shot  (short, dry, snappy)
  C(0, .85, U(.0003,.0005))
  N(0, .8, .0003, U(.003,.005), 7500, 4000, .01, .7, HP)
  N(0, .95, .0006, U(.018,.026), U(1800,2300), 600, .025, 1, BP)
  T(0, .9, .001, U(.02,.03), U(200,240), 70, .02, 2.2)
  M(U(.008,.012), .10, [2600,4100,6200], .005)                     # bolt (ends 0.03)
  N(.004, .18, .003, .05, 2800, 400, .08, .6, LP)
  T(.004, .12, .008, .06, 90, 55, .06, 1)

shotgun_shot  (no crack: the pellets are subsonic-ish; big low boom, then the pump)
  N(0, 1,  .0004, U(.008,.012), 5500, 2000, .02, .6, HP)
  N(0, 1,  .001,  U(.07,.09), U(900,1200), 250, .06, .8, BP)
  T(0, 1,  .001,  U(.09,.12), U(110,130), 40, .04, 3.5)
  T(0, .4, .001,  .05, 180, 60, .04, 2, tri)
  N(.01, .5, .008, .30, 1500, 150, .3, .5, LP)
  T(.01, .3, .02, .35, 50, 32, .25, 1)
  pump back at 0.46:  M(.46, .20, [900,1800,3000,4600], .012); Th(.46, 200,140,.04,.4); B(.46,.002,.4,hp=1800)
  pump fwd at 0.62:   M(.62, .22, [700,1500,2600,4200], .014); Th(.62, 160,90,.07,.7); B(.62,.002,.5,hp=1500)   # ends 0.76

ar_shot
  C(0, .95, U(.0005,.0007))
  N(0, .8, .0003, U(.005,.007), 7000, 3000, .01, .7, HP)
  N(0, 1,  .0008, U(.035,.045), U(1300,1600), 400, .035, .9, BP)
  T(0, 1,  .001, U(.045,.055), U(140,160), 50, .03, 3)
  T(0, .3, .001, .03, 220, 80, .03, 2, tri)
  M(U(.013,.018), .12, [1900,3100,4600], .006)                     # bolt carrier (ends 0.04)
  N(.006, .3, .005, .16, 2000, 250, .2, .6, LP)
  T(.006, .2, .015, .2, 62, 40, .15, 1)

sniper_shot  (the crack, a long boom, then the bolt)
  C(0, 1, U(.0007,.0009))
  N(0, .8, .0003, U(.006,.008), 6000, 2500, .012, .7, HP)
  N(0, 1,  .001, U(.08,.10), U(800,1000), 250, .06, .8, BP)
  T(0, 1,  .001, U(.10,.13), U(100,120), 38, .045, 3.8)
  T(0, .4, .001, .05, 160, 55, .04, 2, tri)
  N(.01, .55, .01, .45, 1400, 120, .4, .5, LP)
  T(.01, .3, .03, .5, 45, 30, .35, 1)
  bolt up/back at 0.55: M(.55, .14, [800,1600,2800,4400], .012); Th(.55,220,150,.04,.4)
  bolt fwd/down at 0.80: M(.80, .16, [700,1500,2600,4200], .014); Th(.80,170,90,.07,.7)   # ends 0.90

plasma_shot  (synthetic zap, no crack, no slapback beyond one short echo)
  Z(0, .9, 2400, 420, .045, .30, 53, .35)                          # falling FM zap
  Z(0, .5, 4800, 900, .03,  .20, 0, 0)                             # sparkle
  T(0, .8, .001, .07, 150, 60, .03, 2)
  N(0, .4, .001, .04, 6000, 1500, .04, 1.5, BP)                    # crackle
  N(.02, .25, .004, .18, 3500, 600, .15, 2, BP)                    # tail (ends about 0.12 audible)

rocket_launch  (whump, then a rising whoosh)
  T(0, 1, .001, .14, 95, 38, .06, 3.5)
  N(0, .9, .002, .12, 2500, 300, .1, .7, BP)
  W(.03, .8, .10, .35, 500, 3000, .35, 1.2)                        # whoosh rises in pitch
  N(.03, .5, .02, .30, 1200, 150, .3, .5, LP)
  T(.01, .4, .02, .25, 60, 40, .2, 1)

rocket_explode  (1.8 s)
  T(0, 1,  .002, .35, 80, 28, .12, 4)
  T(0, .5, .002, .25, 160, 50, .10, 3, tri)
  N(0, 1,  .001, .30, 2200, 150, .15, .6, LP)                      # body
  N(0, .7, .0005, .01, 7000, 3000, .01, .7, HP)                    # snap
  N(.03, .6, .01, .80, 900, 120, .7, .5, LP)                       # rumble
  Ck(.25, 1.2, 90, .4, 1500, 6000, .2, .0007, .003)                # falling debris
  finish: normalise, fade the last 12% with a squared curve (no slapback; the tail is baked in)

rocket_loop  (1.00 s, loops)
  noise through a fixed BP at 1100 Hz, Q .8, amp .8  plus  noise LP 250 Hz amp .6
  multiply by 1 + .25 sin(2 pi 23 t) + .15 sin(2 pi 37 t)           # integer Hz: the 1 s file is periodic
  crossfade the last 40 ms into the first 40 ms so the loop has no click
```

### 4.3 Slapback (gunshot files only)

Roblox has no reverb send in this setup, so a short city echo is baked in. After the finish steps up to the cut, add
delayed, low-passed (`LP1`, one-pole) copies of the dry shot `x`: `y = x + sum g_i LP1(x, f_i) delayed d_i`:

| Gun | (delay s, LP Hz, gain) |
|---|---|
| Pistol | (.075, 2000, .22), (.16, 1500, .12), (.29, 1000, .06) |
| Revolver | (.075, 2000, .26), (.16, 1500, .15), (.29, 1000, .08) |
| SMG | (.075, 2000, .14), (.14, 1500, .07) |
| Shotgun | (.075, 2000, .28), (.16, 1500, .16), (.29, 1000, .09), (.45, 900, .05) |
| Assault Rifle | (.075, 2000, .18), (.16, 1500, .10), (.29, 1000, .05) |
| Sniper | (.12, 2000, .30), (.26, 1400, .18), (.48, 900, .10), (.85, 700, .05) |
| Plasma | (.06, 3000, .12) |
| Rocket launch | (.10, 1500, .15), (.25, 1000, .08) |

The echoes that fall past the file's length are cut (every echo above starts before the length of its file).

### 4.4 Reload sounds (length = reload time)

Each reload file is exactly the gun's reload time (section 2), so the sound and the server's refill end together. The
last click lands at least 0.12 s before the end (a click then rings out into the remaining tail). Pieces are mixed at the
start times below at the given gain, then the file is normalised to -1 dBFS. `rus`, `magRel`, `magOut`, `magDrop`, `magIn`,
`slideBack`, `slideFwd`, `dry`, `hit` and `hitH` are defined in 4.7; `rus` is cloth rustle.
"Click time" is the transient of the last event.

New pieces:

```
latch      .15  K(.002,.8,[1800,3000,4600],.015); Th(.002,200,130,.05,.6)
shellIn    .15  K(0,.6,[2600,4200],.012); Mo(0,.002,[[U(700,800),.04,.5],[U(1500,1700),.03,.4]]); Th(0,230,150,.04,.55)
rnd        .08  K(.001,.6,[3400,5200,7000],.008); Mo(0,.0005,[[U(1500,1700),.015,.35]]); Th(0,330,260,.02,.2)
pumpBack   .20  M(0,.20,[900,1800,3000,4600],.012); Th(0,200,140,.04,.4); B(0,.002,.4,hp=1800)
pumpFwd    .24  M(0,.22,[700,1500,2600,4200],.014); Th(0,160,90,.07,.7); B(0,.002,.5,hp=1500)
boltUp     .12  K(0,.7,[2200,3600,5200],.012); Th(0,240,180,.03,.4)
boltBack   .24  M(0,.16,[800,1700,2900,4400],.012); Th(0,210,150,.04,.4); B(0,.002,.4,hp=1800)
boltFwd    .24  M(0,.18,[700,1500,2600,4200],.014); Th(0,160,90,.07,.7); B(0,.002,.5,hp=1500)
boltDown   .22  K(0,.9,[2000,3300,4800],.014); Th(0,170,100,.06,.7); Mo(0,.002,[[U(800,900),.05,.5],[U(1700,1800),.04,.5]])
cylOpen    .30  K(.002,.8,[2800,4400,6300],.012); S(.01,.06,U(1800,2200),U(1200,1500),2,.5,.5);
                Mo(.07,.002,[[U(1000,1100),.05,.6],[U(2300,2500),.035,.5]]); Th(.07,260,180,.05,.5)
ejectRod   .80  S(0,.12,1400,2400,2,.5,.6); then 6 casing clinks, i = 0..5 at t = .14 + sum of U(.05,.09) (last at most .68):
                Mo(t,.0006,[[U(3300,3700),.03,.6],[U(5200,5800),.02,.4]], 1 - .1 i); Th(t,180,120,.03,.3)
cylClose   .50  K(0,.9,[2400,3900,5600],.015); Mo(0,.002,[[U(850,950),.05,.7],[U(1800,1900),.04,.6],[U(3000,3100),.03,.4]]);
                Th(0,170,100,.07,.7); then 6 spin ticks K(t,.2,[4200],.004) at t = .08, .12, .17, .23, .30, .38
ventHiss   .50  B(0,.07,.7,hp=3000,lp=9000)
cellOut    .30  Th(0,200,120,.05,.7); K(0,.7,[2000,3400,5400],.015); Mo(0,.002,[[U(580,620),.05,.6]])
cellIn     .30  Th(0,150,90,.07,.85); K(0,.8,[1800,3000,4800],.02)
chargeWhine .75 Z(0,.5,300,2400,.3,.75,6,.02)                    # rising whine
readyDing  .35  Z(0,.5,1900,1900,1,.35,0,0); Z(.01,.25,2850,2850,1,.30,0,0); K(0,.4,[3000,4800],.008)
rocketSlide .85 S(0,.8,U(600,800),U(1100,1400),1.2,.55,.55); Mo(0,.003,[[U(380,420),.08,.4]]);
                seat at .80: Th(.80,120,70,.1,.9); K(.80,.7,[1500,2400,3800],.02); Mo(.80,.003,[[U(380,420),.08,.6],[U(900,1000),.05,.5]])
breechLock  .30 K(0,.9,[2200,3600,5400],.015); Th(0,150,80,.08,.8); Mo(0,.002,[[U(800,900),.06,.7],[U(1700,1800),.045,.6]]);
                second click at .18: K(.18,.6,[3000,4800],.01)
```

| File | Length | Stage 1 | Stage 2 | Stage 3 | Last click |
|---|---|---|---|---|---|
| `reload_pistol` | 1.30 | rus 0.00 (.06); magRel 0.12 (.16); magOut 0.16 (.20); magDrop 0.48 (.06) | magIn 0.70 (.26), seat click 0.755 | slideBack 0.96 (.24), slideFwd 1.06 (.25) | 1.086 (needs <= 1.18) |
| `reload_revolver` | 2.60 | cylOpen 0.20 (.24); ejectRod 0.60 (.20), casings spawn at 0.60 | rnd at 1.30, 1.42, 1.54, 1.66, 1.78, 1.90 (.20 each) | cylClose 2.05 (.26), its spin ticks run to 2.43 | 2.43 (needs <= 2.48) |
| `reload_smg` | 1.70 | rus 0 (.06); magRel 0.15 (.16); magOut 0.20 (.20); magDrop 0.55 (.06) | magIn 0.95 (.26), seat 1.005 | slideBack 1.30 (.24), slideFwd 1.40 (.25) | 1.426 (needs <= 1.58) |
| `reload_shotgun` | 3.20 | rus 0 (.06); latch 0.12 (.16) | shellIn at 0.45, 0.83, 1.21, 1.59, 1.97, 2.35 (.22 each) | pumpBack 2.62 (.24), pumpFwd 2.80 (.25) | 2.80 (needs <= 3.08) |
| `reload_ar` | 2.00 | rus 0 (.06); magRel 0.20 (.16); magOut 0.26 (.20); magDrop 0.80 (.06) | magIn 1.145 (.26), seat 1.20 | slideBack 1.47 (.24), slideFwd 1.574 (.25) | 1.60 (needs <= 1.88) |
| `reload_sniper` | 3.00 | boltUp 0.20 (.22); boltBack 0.45 (.24); magRel 0.85 (.16); magOut 0.90 (.20); magDrop 1.30 (.06) | magIn 1.75 (.26), seat 1.805 | boltFwd 2.20 (.25); boltDown 2.50 (.26) | 2.50 (needs <= 2.88) |
| `reload_plasma` | 2.20 | ventHiss 0.10 (.30); cellOut 0.15 (.40) | cellIn 1.00 (.45); chargeWhine 1.05 (.20, rises to 1.80) | readyDing 1.80 (.30) | 1.80 (needs <= 2.08) |
| `reload_rocket` | 2.80 | rus 0 (.06); latch 0.20 (.30) | rocketSlide 0.60 (.35; seat at 1.40) | breechLock 2.30 (.35); second click 2.48 | 2.48 (needs <= 2.68) |

Each stage is its own clearly different sound (click, slide, clack) so the player hears the reload progress. The
revolver's magazine-style pieces are never used; the shotgun's six `shellIn` are one per shell, matching the 0.38 s
spacing in section 2 (`0.4 + 6 x 0.38 + 0.5 = 3.18`, rounded to 3.2).

### 4.5 Other sounds

| File | Length | Recipe |
|---|---|---|
| `empty_click` | 0.09 | `dry` (4.7; hammer on empty chamber); heavy guns (shotgun, sniper, rocket) play it at `PlaybackSpeed 0.8` |
| `equip_light` | 0.25 | `K(0,.7,[2600,4200],.01); S(.01,.12,U(2000,2400),U(3000,3400),2,.4,.4); Th(.12,200,140,.04,.4); K(.13,.5,[3000,4800],.008)` (Pistol, Revolver, SMG) |
| `equip_heavy` | 0.40 | `S(0,.2,U(900,1200),U(1500,1900),1.5,.55,.5); K(.2,.8,[1600,2600,4000],.02); Th(.2,180,100,.07,.8); K(.26,.5,[2800,4400],.01)` (Shotgun, Assault Rifle, Sniper, Rocket) |
| `equip_plasma` | 0.45 | `Z(0,.5,400,1800,.12,.25,0,0); K(.30,.5,[2000,3400],.01); Z(.30,.3,2400,2400,1,.08,0,0)` |
| `hit_tick` | 0.06 | `hit` (4.7; the hit marker sound; body) |
| `hit_head` | 0.22 | `hitH` (4.7; headshot) |
| `impact_concrete` | 0.37 | 4.8 |

### 4.7 Foley pieces (each rendered into its own buffer of the given length, then finished as a foley piece)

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
Where a piece is mixed with a rate other than 1 (`magDrop` at `U(0.9, 1.1)`), resample it with `Rs`.

### 4.8 `impact_concrete` (0.37 s; `fb = U(0.85, 1.2)`)

```
Nz(0, dur .016, HP, 3600 -> 3600, Q .7, amp 1,   atk .0002, dec .0018)   # crack
Nz(0, dur .15,  BP, 2700 fb -> 1100, Q 1, amp .7, atk .0004, dec .022)    # gritty body
Sn(0, dur .10, 190 fb -> 90, tau .02, amp .3, atk .0005, dec .022)        # small thump
Ck(.012, dur .30, rate U(110,170), tau .08, 2000..7000 Hz, amp .22, decay .0007..003)   # crumbs
Nz(.004, dur .30, HP, 4200 -> 4200, Q .7, amp .07, atk .012, dec .07)     # dust breath
```

`Nz` is the `N` filter (4.1) with an exponential cutoff sweep `f0 (f1/f0)^(i/n)` over the layer, level-compensated by
`0.87 sqrt((sr/2)/bw)` with `bw = fc` for LP, `fc/Q` for BP and `sr/2 - fc` for HP; envelope is a linear attack then an exponential decay.
`Sn` is a sine gliding `f1 + (f0 - f1) exp(-t/tau)` with the same envelope. `Ck` is as in 4.1. End: normalise to -1 dBFS and fade the
last 12% with a squared curve.

### 4.9 Sound objects in Roblox

All gun sounds are played by clients; the server never plays one, so the shooter never hears a late copy. `SoundGroup "Guns"`
(Volume 1) holds them all. A sound with an empty id is skipped silently.

| Sound | Where | Volume | Rolloff (min, max) | PlaybackSpeed | Voices |
|---|---|---|---|---|---|
| Own shot | 2D (parent `SoundService`) | 0.8 pistol, 0.85 revolver, 0.65 SMG, 0.9 shotgun, 0.7 AR, 1.0 sniper, 0.7 plasma, 1.0 rocket | n/a | 0.95 to 1.05 | the "own voices" column in 4.2, used in turn |
| Remote shot | 3D at the muzzle (`from`) | 1.0 | `InverseTapered`: 8, 300 (400 for the Sniper and the Rocket) | 0.95 to 1.05; times 0.9 beyond 150 studs | one shared pool of 10; at most 12 starts per second, nearest first |
| Reload, own | 2D, when `Reloading` becomes true | 0.55 | n/a | 1.0 (fixed: timing matters) | 1 |
| Reload, others | 3D at their `Handle`, from the attribute signal | 0.6 | 4, 50 | 1.0 | 1 per player |
| Empty click | 2D, once per press on an empty gun | 0.6 | n/a | 0.95 to 1.05 (0.8 base for heavy guns) | 1 |
| Equip | 2D (own) or 3D (others) | 0.5 | 4, 40 | 0.97 to 1.03 | 1 |
| Hit tick or head | 2D, own, on the hit remote | 0.5 | n/a | 0.97 to 1.03 | 2 |
| Impact | 3D at the hit, within 80 studs | 0.6 | 4, 70 | 0.88 to 1.12 | pool of 4, at most 6 starts per second |
| Rocket in flight | the rocket `Root`, `Looped` | 0.6 | 6, 120 | 1.0 | at most 2 playing |
| Rocket explosion | 3D at the point | 1.0 | 10, 450 | 0.95 to 1.05 | 2 |

If the local player swaps guns or dies mid-reload, `:Stop()` the reload sound.

---

## 5. FX numbers

Everything is drawn by each client from pools made once at start-up in a local folder `workspace.GunFx`. The server sends
no effect parts and no shot ever creates an Instance (holes and casings are pooled too). Every effect part has all
decoration flags off (`CanCollide, CanTouch, CanQuery, CastShadow = false`, except the casings' collision, section 5.6).
Hidden pool members have `Transparency = 1` (parts) or `Enabled = false` (lights, beams). Never destroy a pool member.

The remote that carries a shot to the other clients is `(gunId, from, to, normal?, hit?)` as in v1 section 2.0, and
the pellets of a shotgun shot arrive as a list of up to 4 `(to, normal, hit)` entries (one remote call per shot).

### 5.1 Muzzle flash

A rig is three Anchored Neon parts: `Core` (Ball), `PlateA` and `PlateB` (the same plate turned 90 degrees to form a
four-point star from the side and a cross from behind). On each shot, with `s = U(0.8, 1.15)` and a random roll 0 to 90 degrees:

```lua
local base = CFrame.lookAt(muzzlePos, endPos) * CFrame.Angles(0, 0, roll)
core.CFrame = base
plateA.Size = Vector3.new(0.04, h * s, len * s);  plateA.CFrame = base * CFrame.new(0, 0, -len * s / 2)
plateB.Size = plateA.Size;  plateB.CFrame = base * CFrame.Angles(0, 0, math.pi / 2) * CFrame.new(0, 0, -len * s / 2)
```

| Gun | Core (ball diameter) | Plate h x len | Life (s) | Light range, brightness | Colours |
|---|---|---|---|---|---|
| Pistol | 0.30 | 0.32 x 0.55 | 0.050 | 9, 3.0 | core 255,240,200; plates 255,180,80 (T 0.15); light 255,190,110 |
| Revolver | 0.40 | 0.50 x 0.90 | 0.060 | 12, 4.0 | same |
| SMG | 0.30 | 0.30 x 0.50 | 0.035 | 8, 2.5 | same |
| Shotgun | 0.55 | 0.60 x 1.10 | 0.070 | 14, 4.5 | same |
| Assault Rifle | 0.38 | 0.42 x 0.80 | 0.035 | 12, 4.0 | same |
| Sniper Rifle | 0.45 | 0.50 x 1.40 | 0.060 | 14, 4.5 | same |
| Plasma Gun | 0.50 | 0.50 x 0.70 | 0.080 | 12, 3.5 | core 140,255,215; plates 60,230,180; light 80,255,200 |
| Rocket Launcher | 0.80 | 0.90 x 1.60 | 0.080 | 20, 5.0 | warm as the Pistol, plus the backblast puff (5.7) |

Every life is shorter than the gun's interval (SMG 0.035 < 0.0714, Assault Rifle 0.035 < 0.100, Plasma 0.08 < 0.1667),
so a held auto gun flickers instead of glowing.
**Light pool.** There is one global pool of **6** `PointLight`s (`Shadows = false`), shared by muzzle flashes, rocket
flight lights and explosions; so at most 6 lights are ever lit. A request takes a free light; if none is free it takes the
oldest, in priority order: explosion, own flash, rocket flight, nearest remote flash. Remote flash parts show within
250 studs and take a light only within 60 studs. **6 rigs** (1 own, 5 remote), 18 parts.

### 5.2 Tracer (warm yellow-white, never red)

A pooled `Beam` between two Attachments parented to `workspace.Terrain`, no texture, no part.

| Property | Value |
|---|---|
| `Color` | `ColorSequence(255,200,120 -> 255,246,220)`: warm tail, white-hot head |
| `Transparency` | `NumberSequence{(0, 1), (0.35, 0.55), (1, 0.05)}` |
| `Width0` / `Width1` | 0.02 / head width from the table |
| `FaceCamera`, `Segments` | true, 4 |
| `LightEmission`, `LightInfluence` | 1, 0 |
| `CurveSize0`, `CurveSize1` | 0, 0 |

| Gun | Streak length L (studs) | Head width | Base speed (studs/s) |
|---|---|---|---|
| Pistol | 4 | 0.08 | 450 |
| Revolver | 5 | 0.09 | 520 |
| SMG | 4 | 0.07 | 520 |
| Shotgun (up to 4 of the 8 pellets drawn) | 3 | 0.06 | 380 |
| Assault Rifle | 6 | 0.09 | 600 |
| Sniper Rifle | 10 | 0.11 | 900 |
| Plasma Gun | see 5.3 | | |
| Rocket Launcher | none (the rocket is the visual) | | |

**Life is at most 0.11 s** (the plan caps tracers at 0.12 s). For a ray of length `d`: `life = clamp((d + L) / baseSpeed, 0.03, 0.11)`,
the effective speed is `(d + L) / life`, so a 500 stud Sniper shot flies at 4,640 studs/s and a 20 stud Pistol shot at 450.
Every `RenderStepped`, with `dir = (to - from).Unit` and `t` the time since the shot:

```lua
local front = t * speed                              -- the head starts at the muzzle, so life = (d + L) / speed lets the tail leave the end
local headDist = math.min(d, front)
local tailDist = math.min(d, math.max(0, front - L))   
head.WorldPosition = from + dir * headDist;  tail.WorldPosition = from + dir * tailDist
-- when tailDist >= d: disable the beam, return it to the pool
```

Pool of **24** beams (48 Attachments). When empty, reuse the oldest. Remote tracers are drawn only when `from` or `to` is within
400 studs, and at most 16 remote tracers per second in total (nearest first). Fallback if an untextured Beam does not render on a
test phone: an anchored Neon `Part` `0.07 x 0.07 x L`, colour 255,236,180, Transparency 0.2.

### 5.3 Plasma bolt

The Plasma Gun is hit-scan (damage is done on the server at once), the bolt is a cosmetic pooled sprite that fits the same 0.11 s cap.

| Piece | Spec |
|---|---|
| `Core` | Ball, 0.30, Neon, 170,255,225 |
| `Glow` | Ball, 0.70, Neon, 60,255,190, Transparency 0.65 |
| `Trail` | Beam between two Attachments on `Core` 3 studs apart along the path; `Width0 0.28`, `Width1 0`, colour 80,255,190 -> 20,150,130, Transparency `{0: 0.1, 1: 1}`, `LightEmission 1`, `FaceCamera true` |
| Flight | `life = clamp((d + 3) / 260, 0.05, 0.11)`; moved from the muzzle to the end, the same loop as 5.2 |
| End | `Burst`: a Neon Ball 0.9 at the hit point, Transparency 0.3 -> 1 and size 0.9 -> 1.8 in 0.15 s (one tween); and `PlasmaSparks` Emit(8) (5.4) |

Pool of 10 bolts (30 parts, 10 beams) and 8 bursts. No light on the bolt (the muzzle flash already has the cyan light).

### 5.4 Impact (where a ray ends)

One Attachment `ImpactFx` in `workspace.Terrain` holds four `ParticleEmitter`s (`Sparks`, `Dust`, `Puff`, `PlasmaSparks`), all
`Enabled = false`, `Rate = 0`, `LockedToPart = false`. For each impact set
`ImpactFx.WorldCFrame = CFrame.lookAt(pos, pos + normal) * CFrame.Angles(-math.pi / 2, 0, 0)` (so its +Y is the normal) and `:Emit(n)`.
Already emitted particles stay where they are, so one attachment serves every impact.

| Property | `Sparks` | `Dust` | `Puff` (body hit) | `PlasmaSparks` |
|---|---|---|---|---|
| Texture | `rbxasset://textures/particles/sparkles_main.dds` | `rbxasset://textures/particles/smoke_main.dds` | smoke_main.dds | sparkles_main.dds |
| Color | 255,236,180 -> 255,150,60 | hit part colour lerped 60% toward 150,140,125 | 96,104,72 (dull zombie green) | 140,255,215 -> 30,200,150 |
| LightEmission / LightInfluence | 1 / 0 | 0 / 1 | 0 / 1 | 1 / 0 |
| Size (0 to 1) | 0.14 -> 0 | 0.3 -> 1.1 | 0.25 -> 0.6 | 0.16 -> 0 |
| Transparency | 0 -> 0.3 | 0.55 -> 1 | 0.3 -> 1 | 0 -> 0.3 |
| Lifetime (s) | 0.12 to 0.28 | 0.35 to 0.6 | 0.18 to 0.3 | 0.15 to 0.35 |
| Speed | 14 to 28 | 2 to 5 | 3 to 6 | 12 to 24 |
| SpreadAngle | 40, 40 | 25, 25 | 30, 30 | 50, 50 |
| Acceleration | 0, -50, 0 | 0, 1.5, 0 | 0, -4, 0 | 0, -30, 0 |
| Drag | 5 | 3 | 4 | 4 |
| Orientation | VelocityParallel | FacingCamera | FacingCamera | VelocityParallel |

`:Emit` counts per gun and surface (zero cost without a hit):

| Gun | Hard surfaces (metal, car, pole) Sparks / Dust | Other (concrete, brick, asphalt) Sparks / Dust | Soft (wood, fabric, sand, grass) Dust | Body Puff |
|---|---|---|---|---|
| Pistol | 12 / 0 | 5 / 2 | 3 | 3 |
| Revolver | 16 / 0 | 8 / 3 | 4 | 4 |
| SMG | 6 / 0 | 3 / 1 | 2 | 2 |
| Shotgun (per pellet, 4 nearest pellets) | 5 / 0 | 2 / 1 | 1 | 2 |
| Assault Rifle | 12 / 0 | 5 / 2 | 3 | 3 |
| Sniper | 24 / 0 | 12 / 4 | 6 | 5 |
| Plasma | `PlasmaSparks` 8 (any surface) | 8 | 8 | `PlasmaSparks` 3 |

**Caps.** At most **20 `:Emit` calls per second** in total: 12 reserved for the own gun, 8 for others (nearest first); when over the cap, skip
Dust first, then Sparks. No dust on a hit part inside a Humanoid model.

### 5.5 Bullet holes and scorch marks

A pool of **30** parts (anchored discs, reused first-in first-out): when a new hole is needed, the oldest is moved and reset. At
most 10 new holes per second (extra impacts get FX only). A hole needs a hit part that is anchored, not inside a Humanoid
model, or Terrain. Never on moving parts.

| Kind | Size (thickness, diameter) | Colour, Material | Life | Fade |
|---|---|---|---|---|
| Bullet hole (every gun but Plasma, Rocket) | 0.02, `s` = U(0.13, 0.17) (Sniper 0.22, Revolver 0.18, Shotgun 0.12 each, 3 holes per shot at most) | 22,20,18 SmoothPlastic | 8 s | last 1.5 s tween `Transparency 0 -> 1` |
| Plasma scorch | 0.02, 0.5 | Neon 60,255,190 tweened to 20,36,32 over 1.2 s (it ends up looking black) | 6 s | last 1.5 s |
| Rocket scorch | 0.02, 7 | 18,16,15 SmoothPlastic | 12 s | last 2 s |

CFrame: `CFrame.lookAt(pos + normal * 0.012, pos + normal * 2) * CFrame.Angles(0, rad(90), 0)` (the cylinder's axis lies along the normal).

### 5.6 Shell casings (own player only)

A pool of **8**, the only unanchored FX part: `CanCollide = true`, `CanQuery = false`, `CanTouch = false`, `CastShadow = false`,
`Massless` false, a custom `CollisionGroup "Casings"` that collides only with the default group. Hidden members are Anchored at
(0, -500, 0). Start at `EjectionPort.Eject.WorldCFrame`, velocity
`AssemblyLinearVelocity = R * U(6, 9) + Up * U(6, 9) + B * U(0, 2) + rootPart.AssemblyLinearVelocity`, spin each axis U(-25, 25),
life 1.2 s then back to the pool.

| Gun | Size | Colour, Material | Cadence |
|---|---|---|---|
| Pistol | 0.05 x 0.05 x 0.12 | BRASS | every shot (4 per s x 1.2 s = 5 alive) |
| SMG | 0.05 x 0.05 x 0.12 | BRASS | every 2nd shot (7 per s x 1.2 s = 8, at the cap) |
| Assault Rifle | 0.05 x 0.05 x 0.18 | BRASS | every 2nd shot (5 per s = 6 alive) |
| Shotgun | 0.09 x 0.09 x 0.30 | SHELL_RED | on the pump, at 0.46 s after the shot (1 per shot) |
| Sniper | 0.06 x 0.06 x 0.28 | BRASS | on the bolt, at 0.55 s after the shot |
| Revolver | 0.05 x 0.05 x 0.14 | BRASS | none per shot; at 0.60 s into the reload (the `ejectRod` push) `min(6, shots fired)` casings at once from `Eject`, velocity `Up * U(1, 3)` only |
| Plasma, Rocket | none | | |

### 5.7 Rocket launch, flight and explosion

**Launch (own and remote, at the muzzle).** Muzzle flash (5.1) plus the backblast: from the `Backblast` attachment, `Smoke`
emitter `Emit(10)` (smoke_main, size 0.8 -> 3, lifetime 0.5 to 0.9, speed 8 to 16 along the launcher's back, spread 35, colour
200,190,180 -> 120,116,112, transparency 0.4 -> 1) and `Sparks` `Emit(6)`. The warhead parts go invisible (section 1.9).

**Flight** (a visual per live rocket, 6 parts, section 1.9; plus 2 emitters on its `Trail` attachment, and 1 light from the pool for
at most 2 rockets within 80 studs):

| Emitter | Rate | Lifetime (s) | Speed | Size | Colour | Other |
|---|---|---|---|---|---|---|
| `Smoke` | 36 | 0.8 to 1.2 | 0 to 1 | 0.9 -> 3.2 | 190,184,176 -> 90,88,90 | Transparency 0.35 -> 1, Drag 2, RotSpeed -40 to 40, `LightInfluence 1`, smoke_main.dds |
| `Flame` | 60 | 0.12 to 0.20 | 8 to 12 (back) | 1.0 -> 0 | 255,220,140 -> 255,100,30 | `LightEmission 1`, `LightInfluence 0`, sparkles_main.dds |

The flight light is `PointLight` 255,170,80, range 14, brightness 3. The rocket visual and the trail are removed at the explosion
(the particles already emitted fade out on their own).

**Explosion** (a pool of 3 rigs, reused oldest first; it plays at the server's explosion point, the same remote as hits):

| Piece | Spec |
|---|---|
| `Fireball` | Ball, Neon 255,200,100; size 3 -> 18 over 0.20 s (Quad Out); Transparency 0.1 -> 1 |
| `Ring` | thin Cylinder (0.2 thick) along the surface normal, SmoothPlastic 255,230,190; diameter 4 -> 30 over 0.30 s; Transparency 0.4 -> 1 |
| `Smoke` burst | `Emit(14)`: size 6 -> 16, lifetime 1.4 to 2.2, speed 4 to 10, colour 190,176,160 -> 70,66,64, Transparency 0.3 -> 1, `LightInfluence 1` |
| `Sparks` burst | `Emit(30)`: speed 30 to 60, lifetime 0.3 to 0.7, Acceleration (0, -80, 0), colour 255,236,180 -> 255,150,60 |
| `Dust` burst | `Emit(10)` as 5.4 |
| Light | from the pool, top priority; `PointLight` 255,170,80, range 40, brightness 6 -> 0 over 0.35 s, `Shadows = false` |
| Scorch | rocket scorch hole (5.5) if the surface is anchored |
| Shake | section 3.2 |

The blast does not use a Roblox `Explosion` instance (damage is the server's splash maths).

### 5.8 Pool sizes and the worst case

| Pool | Size | Instances |
|---|---|---|
| Flash rigs | 6 | 18 parts |
| Flash lights (shared with rocket and explosion) | 6 | 6 lights |
| Tracer beams | 24 | 24 beams, 48 attachments (plus 20 on the plasma bolts, 8 on rocket trails, 2 on explosions) |
| Plasma bolts, bursts | 10, 8 | 30 parts, 10 beams, 8 parts |
| Bullet holes and scorch | 30 | 30 parts |
| Casings | 8 | 8 parts |
| Impact emitter | 1 | 1 attachment, 4 emitters |
| Explosion rigs | 3 | 3 x (2 parts, 2 emitters) |
| Rocket visuals | 8 | 48 parts, 16 emitters |
| **Total ever alive** | | **about 150 parts, 78 attachments, 34 beams, 26 emitters, 6 lights** (client-only; not part of the 160-part held-gun line in section 1.0, which counts only the parts of held guns in Workspace) |

**Worst case: six players, all firing SMGs** (14 shots/s each, 84 shots/s in the world):

| Resource | Count | Why |
|---|---|---|
| Flash rigs lit | 6 of 6, about 3 on average | each flash lasts 0.035 s of every 0.0714 s (49%) |
| Lights lit | at most 6 | the light pool |
| Muzzle flash updates per second | 14 own + at most 12 remote | remote flash cap 12 per second, nearest first |
| Tracers alive | at most 2 own + 2 remote (about 4) of 24 | `ceil(0.11 x 14) = 2` own; 16 remote per second x 0.11 s |
| `:Emit` calls per second | at most 20 | 12 own + 8 remote |
| Bullet holes | 30 alive, at most 10 new per second | pool |
| Casings | at most 8 | pool, own only, every 2nd shot |
| Sound starts per second | at most 14 own + 12 remote + 6 impact | the voice pools |
| Sounds playing at once | about 5 own + 10 remote + 4 impact + 2 other = 21 | pools |
| Instances created per shot | 0 | all pooled |

Under six SMGs only about 12 of 70 remote shots a second get a flash, 16 a tracer and 12 a sound (about 17%): the remote fire looks and sounds
sparser than the real rate, and that is accepted for the frame rate (own fire is always complete).

Six Rocket Launchers: each fires once per 2.8 s, so about 2 launches per second world-wide; at most 8 rockets in flight (server cap), 3 explosion rigs,
the light pool as above.

---

## 6. HUD and phone controls

Everything is a `ScreenGui` `GunHud` (`ResetOnSpawn = false`, `IgnoreGuiInset = true`, `DisplayOrder = 5`), built with `Frame`,
`TextLabel` and `UICorner`/`UIStroke`; no images. Coordinates are pixels from the top-left corner of the screen; `W`, `H` are the
`ScreenGui.AbsoluteSize`; `safe` is the display cutout from `GuiService:GetSafeZoneOffsets()`
(`left, right, top, bottom`, 0 on devices without a notch). Fonts: `GothamBold` for numbers and buttons, `Gotham` for names.

### 6.1 Crosshair (all devices)

At the screen centre (on phones, at the centre of the camera view). Four ticks, each 8 x 2 px, colour 255,244,220,
Transparency 0.15, with a 1 px black outline (`UIStroke`, Transparency 0.6). The distance from the centre to the inner end
(gap) is `gap = clamp(5 + 4 x currentSpreadDeg, 5, 30)` px, where `currentSpreadDeg` is the same value the server's shot uses
(the table in section 2 plus the bloom). It updates at most 30 times a second with a 0.08 s tween. Plasma ticks are 140,255,215.
The Sniper and the Rocket Launcher also show a 2 px centre dot. Hidden when no gun is held.

### 6.2 Hit marker

Four diagonal ticks around the centre (an X shape with a 7 px hole in the middle), thickness 2 px, shown on `Remotes.Hit`
for the player's own shots:

| Event | Length | Colour | Shown | Sound |
|---|---|---|---|---|
| Body hit | 10 px | 255,255,255 | 0.12 s, then fades | `hit_tick` |
| Headshot | 14 px | 255,196,72 | 0.22 s | `hit_head` |
| Kill | 16 px | 255,140,50 | 0.30 s | `hit_head` at PlaybackSpeed 0.85 |

Transparency tween 0 -> 1 over the shown time. Each hit restarts it. A shotgun volley shows one marker (the best of its pellets).

### 6.3 Ammo panel and weapon name

A rounded panel, 148 x 62 px, Frame colour 16,14,14, Transparency 0.55, `UICorner 10`, `UIStroke` 1 px 255,214,150 Transparency 0.75.
Inside (all text `TextXAlignment = Right`, 8 px padding):

| Element | Spec |
|---|---|
| Weapon name | y 4 to 20, `Gotham` 13 px, uppercase ("ASSAULT RIFLE"), the gun's accent colour: Pistol 200,200,200; Revolver 210,214,220; SMG 230,150,60; Shotgun 200,150,100; Assault Rifle 190,170,130; Sniper 130,150,100; Plasma 90,255,200; Rocket 230,170,50 |
| Magazine | y 20 to 52, `GothamBold` 30 px, colour 240,232,214 (`"24"`) |
| Reserve | `"/ 120"`, `GothamBold` 18 px, colour 170,164,154, to the right of the magazine number on the same baseline |
| Reload bar | y 56 to 60, width 132, track 255,255,255 Transparency 0.85; fill 255,226,150, grows over the gun's reload time |

When a gun is equipped, the name tweens from scale 1.1 and the panel stroke flashes 0.4 -> 0.75 over 0.15 s.

| State | Rule | Look |
|---|---|---|
| Normal | magazine above the low threshold | as above |
| Low ammo | `mag <= ceil(magSize x 0.25)`: Pistol 3, Revolver 2, SMG 8, Shotgun 2, Assault Rifle 8, Sniper 2, Plasma 10 (Rocket: only when 0) | magazine text 255,176,60 (amber, never red) pulsing `Transparency 0 <-> 0.45` on a 0.8 s sine |
| Empty magazine | `mag == 0`, `reserve > 0` | magazine text `"EMPTY"` (18 px, amber, pulsing) and the RELOAD button pulses amber (below) |
| No ammo | `mag == 0` and `reserve == 0` | text `"NO AMMO"` 150,146,140; RELOAD disabled (Transparency +0.4); the FIRE button still plays the empty click |
| Reloading | server `Reloading` attribute true | magazine text 170,164,154; the reload bar runs; FIRE disabled |

### 6.4 Touch buttons (phones)

The two obstacles are rectangles in absolute screen pixels, and the layout is a pure function of them:

- `J`: the jump button, read from `PlayerGui.TouchGui.TouchControlFrame.JumpButton` (`AbsolutePosition`, `AbsoluteSize`). If it is
  missing, fall back to the estimate used by `Sprint.client.luau`: small screens `J = (W - 95, H - 90, 70 x 70)`, large screens
  `J = (W - 170, H - 210, 120 x 120)` (these are estimates; the live rectangle always wins).
- `RUN`: the project's own RUN button (made by `roblox/src/client/Sprint.client.luau`), read from its live `AbsolutePosition` and
  `AbsoluteSize`. If it does not exist yet, compute it with the real `SprintLogic.runButtonRect(J.x, J.y, J.w)`:
  `s = max(48, round(0.6 J.w))`, `gap = max(8, round(0.1 J.w))`, rectangle `(J.x - gap - s, J.y - gap - s/2, s, s)`. For `J.w = 70` that is
  a 48 px square at `(J.x - 56, J.y - 32)`: **it sits beside the jump button, and its bottom is 16 px below `J.y`.** For `J.w = 120`: 72 px
  at `(J.x - 84, J.y - 48)`.

Hide the default Backpack hotbar on touch. All buttons: fill 28,24,22 Transparency 0.45, `UIStroke` 2 px 255,214,150 Transparency 0.2,
labels `GothamBold` 240,232,214. Pressed: fill 255,214,150 Transparency 0.6 and scale 0.94 over 0.05 s. Disabled: Transparency +0.4.

**`HudLayout.place(W, H, safe, J, RUN)`** returns the rectangles `{FIRE, RELOAD, SWAP, PANEL}`, all pixels, `{x, y, w, h}`:

```
fs  = clamp(round(J.w * 1.08), 64, 96)          -- FIRE size: 76 at J.w 70, 96 at 120
rs  = clamp(round(J.w * 0.86), 56, 72)          -- RELOAD size: 60 at J.w 70, 72 at 120
FIRE.right   = RUN.x - 12                        -- left of RUN, 12 px gap
FIRE.bottom  = min(J.y + J.h + 3, H - safe.bottom - 8)
FIRE.top     = FIRE.bottom - fs ;  FIRE.left = FIRE.right - fs
RELOAD.right = FIRE.left - 12 ;  RELOAD.bottom = FIRE.bottom ;  RELOAD = rs x rs
SWAP (56 x 56).right = RELOAD.right ;  SWAP.bottom = RELOAD.top - 12
PANEL (148 x 62).right = W - safe.right - 12 ;  PANEL.bottom = RUN.y - 12
```

| Button | Size (px) | Label |
|---|---|---|
| FIRE | 76 (64 to 96) | "FIRE" 15 px |
| RELOAD | 60 (56 to 72) | "RELOAD" 12 px |
| SWAP | 56 x 56, `UICorner 12` | "SWAP" 11 px |
| Ammo panel | 148 x 62 | section 6.3 |

Nothing in the cluster sits above or beside the jump button: FIRE sits left of RUN (which is left of J), RELOAD and SWAP continue
leftward and upward, and the ammo panel sits above RUN. The touch targets are all at least 56 px. `safe` comes from
`GuiService:GetSafeZoneOffsets()` (the display cutout; the top bar inset is separate and not used here).

The function is tested with Lune and uses the real `SprintLogic.runButtonRect` to build `RUN` for each case. The test asserts that every
rectangle is inside `[safe.left, W - safe.right] x [safe.top, H - safe.bottom]`, that every width and height is at least 56, that no
two of FIRE, RELOAD, SWAP, PANEL, `J` and `RUN` overlap, and that FIRE, RELOAD and SWAP are separated from RUN and J by at least 12 px
(FIRE to RUN is exactly 12). Cases: 800 x 360, 844 x 390 with insets 47 / 47 / 21, 960 x 432, and the large-screen jump button
(`J.w = 120`, for example 1024 x 768). If `FIRE.top` would fall under `safe.top + 8` (a very short screen) the sizes shrink,
never below 56.

Worked example 1, 800 x 360, no insets. `J = (705, 270, 70)`. `RUN = runButtonRect(705, 270, 70)`: `s = max(48, round(42)) = 48`,
`gap = max(8, round(7)) = 8`, so `RUN = (649, 238, 48)`: x 649 to 697, y 238 to 286.

| Rect | x range | y range | Check |
|---|---|---|---|
| FIRE 76 | 561 to 637 | 267 to 343 | 12 left of RUN; 68 left of J; bottom = min(343, 352) = 343 |
| RELOAD 60 | 489 to 549 | 283 to 343 | 12 left of FIRE |
| SWAP 56 | 493 to 549 | 215 to 271 | 12 above RELOAD |
| Ammo panel | 640 to 788 | 164 to 226 | 12 above RUN (RUN.y 238); right edge 788 = 800 - 12 |

No pair overlaps: FIRE and RUN are separated horizontally by 12 (637 to 649); the panel is separated from RUN vertically by 12 (226 to 238);
the cluster's x range 489 to 637 is also well right of the thumbstick (`x > 0.45 W = 360`).

Worked example 2, 844 x 390, insets L 47, R 47, B 21. `J = (749, 300, 70)` (the default estimate, used only for the arithmetic: Roblox
places the real jump button inside the safe area). `RUN = (693, 268, 48)`: x 693 to 741, y 268 to 316.

| Rect | x range | y range | Check |
|---|---|---|---|
| FIRE 76 | 605 to 681 | 285 to 361 | 12 left of RUN; bottom = min(373, 390 - 21 - 8 = 361) = 361 |
| RELOAD 60 | 533 to 593 | 301 to 361 | 12 left of FIRE |
| SWAP 56 | 537 to 593 | 233 to 289 | 12 above RELOAD |
| Ammo panel | 637 to 785 | 194 to 256 | 12 above RUN (RUN.y 268); right edge 785 = 844 - 47 - 12 |

All inside the safe area (x 47 to 797, y 0 to 369), no overlaps.

**Behaviour.**

- FIRE: a touch that begins on FIRE owns that finger. Semi-automatic guns fire once per touch began; automatic guns fire while the finger is down.
  Firing stops when the finger lifts (even if it slid off the button), on unequip, death, a reload, `WindowFocusReleased`, and when the GUI is disabled.
  The same finger sliding rotates the camera: `delta px x 0.22` degrees per pixel (scaled by the user's camera sensitivity), applied as per-frame
  deltas (section 3.1 rules) so firing and aiming need only one thumb, at most 25 degrees in one frame.
- RELOAD: a tap; ignored if the magazine is full, a reload is in progress, or there is no reserve.
- SWAP: a tap cycles to the next gun in the Backpack (slot order).
- PC: left mouse fires (hold for auto guns), R reloads, 1 to 9 and scroll wheel swap; the panel is at the bottom right with 24 px margins, and no on-screen buttons.

---

## 7. Deliberately cheap or left out (cheap Android phone)

- **No meshes, textures or decals**: only primitives. The Backpack guns cost nothing; held guns are at most 26 parts, all with `CastShadow = false`.
- **Neon only where it must glow**: the Plasma Gun, flashes, plasma bolts and the explosion fireball (all short-lived and pooled). Bloom stays cheap; no other part glows.
- **At most 6 lit lights** in the whole gun FX (one pool), all `Shadows = false`. A local light on the map's fire (map notes) is untouched.
- **Zero Instances per shot**: pools for flashes, tracers, bolts, holes, casings, explosions. Emitters are shared (one `ImpactFx` attachment).
- **Caps per second** (section 5.8): 12 remote flashes, 16 remote tracers, 20 emits, 10 holes, 12 remote shot sounds, 6 impact sounds.
- **Distance culling**: remote flash and tracer only within 250 and 400 studs; remote lights only within 60; impacts sounds within 80.
- **Remote players** get no hand kick, no casings, no pump or bolt animation, no reload animation (only its sound), no ammo cell glow update.
- **No animations at all** (no `AnimationTrack`); the only motion is the `RightGrip` weld kick and the simple part slides of the pump and the bolt (own only).
- **Sound** is baked: the echo is part of each file (no reverb send, no `EqualizerSoundEffect`); mono 44.1 kHz Vorbis, about 3 to 45 KB each.
- **Quality ladder** (client, checked every 2 s on the average frame time): above 28 ms, step 1: turn off remote flash lights, step 2: stop remote tracers
  and all `Dust`, step 3: own casings and bullet holes off. Go back up one step after 6 s below 20 ms.
- **Left out**: aim-down-sights and scope zoom, bullet drop and travel time (all non-rocket guns are hit-scan), wall penetration and ricochet,
  blood and decals on zombies, dropped magazines as props, weapon inspect, per-shot spread growth, kill-cam, a bolt-action or pump reload that can be cancelled shell by
  shell (the Shotgun reload is all-or-nothing), shell physics beyond 8 casings, per-zombie hit reactions.

---

## 8. Consistency checks (for the reviewer)

| Gun | Interval (s) | Flash life | Hand-kick T | Shot sound | Voices | Cycle end | Reload (s) | Reload file | Last click | Steady recoil | Cap |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Pistol | 0.250 | 0.050 | 0.12 | 0.60 | 3 | 0.04 | 1.3 | 1.30 | 1.086 | 1.6 | 3.0 |
| Revolver | 0.625 | 0.060 | 0.30 | 0.90 | 2 | 0.30 | 2.6 | 2.60 | 2.43 | 4.2 | 6.0 |
| SMG | 0.0714 | 0.035 | 0.06 | 0.30 | 5 | 0.03 | 1.7 | 1.70 | 1.426 | 1.1 | 3.5 |
| Shotgun | 0.90 | 0.070 | 0.35 | 1.00 | 2 | 0.76 | 3.2 | 3.20 | 2.80 | 5.1 | 7.0 |
| Assault Rifle | 0.100 | 0.035 | 0.07 | 0.45 | 5 | 0.04 | 2.0 | 2.00 | 1.60 | 1.2 | 3.5 |
| Sniper Rifle | 1.25 | 0.060 | 0.45 | 1.60 | 2 | 0.90 | 3.0 | 3.00 | 2.50 | 6.1 | 8.0 |
| Plasma Gun | 0.1667 | 0.080 | 0.08 | 0.40 | 3 | 0.12 | 2.2 | 2.20 | 1.80 | 0.6 | 2.5 |
| Rocket Launcher | 0.50 min | 0.080 | 0.50 | 1.20 | 1 | 0.40 | 2.8 | 2.80 | 2.48 | 7.0 | 9.0 |

- Every flash life, hand-kick T and mechanical cycle is shorter than the interval (the Rocket's T equals its 0.50 minimum interval, and its real interval is the 2.8 s reload); every reload file length equals the reload time, and its last click is at least 0.12 s before the end.
- Rate to interval: Pistol 4.0 -> 0.250, Revolver 1.6 -> 0.625, SMG 14 -> 0.0714, Shotgun 1.1 -> 0.909 (rounded to 0.90), Assault Rifle 10 -> 0.100, Sniper 0.8 -> 1.25, Plasma 6 -> 0.1667.
- Hits to kill (120 HP, body): 5, 3, 8, 2 (close), 6, 1, 4, and 1 for the rocket (160 direct).
- Muzzle reach (3D palm to muzzle, then plus the assumed 2.3 head to palm): Pistol 0.94 / 3.24, Revolver 1.63 / 3.93, SMG 1.99 / 4.29, Shotgun 2.90 / 5.20, Assault Rifle 2.79 / 5.09, Sniper 3.06 / 5.36, Plasma 1.87 / 4.17, Rocket 3.03 / 5.33; all under 5.5.
- Lengths: Pistol 1.1, Revolver 1.7, Plasma 2.2, SMG 2.8, Shotgun 4.0, Assault Rifle 4.0, Sniper 4.3, Rocket 4.65.
- Max parts per gun: Pistol 21, Revolver 18, SMG 21, Shotgun 21, Assault Rifle 24, Sniper 26, Plasma 21, Rocket 17 (limit 40).
