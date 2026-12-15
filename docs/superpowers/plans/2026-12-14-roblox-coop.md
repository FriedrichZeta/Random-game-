# Dusk on Roblox, co-op version 1: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A co-op Metro city on Roblox for up to 6 friends, with guns, a car, deliveries, street crime, coin saving and a shared wanted level, built from code and published without Studio.

**Architecture:** A Rojo project in `roblox/`. Game rules that need no engine (pay, losses, wanted level, damage, city layout) live in **pure modules** tested here with Lune. Engine code (parts, characters, remotes, DataStore, UI) is thin and calls those modules. Every task builds the place with Rojo and publishes it through Open Cloud, so the player can test it on the phone.

**Tech Stack:** Luau, Rojo 7.7, Lune 0.11 (tests), Selene 0.28 (lint), Roblox Open Cloud Place Publishing API.

**Spec:** `docs/superpowers/specs/2026-12-14-roblox-coop-design.md`

## Global Constraints

- Everything lives under `roblox/`. The web game (`src/`, `index.html`, `tests/`) is not touched.
- Layout: `roblox/src/shared/` → ReplicatedStorage.Shared; `roblox/src/server/` → ServerScriptService.Server; `roblox/src/client/` → StarterPlayer.StarterPlayerScripts.Client. File suffixes: `.server.luau` Script, `.client.luau` LocalScript, `.luau` ModuleScript.
- **Pure modules** (`roblox/src/shared/Logic/*.luau`) use no Roblox globals (`game`, `workspace`, `Instance`, `Vector3`…) and `require` nothing. They take plain tables and numbers, and tuning values come in as an argument from `Balance`. This is what lets Lune test them.
- Lune tests live in `roblox/tests/*.spec.luau`. `roblox/tests/run.luau` runs them all and exits non-zero on any failure.
- `roblox/tools/check.sh` must pass before every commit. It runs Lune tests, `selene src`, and `rojo build -o build/dusk.rbxl`.
- Tools download into `roblox/.tools/` (git-ignored) through `roblox/tools/install.sh`: Lune 0.11.2, Selene 0.28.0 and Rojo 7.7.1 from their GitHub release zips. `roblox/build/` is git-ignored.
- Publish with `roblox/tools/publish.sh`: `POST https://apis.roblox.com/universes/v1/4566514367/places/13069732622/versions?versionType=Published` with `Content-Type: application/octet-stream`. The API key is injected by the network proxy. **No key or placeholder key is ever written to the repo.** The script sends no key header.
- Balance values ported from the web game (`src/game/core/balance.js`, `BALANCE.metro`): `job:{base:25,perM:.5}`, `police:{perStar:60,flat:40}`, `crime:{hp:60,hsMul:2,copHp:80,bodyT:30,loot:[40,145],rich:[200,410],richP:1/6,copLoot:[20,60],pileT:60,pickR:1.2,heatKill:60,heatCop:60,copKillMin:180,footStars:3,footMax:6,stopR:25,shootR:18,dmg:[0,0,0,8,6,6],acc:[0,0,0,.45,.4,.4],wasted:{share:.2,cap:5000,min:100}}`, wanted thresholds `POL_H=[12,45,100,180,280]`, `POL_MAX=340`. Distances in the web game are metres; Roblox uses studs: **1 m = 3.5 studs**, applied once in `Balance` (`Balance.STUDS_PER_M`).
- Up to 6 players per server (`Players.MaxPlayers` set through the place, `serverSize` is changed by the player in the dashboard if needed).
- Friendly fire is off: a player's damage never reaches another player.
- The server owns coins, damage, loot, wanted level and deliveries. Client remotes only send requests, and the server checks each one (range, rate, alive, on foot).
- Phones first: touch buttons at least 64×64 px, placed so they don't cover Roblox's jump button or thumbstick.
- City part budget: under 6,000 parts. `Workspace.StreamingEnabled = true`.
- DataStore name `DuskCoins_v1`, key `"u_" .. userId`. Save on leave, every 60 s, and on server shutdown (`game:BindToClose`). A failed load never leads to a save that would overwrite good data.
- The player test checklist for each task goes in `roblox/TESTING.md` under that task's heading. It tells the player what to do on the phone and what they should see.
- Commit messages end with the session's Co-Authored-By and Claude-Session lines. No model names in code or commits.

## Review Focus

1. **A DataStore read fails** (Roblox outage, or Studio-less API restrictions). The player plays with 0 coins shown as "loading failed", and the server never saves over their real total. Pinned by `Economy.spec` and the `Save` guard in Task 3.
2. **Two players reach the same coin pile in the same frame.** Only one gets the coins. Pinned in Task 5.
3. **A player dies while driving, or leaves while a friend sits in their car.** The car stays usable or despawns cleanly, the seat frees, and nobody is stuck. Pinned in Task 6's checklist.
4. **The wanted level when the player who caused it leaves.** The shared level keeps decaying normally, and a server with no players resets to 0. Pinned in `Wanted.spec` (Task 7).
5. **Touch buttons on small phones** (720 px tall landscape). Shoot, Reload, Car and Interact don't overlap each other, the jump button or the thumbstick. Pinned in Task 8's layout test and checklist.

---

### Task 0: Designer look notes

**Files:**
- Create: `docs/superpowers/specs/2026-12-14-roblox-look.md`

The designer writes the look of version 1 for a parts-only Roblox city at night and in the day, matching the web game's Metro mood (dusk, neon signs, wet asphalt feel), within the part budget. Cover:
- road, sidewalk and lane line colours and materials;
- 4 building styles, giving their size ranges, colours, window glow and roof details;
- street lights;
- `Lighting` settings for day and for night (ClockTime, Ambient, OutdoorAmbient, fog, plus Atmosphere and Bloom values);
- the townsfolk outfits (BodyColors and shirt colours), the cop uniform (the web uniform colours 0x1d3466 / 0x0b1020 / cap 0x0a0f1e) and the coin pile look (gold Neon, silver for cop piles);
- car body shape and colours, and a police car;
- the HUD: coins, stars, the WASTED and BUSTED cards, and the button layout on a 1600×720 phone screen with exact positions.

Each item gives exact numbers (Color3 RGB, sizes in studs, materials) so the coder copies them. Commit: "Roblox: look notes".

### Task 1: Toolchain, project skeleton, balance, publish

**Files:**
- Create: `roblox/default.project.json`, `roblox/selene.toml` (std `roblox`), `roblox/.gitignore` (`.tools/`, `build/`)
- Create: `roblox/tools/install.sh`, `roblox/tools/check.sh`, `roblox/tools/publish.sh`
- Create: `roblox/src/shared/Balance.luau`, `roblox/src/shared/Logic/Economy.luau`
- Create: `roblox/tests/run.luau`, `roblox/tests/Economy.spec.luau`
- Create: `roblox/src/server/Boot.server.luau` (prints `[Dusk] server v1 boot`)
- Create: `roblox/README.md` (how to build and publish), `roblox/TESTING.md`

**Interfaces:**
- Produces: `Balance` table (the Global Constraints values + `STUDS_PER_M=3.5`).
- Produces: `Economy.deliveryPay(meters:number, bal) -> number` = `round(bal.job.base + bal.job.perM*meters)`.
- Produces: `Economy.wastedLoss(coins:number, bal) -> number` = `min(coins, max(min(coins,bal.crime.wasted.min), min(bal.crime.wasted.cap, floor(coins*bal.crime.wasted.share))))`.
- Produces: `Economy.bustedFine(coins:number, stars:number, bal) -> number` = `min(coins, stars*bal.police.perStar + bal.police.flat)`.
- Produces: `Economy.lootRoll(rand:()->number, kind:"walker"|"cop", bal) -> (amount:number, rich:boolean)`. For a walker, `rand() < richP` gives rich (amount in `rich`, integer, inclusive), otherwise amount in `loot`. A cop gives an amount in `copLoot` and is never rich.
- Produces: `run.luau` test harness API `describe(name, fn)`, `it(name, fn)`, `expect(v).toBe(x)`, `expect(v).toBeNear(x, eps)`, `expect(v).toBeBetween(a, b)`.

- [ ] Step 1: Write `install.sh`, run it, and confirm `lune --version`, `selene --version` and `rojo --version` print 0.11.2, 0.28.0 and 7.7.1.
- [ ] Step 2: Write `Economy.spec.luau`:
  - `wastedLoss(50000)=5000`, `wastedLoss(10000)=2000`, `wastedLoss(300)=100`, `wastedLoss(60)=60`, `wastedLoss(0)=0`;
  - `bustedFine(1000,3)=220`, `bustedFine(100,3)=100`;
  - `deliveryPay(400)=225`;
  - `lootRoll` with a fixed rand sequence gives rich exactly when the first value is below 1/6, and amounts stay inside the ranges over 1,000 seeded rolls.
  
  Run `check.sh`. Expected: FAIL, Economy missing.
- [ ] Step 3: Implement `Balance` and `Economy`. Run `check.sh`. Expected: tests pass, selene clean, build writes `build/dusk.rbxl`.
- [ ] Step 4: Write `publish.sh` (it runs check first, then the POST, and prints `versionNumber`). Run it. Expected: HTTP 200 and a version number.
- [ ] Step 5: `TESTING.md` Task 1: "Join, then type /console. The Server tab shows `[Dusk] server v1 boot`."
- [ ] Step 6: Commit "Roblox: project skeleton, balance, publish".

### Task 2: City

**Files:**
- Create: `roblox/src/shared/Logic/CityLayout.luau`, `roblox/tests/CityLayout.spec.luau`
- Create: `roblox/src/server/City.server.luau`, `roblox/src/server/DayNight.server.luau`

**Interfaces:**
- Produces: `CityLayout.generate(seed:number, cfg) -> {parts:{PartSpec}, spawns:{Vec}, sidewalkPaths:{{Vec}}, depot:Vec, drops:{Vec}, carPoints:{Vec}, policeStation:Vec, centre:Vec}`. `PartSpec = {kind:string, pos:{x,y,z}, size:{x,y,z}, color:{r,g,b}, material:string, neon:boolean?}` and `Vec = {x,y,z}`, in studs. `cfg` holds the grid size and block size the coder picks from the look notes.
- Produces: the workspace folder `workspace.City` with child folders `Roads`, `Buildings`, `Lights`, and `workspace.CityData`, a Configuration whose ObjectValues and attributes hold the depot, drops, car points, station, centre and the sidewalk paths as JSON in the attribute `paths`.

- [ ] Step 1: Write `CityLayout.spec`:
  - the same seed gives the same output;
  - `#parts < 6000`;
  - no building intersects a road (axis-aligned box test);
  - every drop and car point lies on a road or sidewalk;
  - at least 12 drops, 4 car points, and sidewalk paths with at least 40 points in total;
  - the depot and centre are at least 150 studs apart.
  
  Run. Expected: FAIL.
- [ ] Step 2: Implement `CityLayout` (grid of blocks, 4 building styles from the look notes, lights every 60 studs, sidewalks).
- [ ] Step 3: `City.server.luau` turns the specs into anchored Parts, with neon windows that turn on only at night. Lights use a PointLight, at most 1 per street light, and night only. `DayNight` loops `Lighting.ClockTime` over a 16-minute cycle (8 min day, 8 min night) and sets the night or day look values from the look notes.
- [ ] Step 4: Run `check.sh`, then `publish.sh`.
- [ ] Step 5: `TESTING.md` Task 2: "Walk around: roads, buildings, street lights. Wait about 8 minutes for night: windows and lights glow. The game should not stutter on your phone."
- [ ] Step 6: Commit "Roblox: Metro city and day-night".

### Task 3: Coins and saving

**Files:**
- Create: `roblox/src/server/Coins.luau` (ModuleScript), `roblox/src/server/CoinsService.server.luau`
- Create: `roblox/src/shared/Logic/SaveGuard.luau`, `roblox/tests/SaveGuard.spec.luau`
- Create: `roblox/src/shared/Remotes.luau`, which creates the RemoteEvents in a `ReplicatedStorage.Remotes` folder on the server and waits for them on the client.

**Interfaces:**
- Produces: `Coins.get(player) -> number`, `Coins.add(player, n:number, why:string)` (n may be negative, and the total never drops below 0), and `Coins.loaded(player) -> boolean`.
- Produces: `leaderstats.Coins` IntValue, and a `Remotes.Toast` (server→client) `(title:string, body:string, seconds:number)`.
- Produces: `SaveGuard.shouldSave(state:{loaded:boolean, dirty:boolean}) -> boolean`, which is true only when loaded and dirty.

- [ ] Step 1: Write `SaveGuard.spec`: not loaded → false whatever `dirty` is; loaded and clean → false; loaded and dirty → true. Run. Expected: FAIL.
- [ ] Step 2: Implement it. Then `Coins`: load with 3 retries and a 2 s backoff using `UpdateAsync`. New players start with `Balance.startCoins = 500` (the web `metro.start`). On a failed load: `loaded=false`, coins show as 0, and a Toast says "Couldn't load your coins. Progress won't save this session."
- [ ] Step 3: Save on PlayerRemoving, every 60 s, and in `BindToClose`, only when `SaveGuard.shouldSave`.
- [ ] Step 4: Run `check.sh`, then `publish.sh`. (DataStores work on live servers without any Studio setting.)
- [ ] Step 5: `TESTING.md` Task 3: "The player list shows Coins 500. Leave, rejoin: still 500."
- [ ] Step 6: Commit "Roblox: coins and saving".

### Task 4: Guns and phone controls

**Files:**
- Create: `roblox/src/shared/Logic/Combat.luau`, `roblox/tests/Combat.spec.luau`
- Create: `roblox/src/shared/Guns.luau` (stats), `roblox/src/server/GunService.server.luau`
- Create: `roblox/src/client/GunClient.client.luau`, `roblox/src/client/TouchButtons.luau`

**Interfaces:**
- Produces: `Guns = {pistol={dmg=22,rate=4,mag=12,reload=1.4,range=300}, rifle={dmg=18,rate=9,mag=30,reload=2.0,range=450}}`. Range is in studs, rate in shots per second. These are the coder's starting values; tune them against `Combat.spec`.
- Produces: `Combat.damage(base:number, isHead:boolean, bal) -> number` (head multiplies by `crime.hsMul`).
- Produces: `Combat.canFire(lastShot:number, now:number, rate:number) -> boolean`, with 10% slack for latency.
- Produces: `Combat.validShot(origin:Vec, aim:Vec, headPos:Vec, range:number) -> boolean`. The origin must be within 6 studs of the head, and the aim distance at most range.
- Produces: `Combat.friendly(attackerIsPlayer:boolean, victimIsPlayer:boolean) -> boolean`, true when both are players. Damage is skipped when it returns true.
- Produces: `Remotes.Fire` (client→server) `(gunId:string, origin:Vector3, aimPoint:Vector3)` and `Remotes.Reload`.
- Produces: a hit event inside the server, `ServerHit:Fire(attacker:Player, victimModel:Model, dmg:number, isHead:boolean, pos:Vector3)` (a BindableEvent in ServerStorage), which Tasks 5 and 7 listen to for townsfolk and cops.
- Produces: `TouchButtons.add(name:string, label:string, slot:number, onPress:()->())`. Slots come from the look notes' phone layout.

- [ ] Step 1: Write `Combat.spec`:
  - `damage(22,true)=44`;
  - `canFire` at 4/s is false at +0.2 s and true at +0.23 s;
  - `validShot` is false for an origin 10 studs from the head, or an aim past the range;
  - `friendly(true,true)=true` and `friendly(true,false)=false`.
  
  Run. Expected: FAIL.
- [ ] Step 2: Implement `Combat`, `Guns` and `GunService`. Every player spawns with both guns as Tools built from parts. The server raycasts from the head toward the aim point, ignoring the shooter, and applies damage to Humanoids. Player victims are skipped (friendly), and townsfolk and cops go through `ServerHit`. Tracer: a thin Neon part for 0.05 s, made on the client for the shooter and on the server for others.
- [ ] Step 3: `GunClient`: the crosshair is at screen centre. On touch, the Shoot button fires toward the camera ray's hit point, and holding it fires the rifle. On PC, mouse click. Ammo is shown next to the Reload button.
- [ ] Step 4: Run `check.sh`, then `publish.sh`.
- [ ] Step 5: `TESTING.md` Task 4: "Equip the pistol, tap Shoot: a tracer, and ammo counts down. Reload works. With a friend: shooting them does nothing."
- [ ] Step 6: Commit "Roblox: guns and phone controls".

### Task 5: Townsfolk and street crime

**Files:**
- Create: `roblox/src/shared/Logic/Piles.luau`, `roblox/tests/Piles.spec.luau`
- Create: `roblox/src/server/Townsfolk.server.luau`, `roblox/src/server/Piles.server.luau`
- Create: `roblox/src/server/NpcRig.luau` (builds an R15 NPC from `Players:CreateHumanoidModelFromDescription`, with outfit colours from the look notes)

**Interfaces:**
- Consumes: `ServerHit`, `CityData.paths`, `Economy.lootRoll`, `Coins.add`.
- Produces: `Piles.claim(pile:{taken:boolean}, playerAlive:boolean, onFoot:boolean, dist:number, pickR:number) -> boolean`. It sets `taken=true` and returns true once only; later calls return false.
- Produces: `Piles.expired(bornAt:number, now:number, pileT:number) -> boolean`.
- Produces: `Crime` BindableEvent `Crime:Fire(player:Player, kind:"kill"|"copKill", pos:Vector3)`, which Task 7 uses for wanted level.
- Produces: a NPC attribute `Cop:boolean` on cop models, which Task 7 sets. Townsfolk treat cops the same for loot (`kind="cop"`).

- [ ] Step 1: Write `Piles.spec`:
  - two claims on one pile: the first is true, the second false;
  - a dead player, or one in a car, gets false;
  - a distance of 1.3 against `pickR` 1.2 (given in metres, scaled to studs by the caller) gets false;
  - `expired` at 60 s is true and at 59.9 s false.
  
  Run. Expected: FAIL.
- [ ] Step 2: Implement `Piles` and `Townsfolk`:
  - 24 walkers on sidewalk paths (12 if `#Players` ≥ 4, to protect phones), Humanoid `MoveTo` along the paths, 60 HP;
  - on death: the ragdoll falls, the body stays `bodyT` 30 s then is removed, `Crime:Fire`, and a coin pile drops;
  - refill: a new walker spawns out of every player's sight (at least `refillMin` 40 m away) every `refill` 4 s up to the count.
- [ ] Step 3: The pile is a gold Neon coin stack with a BillboardGui showing its amount. A server `Touched`-free check every 0.2 s: each alive player's HumanoidRootPart is tested against piles with `Piles.claim`, using `onFoot = Humanoid.SeatPart == nil`. The pile lasts `pileT` 60 s. At most 24 piles; the oldest goes first.
- [ ] Step 4: Run `check.sh`, then `publish.sh`.
- [ ] Step 5: `TESTING.md` Task 5: "People walk the sidewalks. Shoot one: they fall and drop a gold pile with a number. Walk over it: your coins go up. Leave a pile: it vanishes after 60 s. Two friends run to one pile: only one gets it."
- [ ] Step 6: Commit "Roblox: townsfolk and street crime".

### Task 6: Car and deliveries

**Files:**
- Create: `roblox/src/server/CarBuilder.luau`, `roblox/src/server/Cars.server.luau`
- Create: `roblox/src/shared/Logic/Delivery.luau`, `roblox/tests/Delivery.spec.luau`
- Create: `roblox/src/server/Deliveries.server.luau`, `roblox/src/client/Waypoint.client.luau`

**Interfaces:**
- Produces: `CarBuilder.build(color:Color3, police:boolean) -> Model`, containing a `VehicleSeat` driver seat, one passenger `Seat`, and four wheels on `CylindricalConstraint` motors with `SpringConstraint` suspension. Top speed 90 studs/s (about 92 km/h).
- Produces: `Remotes.SpawnCar` (client→server). It works only within 20 studs of a car point. One car per player; a new spawn deletes their old car.
- Produces: `Delivery.pickDrop(drops:{Vec}, from:Vec, rand) -> (index:number, meters:number)`, which picks a drop at least 120 m away.
- Produces: `Remotes.Job` (server→client) `(state:"none"|"pickup"|"dropoff", target:Vector3?)`.
- Consumes: `Economy.deliveryPay`, `Coins.add`, `ServerHit` (car hits on walkers above `carKill` 9 m/s count as an attacker kill).

- [ ] Step 1: Write `Delivery.spec`: `pickDrop` never returns a drop closer than 120 m; it gives a valid index with 12 drops; with no drop far enough, it falls back to the farthest. Run. Expected: FAIL.
- [ ] Step 2: Implement the cars. Cars spawn at car points via an "Car" touch button near the point. A car hitting a walker faster than `carKill` × 3.5 studs/s kills them. A car is removed 60 s after it has no occupants and its owner has left or died. Seats free on death.
- [ ] Step 3: Implement deliveries:
  - at the depot, an Interact button gives a parcel;
  - a waypoint beam and an arrow at the top of the screen point to the drop;
  - arriving within 15 studs of the drop **in a car or on foot** pays `deliveryPay(meters)`;
  - a 4-minute time limit, after which the job is cancelled with a toast;
  - a friend in the passenger seat gets 50% of the pay as a bonus (co-op).
- [ ] Step 4: Run `check.sh`, then `publish.sh`.
- [ ] Step 5: `TESTING.md` Task 6: "At a car point tap Car: a car appears, you drive, and a friend sits in the back. At the depot take a job, follow the arrow, deliver: coins go up. Die in the car: you respawn, and the car empties then goes after 60 s."
- [ ] Step 6: Commit "Roblox: car and deliveries".

### Task 7: Police, Busted and Wasted

**Files:**
- Create: `roblox/src/shared/Logic/Wanted.luau`, `roblox/tests/Wanted.spec.luau`
- Create: `roblox/src/server/Police.server.luau`, `roblox/src/server/CopAI.luau`

**Interfaces:**
- Consumes: `Crime` event, `ServerHit`, `CarBuilder.build(color, true)`, `NpcRig`, `Economy.bustedFine`, `Economy.wastedLoss`, `Coins.add`, `Remotes.Toast`.
- Produces: `Wanted.new() -> W`, `Wanted.add(W, heat:number, minHeat:number?)`, `Wanted.tick(W, dt:number, seen:boolean)` (decay 6 heat/s after 10 s unseen), `Wanted.stars(W) -> 0..5`, and `Wanted.reset(W)`. Thresholds come from `POL_H` with a cap at `POL_MAX`.
- Produces: `ReplicatedStorage` attribute `Stars:number`, which the HUD reads.

- [ ] Step 1: Write `Wanted.spec`:
  - one kill (60 heat) → 2 stars;
  - a cop kill takes heat to at least 180 → 4 stars;
  - heat never exceeds 340;
  - unseen for 10 s, it starts decaying, and from 100 heat it takes 100/6 s to reach 0;
  - `reset` → 0.
  
  Run. Expected: FAIL.
- [ ] Step 2: `Police.server`:
  - **Stars:** one W per server, ticked every 0.5 s. `seen` = any cop within 150 studs of any player with line of sight. With no players, reset.
  - **Cars:** 1 to 2 stars, 1 police car chases the nearest player who has committed a crime. 3+ stars, `stars - 1` cars, each with 2 foot cops that get out within `stopR` 25 m and shoot within `shootR` 18 m with line of sight, using `dmg`/`acc` by stars. At most `footMax` 6 foot cops.
  - **Busted:** at 1 to 2 stars, a cop within 6 studs of a player on foot for 2 s means Busted. The fine is `bustedFine`, the player respawns at the centre, the stars reset, and a "BUSTED" toast shows.
  - **Wasted:** any player death while stars > 0 loses `wastedLoss` and shows a "WASTED" toast. Deaths at 0 stars cost nothing. Respawn is at `CityData.centre`.
- [ ] Step 3: Run `check.sh`, then `publish.sh`.
- [ ] Step 4: `TESTING.md` Task 7: "Kill a walker: 2 stars, and a police car comes. Kill more: at 3 stars cops get out and shoot. Die: WASTED and lose 20% (max 5,000). With 1 star, let a cop catch you on foot: BUSTED and a fine. Hide: the stars go down."
- [ ] Step 5: Commit "Roblox: police, busted and wasted".

### Task 8: HUD, button layout and docs

**Files:**
- Create: `roblox/src/client/Hud.client.luau`, `roblox/src/shared/Logic/Layout.luau`, `roblox/tests/Layout.spec.luau`
- Modify: `roblox/README.md`, `roblox/TESTING.md`, root `README.md` (a "Roblox version" section), `CHANGELOG.md` (`## Roblox co-op version 1 (2026-12-14)`)

**Interfaces:**
- Produces: `Layout.buttons(screenW:number, screenH:number) -> {[name]: {x,y,w,h}}` for Shoot, Reload, Car, Interact and the gun switch, using the look notes' layout scaled to the screen.

- [ ] Step 1: Write `Layout.spec`. At 1600×720, 1280×720 and 2400×1080:
  - no two buttons overlap;
  - none overlaps the jump button's area (the bottom-right circle Roblox uses: centre at `(W-0.12H, H-0.2H)`, radius `0.1H`) or the thumbstick area (the left 40% of width × bottom 50% of height);
  - all are at least 64×64.
  
  Run. Expected: FAIL.
- [ ] Step 2: Implement `Layout` and refit `TouchButtons` to use it. The HUD shows coins and stars (top right, look notes 7.4), the job arrow (top centre), and big WASTED or BUSTED cards on Toast.
- [ ] Step 3: Run `check.sh`, then `publish.sh`, and update the docs.
- [ ] Step 4: `TESTING.md` Task 8: the full playthrough checklist with friends.
- [ ] Step 5: Commit "Roblox: HUD and docs", then push and open the PR.
