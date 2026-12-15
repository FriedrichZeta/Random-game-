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
