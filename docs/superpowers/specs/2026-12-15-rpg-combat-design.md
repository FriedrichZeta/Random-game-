# Untitled RPG — combat vertical slice (design)

Game: fantasy medieval RPG, realistic look, 12 players per server. Core loop (whole game): fight enemies, get EXP and loot, upgrade gear, fight bosses, open new areas. **This slice: combat first**, on a test arena, published to the existing place 13069732622 (universe 4566514367), replacing the Sky/Zombie builds there. The zombie code stays in `roblox/`; the abandoned obby plan stays in docs.

## Slice scope
1. **Player combat** (phone-first, PC too): 3-hit sword combo (tap ATTACK again inside the combo window), a dodge roll with brief invulnerability and a stamina cost, health and stamina bars, a hit-stop and camera shake on a hit, knock-back on enemies, a death screen with a 5 s respawn at the arena's safe spot.
2. **Enemies** (server AI): Bandit Grunt (melee, telegraphed 0.6 s wind-up, shield-less) and Bandit Archer (ranged, keeps distance, arrow projectile with visible travel, 1.0 s draw-back). Aggro range, leash, retreat, simple obstacle avoidance via PathfindingService only if blocked (direct approach otherwise). Cap 24 live enemies per server.
3. **Progression:** EXP per kill, levels 1–10 (curve in a pure module), +max health, +damage per level, a level-up effect and message, a small coin drop that auto-collects. No gear yet, but `Gear` slots exist in the data model (weapon, armour) for the next slice.
4. **Test arena:** a walled stone courtyard about 160×160 studs: cobblestone floor, torches, banners, a few barrels and crates, enemy spawn pits at the edges, a safe spawn zone with a sign, a training dummy. Realistic dusk-to-evening lighting (warm torch lights flicker, soft fog, Future lighting), not dark: the user said the zombie map was too dark, so keep the arena readable.
5. **HUD:** health bar, stamina bar, EXP bar with the level, ATTACK and DODGE buttons placed from the real jump button rectangle (safe-area aware, no overlap with jump), floating damage numbers, enemy health bars above enemies.

## Hard constraints
- **Server authority:** damage, health, stamina, EXP, cooldowns and hit detection are decided on the server; the client only sends "attack" and "dodge" requests with timestamps; every request is validated (type, rate, state: not dead, not mid-action).
- **Hit detection:** a server arc test (range, half-angle, a ray against the world to block through-wall hits) on the swing's active frames; one hit per target per swing.
- **Animation without Studio:** no uploaded animation assets exist, so all character animation is procedural (CFrame offsets on the Motor6Ds, driven on the client for the local player and mirrored for others via a replicated `Action` attribute and tick). Enemy rigs are built from parts with procedural limb motion. Keep the part count per enemy under 40.
- **Performance:** 12 players + 24 enemies on a cheap phone: enemy AI at 10 Hz on the server, no per-frame Instance creation on the client (pools for damage numbers, arrows, hit sparks), at most 6 dynamic lights alive (torches share a pool), under 4,000 parts in the arena, StreamingEnabled on.
- **No audio assets** (the earlier uploaded gun sounds all failed to load): the game ships silent in this slice; a `Sfx` module stub with empty ids lets a later task add sounds.
- No API key anywhere in the repo; publish only through `roblox-rpg/tools/publish.sh` (copy of the zombie project's script; same URL and IDs; check.sh runs first).
- Realism target (within primitives and materials): PBR-style materials (Cobblestone, Slate, Wood, Metal, Fabric) with colour variation, soft shadows, Atmosphere haze, Bloom on fires, believable proportions.
