# Street crime: look spec

Companion to `2026-12-13-street-crime-design.md`. This is what the coder builds from. Sizes are in metres, colours are hex, angles are radians. Four parts: the dead pose (1), the police uniform (2), the coin pile (3) and cop gunfire (4); screenshot angles for review are in 5.

The mood: dusk Metro City, warm sky, neon and gold accents. Crime must read at a glance and stay cheap. Bodies are quiet (no blood, no wounds), loot glows gold, police are dark blue and their shots are hot orange so the player can tell who is shooting at them.

## 0. How the crowd draws a person (read first)

Read from `metro/townsfolk.js` (`npcMake`, `npcInstFill`) and `enemies/bodies.js` (`NPC_GL`, `npcObc`, `npcIMake`):

- A person is `n.g` (root `Group`, `scale` = size, `position`, `rotation.y` = yaw) plus five light pose objects. `npcInstFill` copies `n.g.matrix` into the instance matrix, so **any root rotation, position and scale on `n.g` reaches the GPU for free**. Set `n.g.rotation.order = 'YXZ'` once so yaw stays the outer turn and a pitch (`rotation.x`) tips the body over its own side axis.
- The model front is **+z** (`face = atan2(dx, dz)` in the walk code). The model origin is at the **feet**, y up, about 1.75 m tall at scale 1 (scale 0.94 to 1.06).
- Pose slots copied per frame: `legL/legR.rotation.x` (swing, shader bends knees), `armL/armR.rotation.x` (swing, negative = forward, the elbow bends with it), `armL/armR.rotation.z` (raise or spread, in `iP1.x/y`), `head.rotation.y` (turn). Nothing else.
- Colour array `n.col` (Float32Array(20), five vec4 attributes `iC0..iC4`): `[skin rgb, flags | shirt rgb, pack.r | pants rgb, pack.g | hair rgb, pack.b | cap rgb, unused]`.
  - Slot 0 = skin (rgb) + flag bits (w). Slot 1 = shirt and sleeves. Slot 2 = trousers (and the dress). Slot 3 = hair. Slot 4 = **cap** colour. The `w` of slots 1 to 3 is the backpack colour.
  - Flag bits: 1 dress, 2 cap, 4 hair, 8 long hair, 16 backpack, 32 bare upper arms, 64 bare forearms. Shoes, eyes and mouth are fixed colours in the shader.
  - A cap (bit 2) shows the cap region; hair (bit 4) without a cap shows the hair top; with hair bit 4 clear the hair is hidden whether or not there is a cap. So a cop is bit 2 only.
- Drawing is one instanced mesh (two on computers). A dead body is still one instance, so **dead bodies and foot cops add no draw calls**.

## 1. Dead pose

The body is a root rotation of `n.g` plus small limb offsets. No new geometry, no shader change.

### 1.1 Final lying pose

| Part | Value |
|---|---|
| Root pitch `n.g.rotation.x` | **-1.5708** (on the back, face up) for 70% of deaths; **+1.5708** (face down) for 30%. With the front at +z, -90 degrees tips the head backwards and the face points up. Verify with screenshot 5.1: if the face is down for the "on the back" case, flip both signs |
| Yaw `n.g.rotation.y` | keep the yaw the person had at death plus a random `rand(-.5, .5)`. Better: face the shooter (`yaw = atan2(sx - x, sz - z)` for a falling-backward body), so the person falls away from where the shot came from |
| Roll `n.g.rotation.z` | `rand(-.12, .12)` (a little crooked) |
| Height `n.y` | ground `+ 0.13 * scale`. The pivot is at the feet, so a body lying flat would sink into the pavement; the lift is about the chest half-depth (0.13 m is a start value: tune by eye on screenshot 5.1 so the back just touches the ground). Check the head and hips do not clip the kerb |
| Left leg `legL.rotation.x` | 0.20 |
| Right leg `legR.rotation.x` | -0.15 |
| Left arm swing `armL.rotation.x` | -0.25; spread `armL.rotation.z` = 0.55 (reading: positive = outward for the left arm, negative = outward for the right arm, since the wave pose sets `armR.rotation.z = -0.25 + ...`; verify in screenshot 5.1 and flip both signs if the arms cross the chest) |
| Right arm swing `armR.rotation.x` | 0.30; spread `armR.rotation.z` = -0.75 |
| Head turn `head.rotation.y` | `rand(-.5, .5)` |

Random per person (not per frame) so a row of bodies does not look cloned. Colours and flags are unchanged: a dead person keeps their own outfit (cops keep the uniform).

### 1.2 Fall (0.6 s)

Run from the moment health hits 0, `t = 0..0.6` s, `k = t / 0.6`:

- One continuous curve, `rotation.x = final * f(k)`, with `f(k) = 1.04 * s(k / 0.85)` for `k < 0.85` where `s(u) = u * u * (3 - 2 * u)` (so `f(0.85) = 1.04` exactly), and `f(k) = 1.04 - 0.04 * (k - 0.85) / 0.15` for `0.85 <= k <= 1` (`f(1) = 1`). Both branches give 1.04 at `k = 0.85`, so there is no snap; the body overshoots by 4% and settles back (a small thump).
- Height: `y = ground + 0.13 * scale * k` (so the feet stay on the ground while the body pitches; the lift follows the pitch).
- Limbs lerp from their walking pose to the lying offsets over the same time with the same `k`.
- While falling, no walking swing and no speech bubble (`n.sp.visible = false`).
- A hit while dying adds nothing (it cannot die twice).

### 1.3 Lying and leaving (30 s)

- Lies still for **27 s** from the end of the fall.
- Then sinks into the pavement over **3 s**: `y -= 0.6 * (t / 3)` (linear; the body is about 0.35 m thick plus the 0.13 m lift, so it is fully below the pavement at about 2.4 s of the sink and the last 0.6 s shows nothing; nothing shows through the road because the road is opaque). No fade, no alpha, no extra material.
- Then the instance is removed (`n.g.visible = false`, `npcs.splice`, as the crowd does now).
- The shadow stays honest: the body casts a shadow while it lies there (instance `castShadow` is already on).
- On phones, dead bodies count in the same instance count. Do not add anything per body except the pose and the pile.

## 2. Police on foot: uniform and pose

Dark blue, tidy, with a flat cap, hands up in a pistol pose. No gun mesh, no badge mesh: the instance has no spare part, and foot cops must add no draw calls. The silhouette (cap, arms out in front, all dark) plus the orange muzzle flash (section 4) carries the gun.

### 2.1 Colour slots (`n.col`, `Float32Array(20)`)

Build with the same helper `C(hex) -> [r, g, b]` as `npcMake`.

| Index | Slot | Value |
|---|---|---|
| 0 to 2 | skin | `pick(NPC_SKIN)` (cops are as mixed as the crowd) |
| 3 | flags | **2** (cap on; dress off, hair off, long hair off, backpack off, upper and lower arms covered). `fl = 2` exactly |
| 4 to 6 | shirt and sleeves | `0x1d3466` (police blue; lighter than the trousers so the torso reads at dusk, but darker and more saturated than the civilian blue `0x3b6fb5` and `0x1e2a44` trousers, so you can tell them apart at 30 m) |
| 7 | pack.r | 0 |
| 8 to 10 | trousers | `0x0b1020` (almost black navy) |
| 11 | pack.g | 0 |
| 12 to 14 | hair (hidden; set anyway) | `0x111111` |
| 15 | pack.b | 0 |
| 16 to 18 | **cap** | `0x0a0f1e` |
| 19 | unused | 0 |

The accent: there is no accent slot (the backpack colour slot only draws when the backpack flag is on, which would add a backpack). So the accent is the **blue-black cap against a lighter shirt**, and the gold stays on the coin pile, not on the cop. If the leader later wants a gold badge it needs a shader change; out of scope.

The size: `g.scale.set(sc * 1.04, sc, sc)` with `sc = rand(1.0, 1.06)`: x is 4% wider than y and z (civilians use `x = sc * rand(.92, 1.08)`), so cops look slightly broader and a little taller than the average civilian.

### 2.2 Poses

Set per frame (they live in the same pose slots the walk animation writes):

| State | Pose |
|---|---|
| Walk or run toward the player | normal leg swing; arms low: `armR.rotation.x = -0.9`, `armL.rotation.x = -0.6`, both steady (no arm swing), `armL/R.rotation.z = 0.05` and `-0.05`. Head faces the player (`head.rotation.y = 0` and the body yaws toward the player) |
| Stop and shoot | legs still (0, 0); `armR.rotation.x = -1.50` (gun straight out, a little under horizontal), `armL.rotation.x = -1.35`, `armR.rotation.z = -0.08`, `armL.rotation.z = 0.10` (the two hands come together in front of the chest). Head still. A shot kicks the right arm: add `0.18 * kick` to `armR.rotation.x` where `kick` decays from 1 to 0 over 0.12 s |
| Wait at a door (player is inside) | standing: legs 0, `armR.rotation.x = -0.9`, `armL.rotation.x = -0.5`, with a slow head scan `head.rotation.y = 0.5 * sin(T * 0.8)` |
| Dead | the dead pose of section 1 with the cop colours |

## 3. Coin pile

One shared set of instanced meshes for all piles: **2 draw calls total, on computers and on phones**, whatever the number of piles.

### 3.1 Coins (draw call 1)

- One `THREE.InstancedMesh` of **coin discs**: `CylinderGeometry(0.075, 0.075, 0.022, TOUCH ? 6 : 10)`, capacity **9 coins x 24 piles = 216** instances (phone: 9 x 12 = 108). Set `frustumCulled = false` (as `npcIMake` does): the instanced bounding sphere sits at the origin, so far piles would otherwise pop in and out. Hard cap on live piles (`BALANCE` value); when full, the oldest pile is removed first.
- Material: `MeshBasicMaterial({color: 0xffffff})` registered `GLOW.reg(mat, 1.5)`. Unlit on purpose, so the coins are gold at dusk and at midnight (like the casino bulbs). Per coin colour through `setColorAt`:
  - normal: `0xf2c94c` (the same gold the ammo box bands use)
  - rich bonus: `0xffe27a` (brighter, for the 3 top coins of a rich pile)
  - cop pile: `0xdfe4ee` (silver) for 2 of the 7 coins
- Pile layouts (offsets from the pile centre in metres, `y` is height above ground; the pile sits on `groundAt(x, z) + 0.01`):

| Pile | Coins | Layout (x, y, z, tilt about x) |
|---|---|---|
| Small (5 to 40 coins) | 5 | base ring, y 0.011: (0.09, 0, 0), (-0.045, 0, 0.078), (-0.045, 0, -0.078); top, y 0.033: (0.0, 0, 0.0); y 0.055: (0.03, 0, 0.02) tilted 0.3 |
| Rich (60 to 150) | 9 | base ring of 6 at radius 0.16, y 0.011, angles every 60 degrees; middle 2 at y 0.033: (0.05, 0, 0), (-0.05, 0, 0.03); top 1 at y 0.055: (0, 0, 0) tilted 0.25. The 3 upper coins use `0xffe27a` |
| Cop (20 to 60) | 7 | ring of 5 at radius 0.13, y 0.011; 2 on top at y 0.033: (0.02, 0, 0), (-0.03, 0, 0.03). 2 of the 7 use `0xdfe4ee` |

  Each coin also gets a random yaw and a small random tilt of +/-0.08 so the pile is not tidy. The footprint of the pile is about 0.4 m across and 0.07 m high, close to the size of a dropped ammo box.
- Unused instances: scale 0 (or `mesh.count`, as the crowd does).

### 3.2 Glow (draw call 2)

- One `InstancedMesh` of a **crossed pair of vertical quads** (two `PlaneGeometry(0.7, 1.1)` at 90 degrees to each other, merged, bottom edge at the ground), capacity as above, one per pile.
- Material: `MeshBasicMaterial({map: flashT, color: 0xffc040, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide})`, `GLOW.reg(mat, 1.8)`. `flashT` is the existing soft radial sprite texture (renderer/world.js).
- Also set `frustumCulled = false` on this mesh. `side: THREE.DoubleSide` is required: with the default front-face culling one of the two crossed quads vanishes from some angles.
- Pulse the one shared material's `opacity` = `0.30 + 0.12 * sin(T * 3)` (one number for all piles; no per-pile cost). Do not add a point light.
- Effect: a soft gold column 1.1 m high that you can see from across a street at dusk, and from every side.
- Only piles within 60 m are drawn (set the instance scale to 0 beyond that on phones; nothing to do on computers).

### 3.3 Life

- Piles last 60 s. In the last 6 s the coins blink (scale 1 to 0.4 at 4 Hz); in the final 0.4 s they shrink to 0.
- Pickup: within 1.2 m (not in the car): glow burst `glow(pos + (0, 0.4, 0), 1.2, 0.25, 0xffd24a)`, `sfx.coin()`, message "+N coins". The coin sound is the existing `sfx.coin()` (audio.js); it plays on the UI bus.
- No bobbing, no spinning (they lie on the ground; the pickups in `update.js` hover at 0.6 m, but coins are not ammo).
- All piles removed on Wasted, busted, Zombie Night, leaving Metro City and `clearWorld`. Dispose the two geometries, two materials and (if the glow uses one) nothing else: there are no textures to free (`flashT` is shared and must not be disposed).

## 4. Cop gunfire

Reuse the existing helpers in `renderer/effects.js`; no new meshes, no new textures:

- `tracer(a, b, c)`: a pooled `THREE.Line`, 0.06 s life, colour `c`.
- `glow(pos, size, life, color)`: a pooled additive sprite (`flashT`), capped at `GCAP` (12 on phones, 24 on computers).
- `burst(pos, color, n, speed, life)`: pooled sparks, capped by `PCAP`.

### 4.1 One shot

| Part | Call | Value |
|---|---|---|
| Muzzle origin | | cop position + 1.25 m up (`n.y + 1.25 * scale`) + 0.5 m along the facing `(sin yaw, cos yaw)` + 0.12 m to the cop's right-hand side. Check with screenshot 5.4 that it leaves the hands, not the chest |
| Tracer | `tracer(origin, end, 0xff3a2a)` | hot red-orange. The player's tracer is cream `0xffe0a0`, or `0xff8a30` while fire ammo is lit (`fireLit()`), which is why the cop colour is redder than plain orange; always pass the colour explicitly. `end` = the hit point on the player, or the miss point (see 4.2) |
| Muzzle flash | `glow(origin, 0.55, 0.06, 0xffb050)` | on phones `0.45` |
| Hit on the player | the existing hit effects (hurt vignette, direction arc, `damage()`) | nothing new here |
| Miss | `burst(end, 0xffc060, TOUCH ? 3 : 6, 3, 0.25)` | sparks where the bullet landed: on a wall or on the ground within 1.5 m of the player |

### 4.2 Rhythm

- A burst of 3 shots 0.12 s apart, then a pause of 1.0 to 1.4 s (random), per cop. (Fewer in-flight tracers on phones: at most 3 cops.)
- Different cops start at different times: random start offset 0 to 0.8 s so they do not fire in a single volley.
- Miss points: pick a point near the player: `player + (rand(-1.2, 1.2), rand(0.1, 1.6), rand(-1.2, 1.2))`, then clip against the wall hit (use the same line-of-sight raycast). The tracer line goes from the muzzle to this point.
- Sound: `s3(origin, () => sfx.gun.p(), {ref: 4, roll: 1.2, dur: 0.5})` (`s3(pos, fn, o)` in `audio/mixer.js`). `sfx.gun` is a table of single-letter weapon voices (`p` pistol, `s`, `a`, ... and `droneShot`) that `audio/gun-voice.js` replaces with `gvPlay(k)`; none take a volume. Quietness comes from `s3`, a 3D panner (`ref` = distance at full volume, `roll` = roll-off), so far cops are quieter. `o.dur` must be set because `s3` otherwise holds the panner for 1.4 s. `droneShot` (as the drones use) is a lighter alternative if `p` is too loud with 6 cops. `s3` has its own voice cap (it drops the farthest), so no extra limiter is needed.

### 4.3 Budget

- On phones: at most 3 cops x 1 tracer + 1 glow per shot, 8 shots a second at most. Pools already exist (`trFree`, `gFree`).
- On computers: at most 6 cops. Same helpers, no new allocation.
- No decals, no smoke, no shell casings.

## 5. Screenshots for review

Use `serve` and `launch` from `tests/lib.mjs`. Desktop is 960x540 and phone is 844x390 with touch. Time of day: take every shot **at dusk** (the default dusk look) and one at midnight for 5.3 and 5.5 (unlit coins and glow must still read). Camera: the test hooks that already exist (`__duskBody.line(k, d, st)` puts townsfolk in a row, `P.pos` and `P.yaw` can be set in the test page) are enough; the coder will add small hooks for kill, pile and cop spawn.

| # | What | Angle and distance | Desktop 960x540 | Phone 844x390 | What the leader checks |
|---|---|---|---|---|---|
| 5.1 | Dead pose | Player 3 m away, camera height 1.6 m, yaw looking at a row of 3 bodies, one on its back, one face down, one mid-fall (take the mid-fall at t = 0.3 s by pausing the test) | yes | yes | face up on the back, hips and head not through the pavement, arms and legs spread and different on each body, no sliding. Mid-fall shows a smooth tip, not a snap |
| 5.2 | Dead: top-down | Camera 6 m up straight down on the 3 bodies | yes | no | the shape on the ground reads as a person (not a flat sheet), outfits keep their colours, shadow is under them |
| 5.3 | Coin piles | Camera 1.6 m high, 2 m from a small, a rich and a cop pile side by side, then again from 25 m down the street | yes | yes | coins are gold, rich is brighter, cop has silver coins; the gold column glow is visible from 25 m at dusk and at midnight; draws are 2 (`renderer.info.render.calls` delta) |
| 5.4 | Foot cop standing | 5 m from one cop, facing the player, at 90 degrees side view too | yes | yes | dark blue uniform, flat cap, arms straight out holding the pose, reads as police next to a civilian; side view shows the arms extended |
| 5.5 | Cop next to civilians | 12 m, a row of 4 civilians and 2 cops in the same frame | yes | yes | cops are clearly the dark ones at dusk; not mistaken for civilian blue |
| 5.6 | Firefight | Behind the player, over the shoulder at 3 stars, cops at 15 m shooting; take the shot while a tracer is visible | yes | yes | red-orange tracers (not cream), muzzle flash at the hands, miss sparks near the player; the screen is not flooded with glow |
| 5.7 | Cop dead | Cop lying 3 m away with a pile next to it | yes | yes | blue uniform on the ground, silver and gold pile beside it |
| 5.8 | Crowd budget | Wide shot, 20+ people, 6 cops, 3 bodies, 6 piles (phone: 3 cops) | yes | yes | draw-call count: crowd 1 (2 on computers) plus shadow, plus 2 for the piles, plus the pooled tracers and glows; frame time stays near the casino numbers |
| 5.9 | Body leaving | A body at t = 28 s and t = 29.5 s | yes | no | sinking, not popping; nothing stays on the ground after 30 s |

## 6. Numbers for `BALANCE.metro.crime` (look values)

Only the values this document defines; the design spec owns the rest.

- `bodyLie` 27 s, `bodySink` 3 s, `fallTime` 0.6 s.
- `pileLife` 60 s, `pileBlink` 6 s, `pileReach` 1.2 m, `pileMax` 24 (phones 12).
- `copBurst` 3 shots, `copShotGap` 0.12 s, `copPause` [1.0, 1.4] s.
