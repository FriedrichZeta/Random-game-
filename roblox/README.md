# Dusk on Roblox (co-op version 1)

A Rojo project, built and published from the command line without Roblox Studio.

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
