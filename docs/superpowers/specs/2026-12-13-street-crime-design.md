# Street crime: kill townsfolk, loot coins, police on foot — design

## Intent

The user wants Metro City crime to be a real way to earn money: the player can kill townsfolk and loot the coins they drop, and the police push back hard enough that it is a gamble, not free money. This is the first "economy" change after the casino props. Today deliveries pay ~15,000–18,000 coins an hour with no risk, bullets do not hurt townsfolk (they only flee), and the police only chase in cars and fine you when caught.

The user chose:
- **Police option B:** at 3 stars or more, cops leave their cars and shoot the player. Dying loses part of your cash, and loot you have not picked up is gone.
- **Build approach 1:** foot cops are part of the townsfolk crowd (same instanced humanoid, police uniform), with their own AI in the police code. No zombie-style wounds on cops or townsfolk.

## Goals

- Townsfolk (walkers, not shopkeepers or other indoor staff) can be killed by guns, melee, explosions and the car. They fall, lie dead for a while, and drop a coin pile.
- Walking over a coin pile picks it up (coins added, a coin sound, a short message). Piles vanish after a while.
- Killing is a serious crime: big heat, and anyone who sees it panics.
- At 3+ stars, police cars that reach the player stop and their cops get out on foot, walk toward the player, stop at range and shoot. They can be killed (they drop a small coin pile too) and killing a cop adds more heat.
- The player can die to cops. Dying outside Zombie Night is "Wasted": lose part of your coins, stars clear, respawn at the city centre with full health. The run does not end.
- The dead are replaced: the crowd refills to its normal size with new walkers spawning out of sight.
- Phones get the same rules with fewer foot cops.

## Non-goals

- No wounds, blood decals, dismemberment or ragdolls on townsfolk or cops (approach 1). A simple fall pose is enough.
- No changes to Zombie Night (townsfolk are not out then; zombies and their rewards stay as they are).
- No killing of shopkeepers and indoor staff (they keep the current "Hey! Watch it!" behaviour), so shops, the casino and the bars always work.
- No new police vehicles, helicopters, SWAT or roadblocks.
- No change to delivery pay, gun prices or the casino in this change.

## Anti-goals (would make this a failure even if it works)

- Crime that pays better than deliveries with less risk, so killing becomes the only sensible job.
- Foot cops that are unfair: hitting from out of sight, through walls, or killing the player in under ~3 seconds at 3 stars.
- Hurting the phone frame budget (the crowd must stay one instanced draw, plus its far level and shadow).
- Breaking existing behaviour: shops, chat, the car chase, busted, entering buildings to hide, taxi refusal, Zombie Night, saves.
- Bodies or piles that never go away, or a crowd that empties out.

## Constraints

- Single-file three.js r128 game; edit `src/` only, `index.html` is built by `npm run build` and checked by `npm run check`. New files go in `src/game/order.txt`.
- All key numbers go in the `BALANCE` object (see README "Balance and progression") so `tests/balance.mjs` can print and check them.
- Townsfolk are one instanced skinned mesh (`src/game/metro/townsfolk.js`, `src/game/enemies/bodies.js`): per-person pose objects copied into instance attributes each frame. Foot cops and the dead pose must work through that path.
- Police live in `src/game/metro/police.js` (`POL`, `polHeat`, `polStars`, `polCop`, `polBusted`). Police cannot enter buildings; that rule extends to foot cops.
- `damage()` in `src/game/enemies/zombies.js` ends the run with `gameOver()` outside Zombie Night; "Wasted" replaces that only in Metro City outside Zombie Night.
- Bump `CACHE` in `sw.js`, update README (Townsfolk, Police and wanted level, Balance) and CHANGELOG.
- Phones: at most ~10 extra draw calls in the worst case.

## Approaches considered

1. **Foot cops as part of the townsfolk crowd (picked).** Cops are townsfolk with a uniform colour set, a cap and a gun, drawn in the same instanced mesh; their behaviour is new code in the police module. Dead townsfolk use a new lying pose in the same mesh. Cheap on phones and fits the existing code. Trade-off: no zombie-style hit wounds.
2. **Foot cops built like zombies** (one skinned mesh each, zombie hit and death code). Nicer hits, but extra draws per cop and the zombie hit code is tied to waves.
3. **Cops as a zombie type.** Free pathing, health and death, but zombie code assumes Zombie Night (counts, waves, kill coins, music); rejected.

## The design

### Killing townsfolk
- Walkers get health (`BALANCE` value, e.g. 60 — a few pistol shots, one shotgun blast). Headshots count double, as for zombies.
- Every hit on a walker still makes them yell, flee and scare others (current `npcHit`), and adds heat as now.
- At 0 health the person dies: a short fall (about 0.6 s) into a lying pose, a death cry, the radar dot goes away. The body stays for about 30 s, then fades or sinks out of sight.
- Hitting a walker with the car above the current "knock" speed kills them too (today it only adds heat).
- Killing a walker adds a lot of heat: enough for 2 stars from zero on its own, so a second kill or a few more shots reaches 3 stars and foot cops. Witnesses within ~25 m who can see it flee.
- The crowd refills: a new walker spawns out of the player's sight, at least 40 m away, a few seconds after each death, up to the usual crowd size.

### Loot
- A dead walker drops a coin pile: 5–40 coins, about 1 in 6 "well-dressed" walkers (suit or backpack) drop 60–150. A dead cop drops 20–60.
- The pile is a small gold model on the ground with a gentle glow, like the other pickups. Walk within ~1.2 m to pick it up (not from inside the car). Message "+N coins", coin sound.
- Piles vanish after 60 s, and all piles are removed when the player is Wasted or busted.
- Rough ceiling, to keep the anti-goal: the 38-person crowd is worth about 1,000–1,500 coins if every one is looted, and that brings 5 stars.

### Police on foot
- At 3 stars or more, a police car that gets within ~25 m of the player, or gets stuck, stops; two officers get out (one on phones). At most 6 foot cops on computers, 3 on phones, at once.
- Foot cops are townsfolk-crowd humanoids in a dark blue uniform with a cap, holding a pistol pose.
- Behaviour: walk or run toward the player along open ground; when within ~18 m and with line of sight (the police LOS check), stop and shoot in bursts; re-position if the player hides. They do not enter buildings; if the player goes inside they wait near the door, as cars do now.
- Shots: hitscan with a visible tracer and muzzle flash. Damage and accuracy scale with stars; at 3 stars it should take a standing player about 4–6 s to die, at 5 stars about 2–3 s. Accuracy drops with distance and when the player moves fast or is in the car.
- Foot cops have health (e.g. 80). Killing one adds heat (a cop kill gives at least 4 stars). Dead cops drop a pile and lie like townsfolk.
- When stars drop below 3, foot cops walk back to their car and drive off, or despawn out of sight. When the last star goes, all cops leave.
- Being near a foot cop while stopped does not "bust" you; busting stays a car-only rule. At 3+ stars you can still be busted by a car.

### Wasted
- In Metro City outside Zombie Night, when health hits 0 (from cops or anything else), the screen shows "WASTED". You lose 20% of your coins (`BALANCE`, at least 50 if you have them), stars and heat clear, cops leave, unpicked piles are removed, a delivery in progress is cancelled, and you respawn at the city centre (where busted releases you) with full health. Revive effects (Second Wind, brew revive) still apply first.
- The number of times you have been Wasted is saved, like the busted count.

### Phones
- Same rules; at most 3 foot cops and one officer per car. Bodies use the crowd's single low-poly level.

### Balance numbers
All new numbers (health, heat per kill, loot ranges, rich chance, foot cop counts, damage per star, Wasted loss, timers) go in `BALANCE`. `tests/balance.mjs` prints a "Street crime" table and checks: a full crowd's average loot is under one hour of deliveries' pay divided by 10; dying at 3 stars takes at least 3 s standing still; Wasted takes a share of coins, not all.

## Left to the builder

- Exact pose, fall animation and fade for the dead; how the instanced shader holds a lying body (a root rotation is enough).
- The coin pile model and glow, within the existing pickup style.
- The uniform colours and cap, within the townsfolk colour-region scheme.
- Pathing for foot cops (straight line with simple solid avoidance is fine; the police car code shows the pattern).
- Exact sounds, reusing existing gun and hurt sounds where possible.
- The tests: a browser test for kill → pile → pickup, heat levels, foot cops appearing at 3 stars and shooting, Wasted, crowd refill, and no effect during Zombie Night.

## Team

Same three agents as the casino: a leader who reviews each task (code and screenshots), a designer who writes the look notes (dead pose, uniform, coin pile, tracer), and a coder who builds test-first.
