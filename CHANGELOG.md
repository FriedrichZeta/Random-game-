# Changelog

What changed in Dusk Arena FPS, newest first. Numbers in brackets are pull requests. Details of each feature are in the [README](README.md).

## Roblox co-op version 1 (2026-12-14)

A co-op Roblox version of Metro City for up to 6 friends, played on phones, in `roblox/` (see [Roblox version](README.md#roblox-version)). The browser game is unchanged.

- **City:** a code-built Metro City (under 6,000 parts) with four building styles, lit windows, neon shop signs, street lights and a 16-minute day-night cycle.
- **Coins:** saved per player (load on join; save on leave, every minute and at shutdown). If loading fails, the HUD says "loading failed" and the real total is never overwritten.
- **Guns:** pistol and rifle with muzzle flash, tracers, impacts, casings, recoil and synthesised sounds. The server checks every shot (range, rate, ammo, alive, on foot); swapping guns can't raise the fire rate. No friendly fire.
- **Street crime:** townsfolk walk the sidewalks; shooting or running one over drops a coin pile (rich piles sometimes). Only one player gets a pile.
- **Cars and deliveries:** one car each from the car points (it parks beside you, never on top of you), a friend can ride along. Parcel jobs from the depot pay by distance with a 4-minute limit; a friend who rode most of the trip gets half the pay on top. Deliveries faster than possible are refused.
- **Police:** a shared wanted level of up to 5 stars. Police cars drive the roads; at 1-2 stars an officer arrests you on foot (BUSTED, a fine), from 3 stars officers shoot. Dying while wanted is WASTED (20% of your coins, 100 to 5,000). Only the player who committed the crime is chased; a police car stuck behind something gives up and leaves.
- **HUD and phone buttons:** coins with a floating +/- change and five wanted stars (blinking as the level rises) top right, the job arrow top centre, messages top left, big WASTED and BUSTED cards. FIRE, RELOAD, the gun switch, CAR and TAKE are placed from the screen size so they never cover Roblox's thumbstick, jump button or top bar, checked on five screen sizes.
- **Known limitation:** no DataStore session locking yet (hopping servers within a minute can lose recent coins).

## Casino props (2026-12-13)

- The Grand Casino's box props are replaced by code-built models: slot machines with spinning reels, a lever and chasing bulbs; a roulette wheel and table; half-moon blackjack tables; lit bars with bottles, taps and stools; the VIP Wheel of Fortune and tufted sofas; and a cashier with a marble counter, glass teller window and brass grille.
- The reels, roulette ball and wheel follow the game: they turn during a spin and stop on the result the menu or message shows.
- Games, payouts, interaction spots and collisions are unchanged. Animation runs only inside the casino, on your floor, and phones get a simpler version of every prop.
- Repeated parts share merged and instanced meshes, and everything is freed when Metro City is rebuilt.

## Weapon sound rework (2026-12-13)

- Gunshots are now pre-rendered layered shots instead of thin noise bursts: a sharp crack, a saturated low thump, a mechanical click and a tail, each gun with its own character and 3-4 variations so repeats don't sound identical.
- Reloads, dry fire, weapon swaps, brass casings, ricochets, hit markers and kill confirms are rebuilt as physical foley (mag out/in, slide and bolt, revolver cylinder, shotgun shells, plasma cell charge).
- Explosions hit harder with a long rumble tail; new bullet impact sounds on zombies and on concrete, metal, wood, sand and dirt; heavier ground-pound, stomp, landing, zombie death and bite.
- Phones render fewer variations with shorter tails.

## Arcane Forge (2026-12-13)

- New in-match weapon upgrade machine on every survival map (and in Metro City during Zombie Night): E puts the weapon in hand in for 3 s for 5,000 / 15,000 / 30,000 score (free in Training), up to level III.
- Per level: damage ×1.6 / ×2.2 / ×3 on top of the attack cap, magazine +25%, ammo refilled, roman numeral name, glowing camo, and one special effect per gun (explosive, pierce, burn, freeze, ricochet, Thunder rounds, cluster bomblets, blue fire, 6-zombie chains, sword waves).
- Upgrades last for the match; a weapon left in the forge comes back upgraded on death, match end or map change.
- Forged weapons change shape per level: energy coils and glowing trim (I), a heavier shroud, side fins and a core that pulses when you fire (II), then armour plates, orbiting runes and a muzzle flash in the level colour (III). Each gun has its own theme: lightning arcs on the Storm Wyrm and revolver, blue flame vents and scale plates on the Dragon Rifle, ice crystals on the sniper, fins on the rocket launcher, longer glowing blades on swords. Taking a weapon back plays a short spin-and-flash reveal. Phones get fewer parts and no runes.

## Eye of the Storm (2026-12-12)

A new ultimate for the Storm Wyrm on **Y** (90 s cooldown), next to the Dragon Rifle's T and the Void Sword's Z. It needs the Storm Wyrm in hand, is hidden until you own it and is blocked in peaceful Metro City.
- **10 s storm:** a dark cloud follows 14 m above you. Every 0.3 s a sky bolt hits the zombie nearest the crosshair within 40 m for 120 × the gun's multiplier and chains to 2 more at 70%; bosses take +30%.
- **While it lasts:** Storm Wyrm shots cost no ammo and every 3rd shot is a Thunder Wyrm.
- **Thunderfall** at the end: 400 × multiplier within 10 m (half at the edge) and a 1.5 s stun on non-boss zombies.
- The gun's damage multiplier now lives in one helper (`wMult`) used by `fire()`, melee and the ultimate.
- The new skill takes slot 9, so the class skills keep slots 7 and 8. Y joins the keys Settings > Controls will not remap.
- New test `tests/eye.mjs`.

## Storm Wyrm buff (2026-12-12)

The Mythic Storm Wyrm was weaker than the Common Assault Rifle at single targets (about 148 sustained DPS against 164) and poor against bosses, because its chain needs other zombies.
- **Stats:** damage 58 → 80, fire interval 0.26 → 0.20 s, magazine 16 → 20, reload 2.1 → 1.8 s, reserve 96 → 160. Sustained single-target DPS is now about 276, on par with the Dragon Rifle (270).
- **Headshots** use the weapon's own multiplier (×2) instead of a hard-coded ×1.6.
- **Chain:** range 7.5 → 9 m, damage loss per jump 30% → 20%, and each Armor Piercing perk level adds one jump (the perk did nothing for this gun before).
- **Thunder Wyrm** every 6th shot instead of every 8th. A boss can be bitten and zapped every 0.3 s instead of 0.6 s. The wyrm's bite and zap now have separate cooldowns: before, the zap just before the bite blocked it, so a passing wyrm only ever zapped a lone boss (90 damage per wyrm in the tests, now 160).
- **Overcharge:** a bolt that hits a zombie with no other zombie in chain range deals +25% damage, with a brighter bolt.
- Against a lone boss with body shots this adds up to roughly 430 damage per second, up from about 175.
- New `tests/weapons.mjs` (sustained DPS of every gun from the weapon table) in the balance CI job. Developers can fire a test bolt with `window.__duskStorm`.

## Phase 10e: smooth character models (2026-12-12)

- **Zombies and Metro City townsfolk are smooth procedural humanoids** instead of boxes, cylinders and spheres: capsule arms and legs, a shaped torso (with a belly on bloaters and tanks), a rounded head with jaw, nose, ears and brow, hands with a thumb (fingers on zombies on a computer), shoes, and a simple face (glowing eyes and a gaping mouth on zombies; eyes, brows and lips on townsfolk). All built in code at start-up: no model files, still one `index.html`.
- **The random look is kept:** skin, hair or hood, shirt pattern, trousers, torn sleeves and trouser legs, bib and helmet, elite band, height, width and size, and every extra (horns, spikes, glow, sacs, gun). Each zombie paints one 256 px texture; townsfolk keep their skin, hair or cap, shirt, trousers, dress, long hair, backpack and sleeves.
- **One skinned mesh per zombie on a 12-bone rig** named after the old parts, so the walk, run, attack lunge, hit flinch, crippled legs, boss poses, allies and the roguelite code drive it unchanged and blend as before. **Deaths go limp** (knees fold, arms trail, head lolls, jaw drops) and a shot-off head shrinks its bone away.
- **Wounds** are placed by testing the shot against a capsule around each posed bone, and stick to that bone.
- **Level of detail:** a full body (about 1,520 vertices) and a low-poly one (about 850) past 22 m (40 m for bosses) on a computer; **phones only build the low-poly body**. Same-shape bodies share geometry; the per-zombie texture is freed when the corpse sinks.
- **Townsfolk in bulk:** one instanced mesh for the whole crowd (two on a computer: full detail within 24 m, about 1,980 vertices; beyond that a low-poly body without face parts, about 920), skinned in the vertex shader from a few numbers per person, in the colour and the shadow pass. Phones use one low-poly body with a face (about 1,110).
- **Cost** in the software-rendered tests (960×540, High, against Phase 10d, three fresh pages per build, alternating, medians): twelve zombies in the Desert 170 → 167 ms (−1.6%) with draw calls halved (1399 → 677); the Metro City start with its townsfolk 397 → 388 ms (−2.1%), draw calls 1010 → 916. Repeated runs put both within about ±6% of the old build, which is the noise of these measurements. CPU time per frame drops with the draw calls; the smoother bodies add vertex work.
- New test `tests/bodies.mjs` (with an optional older build to time against) and a CI job for it.

## Phase 10d: world detail at High (2026-12-12)

- **Puddles on wet Metro City nights.** Patches of standing water on the road reflect the street lamps, lit windows, buildings, trees and cars, with a light ripple, and turn more mirror-like the flatter you look. One shared screen-space reflection at half width and half height (a quarter of the pixels) does all of them; where it finds nothing it shows the night sky colour. More and bigger puddles the wetter the night.
- **Grass** on the Metro City park and garden lawns and around the Desert oasis: instanced clumps of blades that sway in the wind and shrink away with distance, one draw per lawn, only for the lawns near you and in view.
- **Wind** sways the Metro City trees and the Desert palms (the leaves flutter too), in the vertex shader. This one also runs on phones.
- **Soft particles:** smoke, dust and flames fade where they meet the ground and walls instead of cutting a hard line into them.
- **Decals:** blood where zombies are hit and a pool where they fall, scorch marks from explosions, and skid marks when your car brakes or turns hard. Each kind has a cap (48 blood, 16 scorch, 200 skid pieces) and old ones fade out; three draw calls for all of them.
- **Depth of field** when you look through a scope (what is nearer or farther than your target goes soft) and a **light motion blur** while you sprint or drive fast. **Settings > Graphics** has a switch for each (on by default, saved, restored by Reset). Your gun stays sharp.
- All of it is at **High** and **High-** on a computer, apart from the sway. Medium, Low and phones draw exactly as before. The F3 overlay has a `detail` line.
- Cost in the software-rendered tests: 0 to 5% per frame depending on the scene, about 15% more while scoped (depth of field) and 6% while the motion blur runs.
- New test `tests/detail.mjs` and a CI job for it. `tests/ao.mjs` now holds this phase off, so it still checks the occlusion on its own.

## Phase 10c: ambient occlusion at High (2026-12-12)

- At **High** and **High-** on a computer, the fake wall shading (`aoMat`) is replaced by real screen-space ambient occlusion (SAO). Corners, kerbs, the ground under cars, the foot of lamp posts and fences, furniture against walls and the gaps between containers now darken where light cannot get in, and it follows cars, zombies and crates too.
- It sits in the post pipeline in `renderer/post.js`: the scene target keeps a 24-bit depth texture (no extra geometry pass), then four small passes run before the gun is drawn (occlusion at **half resolution**, two **bilateral blurs**, a depth-aware upsample), and the composite multiplies the picture by the result **before tone mapping**. The gun, lamps, neon and the sky are not darkened.
- New **Settings > Graphics > Ambient occlusion** switch (on by default at High, saved, restored by Reset). Off returns the game to exactly the previous picture.
- `aoMat` stays as the fallback: Medium, Low and phones (unchanged shader), High with the switch off, and any graphics card where the occlusion shader fails to compile (the game turns it off by itself). While the real occlusion runs, `aoMat` is switched off through one shared uniform, with no shader rebuild.
- The F3 overlay shows `AO on` or `AO off`. New test `tests/ao.mjs` and a CI job for it.

## Phase 10b: cascaded shadow maps on the big maps (2026-12-11)

- At **High** and **High-** on a computer, Metro City, Ruined City and Rustport Docks use three cascaded shadow maps instead of one sun shadow map. Shadows near you are two to three times sharper (about 3 cm per shadow texel instead of 6 to 10 cm), and they now reach 170 m in Metro City (was 100 m) and about 105-118 m in Ruined City and Rustport Docks (was 58 m).
- The cascades follow the Metro City sun and moon, blend across their seams, and work with the Phase 10a materials. Lambert materials that are not converted share the sun equally across the three cascades.
- Cost control: the middle and far cascades are redrawn every second and third frame, and only bigger objects cast into them. High- uses 1024 px cascades.
- Medium, Low, phones and the other maps keep the single shadow map. Switching the graphics setting (or Auto stepping down) turns the cascades off and takes their shader off every material.
- New test `tests/csm.mjs`.
- `src/game/renderer/csm.js` is ported from the three.js r128 `examples/jsm/csm` code (MIT).

## Phase 10a: realistic materials at High (2026-12-11)

- At **High** and **High-** on a computer, the world's matte materials are swapped for physically based ones (`MeshStandardMaterial`): every kind of surface has its own roughness and metalness (brick, concrete, stucco, asphalt, paving, sand, sandstone, wood, tiles, hospital floor, dock steel, containers, car paint, chrome, gold, glass, casino carpet, fabric, leaves), with a matte default for anything else.
- Normal maps (and roughness maps for roads, paving, tiles and dock steel) are made from the existing canvas textures when a map loads: brightness as height, a Sobel filter for the slope, the same wrap and repeat as the colour texture. Nothing is downloaded and no asset files were added.
- Shiny surfaces reflect the sky through the existing environment map, which fades after dark in Metro City. Wet Metro City nights make the asphalt and paving glossy, so the street lamps leave highlights on the road.
- Lamps, the flashlight, the sun and the sky light are set per map so every map keeps its mood and brightness. Sky, signs, neon, particles, glass decals, water and anything that glows are left as they were.
- Phones, Medium and Low are unchanged. Changing the graphics setting (or Auto stepping down) swaps the materials back and the existing cleanup frees the extra textures and shaders.
- New test `tests/pbr.mjs`: before/after screenshots of every map, brightness, frame time and the shaders used on phones and at Medium.
- Also: removed a duplicate `license` key in `package.json` and a duplicate License section in the README.

## Performance overlay no longer pops up by accident (2026-12-11)

- On a phone, the three-finger tap that shows the performance overlay now only works on the pause screen. Before, walking, looking and shooting at the same time could switch it on in the middle of play. F3 on a computer is unchanged.

## MIT License (2026-12-11)

- The game is now released under the MIT License (`LICENSE`). The README has a License section, and `package.json` says `"license": "MIT"`.

## Metro Arms: a big gun store, and guns at any time (2026-12-11)

- **Metro Arms**, a new big gun store in the block just west of your house: a showroom with gun racks, glass display cases and a counter, and a four-lane shooting range at the back with eight knock-down targets. It is on the radar and the taxi list.
- It sells the four Gun Shop guns plus Pistol (150), Storm Shotgun (500), Dragon Minigun (2,200), Plasma Ray (2,800) and Rocket Launcher (3,500).
- **Guns you buy are yours to carry at any time in Metro City**, not only on Zombie Night. Every gun shop also sells ammo refills (10% of the gun's price, at least 15 coins).
- On Zombie Night the police pistol and shotgun are added and your guns are reloaded; at dawn only the police guns are taken back.
- Shooting at a townsperson outside Zombie Night gives you a wanted level.
- New City goal **Full arsenal** (own all 9 guns, 3,000 coins); **Armed and ready** now asks for any 4 guns.
- New test `tests/arms.mjs` and a CI job for it.

## Delivery pay lowered (2026-12-11)

- Metro City deliveries pay 25 coins plus 0.5 per metre (was 0.8), with the same speed and streak bonuses. A long delivery with a full streak now pays about 272 coins instead of 405, and steady delivering earns about 15,000 to 18,500 coins an hour instead of 23,000 to 24,000.

## Phase 9: code health and documentation (2026-12-11)

- The game code moved out of `index.html` into 82 small files under `src/`, grouped by area (core, save, renderer, input, player, weapons, enemies, skills, maps, metro, ui, audio, progress).
- `build.mjs` joins them with esbuild back into the same single offline `index.html`. The built file is byte for byte the same as before, so nothing changes for players.
- A new CI check fails a pull request whose `index.html` is not the build of `src/`.
- README: one copy of Brew machines instead of two (the first was cut off), every Metro City section under one heading, a table of contents, and a section for developers.
- This changelog.

## Phase 8: audio [#27] (2026-12-11)

- Separate volume buses for music, sound effects, interface sounds, ambience and voices, with three new sliders. Old saves copy the old sound effects volume into them.
- Music ducks during the Zombie Night radio warning, when a boss appears, while the announcer speaks and when a nearby townsperson talks.
- 3D sound (HRTF) for zombies, gunfire, explosions and drones, capped at 12 voices on a computer and 6 on a phone.
- Footsteps by surface: sand, asphalt, stone, grass, hospital tiles, dock metal, container and car roofs, wood and casino carpet.
- Townsfolk and the radio speak with a generated mumble under the subtitles.

## Phase 7: graphics and atmosphere [#26] (2026-12-11)

- A colour palette, fog and light per map, light bloom for neon, lamps, muzzle flash and skills, and fake ambient occlusion where walls meet the ground.
- Metro City windows reflect the sky and show curtains by day and warm rooms at night. You now start on the sidewalk by your house instead of on the road between cars, with no tree crown hanging over the start.
- Zombies vary in clothing, colour and size, blend walk and attack, and show wounds where they are hit.
- Distance-based detail (LOD) for buildings and trees.

## Phase 6: UI, UX and onboarding [#25] (2026-12-11)

- A two-minute skippable tutorial, a Metro City HUD with clock, money and goal outside Zombie Night, one context button on touch screens and uniform interaction prompts.
- New settings: field of view, invert Y, key remapping, colour-blind modes, HUD and text size, and subtitles. A pause screen with controls and the current goal. Safe-area layout and 44 px buttons on phones.

## Fix: guns not visible in the hand [#24] (2026-12-11)

## Phase 5: balance and economy [#23] (2026-12-11)

- All important numbers in one `BALANCE` object, a cap on stacked multipliers, gacha odds and a Mythic pity, Metro City income checked against prices, and a wave 1–100 curve per difficulty.

## Phase 4: smarter zombies and pacing [#22] (2026-12-11)

- Pathfinding around buildings and cars, an AI director that spawns out of sight and gives breaks when you are hurt, role behaviour for Leaper, Gunner, Medic and Bloater, and boss attacks announced at least 0.8 s ahead with a second phase at half health.

## Phase 3: combat feel [#21] (2026-12-11)

- Hit markers and sounds for hit, headshot and kill, headshot damage per weapon, zombie hit reactions, hit-stop, screen shake with an off switch, a damage direction arc, low-health vignette and heartbeat, touch aim assist, and a distinct recoil, spread and reload per gun.

## Phase 2: performance [#20] (2026-12-11)

- Graphics presets (Auto, High, Medium, Low), an F3 overlay, cheaper far-away AI, bulk-drawn townsfolk and reused effects.

## Phase 1: stability and memory [#19] (2026-12-11)

- GPU memory is freed when the map changes, similar materials are shared, all saves live in one `dusk.save` entry with Export and Import, and an uncaught error shows a tap-to-reload message.

## Phase 0: the game starts again [#18] (2026-12-11)

- Fixed the title screen that stayed on Loading after #16. Added the Playwright smoke test that plays every map and mode on every pull request.

## Before the phases

- Metro City: livelier nights with lamp light, wet roads and windows that go dark [#17], Zombie Night and the Gun Shop [#16], unarmed free roam with shops, a bag, books and medicine [#15], townsfolk [#13], and the map itself [#8].
- Weapons: Void Sword [#11] and Shadow Twin Blades [#12] buffs, the shotgun reloads only missing shells [#10], reload animations for every gun [#9].
- Offline: three.js inside `index.html` [#5] [#7] and an installable app for phones [#6].
- Tactical HUD and the Tank shield [#3] [#4], the Earthquake skill and a new setup screen [#2], bug fixes, the realism update and the Storm Wyrm [#1].
