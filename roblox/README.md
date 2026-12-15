# Zombie Ruins (Roblox)

Co-op zombie wave game set in a burned-out city block at dusk. This folder is a
[Rojo](https://rojo.space) project.

## Layout

| Path | What it is |
| --- | --- |
| `src/shared/Logic/RuinsLayout.luau` | Pure, seeded map generator. Returns part, light and fx specs, markers and walk lines. No Roblox APIs, so Lune can test it. |
| `src/shared/MapKit.luau` | Turns a layout into Instances under `workspace.Map` and `workspace.Markers`. |
| `src/server/BuildMap.server.luau` | Builds the map (seed 7) when the server starts and prints the counts. |
| `src/client/` | Client scripts (flicker, dust, mood) arrive in Task 3. |
| `default.project.json` | Place tree, including the Lighting, Atmosphere and post effects from the look notes. |
| `tests/` | Lune specs (`*.spec.luau`), run by `tests/run.luau`. |
| `tools/` | `install.sh` (Lune, Selene, Rojo into `.tools/`), `check.sh`, `publish.sh`. |

Look notes: `docs/superpowers/specs/2026-12-15-zombie-ruins-look.md` (repo root).

## Workflow

```sh
tools/install.sh   # once
tools/check.sh     # tests, lint, build (build/place.rbxl); must pass before a commit
tools/publish.sh   # runs check.sh, then uploads build/place.rbxl as a new published version
```

`publish.sh` sends the place to Roblox Open Cloud through the session proxy, which adds
the API key. No key is stored in this repo.

`Lighting.Technology` (Future) is set in `default.project.json` because scripts can't
change it; `check.sh` builds an XML copy and fails if Rojo didn't write it.
