# RPG Combat Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** A playable, good-feeling melee combat slice (combo, dodge, two enemy types, EXP and levels, HUD) in a realistic-looking test arena, published to place 13069732622.

**Architecture:** New Rojo project `roblox-rpg/` (tooling copied from `roblox/tools`). Pure, Lune-tested modules in `src/shared/Logic` (CombatLogic: combo state machine, stamina, damage; Progression: EXP curve and stats; EnemyAi: state machine; ArenaLayout: generated arena data). Server owns all game state (CombatService, EnemyService, Progression). Client: input, procedural animation, HUD, FX pools.

**Tech Stack:** Rojo 7.7.1, Luau, Lune, Selene, Open Cloud publish.

**Spec:** `docs/superpowers/specs/2026-12-15-rpg-combat-design.md`

## Global Constraints
(Everything in the spec's "Hard constraints" binds every task: server authority, procedural animation, performance budgets, no audio assets, no key in the repo, publish via the tool script, realistic but readable lighting.) Do not modify `roblox/`. Commit by path, do not push.

## Review Focus
- A client faking attacks (rate, no-state, huge range) or damage; two players hitting one enemy; hits through walls.
- Dodge i-frames abused; stamina going negative; dying mid-combo; respawn state reset.
- Enemies stuck on obstacles, never de-aggroing, or hitting from outside the telegraph; archers shooting through walls.
- Phone buttons overlapping jump; combo input feel (buffering) on touch.
- Frame rate with 24 enemies and 12 players; leaks (undestroyed projectiles, damage numbers).

### Task 1: Look and feel notes (designer)
- [ ] `docs/superpowers/specs/2026-12-15-rpg-combat-look.md`: arena look (layout, materials, props table with sizes, lighting numbers), player sword and enemy models as primitive-part tables, procedural animation keyframes (combo hits 1–3, dodge, hit-react, death for player and enemies, with timings and Motor6D offsets), combat numbers (damage, ranges, arc angles, windup times, stamina costs, i-frame window, knock-back, hit-stop), HUD layout with the phone button geometry, FX numbers and pool sizes.

### Task 2: Toolchain, pure logic, arena build, publish
- [ ] `roblox-rpg/` toolchain (check.sh, install.sh, publish.sh), CombatLogic, Progression, ArenaLayout with Lune tests; the arena build and lighting; publish.

### Task 3: Combat, enemies, progression, HUD
- [ ] CombatService (validated attack and dodge, arc test, damage), EnemyService (Grunt and Archer AI, arrows), Progression and coin drops, client input, procedural animation, FX pools, HUD.

### Task 4: Polish, docs, final review, publish
