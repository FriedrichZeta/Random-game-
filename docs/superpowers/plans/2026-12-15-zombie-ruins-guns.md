# Zombie Ruins Guns Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** The 8 chest weapons become real, good-looking, good-sounding, good-feeling guns that a player can fire, reload and swap, on phone and PC.

**Architecture:** Pure data and maths in `src/shared/Logic` (Lune-tested). Server `GunService` owns ammo, fire-rate, hit-scan and damage (the client only asks to fire). Client `GunClient` owns input, recoil (per-frame deltas only), muzzle/tracer/impact FX, HUD and sounds. The chest's `ChestResult` hands the weapon to a player as a `Tool`.

**Tech Stack:** Rojo 7.7.1, Luau, Lune (tests), Selene, Open Cloud (publish + audio upload), ffmpeg (libvorbis) for sounds. The v1 code in git history (commit 53d7047: `roblox/src/{client/GunClient,client/GunFx,server/GunService,shared/Guns,shared/SoundIds}.luau`, `roblox/tools/sounds/*`, spec `2026-12-14-roblox-gun-polish.md`) is a reference, not a requirement. The user judged v1 guns "ugly, no sound, red tracer, not realistic": quality and realism are the point.

**Spec:** `docs/superpowers/specs/2026-12-15-zombie-ruins-map-design.md` (map). Look/sound/feel notes: `docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md` (Task 1).

## Global Constraints

- Weapons (names exact, from `ChestLogic`): Pistol, Revolver, SMG, Shotgun, Assault Rifle, Sniper Rifle, Plasma Gun, Rocket Launcher. Everyone spawns with a Pistol.
- No key in the repo; publish only via `roblox/tools/publish.sh`; commit by path; do not push.
- Phone first: one FIRE button, a RELOAD button, safe-area aware, must not overlap the jump or RUN buttons. PC: left mouse fire, R reload, 1–9 / scroll to swap.
- Camera recoil: apply per-frame deltas only, never read back and write the camera CFrame.
- Server decides ammo, fire rate, hits and damage. Reject shots faster than the weapon's rate (small tolerance) and origins far from the character.
- FX budget (six players firing): at most 6 light flashes alive at once, pooled parts, no per-shot allocation beyond the pool, tracers ≤ 0.12 s. No red tracer: warm yellow-white streak.
- Sounds: synthesised offline, uploaded with Open Cloud (asset ids in `SoundIds.luau`; if an id is missing or moderation fails, the game still runs silent without errors).
- Plasma Gun may glow cyan-green (sci-fi); Rocket Launcher has splash damage and a short arming/flight, other guns are hit-scan; Shotgun fires 8 pellets.
- Keep the map's Lighting values in `default.project.json` unchanged.

## Review Focus

- Shooting through the map's walls and rubble (ray must respect collidable geometry).
- Two players using the chest and swapping guns: ammo of each gun kept, no duplicate tools.
- Reloading while swapping or dying; firing with 0 ammo; auto-fire stuck on after releasing.
- Phone: FIRE/RELOAD button overlaps; recoil accumulation; frame rate with a full-auto SMG.
- Rocket splash hurting the shooter through walls; rocket never exploding.

### Task 1: Look, sound and feel notes (designer)
**Files:** Create `docs/superpowers/specs/2026-12-15-zombie-ruins-guns-look.md`.
- [ ] Per weapon: primitive-part model table (real proportions, palette, grips, muzzle, ejection), stats (dmg, rate, mag, reserve, reload s, range, spread, pellets), recoil numbers, sound recipe (layers, pitch, length), FX numbers, HUD look. Plus shared FX (muzzle flash, tracer, impact dust/sparks, bullet holes, casings, rocket trail, plasma bolt) with pool sizes.
- [ ] Each model ≤ 40 parts; the 8 recognisably different at a glance on a phone.

### Task 2: Data, logic, models, chest grant
**Files:** `src/shared/Guns.luau`, `src/shared/GunModels.luau`, `src/shared/Logic/GunLogic.luau`, `tests/GunLogic.spec.luau`, `src/server/Loadout.server.luau`, edit `Chest.server.luau`.
- [ ] `GunLogic`: fire-interval check, ammo/reload state machine, spread cone sampling, pellet fan, rocket splash falloff.
- [ ] Tool builders for all 8 guns exactly per Task 1 notes; Loadout gives Pistol on spawn and the won weapon on `ChestResult` (replace same-slot, keep ammo per gun).

### Task 3: Shooting, damage, client feel
**Files:** `src/server/GunService.server.luau`, `src/client/GunClient.client.luau`, `src/client/GunFx.luau`, `src/client/GunHud.client.luau`, `src/shared/Logic/Recoil.luau`, tests.
- [ ] Server fire/reload/hit logic with validation; target dummy (a few static `Humanoid` dummies tagged `Zombie` placed outside the clearance zones) to test on.
- [ ] Client input (phone buttons + PC), recoil, FX pools, HUD (ammo, name), hit marker.

### Task 4: Sounds
**Files:** `tools/sounds/make_sounds.py`, `tools/sounds/upload_sounds.py`, `src/shared/SoundIds.luau`.
- [ ] Synthesise shot/reload/empty/equip/hit sounds per Task 1 recipes, upload with Open Cloud, record ids, wire into client. Silent fallback.

### Task 5: Docs and finish
- [ ] TESTING.md gun checklist, README note, final review, publish.
