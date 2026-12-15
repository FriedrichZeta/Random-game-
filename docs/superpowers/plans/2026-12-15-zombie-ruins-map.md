# Zombie Ruins map: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A detailed, phone-smooth ruined-city wave arena (~300×300 studs) for a Roblox zombie game, built from Parts in code and published without Studio.

**Architecture:** A Rojo project in `roblox/`. A pure `RuinsLayout` module produces a list of part specs from a seed (tested with Lune). A server script turns the specs into Parts. A client script runs the flicker, dust and lighting mood. Each task builds and publishes so the player can look at it on the phone.

**Tech Stack:** Luau, Rojo 7.7.1, Lune 0.11.2, Selene 0.28.0, Roblox Open Cloud.

**Spec:** `docs/superpowers/specs/2026-12-15-zombie-ruins-map-design.md`

## Global Constraints

- Everything lives under `roblox/`. The web game is not touched.
- Layout: `roblox/src/shared` → ReplicatedStorage.Shared, `roblox/src/server` → ServerScriptService.Server, `roblox/src/client` → StarterPlayer.StarterPlayerScripts.Client. `.server.luau` = Script, `.client.luau` = LocalScript, `.luau` = ModuleScript.
- Pure modules (`roblox/src/shared/Logic/*.luau`) use no Roblox globals and require nothing. Lune tests live in `roblox/tests/*.spec.luau`, auto-discovered by `roblox/tests/run.luau`. Each spec returns `function(t)` with `t.describe`, `t.it`, `t.expect(v).toBe/toBeNear/toBeBetween`.
- `roblox/tools/install.sh` downloads tools into `roblox/.tools/` (git-ignored):
  - Lune 0.11.2: `https://github.com/lune-org/lune/releases/download/v0.11.2/lune-0.11.2-linux-x86_64.zip`
  - Selene 0.28.0: `https://github.com/Kampfkarren/selene/releases/download/0.28.0/selene-0.28.0-linux.zip`
  - Rojo 7.7.1: the release zip, falling back to `cargo install rojo --version 7.7.1 --locked`. A binary may already be at `/root/.cargo/bin/rojo`.
  
  Selene uses a hand-written `roblox.yml` (the API dump can't be fetched through the proxy).
- `roblox/tools/check.sh` runs the Lune tests, `selene src` and `rojo build -o build/place.rbxl`. It must pass before every commit.
- `roblox/tools/publish.sh` runs check, then `POST https://apis.roblox.com/universes/v1/4566514367/places/13069732622/versions?versionType=Published` with `Content-Type: application/octet-stream`. The proxy injects the key: **send no key header, and never write a key or placeholder into the repo.**
- The project file must include the core services: Workspace, Players, Lighting, ReplicatedStorage, ServerScriptService, ServerStorage, StarterGui, StarterPack, StarterPlayer (with StarterPlayerScripts and StarterCharacterScripts), SoundService and TextChatService. Without them the place loads wrong.
- Arena: 300×300 studs centred on the origin, ground top at y = 0. The edges are closed by ruins and rubble walls at least 14 studs high; the player must not be able to walk out.
- Markers:
  - 4–6 invisible, anchored, CanCollide false Parts named `ZombieSpawn` in folder `workspace.Markers`, each inside an alley or gap at the arena edge;
  - one `PlayerBase` Part at the centre, in the same folder;
  - a SpawnLocation inside the base.
- Budget: the map is under 5,000 parts; at most 12 PointLight/SpotLight in total; Fire/Smoke/ParticleEmitter on at most 12 sources. `Workspace.StreamingEnabled = true`. Every Part is Anchored, and the small decorative ones use `CanCollide=false, CanQuery=false, CanTouch=false`.
- Players can walk every street between the base and every `ZombieSpawn`: there is a clear path at least 8 studs wide.
- Commits are made by path (`git add -- roblox/ ... && git commit -- roblox/ ...`). Messages end with the session's Co-Authored-By and Claude-Session lines.
- The look notes (Task 1) are binding for colours, materials and lighting values.

## Review Focus

1. **Walking out of the arena or into the void.** Gaps between edge ruins are closed; jumping onto rubble can't get a player over the wall. Pinned by a `RuinsLayout` edge-closure test (Task 2) and the phone checklist.
2. **Getting stuck.** No collidable rubble pins a player against walls in narrow gaps. Walkable paths are at least 8 studs wide, which the path test pins in Task 2.
3. **Phone frame rate at night** with fires, smoke and fog. Caps are pinned by a budget test in Task 2; the phone checklist covers smoothness.
4. **Z-fighting or flicker on the ground** from overlapping cracked-asphalt slabs and puddles. Puddles and cracks use distinct y-offsets (look notes); the checklist covers it.
5. **Spawning inside geometry.** The SpawnLocation and every `ZombieSpawn` sit on open ground with 6 studs of clear space. Pinned by a clearance test in Task 2.

---

### Task 1: Designer look notes

**Files:** Create `docs/superpowers/specs/2026-12-15-zombie-ruins-look.md`

Write exact numbers for:
- **Lighting:** ClockTime, Ambient, OutdoorAmbient, Brightness, EnvironmentDiffuse/Specular, ExposureCompensation, Atmosphere (Density, Offset, Color, Decay, Glare, Haze), ColorCorrection, Bloom, SunRays, and `Lighting.Technology` (set in the project file).
- **Ground:** asphalt slabs and cracks, craters, potholes, puddles (Glass or SmoothPlastic with Reflectance), sidewalks and broken kerbs, with materials, colours and y-offsets that avoid z-fighting.
- **Buildings:** 4–5 ruined building types, each with size ranges, wall thickness, window holes, broken top edges (stepped and wedged), exposed floor slabs, steel I-beams and rebar, interior walk-in ground floors, materials and colours.
- **Rubble kit:** concrete chunks, slabs, beams, rebar bundles, brick piles, glass shards. Give size ranges, how they are rotated and how they cluster.
- **Wrecks:** a burnt car (about 20 parts), a crashed bus, a sandbag barricade, barrels, a dumpster, a fallen street light, a dead traffic light.
- **Fire and smoke:** Fire, Smoke and ParticleEmitter settings with built-in textures only, plus the flicker curve for PointLights.
- **Base:** sandbag ring, floodlight, crates.
- **Dust:** ambient dust and ash in the air near the player (one client emitter).
- **Edge walls:** collapsed blocks stacked to at least 14 studs.
- **Zombie alleys:** darker, narrower and foggier.

Keep the whole thing under the budget and give a part estimate. Commit: "Zombie Ruins: look notes".

### Task 2: Toolchain, layout and map build

**Files:**
- Create `roblox/` skeleton:
  - `default.project.json`, `selene.toml`, `roblox.yml`, `.gitignore`;
  - `tools/install.sh`, `tools/check.sh`, `tools/publish.sh`;
  - `tests/run.luau`;
  - `README.md` and `TESTING.md`.
- Create `roblox/src/shared/Logic/RuinsLayout.luau`, `roblox/tests/RuinsLayout.spec.luau`.
- Create `roblox/src/server/BuildMap.server.luau` and `roblox/src/shared/MapKit.luau`, which builds parts from specs.

**Interfaces:**
- Produces: `RuinsLayout.generate(seed:number, cfg) -> {parts:{PartSpec}, lights:{LightSpec}, fx:{FxSpec}, markers:{zombie:{Vec}, base:Vec, spawn:Vec}, walk:{{Vec}}}`.
  - `PartSpec = {kind, pos, size, rot:{x,y,z} (degrees), color:{r,g,b}, material:string, shape:"Block"|"Wedge"|"CornerWedge"|"Cylinder", collide:boolean}`.
  - `LightSpec = {pos, kind:"point"|"spot", color, range, brightness, flicker:boolean}`.
  - `FxSpec = {pos, fire:boolean, smoke:boolean, sparks:boolean}`.
  - `walk` is a set of walkable lines from the base to each zombie spawn.
  - `cfg` comes from the look notes.

- [ ] Step 1: Write `RuinsLayout.spec`:
  - the same seed gives the same output;
  - `#parts < 5000`, `#lights <= 12` and `#fx <= 12`;
  - 4–6 zombie markers, each within 25 studs of the arena edge;
  - the base is within 20 studs of the centre;
  - every collidable part's footprint stays clear of each `walk` line by 4 studs (8-stud path);
  - the spawn and every zombie marker have 6 studs of clearance from collidable parts;
  - the edge closure: walking out of the 300×300 square crosses collidable parts at least 14 studs tall at every point of the perimeter, sampled every 2 studs.
  
  Run `check.sh`. Expected: FAIL.
- [ ] Step 2: Implement `RuinsLayout` following the look notes. Run `check.sh`. Expected: PASS.
- [ ] Step 3: Implement `MapKit` and `BuildMap.server`:
  - parts go into `workspace.Map/{Ground,Buildings,Rubble,Wrecks,Edge}` and markers into `workspace.Markers`;
  - Lighting values per the look notes;
  - lights and fx attached to their parts.
- [ ] Step 4: Run `check.sh`, then `publish.sh`. Expected: HTTP 200 and a version number.
- [ ] Step 5: Write the `TESTING.md` Task 2 checklist: walk the whole arena; is it smooth? does it look ruined, not blocky? can you get out anywhere? do you get stuck anywhere? Plus screenshots.
- [ ] Step 6: Commit "Zombie Ruins: map".

### Task 3: Atmosphere and living details

**Files:** Create `roblox/src/client/Mood.client.luau` and `roblox/src/shared/Logic/Flicker.luau`; create `roblox/tests/Flicker.spec.luau`.

**Interfaces:**
- Produces: `Flicker.sample(t:number, seed:number) -> number`, which returns a value between 0.55 and 1.0 and is smooth at 60 fps (it changes by at most 0.12 per 1/60 s).

- [ ] Step 1: Write `Flicker.spec`:
  - the range holds over 10,000 samples;
  - the change per frame stays within 0.12;
  - different seeds give different curves.
  
  Run. Expected: FAIL.
- [ ] Step 2: Implement `Flicker` and `Mood.client`:
  - fire lights flicker on the client;
  - the ambient dust and ash emitter follows the camera;
  - one dead street light buzzes and flickers;
  - fog thickens slightly near the zombie alleys;
  - parts tagged in CollectionService are found when they stream in.
- [ ] Step 3: Run `check.sh`, then `publish.sh`, and write the `TESTING.md` Task 3 checklist.
- [ ] Step 4: Commit "Zombie Ruins: mood".
