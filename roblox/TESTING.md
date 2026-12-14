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
