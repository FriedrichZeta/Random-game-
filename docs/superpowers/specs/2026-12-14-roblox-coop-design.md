# Dusk on Roblox: co-op version 1, design

## Intent

The player wants to play Dusk with friends. They chose Roblox because their
friends already have it. They have no PC or Mac, only an Android phone, so
Roblox Studio is out: everything is built from code in this repo and
published through Roblox Open Cloud. They test by playing on the phone.

Version 1 is the Metro city core, co-op. Later batches port more of the web
game (Zombie Night, skills, other maps, casino) one at a time.

## Goals

- Up to 6 friends on one server in a Metro-style city, playing together.
- The core loop from the web game: walk, shoot, drive, earn coins from
  deliveries and street crime, and run from the police.
- Plays well on a phone: touch buttons for shooting, entering cars and
  interacting.
- Coins are saved per player between sessions.

## Non-goals (version 1)

- Zombie Night, skills, forge, drones, other maps, casino, hospital,
  colosseum. These come in later batches.
- Monetisation (game passes, dev products).
- Hand-made models, meshes or uploaded images. Everything is built from parts
  in code, because Studio is not available.
- A one-to-one port of the web code. Roblox has its own physics,
  characters, networking and UI, so we use those instead.

## Anti-goals (a failure even if it runs)

- Friends can hurt each other (co-op was chosen; friendly fire is off).
- Exploitable money: a client can never grant itself coins. The server owns
  coins, damage, police and loot.
- Unplayable on a phone: tiny buttons, controls that don't work, or frame
  rate falling apart on a mid-range Android.
- Lost progress: a crash or a bad save must never wipe a player's coins.

## Constraints

- No Studio. The project is a Rojo project in `roblox/`. `rojo build`
  makes `roblox/build/dusk.rbxl`, which is published with
  `POST https://apis.roblox.com/universes/v1/4566514367/places/13069732622/versions?versionType=Published`.
  The API key is a network secret on this repo's cloud environment and is
  never written to the repo.
- Checks run here with no game engine: Rojo build, `selene` lint, and
  `luau-analyze` type checks where they can be installed. Play testing is
  done by the player on the phone, who reports errors from the `/console`
  developer console.
- Because there is no engine to test against here, the code stays simple
  and uses well-known Roblox APIs (Humanoid, RemoteEvents, DataStoreService,
  ContextActionService, VehicleSeat or a scripted car body).
- The web game in `src/` is unchanged by this work.

## Approaches considered

1. **Rojo project in the repo, published through Open Cloud.** Chosen,
   because the player has no PC; it was proven by publishing a test place
   (version 3).
2. One generated `.rbxlx` place file opened in Studio. Ruled out: needs a PC.
3. Copy-paste scripts into Studio. Ruled out: needs a PC.

## Design

### Game structure

- **Server** (`ServerScriptService`): owns the world build, coins and
  saving, damage, townsfolk, police, deliveries and loot piles.
- **Client** (`StarterPlayerScripts`): input, camera, HUD, touch buttons,
  muzzle effects and sounds, and requests to the server ("I fired here",
  "enter car", "pick up").
- **Shared** (`ReplicatedStorage`): balance numbers (ported from
  `BALANCE` in the web game where they apply) and remote events.

### City

A grid city built by a server script at startup: roads with lane lines and
sidewalks, block buildings of varying height with lit windows, street
lights, a few parks, a delivery depot, and a police station. Day and night
cycle using `Lighting.ClockTime`; street lights and windows glow at night.
The part count is kept low enough for phones (target under about 6,000
parts; StreamingEnabled on).

### Players and combat

- Standard Roblox characters (R15), 100 HP, health regen off.
- Two guns to start: a pistol and a rifle, as Tools built from parts. Hit
  detection is a server raycast from the player's head toward the aim
  point the client sends, with a range limit and a fire-rate check on the
  server.
- Friendly fire is off. Headshots deal double damage, as in the web game.
- Phone: a Shoot button, an aim-at-screen-centre crosshair, and a Reload
  button. PC and console get mouse and gamepad for free.

### Car

Simple scripted cars (a body with a `VehicleSeat` and four wheels using
Roblox constraints). Players spawn a car at a car point or take a parked
one. A second seat lets a friend ride along. Hitting townsfolk at speed
kills them, as in the web game.

### Money

- Coins are saved in a DataStore per player, with retries, saved on leave
  and every 60 s. `leaderstats` shows coins on the player list.
- **Deliveries:** pick up a parcel at the depot and drive it to a marked
  drop point. Pay scales with distance. This is the "normal job".
- **Street crime:** townsfolk (simple R15 NPCs walking the sidewalks) can be
  killed. Each drops a coin pile (40 to 145, a rich one 200 to 410 about one
  time in six) that lasts 60 s; any player on foot can pick it up. Crime
  pays about 1.5 times deliveries, the same target as the web game.

### Police (shared by the group)

- One wanted level for the whole server, 0 to 5 stars, raised by crimes
  near any player and decaying over time when out of sight.
- 1 to 2 stars: patrol cars chase. 3+ stars: cops get out and shoot.
  Busted (cop catches a player on foot at low stars) costs the fine from the
  web game.
- **Wasted:** a player killed outside a safe zone loses 20% of coins, capped
  at 5,000 (minimum 100 if they have it), and respawns at the city centre.

### UI

Coins, wanted stars, a minimap or compass arrow to the delivery target, and
a short "WASTED" or "BUSTED" card. Large touch targets on phones.

## Left to the builder

- File and module layout inside `roblox/`.
- Exact city size, building styles and colours, within the part budget.
- Gun stats, police AI details and car handling, starting from the web
  game's balance numbers where they exist.
- Which lint and type-check tools can be installed here.

## Later batches (not in this design)

Zombie Night, the skill system, the forge and weapon classes, other maps,
the casino, and game passes.
