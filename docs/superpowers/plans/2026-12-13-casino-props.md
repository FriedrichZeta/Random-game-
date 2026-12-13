# Grand Casino Props Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the box-built Grand Casino props with detailed, code-built models (slots, roulette, blackjack, bars, VIP lounge, cashier) while the games, spots and collisions stay exactly as now.

**Architecture:**
- A new file, `src/game/metro/casino-props.js` (placed in `order.txt` right after `metro/build.js`), owns a small prop kit: shared geometries and materials, plus one builder per prop.
- `metro/build.js` keeps its `cb(...,{solid:1})` collision boxes. It stops drawing the visual boxes the kit replaces and calls the kit builders with the same positions.
- Animated parts register in one tick list that runs only while the player is in the casino.
- Everything is freed on `clearWorld`.

**Tech Stack:** three.js r128 and plain JS, concatenated by `build.mjs`. Tests use Playwright (`tests/lib.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-13-casino-props-design.md`

## Global Constraints

- Edit `src/` only. Run `npm run build` and `npm run check` after every change.
- No external model files. All geometry is built in code.
- Game rules, payouts, menus, `CAS.spots` and `INT` NPC positions stay the same.
- Repeated props share their geometry and materials (merged or `InstancedMesh`). Phones (`TOUCH`) get a simpler version: fewer parts, no fine detail, no bulb animation.
- Animate only while the player is inside the casino (`curBld` is the casino), and on the floor the player is on.
- Dispose of every new geometry, material and texture in a `clearWorld` wrapper.
- At the end: bump `CACHE` in `sw.js`, add a short README entry (Grand Casino section) and a CHANGELOG entry.

## Review Focus

1. **Collisions.** The player must still reach every slot, table, bar and cashier spot, and must not walk through cabinets. Pinned by: Task 1 checks that `CAS.spots` and the solid box count are unchanged.
2. **Leaving and returning to Metro, or starting a new run.** Without a dispose, renderer memory grows on each rebuild. Pinned by: Task 1 checks that `renderer.info.memory` stays flat across two `metroBuild`/`clearWorld` cycles.
3. **Phones.** Too many draw calls in the casino. Pinned by: Task 1 checks that a phone context has fewer casino draw calls than desktop and is under a cap.
4. **Spinning while not looking.** Animations must not run outside the casino. Pinned by: Task 1 checks the tick count is 0 outside.
5. **Game sync.** Slot reels and the roulette wheel must move during a spin and stop on the result the game shows. Pinned by: Tasks 1 and 2.

---

### Task 1: Prop kit, test harness and slot machines

**Files:**
- Create: `src/game/metro/casino-props.js`
- Modify: `src/game/order.txt` (add `metro/casino-props.js` after `metro/build.js`)
- Modify: `src/game/metro/build.js` (the `slot` helper keeps the solid `cb`, drops the visual boxes and calls `cpSlot`)
- Modify: `src/game/metro/casino.js` (start and stop the reel spin in `csSlotSpin`)
- Test: `tests/casino.mjs`

**Interfaces (produced):**
- `CP={g:[],tick:[],geo:{},mat:{}}`: kit state.
- `cpMat(key,make)` and `cpGeo(key,make)`: cached shared material and geometry.
- `cpAdd(obj)`: adds `obj` to `world` and records it for disposal.
- `cpSlot(L,x,z,face,cab,top,gold)`: `face` is ±1, matching the old `sz`. Returns `{reels:[Object3D×3], light:Mesh}`.
- `cpSpin(spot,dur,result)`: spins that slot's reels and stops on `result`.
- `cpTick(dt)`: hooked into the game update and runs only in the casino.
- `cpClear()`: called from a `clearWorld` wrapper.
- `window.__duskCasino={props(),spots(),solids(),ticks(),mem(),draws(),go(floor)}`: dev hook for the test.

- [ ] **Step 1: Write the failing test `tests/casino.mjs`**
  - Desktop context, Metro survival, `__duskCasino.go(0)`. Assert:
    - `props().slot === 20` (16 normal plus 4 gold).
    - `spots()` deep-equals the list recorded from `main` (hard-code the count and the first 3 spots).
    - `solids()` is unchanged from `main`.
    - `ticks() > 0` inside and `=== 0` after walking out.
    - `mem()` is flat across two Metro rebuilds.
    - No page errors.
  - Phone context (`isMobile:true,hasTouch:true`): `draws()` is below the desktop value and below 400.
  - Fire `__duskCasino.spin(0)`: a reel's rotation changes during the spin and stops at the result.
- [ ] **Step 2:** Run `node tests/casino.mjs`. Expected: FAIL (`__duskCasino` undefined).
- [ ] **Step 3: Implement the kit and `cpSlot` from the designer's slot spec.**
  - Cabinet: lathe or extruded rounded profile, chrome trim, a recessed reel window with 3 symbol drums (one `CanvasTexture` strip, shared), buttons, a lever, and a top light with emissive blink.
  - Gold variant for VIP.
  - Merge static parts per material across all slots, so each material makes one draw call.
- [ ] **Step 4:** Run `npm run build && npm run check && node tests/casino.mjs`. Expected: all ok.
- [ ] **Step 5:** Screenshot ground floor and VIP slots at 960×540, DPR 1. **Leader review gate.**
- [ ] **Step 6:** Commit with message `Casino props: prop kit and slot machines`.

### Task 2: Roulette

**Files:** modify `casino-props.js`, `build.js` (roulette area near line 113), `casino.js` (spin hook), `tests/casino.mjs`.
**Interfaces:**
- Consumes: Task 1 kit.
- Produces: `cpRoulette(L,x,z,yaw)` returning `{wheel:Object3D,ball:Mesh}`, and `cpRoulSpin(dur,pocket)`.

- [ ] **Step 1:** Add to the test: `props().roulette===1`. During `spin('roulette')` the wheel rotation changes and the ball ends over the pocket index the game returns.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement from the designer's spec:
  - Wheel: lathe bowl, 37 alternating red/black pockets plus a green 0 from one `CanvasTexture`, turret.
  - Felt table with the number grid as a texture, wooden rail, chip stacks (`InstancedMesh`).
  - Phones: no chip stacks.
- [ ] **Step 4:** Build, check and test. Expected: ok.
- [ ] **Step 5:** Screenshot. **Leader gate.** Commit `Casino props: roulette`.

### Task 3: Blackjack tables

**Files:** `casino-props.js`, `build.js`, `tests/casino.mjs`.
**Interfaces:** produces `cpBJ(L,x,z,yaw)`.

- [ ] **Step 1:** Test: `props().blackjack===2`; spots unchanged.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement: half-moon felt top (`Shape` and `ExtrudeGeometry`), padded rail, chip rack, card shoe, a few face-down cards (shared texture).
- [ ] **Step 4:** Build, check and test. Expected: ok.
- [ ] **Step 5:** Screenshot. **Leader gate.** Commit `Casino props: blackjack`.

### Task 4: Bars (Casino Bar and VIP bar)

**Files:** `casino-props.js`, `build.js`, `tests/casino.mjs`.
**Interfaces:** produces `cpBar(L,x0,x1,z,yaw,vip)`.

- [ ] **Step 1:** Test: `props().bar===2`; bar NPC spots unchanged.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - Counter with a rounded top and brass foot rail.
  - Back shelf with lit bottles (`InstancedMesh`, emissive tint) and beer taps.
  - Stools (lathe).
  - Phones: half the bottles.
- [ ] **Step 4:** Build, check and test. Expected: ok.
- [ ] **Step 5:** Screenshot. **Leader gate.** Commit `Casino props: bars`.

### Task 5: VIP lounge (Wheel of Fortune and sofas)

**Files:** `casino-props.js`, `build.js`, `casino.js` (wheel spin hook), `tests/casino.mjs`.
**Interfaces:** produces `cpWheel(L,x,z,yaw)` returning `{disc,bulbs}`, `cpWheelSpin(dur,seg)`, and `cpSofa(L,x,z,yaw,len)`.

- [ ] **Step 1:** Test: `props().wheel===1` and `props().sofa>=2`. During `spin('wheel')` the disc rotates and stops on the game's segment. On phones the bulbs are static.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - Wheel: segment disc texture, pegs, pointer, chasing bulbs around the rim (one emissive `InstancedMesh`, per-instance colour).
  - Sofas: rounded cushions (scaled spheres or rounded boxes) and piping.
- [ ] **Step 4:** Build, check and test. Expected: ok.
- [ ] **Step 5:** Screenshot. **Leader gate.** Commit `Casino props: VIP lounge`.

### Task 6: Cashier and wrap-up

**Files:** `casino-props.js`, `build.js`, `tests/casino.mjs`, `sw.js`, `README.md`, `CHANGELOG.md`.

- [ ] **Step 1:** Test: `props().cashier===1`; cashier spot unchanged.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement: counter with glass panes, brass grille, chip trays.
- [ ] **Step 4:**
  - Run `npm run build && npm run check`.
  - Run `node tests/casino.mjs`, `node tests/gfx.mjs` and `SMOKE_MAPS=metro node tests/smoke.mjs`, one browser at a time.
  - Expected: all ok.
- [ ] **Step 5:** Bump `CACHE` and update the README and CHANGELOG. Final screenshots of all three floors. **Leader gate.**
- [ ] **Step 6:** Commit `Casino props: cashier, docs`, push `claude/nifty-pascal-fca0w3` and open the PR.
