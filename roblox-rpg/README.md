# Training Yard (Roblox RPG combat slice)

Melee combat slice for the fantasy RPG: a three-hit combo, a dodge with i-frames, three skills with mana and
cooldowns (E, R, F), sprint, two
enemy types (Grunt and Archer), EXP, levels and coins, and a phone-friendly HUD, in a
walled training yard, plus Emberford, a safe town hub south of the yard where players
spawn, talk to townsfolk, take quests, trade at Mira's shop and buy weapons (Dagger, War Axe) at Garrick's Forge,
and Thornwood, a forest zone north of the yard with bandit camps, a fort and the Warden boss. This folder is a [Rojo](https://rojo.space) project. The zombie
game in `roblox/` is separate and untouched.

Spec: `docs/superpowers/specs/2026-12-15-rpg-combat-design.md`. Look notes (numbers for
the arena, models, animation, combat, HUD and FX):
`docs/superpowers/specs/2026-12-15-rpg-combat-look.md`. Town note:
`docs/superpowers/specs/2026-12-15-rpg-town-hub.md`. Skills note:
`docs/superpowers/specs/2026-12-15-rpg-skills.md`. Weapons note:
`docs/superpowers/specs/2026-12-15-rpg-weapons.md`. Save note:
`docs/superpowers/specs/2026-12-15-rpg-save-system.md`. World, people, quests and loot:
`docs/superpowers/specs/2026-12-15-rpg-world-and-content.md`. Low-poly style guide (palette, lighting,
every asset's shape and colour, part budget):
`docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md` (all at the repo root).

## Layout

| Path | What it is |
| --- | --- |
| `src/shared/Logic/` | Pure modules with no Roblox APIs, tested by Lune: CombatLogic (combo, stamina, dodge), Progression (EXP curve, damage), ArenaLayout, TorchPool, EnemyAi, RigData, RigMath, AnimClip, AnimData, HudLayout, FxBudget, RateLimit, ArrowMath, TownLayout, Shop, Skills, Weapons, SaveData, SoundConfig (every sound and its asset id), NpcRig, WorldLayout (Thornwood's land and props), Quests, Loot, Palette (the 30 colours every part uses), Shapes (the low-poly cone, tent, hex and gem shapes, the wedge direction and the shadow rule). |
| `src/shared/RigBuilder.luau` | Builds enemy rigs, the FX arrow and the player kit (sword, shield, armour) from RigData. |
| `src/shared/PartKit.luau` | Turns a layout's part list into Instances (used for the arena and the town). |
| `src/server/BuildArena.server.luau` | Builds `workspace.Arena`, the town's Terrain and `workspace.Town`, then sets `ArenaReady`. |
| `src/server/SaveService.luau` | DataStore saves: load with a session lock on join, autosave every 2 minutes, save on leave and on shutdown, defaults with saving off when the store is unavailable. |
| `src/server/Town.luau` | The townsfolk, their prompts, and the server side of both shops (Mira's goods, Garrick's weapons) and potions. |
| `src/server/Main.server.luau` | Starts Progress, Fighters and Enemies once the arena is ready. |
| `src/server/Fighters.luau` | Player combat: validated attack, dodge and skills, mana and cooldowns, hit tests, movement check, damage to players. |
| `src/server/Enemies.luau` | Pooled enemies (yard and Thornwood), their AI at 10 Hz, server-simulated arrows, the boss slam, the training dummy. |
| `src/server/LootService.luau` | Loot pickups on the ground and who takes them. |
| `src/server/Progress.luau` | EXP, levels and coins (kept in memory only), leaderstats. |
| `src/server/Net.luau` | The RemoteEvents under `ReplicatedStorage.Remotes`. |
| `src/client/` | Actions (input and prediction), Animator (procedural animation), Hud, Fx (pooled effects), Audio (pooled sounds and the ambience beds), TorchLights, Town (dialog, quests, shop window, townsfolk looking at you), World (place banner, quest tracker, boss bar). |
| `assets/sfx/` | The sound files (MP3). Not part of the place: `tools/upload_sfx.sh` uploads them. |
| `src/character/` | Empty `Animate` and `Health` scripts that replace Roblox's defaults. |
| `tests/` | Lune specs (`*.spec.luau`), run by `tests/run.luau`. |
| `tools/` | `install.sh` (Lune, Selene, Rojo into `.tools/`), `check.sh`, `publish.sh`, `upload_sfx.sh` (uploads `assets/sfx` and writes the ids into SoundConfig). |

## Workflow

```sh
tools/install.sh   # once
tools/check.sh     # tests, lint, build (build/place.rbxl); must pass before a commit
tools/publish.sh   # runs check.sh, then uploads build/place.rbxl as a new published version
```

`publish.sh` sends the place to Roblox Open Cloud (place 13069732622, universe
4566514367) through the session proxy, which adds the API key. No key is stored in this
repo. `Lighting.Technology` is set in `default.project.json`; `check.sh` fails if the
built XML is missing it.

## How it fits together

- **The server decides everything that matters:** damage, health, stamina, EXP, cooldowns
  and hits. Clients send `Attack(time)` and `Dodge(time, angle)`; the server checks the
  rate, the timestamp, the combo state and stamina, and answers `Rejected` when it says no.
- **State reaches clients as attributes** on each character or enemy model (`Action`,
  `ActionTick`, `ActionDir`, `StaminaValue`, `StaminaSpend`, `Health`, `MaxHealth`,
  `HitTick`, `FlinchTick`) and on the player (`Level`, `Exp`, `ExpInto`, `ExpNeed`,
  `Coins`). Every client poses every rig itself from those attributes.
- **Animation is procedural:** Motor6D transforms from the clips in AnimData, with no
  uploaded animations, meshes or images.
- **Sounds** are in `assets/sfx` and play on the client from pooled Sounds (sound note,
  `docs/superpowers/specs/2026-12-15-rpg-sound.md`). Each has an asset id in SoundConfig; one that is still 0 is
  skipped, so the game is silent until `tools/upload_sfx.sh` has run (it needs `ROBLOX_CREATOR_USER_ID` or
  `ROBLOX_CREATOR_GROUP_ID` for the experience's owner).
- **Nothing is created during play.** Enemies come from a pool in `ServerStorage`, and
  every effect (sparks, damage numbers, health bars, arrows, telegraphs, coins, level-up)
  comes from a pool made when the client starts.

## Decisions to know about

- The sword is welded to the right hand, not a Tool, so there is no equip step.
- Levels and coins are not saved; they reset when a player rejoins.
- R15 avatars only. The place's avatar setting must be R15, or the kit won't attach.
- Enemies that make no progress for 1.5 s jump; after 4 s a chasing enemy gives up and
  walks home, and one stuck on the way home is put back in its pit.
- **Emberford** is reached through the yard's south gate and is a safe zone: attacks are
  refused there and enemies never follow you in. Players spawn on the plaza pads.
- **Mira's shop** sells Potions (15 coins, sell 7, carry 5, heal 50, 8 s cooldown, G or the
  POTION button), a Honed Blade (60, +15% damage) and Padded Armour (80, +25 max health).
  The server checks the coins, the distance to Mira and that you are alive and in town.
- **Weapons** are config in `Weapons.luau`: each entry has a price, its three hits (the same fields as
  `CombatLogic.HITS`), a clip prefix and its part model. The sword is the start weapon; Garrick sells the
  Dagger (45, fast, short) and the War Axe (110, slow, wide, heavy) and buys them back at half price. Owning,
  equipping (from his panel, the WEAPON button or T) and damage are all decided on the server. A new weapon is one `LIST` entry,
  its id in `ORDER` and three clips in `AnimData`.
- **Saves** (DataStore `PlayerSave`, `PlayerSave_Studio` in Studio) keep EXP (so the level), coins, potions,
  Mira's gear, owned weapons, the equipped weapon and the class. Each record has a version with migrations, every
  loaded value is clamped on the server, and a session lock stops two servers writing the same save. A player
  whose load failed plays on defaults with saving off, so a real save is never overwritten. To save in Studio,
  publish the place and turn on Game Settings > Security > Enable Studio Access to API Services.
- Townsfolk dialog is in English and lives in TownLayout.
- **Skills** are data in `Skills.luau`: `LIST` defines each skill, `LOADOUTS` gives each class its three
  (only `Sword` today: Whirlwind, Lunge, Ground Slam). Mana is 100 and regenerates 6 per second. The server
  checks the class, cooldown, mana and timing, and runs the hits; a skill can't be interrupted by a hit.
- **Keys:** left mouse attacks, Q dodges, hold Shift to sprint (shift lock is off), E, R, F cast the skills, G
  drinks a potion, T swaps to the next owned weapon. On a phone, RUN toggles the sprint. In the town skills are off, so E there only talks to the townsfolk.
- **Look:** low-poly (style guide above). Every part is SmoothPlastic in one of the 30 `Palette` colours, with
  Neon only on things that give light; no Balls or Cylinders in the map, no textured materials, no grass blades.
  Cones, roofs and pines are Wedges built by `Shapes`; their direction is the one constant `Shapes.WEDGE_YAW`
  (set it to 180 if roofs show a valley instead of a ridge). Parts under 2 studs, flat ground overlays and glows
  cast no shadow. The map is 1,893 parts (Arena 460, Emberford 280, Thornwood about 1,150; it was 3,405), and
  `tests/Palette.spec.luau` checks the colours, materials and counts. The playtest checklist for the look is in
  `TESTING.md`.
