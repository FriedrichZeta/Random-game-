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
3. Aim the crosshair at a wall and tap **FIRE**: a short yellow-white streak flies from the gun to the wall (Task 4b replaced the red line), and the ammo counts down (11/12, 10/12 ...). Holding FIRE with the pistol fires only once; tap again to fire again (about 4 shots a second at most).
4. Tap **RELOAD**: the ammo shows **...** for about 1.5 s, then **12/12** again. Fire the whole magazine: tapping FIRE at **0/12** starts the reload by itself.
5. Switch to the **Rifle**: it shows **30/30**. Hold FIRE: it keeps firing fast and counts down; let go and it stops. Reload takes about 2 s.
6. With no gun in your hand, tapping FIRE takes out the pistol.
7. With a friend: shoot them, also in the head. Nothing happens to them (no damage), and your crosshair does not flash red. Your friend sees your tracers.
8. (From Task 5 on, with townsfolk) hitting a person makes the crosshair flash red for a moment; a head shot does double damage.
9. (PC) Left click shoots toward the mouse, hold for the rifle, **R** reloads; the ammo shows at the bottom right.

## Task 4b: gun polish

Sounds were uploaded to Roblox on 2026-12-14 and were still "Reviewing" (Roblox moderation) at publish time. Until moderation approves them, the game is silent: that is expected, not a bug. Check the sound steps again a day later.

1. Equip the **Pistol**: it looks like a dark handgun (slide, raked grip, trigger guard, small red dot on the front sight), held in the hand with the barrel pointing **forward**, not up, down or sideways. Equip the **Rifle**: a black rifle with tan handguard and stock, a curved magazine and a small red-dot sight on top, also pointing forward with the stock toward your shoulder. Is the stock's slanted underside deep at the shoulder end? (If it is deep at the front, note it.) Does either gun look tipped up or down? Note which way.
2. (Optional, helps us) `/console`, **Server** tab, after equipping each gun once: a line `[Guns] pistol muzzle: X studs from the hand, Y from the head (client limit 5.5)` and the same for the rifle. Send us both lines. Y must be under 5.5.
3. Fire at a wall: a short star-shaped yellow-orange **flash** at the barrel tip for a split second, and a short **yellow-white streak** that flies to the wall. There is **no red line** any more.
4. Where the bullet hits a wall or road: a few orange **sparks** and a little grey **dust**, and a small dark **bullet hole** that stays about 8 s and then fades. On a car or lamp post: more sparks, no dust, and no hole on a moving car. On grass or wood: dust only. Hitting a person: a small dark red puff, no hole.
5. Hold FIRE with the rifle: the flash flickers, the streaks fly, the camera kicks up a little and settles back when you let go; it never drifts away for good. Does the recoil feel OK (too much, too little)? The gun also jumps back a little in the hand on each shot.
6. Small brass casings pop out of the right side of the gun and vanish after about 1.5 s.
7. **Sound (after moderation):** each shot makes a gunshot with a short street echo; reloading makes magazine and slide clicks that end about when the ammo refills; pressing FIRE on an empty magazine clicks once; hitting someone gives a small tick (a brighter one for a head shot); bullets hitting walls nearby make a short crack.
8. With a friend: you see their flash, their streak and their sparks/holes, and you hear their shots from where they stand (quieter and duller far away) and their reload near them.
9. Six players firing at once should not make your phone stutter.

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

## Task 6: Car and deliveries

1. Walk to a car point: a parking bay painted on the road by the kerb, with a blue **P / CAR** sign on the sidewalk (there are 8 around the outer roads). Near it, a round **CAR** button appears on the right, above the jump button. Tap it: a car in your colour appears in the bay (red for the first player, blue for the second ...). Tap **CAR** again next to your car to get in the driver's seat (or tap the **Drive** prompt on the car).
2. The car looks like a car: body, dark glass cabin, roof, black bumpers, pale headlights, red tail lights, black wheels with silver hub caps. Your head stays under the roof when seated. If your avatar's head pokes through the roof, note it.
3. Push the thumbstick forward: the car drives forward (not backward), smoothly speeding up to about 90 km/h in 5 s; push it a little to drive slowly. Pull back while moving: it brakes, then reverses. Let go: it rolls to a stop. Steer left and right: the front wheels turn, sharp when slow, gentle at speed. If the car ever drove backward with the stick forward, or steered the wrong way, note it (and check `/console` for a `[Cars] ... flipped` warning).
4. Drive fast into a kerb, across a sidewalk and around tight corners: the car bounces on its springs but does not flip. If it ever ends up on its side or roof, it is set back on its wheels within about 3 s.
5. With a friend: they walk up to the car and tap **Ride**: they sit in the passenger seat and ride along while you drive. They can get out with jump or **EXIT** and land beside the car, not on the roof.
6. Tap **EXIT** (or jump): you get out beside the driver's door. Tap **CAR** at a car point again: your old car disappears and a new one appears (one car each). If a friend is still sitting in your old car, it is left for them instead.
7. Drive into a walker faster than a jog (about 32 km/h or more): they fall dead and drop a coin pile, exactly as if you had shot them. Slowly bumping them only pushes them. Driving into your friend does nothing to them.
8. At night, the car's headlights glow and light the road while someone drives; they go dark when the car is empty.
9. An orange arrow at the top of the screen points to the depot with the distance under it, and an orange light column stands over the depot. At the depot (orange disc by the big roller door) a gold-ringed **TAKE** button appears: tap it. A message says where to go and what it pays (at least about 85 coins). The arrow turns cyan and points to the drop, a cyan beam rises over the drop point (seen over the roofs), and the time left (4:00 counting down) shows next to the distance.
10. Drive (or walk) to the cyan marker: within about 4 m of it the coins go up by the pay with a "Delivered" message, and the arrow points back to the depot. With a friend in the passenger seat, they get half that pay on top as a "Ride-along bonus" (your pay is not reduced).
11. Take a job and wait 4 minutes: "Too late" shows and the arrow goes back to the depot.
12. Die in the car (or while it is parked): you respawn, your friend (if any) can keep riding or driving it, and once the car is empty it goes after 60 s. Leave the game while a friend sits in your car: they stay seated and can keep using it; it goes 60 s after it is empty.
13. (PC) **F** is the car button, **T** takes a parcel, **E** drives and **Q** rides.

## Task 7: Police, Busted and Wasted

Short version: kill a walker: 2 stars, and a police car comes. Kill more: at 3 stars cops get out and shoot. Die: WASTED and lose 20% (max 5,000). With 1 star, let a cop catch you on foot: BUSTED and a fine. Hide: the stars go down.

1. Shoot a walker. A message says **"The police are after you!"** with ★★ (the HUD stars come in Task 8; until then the messages show the level). Within a few seconds a **police car** drives up the road toward you: white body, dark windows, a black band with **POLICE** on both doors, and a light bar on the roof flashing **red, then blue**, about twice a second, lighting the street around it. It drives on the right side of the road, slows for corners and does not cut through buildings. At night its headlights are on.
2. Stay on foot near the road. The car stops a little way from you and **one officer** gets out beside a door: dark blue uniform, near-black trousers, a dark peaked cap, a small gold badge on the chest, a pistol in the right hand pointing at the ground. He runs to you. A message says **"POLICE! STOP!"**. Stand still for 2 s with him next to you (or standing right against the police car itself, within about 2 m of its side, also counts): a big blue **BUSTED** card fills the screen (the picture goes grey-blue, the buttons hide) with "Fine: 160 coins" under it (2 stars: 2 x 60 + 40; never more than you have). You are put back at the centre crossing, the coins go down by the fine, and the police drive away.
3. Get a level again and sit in a stopped car next to the officer: after about 8 s he gives up, gets back in and the police car follows you. Get a level again and run into a car and drive off: the officer runs back, gets in, and the car chases you. Lose it: get out of sight (around corners, behind buildings) for 10 s: the level starts falling, and after a while a message says **"You lost the police"**. The car switches its lights off and drives away.
4. Kill two or three walkers (3 stars) or a cop (4 stars at once). Two police cars come (three at 4 or 5 stars, never more). Each stops about 25 m away from you and **two officers** get out, one on each side. They run toward you, spreading out, and when they are about 18 m away or closer and can see you, they stop, turn to you, **raise the pistol** and fire short bursts of 3 to 5 shots with a pause between bursts. You see the same flash and yellow streak as your own pistol, hear the shot (once the sounds are approved), and sometimes see bullets hit the wall or road beside you. About 4 in 10 shots hit; each hit takes 8 health at 3 stars (6 at 4 to 5). Never more than 6 officers on foot at once.
5. Hide behind a building: the officers stop shooting (no shots through walls) and come around the corner after you. They walk around buildings rather than into walls; if one gets stuck he hops and tries the other way.
6. Shoot an officer: he falls, drops a coin pile with 5 gold and 2 silver coins, and the level jumps to at least 4 stars. Run one over with a car: the same.
7. Die while wanted (you committed the crime): a big red **WASTED** card (the picture goes grey) with "-1,234 coins" under it: 20% of your coins, at least 100 (if you have it), at most 5,000. You respawn at the centre crossing. If nobody else wanted is still alive, the chase ends. Die with no stars (e.g. a fall): no card, no loss.
8. With a friend: the stars are shared. The police go after whoever committed the crime (the nearest one if both did), never after a friend who did nothing. The friend can stand right next to the arresting officer and is not busted; if the friend is killed by a stray shot they respawn as normal with no WASTED card and no loss. If the wanted player is busted, the level clears for both.
9. With a friend, at 2 stars, the wanted player leaves the game. The friend who stays sees the police car switch off its lights and drive away (any officer walks back and gets in first), nobody chases or arrests them, and the stars go down on their own until "You lost the police".
10. Leave the game while wanted and rejoin a new server: no stars.
11. (Optional) `/console`, **Server** tab: no `[Police]` warnings.

## Task 8: HUD, button layout and the full playthrough with friends

Play this on your phone with one to five friends on the same server. Hold the phone sideways. Where a step says "note it", write down what you saw and on which phone.

**The screen**

1. Join. Top right: a dark rounded panel with a gold coin and your coins in big cream numbers with commas (`1,250`). While your coins load it shows `...` for a moment. Under it, five stars in a row, all faint (no police). Nothing of the game covers Roblox's menu and chat icons in the top-left corner or the top bar.
2. Bottom right, all round and at least as big as a fingertip: **FIRE** (red, the biggest, with the ammo count `12/12` under the word), **RELOAD** above it, **RIFLE** (the gun switch) left of RELOAD. **CAR** appears to the right of RELOAD near a car or car point; gold-ringed **TAKE** appears left of FIRE at the depot. None of them touches Roblox's jump button or the thumbstick area on the left, and none overlaps another. Roblox's hotbar (the tool slots at the bottom centre) is gone on the phone. If any button sits under your thumb on the jump button or the stick, note it with the phone model.
3. Tap **RIFLE**: the rifle comes out and the button says **PISTOL**; tap it again for the pistol. Tap **FIRE** with no gun out: the pistol comes out.
4. Turn the phone both ways round: first with the camera (notch or punch-hole) on the left, then on the right. Each time, wait a second for the buttons to settle, then check that **FIRE** never touches or overlaps Roblox's jump button, and that CAR, RELOAD and the gun switch don't either. On a phone with a cutout, the jump button sits a little further in on the camera side; our buttons move in with it. If FIRE ever covers jump, note the phone model and which way round it was.
5. Rotate the phone, or try a second phone with a different shape (a tablet, a small phone): the buttons and HUD move and resize with the screen and still don't overlap.

**Coins**

6. Shoot a walker and pick up the pile: a gold `+145` floats up beside the coin panel and fades, and the number goes up. Get Busted or Wasted later: a red `-160` floats up the same way.
7. Messages (a new job, "Delivered", "The police are after you!") show top left in a dark panel with a gold title and a gold stripe on the left, for a few seconds. They never cover the job arrow, the crosshair, the coins or a button. (Roblox's own chat window, when you open it, draws over them; that is expected.)

**Deliveries**

8. The orange ▲ arrow at the top centre points to the depot, with the distance (`320 m`) under it in readable numbers. Take a parcel (TAKE): the arrow turns cyan and points to the drop, with the time left beside the distance. Drive there: "Delivered" and a gold `+` beside the coins.
9. With a friend in your passenger seat from the depot to the drop: they get a "Ride-along bonus" (half your pay). A friend who only hops in for the last few seconds gets nothing (they must ride most of the trip).
10. Car point: stand in the painted bay and tap **CAR**: the car appears a little along the road beside you, never on top of you; nobody is pushed or flung. Get in and drive.
11. Drive with a friend pushing your car head-on, crash into walls, spin out and counter-steer: the car always keeps driving forward with the stick forward and steers the right way. `/console` shows no `[Cars] ... flipped` warning.

**Police**

12. Shoot a walker: the stars light up gold (two of them) and blink red for 3 s as the level rises; a police car comes. Kill more: more stars, blinking again each time it rises. Hide: the stars go out one by one as the level falls.
13. Lead a police car into a dead end or behind a parked car until it is stuck. After about 10 s of backing up and trying again it gives up: lights off, it drives away (or disappears if it is still stuck), and a new car comes another way while you are still wanted.
14. Die while wanted: the big red **WASTED** card fills the screen, the picture goes grey, every button and the coins hide, and the coin line under it shows the loss. After about 3.5 s it fades and the HUD is back. Busted: the same with the blue **BUSTED** card and "Fine: 160 coins".

**Guns**

15. Swap pistol and rifle as fast as you can between shots: you never fire faster than the rifle alone (no burst of extra shots).

**The whole evening (with friends)**

16. Everyone joins, gets a car each (one colour each), does a delivery with a friend riding along, robs some walkers, gets 3 stars, fights the cops together, gets Wasted or Busted, and then loses the police. Nobody gets stuck in a seat, under the map or behind the HUD. Leave and rejoin: your coins are what they were when you left (they save on leave, every minute and when the server closes).
17. (Optional) `/console`, **Server** and **Client** tabs: no errors from our scripts (`Hud`, `GunClient`, `CarClient`, `Waypoint`, `[Cars]`, `[Police]`, `[Deliveries]`). A `[Deliveries] ... arrived too fast` warning means a delivery was refused as a teleport; note it if you didn't cheat.
