# Player tests (phone)

## Task 1: Toolchain, project skeleton, balance, publish

1. Open the Dusk test place on your phone and join.
2. Type `/console` in the chat.
3. Open the **Server** tab. You should see `[Dusk] server v1 boot`.
4. (Optional) The **Client** tab shows `[Dusk] client v1 boot`.
5. (Before Task 2) you stood on a grey baseplate. From Task 2 on you spawn in the city instead.

## Task 2: Metro city and day-night

1. Join on your phone. You spawn on a small grey pad on a sidewalk corner at the centre crossing of the two big avenues, not inside a building.
2. Walk around: roads, buildings, street lights. You should see:
   - dark asphalt roads with a double yellow centre line, white lane dashes on the two avenues, and white crosswalk stripes at the avenue crossings;
   - light grey sidewalks around every block, with a street lamp in the middle of each block side, its arm over the road;
   - tall office towers and stone hotels (with a vertical neon HOTEL / BAR / OBAT / MOTEL sign) downtown and along the avenues; brick walk-ups and shophouses with coloured awnings and lit shop signs (TOKO JAYA, APOTEK, ...) elsewhere; 4 parks with trees and benches; an orange DEPOT shed; a white POLICE station with a blue band.
3. The game starts at late afternoon (dusk colours). Wait about 1 minute: the sky gets darker and the street lamps, windows and shop windows switch on one by one over about 2 seconds. Night lasts about 8 minutes, then day about 8 minutes (one full cycle is 16 minutes).
4. At night: windows and lamps glow, lamps light the road under them, the roads look slightly wet. It should look rich, not black.
5. Walk or fly far away and come back: the buildings you return to should be lit correctly for the time of day (no dark windows at night on blocks that loaded late).
6. The game should not stutter on your phone while you walk around.
7. (Optional) `/console`, **Server** tab: `City parts: N` with N under 4,500.

## Task 3: Coins and saving

1. Join on your phone. Open the player list (tap your name or the list icon at the top right). It shows a **Coins** column with **500** next to your name (a brand-new player starts with 500).
2. Leave the game, then join again. The player list still shows **Coins 500**.
3. If you ever see a message near the top of the screen saying "Couldn't load your coins. Progress won't save this session.", your coins show 0 for this visit and nothing is saved, so your real total is safe. Rejoin later and it should load again.
4. (Optional) `/console`, **Server** tab: no `[Coins] ... failed` warnings.
5. (From Task 5 on, once you can earn coins) earn some, leave, rejoin: the new total is kept. Coins also save every 60 s and when the server shuts down.

## Task 4: Guns and phone controls

1. Join on your phone. The hotbar at the bottom shows two guns, **Pistol** and **Rifle**. On the right you see a red round **FIRE** button and a smaller **RELOAD** button above it. They don't cover the jump button or the thumbstick, and you can still jump and walk while holding FIRE.
2. Tap **Pistol** in the hotbar: your character holds a small dark gun, barrel pointing forward (if it points sideways or up, note it). A small white crosshair is in the middle of the screen and **12/12** shows under FIRE.
3. Aim the crosshair at a wall and tap **FIRE**: a thin red-orange line (tracer) flashes from the gun to the wall, and the ammo counts down (11/12, 10/12 ...). Holding FIRE with the pistol fires only once; tap again to fire again (about 4 shots a second at most).
4. Tap **RELOAD**: the ammo shows **...** for about 1.5 s, then **12/12** again. Fire the whole magazine: tapping FIRE at **0/12** starts the reload by itself.
5. Switch to the **Rifle**: it shows **30/30**. Hold FIRE: it keeps firing fast and counts down; let go and it stops. Reload takes about 2 s.
6. With no gun in your hand, tapping FIRE takes out the pistol.
7. With a friend: shoot them, also in the head. Nothing happens to them (no damage), and your crosshair does not flash red. Your friend sees your tracers.
8. (From Task 5 on, with townsfolk) hitting a person makes the crosshair flash red for a moment; a head shot does double damage.
9. (PC) Left click shoots toward the mouse, hold for the rifle, **R** reloads; the ammo shows at the bottom right.

## Task 5: Townsfolk and street crime

1. Join on your phone. People walk the sidewalks around the blocks: different skin, shirt and trouser colours, some in dark suits, most with hair. They walk at a stroll and turn at the block corners. If you stand in their way for a couple of seconds they turn around.
2. Shoot one (the pistol takes a few shots; head shots do double). Your crosshair flashes red on each hit. When they die they fall over, and a small pile of glowing gold coins appears where they fell, with a soft gold light column and a gold number above it (usually 40 to 145; about 1 in 6 is a rich pile of 200 to 410 with more coins).
3. Walk over the pile: it disappears and the Coins number in the player list goes up by that number.
4. The body stays about 30 s, then vanishes. After 2 s it no longer blocks you (you can walk through it).
5. Leave a pile alone: in its last 6 s the coins blink, and it vanishes 60 s after it dropped.
6. Sitting in a car (from Task 6), driving over a pile does not pick it up: get out and walk onto it.
7. After a while new people walk in from out of sight, never popping up right in front of you; the street stays full (24 people; 12 when 4 or more players are in).
8. With a friend: both run to one pile at the same time. Only one of you gets the coins (only one Coins number goes up).
9. (Optional) `/console`, **Server** tab: no `[Townsfolk]`, `[NpcRig]` or `[Piles]` warnings. A `[NpcRig] R15 rig failed` warning means people are drawn as simple block figures instead.
