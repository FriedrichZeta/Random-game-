# Playtesting

None of the game code has run in Roblox yet: the checks here are unit tests, lint and a
build. Play the published place (or press Play in Studio with the built `build/place.rbxl`)
and tick each item. Note anything odd and attach screenshots.

Before you start: in Game Settings > Avatar, the avatar type must be **R15**.

Controls: click to attack, **Q** to dodge, hold **Shift** to sprint, **E**, **R**, **F** for skills, **G** for a
potion, **T** to swap weapons. On a phone, the ATTACK, DODGE, POTION, RUN and three skill buttons sit around the jump button.

## Combat feel

- [ ] Three clicks give three different swings, and the third hits harder (bigger number,
      stronger shake).
- [ ] Clicking during a swing queues the next hit instead of being lost.
- [ ] Dodge slides you about 9 studs in the direction you are moving (forward if you are
      standing still), and an enemy hit during the slide does nothing.
- [ ] The stamina bar drops on a dodge and refills; you can't dodge with an empty bar.
- [ ] Hitting the training dummy shows sparks and damage numbers, and the dummy rocks.

## Enemies

- [ ] Grunts walk up, lift the club with a red glow, then slam. Stepping out of the red
      disc before the slam avoids the hit.
- [ ] Archers draw, the arrow tip glows, then they fire along the red line. Moving
      sideways after the glow starts dodges the arrow.
- [ ] No hit lands through a wall, from an archer or a grunt.
- [ ] Walking into the safe zone near spawn makes enemies stop following and go home.
- [ ] Enemies don't get stuck on props for long; if one does, note where.
- [ ] A killed enemy falls, fades and comes back in its pit about 10 seconds later.

## Progress

- [ ] Kills give EXP; the bar fills and a level-up shows a banner and a gold burst.
- [ ] Coins fly to you and the Coins count in the player list goes up.
- [ ] Two players hitting the same enemy both get EXP.

## Death and respawn

- [ ] Dying mid-combo shows the death screen with a countdown, and you respawn after 5 s
      with full health and stamina.

## Phone

- [ ] ATTACK and DODGE don't overlap the jump button or the thumbstick, on a notched
      phone too.
- [ ] Frame rate stays steady with several enemies fighting you near the torches.

## Town (Emberford)

- [ ] You spawn on the town plaza, and the south gate of the yard leads straight to it.
- [ ] Clicking in town does not swing, and enemies stop at the gate.
- [ ] The roof gables sit the right way round (sloping down from the ridge). If they look
      flipped, note which building.
- [ ] Each townsfolk turns their head toward you, and E opens their dialog; Next steps
      through the lines and Close (or walking away) shuts it.
- [ ] Mira's prompt opens the shop. Buying with too few coins shows a message and changes
      nothing; buying and selling update the coins and what you own.
- [ ] A Potion heals 50 with G or the POTION button, and not at full health or within 8 s.
- [ ] The Honed Blade makes damage numbers bigger, and Padded Armour raises max health.
- [ ] The lamps glow, and the town stays easy to read.

## Skills

- [ ] The hotbar (PC) shows E, R, F and the potion at the bottom; on a phone the three skill buttons and RUN don't
      overlap ATTACK, DODGE, POTION, the jump button or the bars.
- [ ] E (Whirlwind) spins and hits every enemy around you once; a gold ring grows on the ground.
- [ ] R (Lunge) dashes about 10 studs forward and stabs; you are not pulled back after the dash.
- [ ] F (Ground Slam) leaps and smashes the ground in front, staggers enemies, and shakes the camera.
- [ ] Each skill spends mana (the blue bar) and shows a dark cooldown with the seconds left. With too little
      mana or during the cooldown the button dims or flashes red and nothing happens.
- [ ] Getting hit during a skill costs health but doesn't stop the skill.
- [ ] In the town, R and F do nothing and E opens the townsfolk's dialog.
- [ ] Holding Shift while moving runs faster and drains stamina; it stops at empty and the bar refills
      after you let go. Shift does not toggle shift lock.
- [ ] On a phone, RUN starts running while you move and turns off when you stop.

## Weapons (Garrick's Forge)

- [ ] The north-east house is Garrick's Forge, with a sign, a glowing forge, an anvil and a weapon rack. Garrick
      stands in the yard, and E opens his panel.
- [ ] His panel lists the Iron Sword (equipped), the Dagger (45) and the War Axe (110). Buying with too few coins
      shows a message; buying turns the button into Equip.
- [ ] Equip puts the weapon in your hand. Look at the model in hand: the Dagger is a short blade, the War Axe a
      long haft with a two-sided head. Note it if a head points the wrong way or sits off the hand.
- [ ] The Dagger chains three quick, short slashes and a stab; it has to be close to hit and deals small numbers.
- [ ] The War Axe winds up slowly, sweeps wide, hits for big numbers and knocks enemies further; the third hit is
      an overhead slam.
- [ ] The swing trail follows each weapon and turns on only during the hit.
- [ ] E, R and F still work with each weapon.
- [ ] Once you own two weapons, a WEAPON button shows under the bars; tapping it or T swaps to the next one, but
      not in the middle of a swing, dodge or skill.
- [ ] Selling gives half the price back. Selling the weapon in hand puts the sword back. The sword can't be sold.
- [ ] After dying, you respawn holding the same weapon.

## Saving

Studio needs the place published and **Game Settings > Security > Enable Studio Access to API Services** on
(Studio saves go to a separate test store). In a live server nothing needs turning on.

- [ ] Without API access in Studio, the game still runs: Output shows one "[Save] ... progress will NOT be saved"
      warning and you see "progress won't be saved this session".
- [ ] With API access: earn some EXP and coins, buy a potion, the Honed Blade and a weapon, equip it, then stop
      and press Play again. Level, coins, potions, gear, weapons and the weapon in hand all come back.
- [ ] Leave a live server and join another one right away: your progress is there (at worst you wait a few
      seconds; if a message says your save is still in use, rejoining a moment later works).
- [ ] Shutting a server down (or stopping Studio) keeps what you earned since the last autosave.

## Sound

Only once `tools/upload_sfx.sh` has written the ids and the place is published again. Before that the game is
silent and Studio's Output says how many sounds have no id yet.

- [ ] Each weapon's swing sounds as the blade moves (the axe heavier, the dagger lighter), and hits clang.
- [ ] Enemies grunt when hit and cry out when they die; archers' shots and landings are heard, quieter far away.
- [ ] Dodge, each skill, a level up, coins reaching you, buying, selling and drinking a potion all make a sound.
- [ ] Town buttons click. Walking out of the gate fades the town bed into the arena bed; standing in the gate
      doesn't flip back and forth.
- [ ] A long fight doesn't make sounds cut out or pile up into noise.

## Several players

- [ ] With a few players in the server, everyone sees the same enemy actions, arrows and
      hits.

## Thornwood, quests and loot

- [ ] Walking out of the yard's north gate leads onto a road through hills, trees and rocks, with no holes,
      floating props or places to fall out of the world.
- [ ] The banner names Thornwood, the camps and the fort as you reach them.
- [ ] Bandits, Hunters and Brutes walk up and down the hills to you and back to their camp.
- [ ] The Warden's slam ring grows before the hit, and stepping out of it avoids the damage.
- [ ] Under half health the Warden turns faster and its visor glows; the boss bar changes colour.
- [ ] "!" and "?" show over the right townsfolk; taking, counting and handing in each quest works, and the
      tracker shows progress.
- [ ] Drops appear where enemies die and go to you when you walk over them; the Warden gives a weapon.
- [ ] After leaving and rejoining, quest progress is still there.
- [ ] On a phone, the frame rate in Thornwood stays playable.

## Low-poly look (on the phone)

From the style guide's acceptance checklist (`docs/superpowers/specs/2026-12-15-rpg-lowpoly-style.md`, 5).

- [ ] **Colours:** flat, clean colour on every surface: no stone, brick, wood-grain, shingle or grass texture on
      any part. The ground still has Roblox's faint Terrain texture, recoloured.
- [ ] **Light:** a warm afternoon with soft, clearly shaped sun shadows under trees, walls and people; a pale blue
      haze in the distance; a soft-clouded sky with a big sun. Nothing too dark to read, nothing glaring white.
- [ ] **Glow:** torches, lanterns, windows and campfires glow orange with a small halo; nothing else blooms.
- [ ] **Land:** meadows go from deeper green low down to lighter yellow-green on the hills, then grey rock and white
      peaks; the road is a clean tan path with flat stones; no grass blades.
- [ ] **Trees:** three kinds you can tell apart at a glance: dark pointed pines, round faceted oaks (some orange),
      pale-trunked birches.
- [ ] **Rocks and bushes:** chunky, angular rocks (big ones darker at the bottom, lighter on top) and blocky bushes;
      no round blobs anywhere.
- [ ] **Roofs:** every roof, tower cone and pine has a **ridge or point on top**, not a valley. If they are
      inverted, set `Shapes.WEDGE_YAW` to 180 (`src/shared/Logic/Shapes.luau`), the one-constant fix.
- [ ] **Training Yard:** a sandy courtyard with pale paved roads and a star in the middle; grey walls with a
      darker base and lighter top; red-roofed corner towers; square pits glowing orange; no clutter on the floor.
- [ ] **Emberford:** cream houses with red or blue-grey roofs, glowing windows, a stone well in the plaza, a
      red-and-cream striped awning at Mira's stall, fenced gardens and flowers; signs readable in dark text.
- [ ] **People:** townsfolk with clear shirt, trouser and hair colours and two dark eyes; enemies read at a
      distance: grunts red, bandits blue-grey, archers green, brutes with horns, the Warden dark with a gold crown
      and glowing visor.
- [ ] **Weapons:** the sword, dagger and axe are simple bold shapes (steel blade, gold guard); the shield on the
      back is a red hexagon with a gold boss.
- [ ] **HUD:** dark panels, cream text, bars in red, gold, blue and green; rounded bold labels.
- [ ] **Speed:** the game holds a steady frame rate walking through Thornwood on the phone, and feels at least as
      smooth as before the restyle (the map has about 43% fewer parts and no round ones).
