# Phone testing

Play the published place on the phone. Tick each item, note anything odd, and attach
screenshots.

## Task 2: the map

Walk the whole arena: the base, all four avenues, the ring road, every alley up to its
dead end, and along the edge ruins.

- [ ] **Smooth?** Frame rate stays steady everywhere, including next to the fires, the bus
      and in the foggy alleys. (If not: note where. First fix is removing the Clouds.)
- [ ] **Looks ruined, not blocky?** Broken buildings, rubble, burned cars, cracks and puddles
      read as a wrecked city at dusk, not as stacked boxes.
- [ ] **Can you get out anywhere?** Try jumping onto rubble, cars and collapsed floors near
      the edge. You should never get over the edge wall or fall into the void.
- [ ] **Stuck anywhere?** Walk from the base to each alley end. Nothing should trap you or
      block the avenues, the ring road or the alleys.
- [ ] **Climb test.** Try to climb the pancake collapses (the slab stacks at F3 by the
      north alley, F6/F7 on the east side, F8 south, F10 west, E1 near the bus) and jump
      from them toward the alley and edge walls. You should never get onto a wall top.
- [ ] Ground doesn't flicker (no z-fighting on cracks, puddles or patches).
- [ ] Fires, smoke and the floodlight show up; alley fog is visible but not a wall.

Screenshots (add below):

1. From the spawn, looking along an avenue.
2. The base plaza with the floodlight.
3. The burning bus.
4. An alley dead end with fog.
5. Anything that looked wrong.

Notes:


## Sprint

- [ ] **Phone:** a round **RUN** button sits up and to the left of the jump button and
      never covers it (check in portrait and landscape if you can, and on a notched
      phone). Tap it: it turns orange. Walk: you run noticeably faster and the view
      widens a little, smoothly. Stop: RUN turns itself off and you walk again.
- [ ] Tapping RUN while standing still keeps it on until you move and then stop.
- [ ] After dying and respawning, walking speed is normal and RUN still works.
- [ ] **PC:** holding LeftShift runs; letting go walks. The view eases in and out, no jerk.
- [ ] The camera never jumps or drifts while sprinting.

## Mystery chest

The chest stands in the plaza's south-east corner, just outside the diagonal sandbags
(walk out of the ring toward the corner between the east and north avenues).

- [ ] It reads as a heavy wood-and-iron chest with a faint orange glow along the lid
      seam and a small warm light. It doesn't block the avenue paths.
- [ ] Walk up: an **"Open Chest"** prompt appears within about 8 studs (also from inside
      the sandbag ring, over the bags). Hold it briefly (0.4 s).
- [ ] The lid swings open and glows inside; weapon names spin above the chest, slowing
      down, then one name shows large and gold for about 6 seconds.
- [ ] The lid closes; the prompt stays hidden for about 4 seconds, then comes back.
- [ ] While someone else's roll is running you can't start another.
- [ ] Two rolls in a row never give the same weapon.
- [ ] You can't use the chest (lid shut or open) to climb onto anything.

## Guns: data, models and loadout

No firing yet (that is the next task): this checks the guns exist, look right and are handed
out correctly.

- [ ] **Spawn:** you start with a **Pistol** already in your hand, and it shows in the hotbar
      (phone: the tool slot at the bottom). Nothing else is carried.
- [ ] **Chest gives a gun:** open the chest. When the gold name settles, the gun appears in
      the hotbar (not in your hand) with the name the chest showed.
- [ ] **No duplicates:** win the same gun twice. You still have one tool of that name.
- [ ] **Three at most:** with 3 guns carried, a 4th win replaces the one in your hand (the
      Pistol too) and puts the new one in your hand. Never more than 3 in the hotbar.
- [ ] **Death:** die, respawn: only a fresh Pistol, in hand. The old guns are gone.
- [ ] **Two players:** each player's chest win goes to that player only.
- [ ] **Models:** equip each gun and look at it from behind and from the side. The barrel
      points forward, the grip sits in the hand, nothing floats or sticks out sideways.
      Pistol: small and black. Revolver: silver with a wooden grip. SMG: black with an amber
      magazine and foregrip. Shotgun: wood and a long black barrel, red shells on the
      stock. Assault Rifle: tan and black, curved magazine, optic. Sniper Rifle: olive,
      very long, big scope. Plasma Gun: pearl white with a glowing cyan-green barrel and
      cell. Rocket Launcher: fat olive tube, wooden heat shield, yellow bands.
- [ ] No gun is longer than you are tall, and none clips through your face or camera.
- [ ] Only the Plasma Gun glows.

## Gun feel (Task 3: shooting)

Four target dummies stand on the open ground just north and north-east of the base plaza
(past the sandbags, nowhere near the spawn, the chest or the avenues). Use them with
every gun you get from the chest. Sounds are not in yet (Task 4): silence is expected, and
there must be no errors in the output.

**Buttons (phone)**
- [ ] With a gun in hand, **FIRE**, **RELOAD** and **SWAP** appear at the bottom right,
      left of the round RUN button, and the small ammo panel sits just above RUN. None of
      them covers the jump button or RUN (try portrait and landscape, and a notched phone).
- [ ] FIRE is the biggest; all three are easy to hit with a thumb. The default hotbar is
      hidden on the phone.
- [ ] Hold FIRE on an automatic gun (SMG, Assault Rifle, Plasma): it keeps firing. Lift the
      finger, swap, die, or tap RELOAD: it stops. It must never stay stuck on.
- [ ] Slide the same finger while holding FIRE: the view turns with it, so you can aim and
      fire with one thumb.
- [ ] SWAP cycles through the guns you carry. RELOAD ignores a full magazine.
- [ ] **PC:** left mouse fires (hold for auto guns), R reloads, 1 to 9 pick a gun, the
      scroll wheel swaps when you carry two or more.

**Recoil and look**
- [ ] Every shot kicks the view up a little and then it settles back to where you aimed
      (no drift over a long burst). The SMG climbs only about one degree held down.
- [ ] Shotgun, Sniper and Rocket Launcher kick hard (several degrees) and recover in about
      a second. The gun in your hand flicks back and up on each shot.
- [ ] The tracer is a short **warm yellow-white** streak, **never red**. The Plasma Gun's
      bolt is cyan-green with a glowing end and a small burst.
- [ ] A muzzle flash lights the gun for a blink; sparks and dust at the impact; bullet
      holes appear on walls and fade after a few seconds. Brass casings pop out of the
      Pistol, SMG and Assault Rifle (red shell on the Shotgun pump).
- [ ] The frame rate stays smooth while holding the SMG down at the dummies.

**Dummies and hits**
- [ ] Shooting a dummy shows a **hit marker** (white X; gold on a headshot, orange on a
      kill) and yellow damage numbers float up from its head. A headshot does clearly more.
- [ ] A dummy has 150 HP (Pistol about 7 body shots, Sniper 2 body shots or 1 headshot),
      falls over, and **stands up again after 5 seconds**.
- [ ] Shotgun: one shot is 8 pellets (several numbers add up into one); close is deadly,
      beyond about 40 studs it is weak.
- [ ] Rocket Launcher: the rocket flies visibly, the explosion hurts dummies in a wide
      circle and shakes the camera. Standing right next to the blast costs you a little
      health, never your life from full health. Rockets never hurt other players.
- [ ] Shooting at a wall, a car or rubble never damages a dummy behind it.
- [ ] Standing with the gun barrel pushed into a wall, you cannot hit anything through it.

**Ammo, reload, swap**
- [ ] The panel shows the gun name, magazine, "/ reserve". At low ammo the magazine turns
      amber and pulses (never red); at 0 it says EMPTY and the RELOAD button pulses amber.
- [ ] RELOAD fills the magazine after the gun's reload time (Pistol 1.3 s, Shotgun 3.2 s,
      Rocket 2.8 s) while a thin bar fills; you cannot fire during it.
- [ ] Swapping to another gun, or dying, in the middle of a reload cancels it and the
      magazine keeps what it had. Swap back: each gun still has its own ammo.
- [ ] Firing on an empty gun does nothing (no error). With no reserve it says NO AMMO.
- [ ] Two players: each sees the other's tracers, flashes and rocket explosions.

**Sounds** (uploaded sounds stay silent for a while if Roblox moderation is still
reviewing them; check `tools/sounds/out/ids.json`, and re-run play once they are approved)
- [ ] Pistol: shot is a sharp snap with a short city echo; reload has magazine out, magazine in, slide (3 stages).
- [ ] Revolver: deep boom; reload has cylinder open, casings drop, six rounds in, cylinder close and spin.
- [ ] SMG: short dry shot that does not smear when held; reload as the pistol (mag out, in, slide).
- [ ] Shotgun: big low boom then the pump; reload is the latch then six shell clicks, then the pump.
- [ ] Assault Rifle: punchy shot; reload mag out, mag in, bolt slide.
- [ ] Sniper: loud crack and long boom then the bolt; reload bolt up/back, mag out, mag in, bolt forward/down.
- [ ] Plasma Gun: synth zap; reload vent hiss, cell out, cell in, rising whine, ready ding.
- [ ] Rocket Launcher: whump and whoosh; the rocket hisses in flight; reload latch, slide, breech lock.
- [ ] Empty click on every gun (lower pitch on the Shotgun, Sniper and Rocket); equip sound on swap
      (light for Pistol/Revolver/SMG, heavy for the others, electric for the Plasma Gun).
- [ ] Hit tick on a body hit, higher ring on a headshot; bullet impact on walls; rocket explosion; plasma zap.
- [ ] Missing or unapproved sound: the game stays silent for it with no error in the output.
- [ ] A small Sounds: line shows at the top for 45 s after joining; send a screenshot of it.
