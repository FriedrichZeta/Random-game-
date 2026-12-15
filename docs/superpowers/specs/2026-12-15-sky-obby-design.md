# Sky Obby — design

An obstacle course (obby / parkour) in the sky, phone-first, 1–6 players, published to the existing place (replaces the Zombie Ruins build; the zombie code stays in `roblox/` in git, untouched).

## Feel
- Bright, friendly, readable: a pastel sky at golden hour, floating islands and platforms in clear colour bands per world, white clouds below, soft sun glow. No dark map (the user said the zombie map was "too dark").
- Forgiving on a phone: wide platforms early, no pixel-perfect jumps, generous checkpoints, no sprint needed.

## Course
- 40 stages in 4 worlds of 10: **Meadow Clouds** (easy: plain jumps, wide gaps), **Candy Peaks** (moving platforms, thin beams), **Neon Factory** (spinners, disappearing tiles, lava strips), **Storm Crown** (everything together, tighter timing). Stage 40 is the finish podium with confetti.
- A checkpoint pad every 5 stages (8 total plus start); touching it saves progress; respawn there. Falling below the kill plane (or touching lava) respawns the player at the last checkpoint.
- Obstacles: static gaps, narrow beams, staircases, moving platforms (back-and-forth, constant speed), spinning bars (fixed speed, low enough to jump over), disappearing/reappearing tiles (visible warning, 1.5 s up, 1.5 s down), lava strips, jump pads (fixed launch), conveyor strips.
- Leaderboard: `leaderstats` with **Stage** (highest checkpoint reached, saved for the session only) and **Deaths**.
- A small HUD: "Stage N / 40", a timer since start, and a message on each checkpoint and on finishing. Finishing shows the player's time.

## Jump physics (binding for every generated gap)
Roblox defaults: gravity 196.2, WalkSpeed 16, JumpHeight 7.2 (jump speed ≈ 53.2, airtime ≈ 0.54 s). Reachable: horizontal ≈ 8.7 studs edge-to-edge at walk speed, rise ≈ 7.2. Design limits with a safety margin:
- max horizontal gap (edge to edge): world 1 ≤ 5.5, world 2 ≤ 6.5, world 3 ≤ 7.2, world 4 ≤ 7.8 studs
- max rise between consecutive surfaces: ≤ 4.5 studs (worlds 1–2), ≤ 5.0 (worlds 3–4); drops are unlimited but ≤ 40
- minimum landing area: 6×6 (world 1), 4×4 (world 2), 3×3 (3–4); beams ≥ 2 wide
- moving platforms: speed ≤ 10 studs/s, travel ≤ 24, the player must be able to board at both ends (the end positions are checked as gaps against the neighbours)
- no stage may need a jump that depends on the sprint

## Global constraints
- Under 3,000 parts; at most 4 lights; fx budget small (no heavy particles); StreamingEnabled on (stage models persistent per world, streamed in 400 stud radius).
- Server-side movers (TweenService/anchored CFrame stepping) so every client sees the same; client only for HUD.
- Markers: `workspace.Markers.Checkpoint1..8`, `Start`, `Finish`.
- No sound uploads (asset audio failed to load in the zombie build; keep this game silent or use only Roblox built-in free-to-use sounds via no ids).
- No API key in the repo; publish via the tool script only.
