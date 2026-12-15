# Skills and mana design note

Three active skills for the sword fighter, a mana pool, and a hotbar. Same hard constraints as the combat
spec: the server owns every number that matters (mana, cooldowns, damage, hits), animation and effects are
procedural, nothing is uploaded, nothing is created during play, touch targets are at least 64 px.

## Built for classes later

Skills are data in `src/shared/Logic/Skills.luau` (a ModuleScript):

- `Skills.LIST` holds every skill by id: name, mana, cooldown, timings, damage multiplier, hit shape, knockback,
  an optional dash, the animation clip and the effect.
- `Skills.LOADOUTS` maps a class to its three skills, in hotbar order (E, R, F). Today there is one class, `Sword`.
  A class system adds a class name to the profile and a line here, with no change to the server or the HUD.
- The rules (can this skill start now, spend mana, start the cooldown, is the hit window open, is a target in
  the shape) are pure functions, tested by Lune.

## Mana

| Value | Number |
|---|---|
| Max | 100 |
| Regen | 6 per second, always on, from the last spend |
| Refill | full on every new life |

The server keeps `{ value, lastSpend }` and publishes them as character attributes (`ManaValue`, `ManaSpend`),
like stamina. The client works out the regen itself for the bar. A blue mana bar sits under stamina.

## The three skills (Sword)

Damage is the level's base hit (combo hit 1) times the skill's multiplier, times the Honed Blade bonus.

| Key | Skill | Mana | Cooldown | What it does |
|---|---|---|---|---|
| E | Whirlwind | 25 | 6 s | A full spin. Hits everything within 8 studs around you, once. x1.3, light knockback. |
| R | Lunge | 20 | 5 s | Dashes 10 studs forward and stabs. Hits what is in front (7 studs, 45 degrees each side) during the dash's end. x1.8, staggers. |
| F | Ground Slam | 40 | 12 s | Leaps up and slams the ground 4 studs ahead. Hits everything within 7 studs of that point. x2.6, staggers, strong knockback. |

Timings (seconds from the cast): Whirlwind lasts 0.7 and hits from 0.2 to 0.45. Lunge lasts 0.55, dashes from
0 to 0.3, and hits from 0.15 to 0.35. Slam lasts 0.9 and hits from 0.45 to 0.55.

While a skill runs: no attacks until it ends, no other skill until it ends, and a dodge may cancel it once its
hits are over. Taking a hit during a skill still costs health but does not interrupt it (light armour), so a
skill is worth its mana.

## Server checks

The client sends `Skill(id, clientTime)`. The server refuses (`Rejected("Skill")`) when the player is dead, in
the town, the rate is too high (4 per second), the timestamp is off, the skill isn't in the class loadout, it is
cooling down, there isn't enough mana, a skill is still running, a dodge is under way, or a sword swing's hit
window is still open. Otherwise it spends the mana, starts the cooldown, publishes `SkillReady_<id>` (the
server time when it is ready again), sets the `Action` to the skill's clip, and runs the hit test each frame of
the hit window, once per target, with the same wall ray as sword hits. The Lunge's dash gets the dodge's
movement allowance (its distance plus 2 studs) so the movement check doesn't pull the player back.

Every client gets `SkillFx(userId, id, t0, position, lookX, lookZ)` for the effect.

## Keys (chosen by the user)

| Key | Before | Now |
|---|---|---|
| Left mouse | attack | attack |
| Q | dodge | dodge |
| Shift (hold) | (shift lock) | sprint |
| E | talk to townsfolk | Whirlwind outside the town, talk inside it |
| R | drink a potion | Lunge |
| F | attack | Ground Slam |
| G | | drink a potion |

E is context sensitive and needs no special code: skills are refused in the town, so the client skips the skill
there, and the townsfolk's prompts only exist in the town. Shift lock is turned off in the project
(`StarterPlayer.EnableMouseLockOption = false`) so Shift is free for the sprint.

## Sprint

Hold Shift while moving (a RUN toggle on a phone, which turns off when you stop after moving). Walk speed goes
from 16 to 24 and stamina drains 14 per second; it needs 10 stamina to start and stops at 0. Stamina is still
the server's: the client sends `Sprint(on, clientTime)`, the server starts or stops the drain
(`CombatLogic.startSprint`, `stopSprint`), publishes `StaminaDrain` with the other stamina attributes, and stops
a sprint that runs dry (`Rejected("Sprint")`). A dodge mid-sprint costs its 30 on top. The client sets the walk
speed itself (0 during a dodge or the Lunge's dash); the movement check already allows sprint speed.

## HUD

- **PC:** a hotbar centred at the bottom with four 64 px slots: E, R, F and the potion (G). Each skill slot
  shows its name, its key, its mana cost, a dark cooldown sweep with the seconds left, and dims when mana is
  short.
- **Phone:** the same three slots and a RUN toggle become touch buttons around ATTACK, 64 px each, placed from the real jump
  button. Each takes the first free spot from a fixed list (left of ATTACK, above DODGE, above JUMP, left of
  POTION, above POTION, two above JUMP) that keeps the 8 px hit areas apart, stays off the thumbstick side
  (x at least 40% of the width), off the bars and below the top bar. If a small screen has an oversized jump
  button and nothing on the list fits, the free spot nearest ATTACK is used, reaching into the thumbstick side
  only as a last resort. The POTION button stays as it is.

## Effects (pooled, made at start)

- Whirlwind: a thin neon ring that grows to 8 studs around you and fades, plus sparks.
- Lunge: a neon streak along the dash path that fades.
- Slam: a ring that grows to 7 studs at the impact point, dust and sparks, and camera shake for the caster.

Six ring parts and three streak parts, reused in turn. Hits on enemies use the existing hit effects (sparks,
numbers, flash), with the Lunge and the Slam drawn as heavy hits.

## Animation

Three new procedural clips on the player rig (`Skill_Whirlwind`, `Skill_Lunge`, `Skill_Slam`), keyframed in
AnimData like the combo, played by the Animator from the `Action` attribute with the same local prediction.
