# Save system

Player progress is saved with DataStoreService, so levels, coins and gear survive leaving the game.

## What is saved

One record per player, key `player_<UserId>`, in the store `PlayerSave` (Studio uses `PlayerSave_Studio`, so
testing never touches live players' saves):

```
{ version = 1, savedAt = <os.time>, lock = { job = <server JobId>, time = <os.time> } | nil,
  data = { exp, coins, potions, gear = { weapon?, armour? }, weapons = { "Sword", ... }, equipped, class } }
```

- `exp` gives the level (levels come from the EXP curve, so the level isn't stored twice).
- `gear` is Mira's gear (Honed Blade, Padded Armour); `weapons` and `equipped` are Garrick's.
- Health, mana and stamina are not saved: they refill on every spawn, so there is nothing persistent in them.

## Rules (`src/shared/Logic/SaveData.luau`, pure and tested)

- **Version and migration.** Every record carries `version`. `MIGRATIONS[n]` turns version n into n + 1 and they
  run in order on load. Version 0 is an unversioned flat table (`exp`, `coins`, `potions`, `gear`), the shape the
  profile had before weapons. A record from a newer version than this server knows is loaded read-only: the player
  plays, but this server never writes over it.
- **Validation.** Every loaded value is checked and clamped on the server: numbers must be finite, whole and in
  range (coins 0 to 1,000,000,000, EXP 0 to 100,000,000, potions 0 to the carry limit); gear, weapons and the class
  must be known ids; the sword is always owned; an equipped weapon that isn't owned falls back to the sword. Junk
  of the wrong type becomes the default.
- **Session lock.** Loading claims the record with `UpdateAsync`, writing a lock `{ job, time }`. A lock held by
  another server is respected while it is fresh (refreshed by every autosave; stale after 330 s, more than two
  autosaves). Saves only write when the lock is still this server's; leaving releases it. In Studio, a lock left
  by an earlier Studio test is taken over at once.
- **Retry.** Every DataStore call is wrapped in `pcall` and retried up to 5 times with backoff (1, 2, 4, 8, 8 s).
  Errors that mean the store can't be used at all (Studio without API access, an unpublished place) stop at once.

## Flow (`src/server/SaveService.luau`)

1. **Join:** claim and load. Until the load finishes the player has no profile, so no coins, EXP or trades are
   counted (a load takes well under a second normally).
   - Loaded: the profile is filled from the record and saving is on.
   - Locked by another live server after the retries: the player is kicked with "Your save is still in use on
     another server. Please rejoin in a moment." so two servers never write the same save.
   - The store is unavailable or every retry failed: the player plays with default data, **saving stays off**
     for them, the Output shows a clear warning and the player sees "Progress won't be saved this session."
     A failed load therefore never overwrites a real save.
2. **Autosave** every 120 s for every player whose load succeeded (this also refreshes the lock).
3. **Leave** (`PlayerRemoving`): save and release the lock.
4. **Shutdown** (`BindToClose`): save and release every player in parallel, waiting up to 25 s.

Only one save per player runs at a time; after the release no further save is written for that session.

## Testing in Studio

Saving in Studio needs the place to be published and **Game Settings > Security > Enable Studio Access to API
Services** turned on. Without it, the game still runs: the Output warns once that saving is off and everyone plays
with default data.

## Tests

`SaveData.spec` covers defaults, the round trip profile to record to profile, clamping and junk, the v0 migration,
newer records, the lock claim and commit rules (fresh, own, other, stale, Studio), release, backoff and which errors
are fatal.
