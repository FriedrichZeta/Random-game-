# Dusk on Roblox (co-op version 1)

A Rojo project, built and published from the command line without Roblox Studio.

Dusk's Metro City as a co-op Roblox place for up to 6 friends, played on phones: a
code-built city with day and night, townsfolk to rob, a pistol and a rifle, a car each,
parcel deliveries for coins, and police with a wanted level the whole server shares.
Coins save between sessions.

## What's in the game

| Part | Where |
| --- | --- |
| City, street lights, day and night | `server/City`, `server/DayNight`, `shared/Logic/CityLayout`, `DayCycle` |
| Coins and saving (DataStore `DuskCoins_v1`, key `u_<userId>`) | `server/Coins`, `shared/Logic/Economy`, `SaveGuard` |
| Guns (pistol, rifle), effects and sounds | `server/GunService`, `client/GunClient`, `client/GunFx`, `shared/Guns`, `Logic/Combat` |
| Townsfolk, coin piles | `server/Townsfolk`, `server/Piles`, `Logic/Piles` |
| Cars, deliveries | `server/Cars`, `server/CarBuilder`, `server/Deliveries`, `client/CarClient`, `client/Waypoint`, `Logic/Delivery` |
| Police, wanted level, Busted and Wasted | `server/Police`, `server/CopAI`, `Logic/Wanted`, `Logic/RoadRoute` |
| HUD and phone buttons | `client/Hud`, `client/TouchButtons`, `Logic/Layout` |

## Phone controls and HUD

Roblox's own thumbstick (left) moves, its jump button (bottom right) jumps. Our round
buttons sit between them on the right: **FIRE** (ammo under it), **RELOAD**, the gun
switch (**RIFLE** / **PISTOL**), **CAR** / **EXIT** near a car or car point, and
**TAKE** at the depot. Roblox's hotbar is hidden on phones; the gun switch replaces it.
Top right: coins and the five wanted stars; top centre: the job arrow and distance;
top left: messages. WASTED and BUSTED cover the screen for about 3.5 s.

`Logic/Layout` places all of it from the screen size, and `tests/Layout.spec.luau`
checks five screens (1600x720, 800x360, 1334x750, 2400x1080, 1024x768): no overlaps,
nothing on the thumbstick, the jump button or Roblox's top bar, buttons at least 64 px.
Phones with a notch or punch-hole: Roblox moves its jump button and thumbstick inside
the safe area, so `TouchButtons` measures the side insets (a `DeviceSafeInsets` probe)
and passes them to `Layout`, and keeps clear of Roblox's live JumpButton if it is still
in the way (`Layout.fit`). The spec also runs with 40 px insets on either side. The
layout is redone on rotation and resize.

PC: mouse to shoot, R reload, 1 / 2 (hotbar) for the guns, F car, T take a parcel.

## Layout

| Path | In the place |
| --- | --- |
| `src/shared/` | `ReplicatedStorage.Shared` (ModuleScripts; `Balance` tuning, `Logic/` pure rules) |
| `src/server/` | `ServerScriptService.Server` |
| `src/client/` | `StarterPlayer.StarterPlayerScripts.Client` |
| `tests/*.spec.luau` | Lune specs for the pure modules (not in the place) |

File suffixes: `.server.luau` is a Script, `.client.luau` a LocalScript, `.luau` a ModuleScript.

**Pure modules** (`src/shared/Logic/*.luau`) use no Roblox globals and `require` nothing.
Tuning comes in as an argument (`Balance`), so Lune can test them. `Balance` is a plain
table and requires nothing too. Distances in `Balance` are in metres as in the web game;
`Balance.studs` holds them converted at `STUDS_PER_M = 3.5`.

## Tools

```sh
tools/install.sh   # downloads Lune 0.11.2, Selene 0.28.0, Rojo 7.7.1 into .tools/ (git-ignored)
```

Rojo falls back to `cargo install rojo --version 7.7.1 --locked` if its zip can't be downloaded.

Selene uses `std = "roblox"`. The `roblox.yml` next to `selene.toml` is a small hand-written
Roblox std (selene couldn't fetch the Roblox API dump here). On a machine with plain
internet access, `selene generate-roblox-std` writes the full one.

## Check (before every commit)

```sh
tools/check.sh     # Lune tests, selene src, rojo build -> build/dusk.rbxl
```

Run one spec suite directly with `.tools/lune run tests/run.luau` (from `roblox/`).

## Publish

```sh
tools/publish.sh   # runs check.sh, then uploads build/dusk.rbxl and prints versionNumber
```

It POSTs the place to the Open Cloud Place Publishing API
(`universes/4566514367/places/13069732622`, `versionType=Published`). The API key is added
by the network proxy; the script sends no key, and no key belongs in this repo.
Publishing replaces the live test place.

Player test steps for each task are in `TESTING.md`.

## Gun sounds

```sh
python3 tools/sounds/make_sounds.py    # renders the 8 .ogg files to tools/sounds/out/ (numpy + ffmpeg)
python3 tools/sounds/upload_sounds.py  # uploads them (Open Cloud Assets API), writes src/shared/SoundIds.luau
```

Uploads count against a monthly audio quota. `tools/sounds/out/ids.json` (committed) records
what is already uploaded; a re-run uploads only the files missing from it. To replace a
sound, delete its entry first. New uploads are silent in game until Roblox moderation
approves them.

## Known limitations (version 1)

- **No DataStore session locking.** Coins load on join and save on leave, every 60 s
  and at shutdown. If a player hops to a second server before the first one saved, the
  later save wins and coins earned in between can be lost (or a spend undone). A failed
  load never saves over the real total (`SaveGuard`), but there is no lock or version
  check between servers.
- Server checks trust the client's character position (as Roblox does): a teleport
  exploiter is slowed, not stopped. Deliveries faster than the straight line at the
  car's top speed (x0.6) are refused, but coin piles have no such check.
- The car rig, police driving and phone layout were built and checked without Roblox
  Studio (Lune tests on the pure rules, by reading the rest); `TESTING.md` is the
  on-device check. The car keeps one last-resort wheel-direction safety net (at most one
  flip per session, warned in the console).
- Selene uses a small hand-written Roblox std (`roblox.yml`), so it checks syntax and
  style but not Roblox API names.
- New uploaded sounds are silent until Roblox moderation approves them.
- No shops, houses, traffic or Zombie Night from the web game yet; version 1 is the
  co-op crime-and-delivery loop.

