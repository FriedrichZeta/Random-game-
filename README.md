# Dusk Arena FPS

![Dusk Arena key art](https://d8j0ntlcm91z4.cloudfront.net/user_3NBNo662rCAJOqwJZ2Ld7QSxyl4/hf_20261208_094226_51ccfab9-7338-454e-9a5f-7bcb3a073632.png)

A 3D zombie-survival FPS that runs in the browser. The whole game ships as one file, `index.html`, built with Three.js. Its source code is split into small files under `src/` (see [For developers](#for-developers)).

## Contents

- [Play](#play)
- [Controls (desktop)](#controls-desktop)
- [Features](#features)
- [Modes](#modes)
- [Maps](#maps)
- [Metro City](#metro-city)
  - [Overview](#overview) · [Enterable buildings](#enterable-buildings) · [Your house](#your-house) · [Decorate your house](#decorate-your-house) · [Day and night](#day-and-night) · [Livelier nights](#livelier-nights) · [Townsfolk](#townsfolk) · [Shops](#shops) · [Grand Casino](#grand-casino) · [Arcade & Cinema](#arcade--cinema) · [Earning coins: deliveries and taxi](#earning-coins-deliveries-and-taxi) · [Your car](#your-car) · [Traffic](#traffic) · [Solid traffic](#solid-traffic) · [Roundabout fountain](#roundabout-fountain) · [Police and wanted level](#police-and-wanted-level) · [Gun Shop](#gun-shop) · [Metro Arms](#metro-arms) · [Zombie Night](#zombie-night) · [Graphics upgrade](#graphics-upgrade)
- [Classes and elements](#classes-and-elements)
- [Weapons](#weapons)
- [Brew machines](#brew-machines)
- [Arcane Forge](#arcane-forge)
- [Zombies and pacing](#zombies-and-pacing)
- [Balance and progression](#balance-and-progression)
- [Interface](#interface)
- [Graphics, sound and performance](#graphics-sound-and-performance)
- [Saves and stability](#saves-and-stability)
- [For developers](#for-developers)
- [Contributing](#contributing)
- [License](#license)

## Play

Open `index.html` in a modern browser. If GitHub Pages is turned on for this repository, you can also play it at the Pages link.

### Install on your phone (works offline)

- The game is now an installable app (PWA). Open the game's web address **once while online**, then in your browser menu choose **Add to Home screen** (Android Chrome: *Install app*; iPhone Safari: Share → *Add to Home Screen*). After that it opens from the icon and plays with no internet.
- The first visit saves the game files (`index.html` and the icons). Fonts and the Higgsfield art/announcer are saved the first time they load, so open the game once online and play a bit.
- Needs the game served over **https** (for example GitHub Pages). Opening `index.html` as a local file does not install, but it still runs offline because the engine is inside the file.
- When you change the game files, bump `CACHE` in `sw.js` (for example `dusk-v2`) so phones refresh. Online, `index.html` always loads the newest version first.

### Offline play

- The 3D engine (three.js) is built directly into `index.html`, so the game is one self-contained file that runs with no internet, even when opened from a file manager or an archive app.
- Google Fonts and the Higgsfield art/announcer are optional extras; offline, the game uses its default fonts and built-in icons.

## Controls (desktop)

| Key | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look |
| Click | Fire |
| Right click | Aim / scope |
| Shift | Sprint (hold while scoped to hold your breath) |
| C | Slide |
| Space | Jump |
| R | Reload |
| E | Interact (chest, brew machine, Arcane Forge, door, car, person) |
| M | Music on/off |
| U | Weapon upgrades |
| 1–8 / scroll | Switch weapon |
| F | Grenade |
| G | Shockwave |
| V | Heal |
| X | Rage |
| B | Black hole |
| T | Summon dragon (Dragon Rifle) |
| Z | Dimension Rift (Void Sword) |
| Y | Eye of the Storm (Storm Wyrm) |
| H / J | Class skills |
| Esc / P | Pause |
| Backspace | Skip the tutorial |

Move, jump, sprint, slide, reload, interact, last weapon, upgrades and pause can be changed in Settings > Controls. The table shows the default keys.

## Features

- **Six maps:** Desert Dusk, Ruined City, the Abandoned Hospital (dark wards, flickering lights, ambulances), Rustport Docks, Metro City (free roam) and the Colosseum (Element Boss only). Most buildings and walls can be destroyed.
- **Difficulty:** Easy, Medium, Hard and Extreme. Zombies get stronger every wave.
- **Random class:** every run rolls a class (No class 50%, Tank 30%, Assassin 10%, Vampire 5%, Demon 3%, Fighter 2%).
- **Training mode:** gives you every weapon and skill, and you pick the starting round and class.
- **Weapons:** unlocked through a gacha chest, as single pulls or 5× pulls.
  - Includes the Mythic **Dragon Rifle**, the Mythic **Storm Wyrm** and the Secret **Void Sword**.
- **Skills:** Grenade, Shockwave, Heal, Rage, Black Hole, Summon Dragon, the Void Sword ultimate **Dimension Rift** and the Storm Wyrm ultimate **Eye of the Storm**.
  - Walk into the rift to fight in the **Void realm**.
- **Melee:** Void Sword, the two-handed Titan Greatsword (Fighter) and dual-wielded Shadow Twin Blades (Assassin), with 3-hit combos. Slash direction follows your mouse flick or WASD.
- **Leaderboard:** enter a player name in the setup screen. Every Survival run is saved per difficulty on your device. Training runs are not saved.
- **Perks:** after every second wave and after each boss, pick 1 of 3 run-long perks (speed, reload, fire rate, damage, defense, health, life steal, coins, piercing, Second Wind).
- **Weapon upgrades:** spend coins on Damage, Capacity and Fire rate for each weapon you own (press **U**).
- **New zombies:** Bloater (explodes), Medic (heals others), Gunner (burst fire) and Leaper (pounces).
- **Bosses:** every 5th wave brings a boss with ground slams, projectile volleys and summons, plus a boss health bar.
- **Game modes:** Survival, Training, **Horde** (no breaks, a new stage every 26 seconds) and **Boss Rush** (a boss every wave). Horde and Boss Rush keep their own best scores and are not posted to the leaderboard.
- **Weather and night waves:** dense fog, dark nights with a flashlight (and more zombies), and meteor showers with telegraphed impacts.
- **Progress screen:** 3 daily missions, 19 achievements and lifetime stats. Everything is stored on the device.
- **Credits and skins:** missions, achievements and finished runs earn credits. Spend them on six skins that recolour every weapon and glove.
- **Dynamic music:** a generated score that gets faster and heavier as zombies close in, your health drops or a boss appears. Toggle with **M** or in the setup screen.
- **Class auras:** each class has its own screen glow and particles, stronger while a class skill is active.
- **Damage numbers** pop up on every hit.
- **Physics:** bullet holes, zombie wounds, rigid-body props, explosions and building slicing.
- **Controls:** keyboard and mouse on desktop, touch controls on phones and tablets.

## Modes

### Starting round (1-100, any mode)

The **Starting round** slider in the setup screen works in Survival, Horde, Boss Rush and Training. Starting above round 1 gives 50 bonus coins per skipped round. Custom starts still earn credits (only for rounds actually played), stats and element drops; only the leaderboard is off.

### Element Boss mode

- New mode: one elemental boss per run (Fire / Wind / Earth / Water), chosen in setup.
- Each boss has its own telegraphed hazards (fire pools, wind vortex, earth quakes, water slow pools).
- Defeating it unlocks that element (already owned: +500 credits). Normal modes no longer drop elements.
- Boss-only fight with a full weapon loadout; not ranked on the leaderboard.

- Element Boss mode is fixed to a new **Colosseum** arena (round sand arena, stone stands, pillars for cover, braziers).

## Maps

### Ruined City HD

- 512px facades (brick, stucco, panel, stone) with lit windows, storefronts with neon signs, awnings
- Fire escapes, balconies, AC units, roof water tanks, antennas, billboards
- Blinking traffic signals, street lamps, bus stops, hydrants, benches, trees, dumpsters, cones
- Road decals (manholes, cracks, puddles, litter), curbs, HD sidewalk and asphalt, lit skyline
- Building decor disappears when its building is destroyed

### Rustport Docks (150x150)

- Huge harbour: container maze, cargo ship MV KARAT with gangway, yard crane, warehouse, rail yard, tank farm, lighthouse
- 3 generators (press E): each gives coins, ammo and health but draws zombies
- All 3 on: crane goes online and a 60s tug boat finale starts (+250 coins, +2500 score, then generators reset)
- Crane strike at the control booth panel: drops a container for a huge blast (45s cooldown)
- Camping on rooftops or stacks for too long spawns leapers

### Desert Dusk rebuild

- Rippled sand, sandstone perimeter ruins, rock formations and hoodoos, mud-brick huts, ancient columns, cacti, dead trees, bones, a nomad camp with tents and campfire, a palm oasis, and dunes and mesas on the horizon.

### Map atmosphere

- Desert: blowing sand, dust devils, wind howl, distant hawk.
- Ruined City: falling ash, rising embers, low rumble, distant sirens, gunfire and explosions on the horizon.
- Hospital: floating dust, fluorescent hum, creaks, drips, door slams, distant screams.
- Rustport Docks: sea mist, waves, seagulls, foghorn, harbour bell.
- Colosseum: blowing sand, embers, dust devils, crowd murmur, war drums, horns; the crowd cheers when you beat the boss.

## Metro City

### Overview

- New fifth battleground: a huge, clean, intact city of 200 × 200 m, about 2.5× the size of Ruined City.
- 6 × 6 blocks on a road grid with a ring road: glass skyscrapers, a 100 m landmark tower, offices, brick apartments, shop rows with named storefronts and awnings, parks with fountains, a plaza and parking lots.
- Bright daytime look: high sun with long-range shadows, light haze, and a distant skyline behind the city wall.
- Streets are full of parked cars, trees, street lamps, traffic lights, benches, bins, hydrants, bus shelters, crosswalks and lane markings. 
- No zombies on this map in any mode, and you start **unarmed**: no golden chest, no grenades or skills, no upgrade menu, and the ammo box, crosshair and fire/reload buttons are hidden until you buy a gun at a Gun Shop or Metro Arms. It is a pure walk-around-and-chat city. You still start with 99,999 coins for the drink machines.
- Buildings cannot be destroyed, so the city stays clean.

### Enterable buildings

All 32 main buildings in Metro City have a real door you can walk through. Look for the sign above it.
- **Four kinds of interior:** cafés (bar, tables, espresso machines), markets (shelves, fridges, checkout), office lobbies (reception desk, elevators, columns, sofas) and apartments (living room, kitchen, bedroom).
- Every interior has a person inside who waves, greets you and chats when you press **E**. They stay at their post, and a gunshot only makes them complain.
- Walls and furniture are solid and block you and your shots. A banner shows the building type when you step inside.
- Only the ground floor can be entered. The floors above are solid for now.
- The sidewalk in front of each door is kept clear of lamps, benches and bins.

### Your house

You have your own house in Metro City, in the garden block right next to where you start (on your left as you spawn). It shows as a green house icon on the radar.
- A single-storey brick house with a red tile roof, a chimney, a HOME sign, a white picket fence with a gate, a garden path, flowers, trees and a mailbox.
- Inside: living room with sofa, TV and rug; kitchen with counter, sink and fridge; dining table; bedroom; bookshelf; storage chest.
- **Bed** (press E): sleep to restore full health and get a 2-minute walking-speed boost.
- **Bookshelf** (press E): every book you buy at a Bookshop is added here for good, and you can read it any time, even in later runs.
- **Storage chest** (press E): move food, drinks and medicine between your bag and the chest. Things in the chest stay there after you start a new run.
- The bookshelf and chest are saved in this browser only. Clearing site data empties them.

### Decorate your house

- Inside your house there are six places to decorate. Walk up to one and press **E** (or the button on touch screens): a shop screen lists what fits there.
  - **Front wall, left and right:** painting, retro poster, wall clock (shows your real time), mounted deer head, neon sign.
  - **Corners, left and right:** floor lamp, big palm, aquarium, marble statue.
  - **Middle of the room:** round rug, blue carpet, grand piano, pool table (the piano, pool table, aquarium and statue are solid).
  - **Ceiling:** ceiling fan, chandelier, disco ball (the fan and disco ball spin).
- Items cost coins. Swapping or removing one refunds half of its price. Your furniture is saved on this device and is still there after you start a new run.

### Day and night

- Metro City now has a full day and night cycle: **one day lasts 10 real minutes** and you start at 10:00. The sun crosses the sky, the sky, fog and light turn orange at sunset and dark blue at night with stars and a moon, building windows light up, the street lamps glow and the casino sign sparkles against the dark.
- The in-game time is shown at the bottom of the radar. **Sleeping in your bed skips to 07:00.**

### Livelier nights

- **Street lamps light the ground:** after dark every street lamp throws a soft pool of warm light on the road, and the lamps closest to you really light up the street, the cars and the people around them (phones get the light pools only, to stay fast).
- **Wet roads:** on most nights the roads are wet, so the asphalt turns darker and shinier and every lamp leaves a long glowing streak on the road that stretches towards you. The first night of a session is always wet; after that about 6 nights in 10 are wet and the rest only damp.
- **Windows go dark as the night goes on:** building windows still light up at sunset, a few of them with a cool TV-blue glow, but people go to bed: fewer windows stay lit after 23:00 and fewer still after 01:30, until morning.

### Townsfolk

Metro City has no zombies, but it is no longer empty: about 38 townsfolk (22 on phones) walk the sidewalks, cross at the crosswalks and stop to look around.
- Each one has a random look: skin tone, hair or cap, shirt and trousers, and sometimes a dress or backpack.
- Walk up to one and they turn, wave and say hello. Press **E** next to one to chat.
- Only people close to a gunshot (about 11 m, 5 m with a silencer) or an explosion panic and run away shouting. Shoot someone and they yell, run, and scare off anyone within 14 m of them. They calm down and go back to walking after a few seconds. Bullets don't hurt them.
- They show up as blue dots on the radar (yellow while they are fleeing).

### Shops

Metro City has no weapons, so the shopkeepers inside the enterable buildings sell everyday things instead. Walk up to the person behind the counter and press **E** (on phones tap the **SHOP** button).
- **Café** (4): coffee, green tea, croissant, cheesecake, orange juice.
- **Market** (5): water, sandwich, apple, chips, energy drink.
- **Pharmacy** (4): painkillers, bandages, first-aid kit, vitamins, cough syrup.
- **Bookshop** (4): six short books you can really read, page by page (use the on-screen buttons or the left/right arrow keys): a city guide, a lighthouse story, a gardening book, a recipe book, a stargazing book and a book of poems. You can only buy each book once.
- Press **U** (the **BAG** button on phones) to open your bag. Books have a **Read** button; food, drinks and medicine have **Eat / Drink / Take**.
- Medicine restores health. Coffee, energy drinks and vitamins give a short walking-speed boost, shown at the top of the screen.
- Everything is paid for with your coins. The bag is emptied when you start a new run.

### Grand Casino

A big three-storey casino stands on the central block south-east of the roundabout (across the avenue from the start, a gold square on the radar). It has a dark purple facade with gold trim, lit windows, a GRAND CASINO sign over a gold canopy and red carpet, and CASINO signs on the roof, all framed by chasing marquee bulbs.
- **Ground floor:** 16 slot machines in four islands, the Casino Bar (cocktail, mocktail, cola and champagne) and a cashier. A greeter by the door tells you what is where.
- **1st floor:** a roulette table with a spinning wheel and two blackjack tables, each with a dealer.
- **2nd floor (VIP lounge):** a Wheel of Fortune on the wall, four gold high-stakes slots, a VIP bar and sofas.
- Two staircases (ground to 1st along the north wall, 1st to 2nd along the south wall) and an elevator in the north-east corner that takes you to any floor.
- **Chips:** every casino game is played with casino chips, not coins. **1 chip = 10 coins**, both ways. Visit the **Cashier** (the counter in the south-west corner of the ground floor) and press **E** to buy chips with your coins or cash them out again (10, 100, 500, 1,000 or all). Your chips are saved on your device, even after you start a new run, and a small counter at the top of the screen shows your chips while you are inside the casino.
- Walk up to a machine or table and press **E** (or tap the button on touch screens) to play. All bets and wins are in chips:
  - **Slots:** bets 10, 50 or 100 chips (VIP slots 500, 1,000 or 5,000). Three of a kind pays from ×10 (cherries) up to ×250 for 7-7-7 (×500 on VIP slots); two cherries return your bet.
  - **Roulette:** European wheel (0–36). Pick a chip (10–500) and click as many bets as you like: single numbers pay 35 to 1, dozens 2 to 1, red/black, odd/even and 1–18/19–36 pay 1 to 1. Clearing your bets or leaving the table gives back any bets that have not been spun.
  - **Blackjack:** hit, stand or double. The dealer stands on 17, blackjack pays 3 to 2 and ties are a push.
  - **Wheel of Fortune:** 1,000 chips (10,000 coins) a spin for ×0, ×0.5, ×1, ×2 or ×10. There is no menu: press E (or tap the button) at the wheel and the big wheel on the wall spins for about five seconds with a ticking sound. The result and your winnings appear as a message.
  - The slot, roulette and blackjack screens shrink to fit short phone screens in landscape, and the Spin / Leave buttons stay visible.
- The bars still sell drinks for coins.
- **The props are code-built models**, not boxes: curved slot cabinets with chrome trim, spinning reels, a lever and chasing bulbs (gold on the VIP floor); a roulette table with a numbered wheel whose ball lands in the pocket the game shows; half-moon blackjack tables with a padded rail, cards and chip racks; bars with lit bottle shelves, a mirror, neon signs, beer taps and stools; a Wheel of Fortune with chasing bulbs and a flapping pointer; tufted sofas with black lacquer coffee tables; and a cashier with a marble counter, a teller window with glass and a brass grille, a banker's lamp and chip trays whose chips hop when you buy or cash out. The games, prices, interaction spots and collisions are unchanged. Phones get a simpler version of every prop (fewer parts, no bulb chasing).

### Arcade & Cinema

A purple building with a big neon sign stands on the central block south-west of the roundabout (door on the east side, a cyan square on the taxi list). Inside, the front hall has four playable arcade cabinets and the back is a small cinema.
- **Arcade games** cost **10 chips** (the same chips as the casino; buy them at the casino cashier, or the machine sells 20 chips for 200 coins when you run out). Press **E** at a cabinet. Arrow keys / WASD, mouse, touch and an on-screen pad all work.
  - **Snake:** 4 chips for every apple.
  - **Whack-a-Mole:** 30 seconds, 1 chip per mole, +10 chips for 20 or more.
  - **Memory Match:** find all 8 pairs; fewer moves pay more (up to 60 chips).
  - **Brick Breaker:** 1 chip per brick, +15 for clearing the wall, 3 lives. Mouse or touch moves the paddle, Space or a click launches.
  - Winnings come from a **prize pool** shared by the four cabinets (300 chips, refills 5 chips a minute), so the arcade rewards skill but can't be farmed forever.
- **Cinema:** buy a ticket at the counter for **30 coins**, pick one of three 45-second films (Night Drive, Voyage to the Rings, Rain over Metro) and you are seated in the middle row while it plays on the big screen with music.

### Earning coins: deliveries and taxi

- **You now start Metro City with 500 coins** (not 99,999) and your coins are saved on your device between runs, so shops, the bar and the casino cashier all cost real money.
- **Job board:** a wooden notice board next to the fountain park just east of where you start (blue square on the radar). Press **E** to see three delivery offers with a distance, a time limit and a pay. Accept one and follow the blue light beam, the blue radar dot and the timer under the compass to the drop-off point.
- Pay is about 25 coins plus 0.5 per metre, **up to +50% for arriving with time to spare**, and **+10% per delivery in a row** (up to +50%). Running out of time or cancelling resets your streak.
- **Taxi:** open your bag (**U**, or the BAG button) and tap **Call a taxi**. For a few coins it drives you to your house, the Grand Casino, the job board or the Arcade & Cinema.

### Your car

- A red car is parked on the street in front of your house (the one beside the start). Walk up and press **E** (or the button on touch screens) to get in, and **E** again to get out.
- **W / S** accelerate and brake or reverse, **A / D** steer (the touch joystick works too). A camera follows behind the car, the speed shows bottom right, and the headlights come on at night.
- The car is solid: it stops against buildings, bumps other traffic, and pedestrians jump out of the way and complain. Top speed is about 85 km/h.

### Traffic

Metro City has live traffic: about 32 cars and 4 buses (18 and 2 on phones) drive the whole road grid, the outer ring road and the central roundabout.
- They keep to the right-hand lane, go straight or turn at junctions, slow down in corners and keep a safe gap to the vehicle ahead. Brake lights come on when they slow down.
- **Working traffic lights** on all 24 crossings cycle green, yellow and red. Cars stop at the white line on red. Side streets joining the outer ring road give way to ring traffic.
- Cars stop for you and for townsfolk in the road, and honk if you block them. They never run anyone over.
- Shoot a car and it honks and speeds away for a few seconds. Any townsfolk near the shot panic too.
- Pedestrians wait to cross while cars are moving nearby.
- Traffic shows as orange squares on the radar.
- The outer ring road no longer has parked cars on it, so there is a clear lane for traffic.

### Solid traffic

Cars and buses are now solid. You and the townsfolk can no longer walk or stand inside a vehicle: anyone overlapping a car body is pushed out to the nearest side, and the vehicle stops dead. Cars also brake much harder when a person steps out in front of them, instead of sliding through.

### Roundabout fountain

The central roundabout now has a fountain: a stone basin with a pedestal, an upper bowl and a spire. A jet of water shoots up from the top and streams pour off the bowl into the basin, with a gently shimmering water surface. It is solid, so you walk around it, and the coloured gems still ring the grass around it.

### Police and wanted level

Metro City now has a police force. Drive recklessly and the cops come after you.
- **What gets you wanted:** hitting a pedestrian with your car (big), running a red light, crashing into a traffic car, or ramming a police car. Each one adds "heat"; more heat means more stars, up to five. The stars show at the top right (left of the radar on phones) with a flashing red and blue glow.
- **The chase:** one police car per star (three at most on phones) spawns far away and drives the real road grid to find you, then cuts straight across when it can see you. Sirens and a flashing light bar give them away, and they show as flashing red and blue squares on the radar. Traffic stops for them and they push townsfolk out of the way. They are a little slower than your car at 1 star and about as fast as you at 5 stars, and they speed up if you leave them far behind.
- **Ramming:** police cars are solid. If one rams you, your car slows down. You are **busted** if a police car stays within about 6 m of you while you are crawling or stopped (an arrest bar fills under the stars), which is also what happens if you step out of your car with them nearby.
- **Busted:** you pay a fine of **40 coins plus 60 per star** (never more than you have), a delivery job in progress is cancelled, and you are released at the city centre. Your car stays where you left it.
- **Getting away:** stay out of sight of the police and far from them (about 8 seconds with no police within 42 m) and the heat drains and the stars drop. Or duck into any building: police cannot enter, the arrest bar stops, and your wanted level cools down slowly while you hide. When the last star goes, the cops drive off.
- **No taxi while you are wanted:** the driver will not stop for you. The number of times you have been busted is saved on this device.

### Gun Shop

A few of the city's shops are gun shops. Look for a GUN SHOP, ARMS & AMMO or THE ARMORY sign, or a small red square on the radar.
- Talk to the person behind the counter (press **E**, or **SHOP** on phones) to buy guns with your coins: Thunder Revolver (350), Lightning SMG (600), Assault Rifle (900) and Eagle Sniper (1,300).
- **Guns are yours to carry at any time,** day or night, not only on Zombie Night. You get a gun the moment you buy it, with full ammo, and you can switch between your guns with the number keys or the scroll wheel.
- **Ammo:** every gun shop sells a full refill for each gun you own (10% of the gun's price, at least 15 coins), or **Refill all** at once. Zombies still drop ammo on Zombie Night.
- Guns you own are saved on this device. Every new run starts with all of them and full ammo.
- Before you buy your first gun you are unarmed, as before.
- **Police:** shooting at a townsperson outside Zombie Night gives you a wanted level. Bullets still don't hurt them.

### Metro Arms

The biggest gun store in town stands in the block just west of your house, across the street (a big red square on the radar, and a stop on the taxi list). Look for the red METRO ARMS sign.
- **Showroom:** gun racks on both walls, two glass display cases and a long counter. Talk to the clerk (press **E**, or **SHOP** on phones) to buy guns and ammo.
- **More guns than any other shop:** everything a normal Gun Shop sells, plus Pistol (150), Storm Shotgun (500), Dragon Minigun (2,200), Plasma Ray (2,800) and Rocket Launcher (3,500).
- **Shooting range** through the doorway at the back: four lanes with eight steel targets. A hit knocks a target down with a ping, and it springs back up after a moment. Practice only: the range pays nothing and does not bring the police.
- City goals: **Armed and ready** (own 4 guns, 1,000 coins) and **Full arsenal** (own all 9 guns sold at Metro Arms, 3,000 coins).

### Zombie Night

Some nights the dead break into Metro City.
- **Warning:** at 21:00 an emergency radio broadcast and a siren tell you that an outbreak is coming. The first night of a run always has one; after that, about every other night does.
- **The outbreak (22:00 to 05:00):** zombies come in from all sides of the city, and more of them arrive as the night goes on: walkers, runners, leapers, bloaters, spitters and the odd tank. They show as red dots on the radar.
- **Emergency weapons:** the police hand out a pistol and a shotgun with spare ammo, and every gun you own is reloaded (number keys or scroll to switch). Zombies drop coins, ammo and health as usual. At dawn the police take their pistol and shotgun back; your own guns stay with you.
- **Your car:** you can't shoot from the car, but you can run zombies over. Tanks slow you down a lot.
- **Townsfolk** run from any zombie that comes near and shout for help.
- **No sleeping and no taxis** while the outbreak lasts.
- **Survive until 05:00:** you get 150 coins plus 3 per zombie you killed that night, and your count of nights survived goes up (saved on this device).
- **Knocked out:** if your health runs out you are not killed. A stranger drags you to safety, you wake at the city centre at 07:00, and you lose 20% of your coins plus 40.

### Graphics upgrade

- **Filmic colour:** the whole game now uses filmic (ACES) tone mapping, so bright highlights roll off softly instead of blowing out. Every map has its own exposure, set so its original mood (warm desert, dark hospital, dusk docks) is kept.
- **Real sky:** Metro City has drifting procedural clouds that are lit by the sun, glow orange at sunset and fade at night.
- **Reflections:** a small baked environment map (sky, clouds and a skyline) is reflected by car paint, car glass and the glass towers. The reflections fade out at night. Phones skip them and use matte paint to stay fast.
- **New car model:** every car (your car, parked and moving traffic, and the police cars) now uses a shaped body with rounded edges, wheel arches, tyres with rims, window pillars, mirrors, bumpers, a grille and headlight and taillight units. Police cars add black door panels, a POLICE livery and a roof light bar.
- **Better roads:** the asphalt is darker, with coarse grain, cracks, patches and oil stains.

## Classes and elements

### Classes

| Class | HP | Passive | Skills |
| --- | --- | --- | --- |
| Tank | 500 | 50% defense, 10% slower | H: 80% defense, 20% slower for 30s |
| Fighter | 200 | +15% attack, +15% defense, Titan Greatsword | H: 300 HP, +20% attack, +30% defense for 30s |
| Assassin | 250 | +60% attack, +50% speed, Shadow Twin Blades | H: Frenzy, +100% attack, +80% speed and 80% dodge for 40s (40s cooldown) · J: 2 permanent shadows, 500 HP +200 per wave up to 5000, damage equals your strongest weapon; reuse heals or revives them (30s cooldown) |
| Vampire | 300 | +30% attack, +20% speed, each kill heals 20% | H: Red Orb for 30s (cannot be hit, drains nearby zombies) |
| Demon | 800 | +10 max HP per kill (up to 10,000) | H: summon a 1000 HP demon that turns its kills into allies |
| No class | 100 | None | None |

### Elements

- Fire, Wind, Water and Earth drop from the Wave 10, 20, 30... boss (10% chance), one element per map: Desert Dusk = Fire, Ruined City = Earth, Abandoned Hospital = Wind, Rustport Docks = Water. A duplicate drop gives 300 credits.
- Equip one element from the main menu (Elements button). Upgrade with credits up to Lv 100.
- Fire: +0.6% attack per level and a chance to ignite zombies. Wind: +0.25% speed and +0.3% fire rate per level. Water: HP regeneration and faster skill cooldowns. Earth: +0.8% max HP and less damage taken per level.
- Two secret elements (Dark, Light) are reserved for later.

### Fire element skills (mana)

Equip the **Fire** element in the main menu to unlock mana and four skills. Mana starts at 100 on Lv1 and grows +10 per element level (Lv100 = 1090); it regenerates over time.

| Key | Skill | Cost | Effect |
|---|---|---|---|
| K | Fire Ball | 20 mana | Fireball that explodes and ignites enemies. No cooldown |
| L | Fire Armor | 10 mana/s | Defense +30%, burns attackers and every enemy you hit |
| O | Fire Ascent | 30 mana/s | Speed +30%, defense +50%, burns attackers and hits. Unlocks Fire Black Hole |
| I | Fire Black Hole | 100 mana | Needs Fire Ascent. Pulls enemies in, collapses after a few seconds into a map-wide fire explosion. 10s cooldown |

Touch: four round buttons under the health bar.

Visuals: pooled flame-sprite particles (fireball trail and ground glow, armor/ascent aura with screen-edge flames, fiery accretion disk and flame inflow on the black hole, expanding wall of fire that sweeps the map), plus dedicated sounds and mana-cost labels on the buttons.

### Wind element skills (energy)

Equip the **Wind** element to unlock energy (max 400 at Lv1, +10 per level, regenerates over time) and three skills. No cooldowns, only energy.

| Key | Skill | Cost | Effect |
|---|---|---|---|
| K | Gale Blast | 30 energy | Horizontal wind wave in a widening cone: knocks zombies and props far back and damages them |
| L | Tornado | 200 energy | Spawns a tornado at the aim point that sucks in zombies, corpses and props for ~4.6s, then bursts and launches everything outward and upward (burst damage plus fall damage) |
| O | Wind Pressure | 80 energy/s | Toggle. Slows all zombies' movement, animation and attack speed by 80% |

Touch: three round buttons under the health bar.

### Water element skills (mana)

- **K Water Ball** (30 mana): splash projectile.
- **L Water Clone** (5 mana/s each, max 4): clones have 100 mana each and cast Water Ball. Press L at 4 to dismiss.
- **O Ocean Domain** (25 mana/s): enemies inside take +20% damage, deal -10% damage and move 20% slower. You get mana x1.5, faster HP regen and 2 free clones.

### Earth element skills (energy)

- **K Earth Ball** (100 energy): a black-hole-like earth ball that pulls in zombies, barrels, cars and rips buildings apart. It grows with everything it absorbs and explodes after 5 seconds. 
- **L Earth Golem** (500 energy, max 2): 5000 HP ally that fights forever. When it falls it splits into 2 mini golems (1500 HP) that explode when they die. Earth energy pool is now 1000, regen 25/s.
- **O Earthquake** (300 energy, one at a time): the ground splits in glowing cracks around you for 4.5s. Every 0.5s zombies in range (26m+) are tossed, stunned (75% slower) and damaged; rock spikes erupt under zombies and launch them; buildings crack and crumble; barrels and cars bounce (barrels may go off). It ends with a final tremor: a big hit plus a ring of large spikes. Bosses are damaged but not thrown. You take no damage from it.

## Weapons

### Weapon feel upgrade

- Layered gun sounds (crack + body + tail) with a generated reverb, pitch variation and a mix compressor. No audio files.
- Sniper echo, shotgun/sniper pump and bolt sounds, a minigun motor that spins up and down.
- Reload sounds (magazine out, magazine in, slide rack; shotgun shell loading), better dry-fire click.
- Explosions sound duller and quieter with distance.
- Spring-based gun recoil on the viewmodel, scaled per weapon.
- Rocket smoke trail.

### Combat feel

- **Hit markers that tell you what happened:** white for a body hit, gold for a headshot, red for a kill, each with its own sound.
- **Headshots depend on the gun:** the Eagle Sniper does ×3 to the head, the Thunder Revolver ×2.5, the Pistol ×2.2, rifles about ×1.8, the SMG and Minigun ×1.5–1.6, the Storm Shotgun ×1.4 per pellet. Rockets do the same damage anywhere.
- **Zombies fly with the shot that kills them:** big hits throw the body further in the direction you fired (bosses excepted). Zombies still flinch, slow down and get pushed back when hit, as before.
- **Hit-stop:** a short freeze (about 35 ms for a normal melee hit, 60 ms for a heavy swing or a boss kill) makes big hits land.
- **Where the hit came from:** a red arc around the crosshair points at whatever just hurt you and fades in about a second.
- **Settings → Screen shake** (0 turns it off) and **Settings → Aim assist (touch)**: on touch screens aiming slows down over a zombie, up to 60% at 100%. Default 50%.
- **Guns feel more different:** each gun aims down sights at its own speed (Pistol fastest, Minigun and Sniper slowest) and some drift sideways while firing (Assault Rifle and Minigun pull right, Dragon Rifle pulls left).
- Fixed: after the combat feel update most guns (pistol, SMG, rifle, shotgun, sniper and others) were invisible in your hands. They are drawn again, and the smoke test now holds every weapon on every map and fails if one has no valid position.

### Reload animations

- Every gun now has a real reload instead of a simple dip.
- Magazine guns (pistol, SMG, assault rifle, Dragon Rifle, Storm Wyrm): the gun cants, the old magazine drops out, the left hand brings a new one up and slaps it in, then racks the charging handle or slide.
- Eagle Sniper: magazine swap, then the bolt lifts, pulls back and closes.
- Storm Shotgun: loads only the shells you are missing, one at a time (1 missing = 1 shell, about 0.8 s). Each shell counts the moment it goes in, the pump is only worked when the gun was empty, and pulling the trigger with shells loaded stops the reload so you can shoot.
- Thunder Revolver: the cylinder swings out, the gun flicks up to dump the shells, the cylinder spins as it reloads and snaps shut.
- Plasma Ray swaps its energy cell, Dragon Minigun swaps its ammo box, and the Rocket Launcher gets a new rocket pushed into the front of the tube (the tube is empty while you have no rockets).

### Weapon attachments

Per gun, in the upgrade shop (U). Shown on the gun model.
- Laser (120): −45% hip-fire spread, red beam
- Scope (150): +60% zoom, −30% spread when aiming (not on guns that already have a scope)
- Silencer (180): quiet shot sound, no muzzle flash, −20% recoil (not on Plasma or Rocket)
- Ext. Mag (200): +50% magazine

### Combat drones

Buy in the upgrade shop (U): up to 3 drones (350 / 550 / 800 coins). They hover at your sides and back, lock on to the nearest visible zombie within 26 m and shoot it (18 damage, grows each wave). Drone power upgrade: +40% damage per level, up to Lv 4. Lost when the run ends.

### Thunder Revolver (Epic)

New six-shooter from the gacha (Epic pool). 95 damage, pierce 2, 6 rounds, slow 2 s cylinder reload. Layered shot sound (hammer click, sharp crack, body, low thump, long echo tail and a late slap-back reflection), heavy spring recoil, cylinder turns one chamber per shot, all 6 shells drop on reload. The last bullet in the cylinder is a Thunder round: 2× damage, +2 pierce, blue tracer, thunder crack and screen shake.

### Storm Wyrm (Mythic)

![Storm Wyrm key art](https://d8j0ntlcm91z4.cloudfront.net/user_3NBNo662rCAJOqwJZ2Ld7QSxyl4/hf_20261208_093327_c16ea594-42be-41d9-a546-621f8c1635ef.png)

A dragon-headed lightning cannon from the chest (Mythic, shared 50/50 with the Dragon Rifle). Blue-scaled body, gold horns, glowing eyes and spinning coil rings on the barrel.
- **Every shot:** an instant lightning bolt (80 damage, ×2 on headshots) that jumps to up to 3 more zombies within 9 m, losing 20% damage per jump. Each level of the **Armor Piercing** perk adds one more jump. Survivors are shocked: they stumble and crackle with sparks. A bolt that hits a wall arcs to a zombie near the impact.
- **Overcharge:** when the zombie you hit has nobody else within chain range (a lone boss, the last straggler), the whole charge goes into it: +25% damage and a brighter, thicker bolt.
- **Every 6th shot:** a **Thunder Wyrm**, a glowing lightning serpent that hunts zombies, zaps anything in reach about 7 times a second and bites whatever it flies through. It ends in a lightning storm with up to 7 strikes from the sky. Bites and zaps have separate cooldowns, so a zap no longer stops the bite; a boss can be bitten and zapped every 0.3 s (other zombies every 0.6 s and 0.45 s).
- 20-shot magazine, 160 reserve, 1.8 s reload, one shot every 0.2 s: about 276 sustained single-target damage per second before headshots, perks and the wyrm, on par with the Dragon Rifle (270). Its own thunder-crack shot, chain zaps, wyrm roar and rolling thunder.
- **Eye of the Storm (key Y, 90 s cooldown):** the Storm Wyrm's ultimate. The button appears once you own the gun; it works only with the Storm Wyrm in hand ("Equip the Storm Wyrm" otherwise), not in peaceful Metro City, and in Training mode like every skill.
  - A dark swirling storm cloud follows 14 m above you for 10 s, with rumbling thunder and flashes.
  - Every 0.3 s a sky bolt strikes the zombie nearest your crosshair within 40 m (else the nearest one) for 120 damage, then chains to 2 more at 70%. Struck zombies are shocked. Bosses take +30% from the strikes.
  - While the storm lasts, Storm Wyrm shots cost no ammo and every 3rd shot is a Thunder Wyrm. Swap guns and the storm keeps going, but those two perks wait until the Storm Wyrm is back in hand.
  - When it ends, **Thunderfall** hits under the cloud: 400 damage within 10 m (half at the edge) and a 1.5 s stun on every non-boss zombie it hits.
  - All of it scales with the same multiplier as the gun's shots (duplicates, upgrades, Rage, attack bonuses, capped per difficulty), read when you press Y.
  - Phones draw fewer bolt segments and cloud sprites. The cloud uses the shared sprite geometry and six materials made once, so a cast allocates no geometry or texture.

- **Title screen:** painted key art behind the logo.
- **Map cards:** painted scenes for Desert Dusk, Ruined City, Abandoned Hospital and Rustport Docks in the setup screen.
- **Class portraits:** Tank, Fighter, Assassin, Vampire and Demon portraits in the class reveal card.
- **Announcer voice:** 15 spoken lines, such as "Get ready. They're rising.", "Boss incoming!", "Wave cleared.", "Mythic weapon!", "Thunder Wyrm!", "Low health. Find cover!", "Second wind!", "New record!" and "You fell." The announcer follows the master and sound-effects volume settings 

### Void Sword buff (Secret tier)

- Damage 160 → **340** (Titan Greatsword: 230), faster swings and the **longest reach** of any blade.
- **Every swing** now fires a small void wave (60% damage) that flies about 16 m.
- **Every 3rd swing** fires **three big void waves** in a fan (150% damage each, about 33 m).
- Lifesteal: each hit heals 1 HP, each kill heals 8 HP (sword and waves).
- Dimension Rift scales with the new damage (6× = 2,040 per hit).

### Shadow Twin Blades buff

- Damage 70 → **110**, faster strikes (0.2 s → 0.17 s) and longer reach (×0.8 → ×1.05).
- **Critical hits:** 25% chance per hit to deal double damage (white-purple spark).
- **Shadow dash** (every 3rd swing): a longer lunge that cuts through every zombie in an 8 m line for double damage, and you are untouchable for 0.45 s while dashing.
- Kills heal 6 HP (was 4), including dash kills.

## Arcane Forge

An in-match weapon upgrade machine. One glowing forge stands at a random reachable spot on every survival map from wave 1 (and in Metro City during Zombie Night), with a low hum, a purple minimap marker and a ◆ on the compass.
- Press **E** (touch: the action button) next to it with a weapon in hand. It costs in-match score: **5,000** for level I, **15,000** for II, **30,000** for III. The prompt shows the price; without enough score you get a short message. Training mode forges for free.
- The weapon stays in the forge for 3 s while you switch to another gun (or bare hands if you have none), then take it back with E. One weapon at a time. If you die, the match ends or you leave the map while it is inside, it comes back already upgraded.
- **Per level:** damage ×1.6 / ×2.2 / ×3 (not compounding, applied after the difficulty's attack cap, so Rage, menu upgrades and perks still count), magazine +25% per level, ammo refilled, a roman numeral on the name ("Storm Wyrm II") and a glowing animated camo (cyan, violet, gold).
- **One special effect per gun from level I:** Pistol explosive rounds · SMG and Assault Rifle extra pierce · Shotgun burning pellets · Sniper freezing rounds (bosses are slowed) · Minigun ricochets to a nearby zombie · Plasma Ray a longer, faster, more piercing beam · Thunder Revolver every shot is a Thunder round · Rocket Launcher cluster bomblets · Dragon Rifle blue fire with more burn · Storm Wyrm chains to 6 · swords fire a void wave on every swing.
- Upgrades last for the current match only. Phones draw fewer forge parts and particles.

### Forged weapon looks

The gun model changes with each level (built in code on top of the normal model, nothing loaded from files):
- **Level I:** energy coils around the barrel and glowing trim lines on the body in the level colour.
- **Level II:** a heavier barrel shroud, side fins and a small floating core that pulses when you fire.
- **Level III:** armour plates, a larger core, runes orbiting the gun and a brighter muzzle flash in the level colour.
- Each gun has its own theme: lightning arcs crackle on the Storm Wyrm and Thunder Revolver, the Dragon Rifle gets blue flame vents and scale plates, the sniper gets ice crystals, the rocket launcher fins, the minigun a spinning ring, the pistol and shotgun ember sparks, and swords a longer glowing blade.
- Taking a weapon back from the forge plays a short reveal: the gun rises and spins with a flash, then drops into your hands. Hands, aiming, scopes, reload and the muzzle keep working; the old parts are freed when the level changes. Phones get fewer parts and no orbiting runes.

## Brew machines

Four vending machines stand on every map (placed automatically in reachable open spots). Press E next to one to buy a drink for the run:
- **Swift Rum** (200): movement speed +30%.
- **Iron Stout** (300): damage taken -30% and +250 max health.
- **Fury Whiskey** (350): weapon damage +30% and fire rate +30%.
- **Phoenix Brandy** (500, then 1000, then 1500): revive when you fall. Only 3 can be bought per run, even after using them.

Drinks last until the run ends. Owned drinks show as badges above the health bar.

### Drink animation

- Buying from a brew machine plays a first-person drink: gun lowers, a labelled bottle in the brew colour comes up, cap pops, three gulps while the liquid drains, then the bottle is tossed, the gun comes back and the player burps. The buff applies after the drink.

### Real drink and burp sound

Drink and burp now use a real recording (embedded in `index.html` as two small base64 mp3 clips). The old made-up glug, pour, swallow, ahh and burp sounds are removed. Drink animation is slowed to match the clip: raise bottle, about 3.3 s of gulps, toss, then the burp at about 4.3 s.

## Zombies and pacing

- **Pathfinding:** zombies walk straight at you when the way is clear and otherwise follow the map's route around buildings, so they no longer zig-zag or pile up against walls. In Metro City during Zombie Night they also step around moving cars instead of walking through them.
- **Pacing:** the game watches how you are doing. While you are healthy and racking up kills, zombies arrive faster; when your health drops low, new zombies hold back for a few seconds so you can recover. New zombies always rise out of your sight and never right next to you. Press F3 to see the current pace in the performance overlay.
- **Leapers** crouch, glow and screech for half a second before they jump.
- **Gunners** take cover behind walls and crates, then lean out to shoot.
- **Medics** stay behind the pack, out of easy reach, while they heal it.
- **Bloaters** walk inside the horde, so popping one early also hurts the zombies around it.
- **Bosses:** every big attack is announced at least 0.8 seconds ahead (a growing glow and a rising sound, a red ring before a ground slam). At half health a boss enters phase two: it calls reinforcements, speeds up and starts charging at you along a red line on the ground.

## Balance and progression

- **All key numbers in one place:** zombie health and damage, difficulty settings, wave growth, gacha odds, class stats, perks, upgrades, brews, elements and the Metro City prices and payouts now live in one `BALANCE` object at the top of the game script. Change a number there and the whole game, including the shop and perk texts, follows.
- **Bonuses have a ceiling:** class, perks, element level, brews and the class skill still stack, but the total attack bonus stops at ×6 on Easy, ×5 on Medium, ×4 on Hard and ×3 on Extreme, and you always take at least 10%, 15%, 20% or 25% of a hit. Duplicate weapons stop adding damage at +200%. The pause and game-over screens show your current attack bonus and how much damage you take.
- **Chest odds and pity:** the chest lists the chance of every rarity, and a Mythic or Secret weapon is guaranteed within 60 spins (the counter is saved and shown on the chest). Training spins don't count.
- **Waves 1 to 100:** waves 1 to 30 play as before. After wave 30, zombie health and damage grow at half the earlier rate, at most 12 tanks join a wave (before the difficulty multiplier), and coins per zombie stop growing at 5 times the wave 1 amount, so late waves stay hard without turning into walls of tanks.
- **Arcade prize pool:** all four cabinets share a prize pool of 300 chips that refills 5 chips a minute, also while the game is closed. A great run still pays, but the arcade can no longer be farmed for unlimited coins. The cabinet shows how many chips are left in the pool.
- **City goals:** the job board lists nine long-term goals (deliveries, Zombie Nights survived, every gun, a fully decorated house, and 100,000 coins earned from deliveries). Each pays once, from 250 to 10,000 coins. Goals you already reached in an older save are paid the next time you visit Metro City.
- `tests/eye.mjs` checks Eye of the Storm: the Y button stays hidden until you own the Storm Wyrm, says "Equip the Storm Wyrm" with another gun, starts its cooldown, strikes zombies over the 10 s, costs no ammo while you fire, launches a Thunder Wyrm every 3rd shot, ends in Thunderfall (damage and stun), keeps the class skills H and J in slots 7 and 8, and leaves geometry and texture counts where they were after a cast. `node tests/eye.mjs`
- `tests/weapons.mjs` computes every gun's sustained single-target DPS from the weapon table (damage × magazine / (magazine × fire interval + reload)) and checks that the Storm Wyrm reaches 250 and that every Mythic gun beats every Common and Rare gun. No browser needed: `node tests/weapons.mjs`.
- `tests/balance.mjs` prints the balance tables (difficulty, waves 1 to 100, caps, gacha, casino return, arcade, Metro City income per hour) and checks the rules above. `tests/balance-game.mjs` checks the caps, the pity, the arcade pool and the City goals in the running game.

## Interface

### UI, controls and onboarding

- **Tutorial:** a new player's first arena game starts a short tutorial of about two minutes: move, look, shoot, reload, use a skill, open a weapon chest and pick a perk. Each step moves on when you do it, or by itself after a short while. Skip it with Backspace, the Skip button on touch screens, or Skip tutorial on the pause screen. It shows once (saved as `duskTut`), never in Metro City, and players with an older save that already has a best score do not get it. Settings has a **Replay tutorial** button.
- **Metro City HUD:** while the city is peaceful, the top bar hides Wave and Zombies and shows the time and your current goal instead (your delivery and its timer, a warning before Zombie Night, or the next City goal). Wave and Zombies come back for Zombie Night.
- **One way to interact:** every interaction prompt reads the same way, for example "E — Get in your car", and uses the key you set. On touch screens the one gold button shows the same words with a tap icon and changes with what is near you (chest, brew machine, door, car, job board, shop, townsfolk).
- **New settings:** field of view (60° to 100°, aiming still zooms in from there), invert look up and down (mouse and touch), key remapping (keys used by skills, 1 to 8 and Esc are refused; picking a key that is already used swaps the two actions), colour-blind mode (red-green or blue-yellow; changes the map dots, the health bar and the danger colours), HUD and text size (80% to 140%) and subtitles. Older settings keep their values and the new ones start at their defaults. Key bindings are saved on their own as `duskKeys`.
- **Subtitles:** on by default. The announcer lines, the Zombie Night radio broadcast and townsfolk who talk near you are shown as text at the bottom of the screen (at the top on touch screens). The announcer subtitles describe each line rather than quote it word for word.
- **Pause screen:** shows your current goal, the controls (your own keys on desktop, the buttons on touch screens), and Back to menu, Settings and Resume.
- **Phones:** the gold interaction button moved next to the other buttons so it no longer covers the aim button. Every touch button is at least 44 px, none overlap, and all keep clear of the notch and rounded corners (safe-area insets).
- `tests/ui.mjs` checks all of this in the running game, on desktop and on three phone sizes. Run it with `node tests/ui.mjs`.

### Setup screen redesign

- Wide screens: two-column layout (Mode on the left, Battleground and Difficulty on the right) that fits without scrolling.
- Sticky action bar: Deploy is always visible, with chips summarising your mode, map (or boss) and difficulty.
- Checkmark on the selected mode, Element Boss card spans the full row, player name and music toggle on one line.
- Phones: one mode per row when upright; Leaderboard/Elements shortcuts hidden on small screens (still on the title screen).

### Tactical HUD

- Military-shooter style HUD: sharp edges, fading dark panels, condensed Rajdhani font.
- Compass strip at the top showing your heading (desktop).
- Desktop: minimap moved to the top-left with the score/coins/wave/zombies strip under it; the wave number is red.
- Slim segmented health bar, large ammo count with a magazine bar that turns red when low, squared skill buttons.
- Phones keep their existing layout with the new styling.

### Settings

New Settings panel (title screen and pause menu): master volume, music volume, sound effects volume, mouse sensitivity, touch sensitivity, cinematic effects (0 turns them off), dynamic music toggle, and Reset. Field of view, invert Y, key remapping, colour-blind mode, HUD size and subtitles were added later (see UI, controls and onboarding). On a computer, Graphics also has an **Ambient occlusion** switch (see Graphics, sound and performance). Saved in the browser.

## Graphics, sound and performance

### Weapon sounds

All weapon sounds are still made in code (no audio files), but each one is rendered once into a short sample when the game starts instead of being built from a few noise bursts on every shot.
- **Gunshots** (`audio/gun-voice.js`): a sharp crack, a saturated low thump, a mechanical click and a tail. Each gun has its own sound (snappy pistol, tight SMG, heavy rifle, booming shotgun with the pump, sniper with a rolling echo and the bolt, dense minigun, sci-fi plasma, magnum revolver, rocket whoosh) and 3-4 variations.
- **Handling** (`audio/gun-foley.js`): reload parts timed to the animation (mag out and in, slide and bolt, revolver cylinder, shotgun shells, plasma cell), dry fire, swap, brass casings by surface, ricochets, hit markers and kill confirm.
- **Impacts** (`audio/impact-voice.js`): explosions with a long rumble, bullet hits on zombies and on concrete, metal, wood, sand and dirt (rate-limited so automatic guns don't flood the mix), ground pound, stomp, landing, zombie death and bite.
- Phones render fewer variations with shorter tails.

### Graphics and atmosphere

- **Each map has its own look:** Metro City and the Colosseum now have their own colour grade (Metro City used the desert one). The Colosseum is a hot, clear afternoon with a deeper blue sky and pale sandstone haze instead of the orange dusk of Desert Dusk.
- **Metro City windows:** the Grand Casino windows have a gold frame, sky reflected in the glass and red velvet curtains (two kinds, mixed); at night the same windows glow from a warm room inside. Office, brick, white and stucco buildings vary pane by pane: blinds part way down, curtains drawn to the sides, a lamp on inside, and clouds reflected in the glass.
- **Metro City start:** you start on the sidewalk in front of your house, looking at the casino and the job board, instead of in the middle of the road between cars. Your car is parked a few metres further up the kerb. Street trees were raised so their crowns no longer hang at head height (seen from below they looked like dark slabs floating in the sky).
- **Zombies:** every zombie gets its own size and build, skin, shirt and trousers shades, and some wear stripes, plaid, a hi-vis vest, a tie or a printed shirt. Walking blends smoothly into standing still and into an attack (lunge, twist, arms forward) instead of switching. Hits leave blood wounds painted onto the part that was hit (head, body or limbs), at most 8 per zombie (5 on phones), with no extra meshes.
- **Light bloom:** neon signs, the casino lights, the hospital cross and strip lights, muzzle flashes, tracers and skill effects are drawn brighter only while the bloom pass is on (High graphics on desktop), so they are what glows. Everything else keeps its colour.
- **Fake ambient occlusion:** building walls darken over their lowest 2.6 m, where they meet the pavement. It is done in the shader from the height instead of vertex colours, because the wall materials are shared by thousands of merged boxes; it adds one multiply per pixel and no data. It is what Medium, Low and phones still use. At High on a computer the real ambient occlusion (below) replaces it.
- **LOD:** Metro City trees are instanced: near you each tree has three crowns, further away one crown, and all trees take 5 draws instead of 16. Building interiors in Metro City (seen only through the door) are hidden when you are far away.
- `tests/gfx.mjs` starts every map on desktop and Metro City on a phone, fails on page or shader errors, checks that no tree crown hangs at head height over the Metro City start and that no parked car is within 6 m of it, prints the heaviest meshes, and saves screenshots (also printed into the log as `IMG` lines). Run it with `node tests/gfx.mjs`.

### Realistic materials (High and High- on computers)

- At **High** and **High-** graphics on a computer, walls, roads, sand, wood, metal and glass are lit like real materials (physically based rendering). Each kind of surface has its own roughness and shine: brick, concrete, stucco, asphalt, paving, sand, sandstone, wood, tiles, the hospital floor, dock steel, containers, car paint, chrome, gold, glass, casino carpet, fabric and leaves. Surfaces the game does not know get a safe matte default.
- **Surface relief:** a normal map is made from each surface's own texture when the map loads (brightness is read as height), so brick and mortar, cracks in concrete and asphalt, paving joints and sand ripples catch the sun and the street lamps. Nothing is downloaded and no files were added; this takes about 20 to 120 ms per map.
- **Reflections:** shiny surfaces (tiles, the hospital floor, steel, containers, car paint, chrome, gold and glass) reflect the sky. In Metro City the reflections fade after dark, the same way the existing reflections do.
- **Wet nights in Metro City:** on a wet night (the first night and most later ones) the asphalt and paving get smooth and glossy, so the street lamps leave real highlights on the road.
- **Same mood:** street lamps, the flashlight, the sun and the sky light are set per map so each map stays about as bright as before (within 10% in the test screenshots).
- **Phones, Medium and Low are unchanged:** they keep the old, cheaper materials. Switching the graphics setting (or Auto stepping down) swaps the materials back at once and frees the extra textures.
- Code: `src/game/renderer/pbr.js`. `tests/pbr.mjs` takes before/after screenshots and compares brightness, frame time and the shaders used on phones and at Medium.

### Sharper, longer shadows on the big maps (High and High- on computers)

- In **Metro City**, **Ruined City** and **Rustport Docks**, the sun's shadow is split into three **cascades** by distance (cascaded shadow maps). Each cascade has its own shadow map: the near one covers only the first 17 to 22 m in front of you, so shadows at your feet are two to three times sharper than before. The far one reaches 105 m (Ruined City), 118 m (Rustport Docks) or 170 m (Metro City), so far-away buildings and cars still cast shadows.
- The seams between cascades are blended, and the shadow edges are snapped to whole shadow texels, so they do not crawl as you walk.
- It follows the Metro City sun and moon through the day and night, and works with the realistic materials.
- To keep the cost down, the near cascade is redrawn every frame, the middle one every second frame and the far one every third. Only things over about 1.5 m across cast into the middle cascade, and only things over about 6 m (buildings, containers, big trees) into the far one.
- At **High-** the cascades are 1024 px instead of 2048. **Medium, Low, phones** and the other maps keep the single shadow map as before.
- Code: `src/game/renderer/csm.js`, ported from the three.js r128 CSM example (MIT).

### Ambient occlusion (High and High- on computers)

- At **High** and **High-** graphics on a computer, the game darkens the places where light cannot easily get in, the way real light does: where walls meet the pavement, along kerbs, under parked cars, at the foot of lamp posts and fences, under window sills, furniture against a wall, and in the gaps between containers. It is real screen-space ambient occlusion (SAO) worked out from what is on screen, so it also follows cars, zombies and anything else you walk past, not only the map.
- **How it works:** the world is drawn into a multisampled target that also keeps its depth as a texture (24-bit, so it needs no extra drawing pass). Right after the world is drawn, and before your gun is, four small passes run on that depth: occlusion at **half resolution** (12 samples on a turning spiral, about 1 m wide, the surface direction rebuilt from the depth), two **bilateral blurs** that do not smear across the edge of an object, and a depth-aware upsample back to full size. The final picture multiplies by the result **before tone mapping**, in `renderer/post.js`.
- **What it leaves alone:** the gun in your hands is never darkened by what is behind it. Lamps, neon and anything that glows are not darkened, sunlit surfaces keep most of their light and shadowed ones take the full effect, the sky and far distance (past about 130 m) get none, and the darkest corner still keeps a quarter of its light.
- **Settings > Graphics > Ambient occlusion** turns it off and on (on by default, saved in the browser). It also follows the cinematic effects slider. Switching it off returns the game to exactly the previous picture: no extra passes, and the old wall shading is back. (The depth texture stays while the world detail below still uses it.)
- **The old shading is the fallback:** Medium, Low and phones keep the shader shading at the foot of walls (see Graphics and atmosphere), and so does High with the switch off. While the real occlusion runs, the wall shading is switched off so the corners are not darkened twice. If the occlusion shader cannot compile on someone's graphics card, the game says so in the console, turns it off by itself and carries on with the old shading.
- **Cost:** four small passes (three at half size, one at full size) and no extra geometry or scene drawing; flat areas skip the weighted upsample. In the software-rendered tests (no graphics card) it adds 0 to 9% to the time of a frame depending on the map (about 5% on average; the pull request has the table), and four more draw calls per frame (one per pass). The passes cost the same on every map, so a light scene shows a bigger percentage than a heavy one, and a real graphics card does them in a small fraction of that time.
- The F3 overlay shows `AO on` or `AO off`.
- Code: `src/game/renderer/post.js` (the passes and the composite), `aoMat` in `src/game/renderer/world.js` (the switch), the toggle in `src/game/ui/settings.js`. `tests/ao.mjs` checks all of it.

### World detail (High and High- on computers)

- **Puddles on wet Metro City nights.** Patches of standing water on the road reflect the street lamps, lit windows, buildings, trees and cars, with a light ripple, and become more mirror-like the flatter you look across them. There are more and bigger puddles the wetter the night. One shared **screen-space reflection** at half width and half height (a quarter of the pixels) serves all of them: from each puddle pixel a ray goes up off the water and marches through the depth buffer (24 growing steps, then 4 halving ones), and what it hits is read from the picture. Where it finds nothing it shows the colour of the night sky. The puddles are placed by a noise pattern on the road itself (the ground, not the raised pavements), so they need no meshes.
- **Grass** on the Metro City park and garden lawns (less the paths across them and anything solid standing on them, such as trees, planters and the fountain) and around the Desert oasis: clumps of six blades, about 6 clumps per square metre, one instanced draw per lawn, drawn only for lawns near you and in view. The blades bend with the wind, darken towards the root, and shrink away between 26 and 34 m so they never pop. They are drawn in a short second pass after the ambient occlusion, which would otherwise read thin blades on the ground as deep corners and paint them dark.
- **Wind** sways the Metro City trees and the Desert palms in the vertex shader: the higher a vertex, the more it bends, every tree has its own timing from where it stands, slow gusts come and go, and leaves flutter. **This runs on phones too.** (The trees get their own copies of the bark and leaf materials, so the chimney bricks of your house stay still.)
- **Soft particles:** smoke, dust and flames are drawn in the same second pass and read the depth of what is behind them, so they fade where they meet the ground or a wall instead of cutting a hard line into it.
- **Decals:** blood on the ground where zombies are hit (thrown along the shot) and a pool where they fall, scorch marks from explosions, and skid marks from each rear wheel when your car brakes or turns hard at speed. One instanced mesh per kind (three draw calls for all of them) that darkens the ground under it, so they need no sorting. Each kind has a cap and the oldest goes first: 48 blood splats (45 s), 16 scorch marks (40 s), 200 skid pieces (40 s); they fade out over their last 4 s. Below High the old scorch marks stay as they were.
- **Depth of field** while you look through a scope: what is nearer or farther than the thing under the crosshair goes soft (a half-size blurred copy, laid over the picture by distance from the focus; the focus is read in the shader, nothing is read back). **Motion blur** while you sprint or drive fast: a light blur from your own movement (where each pixel was a frame ago, 8 samples along that path, kept short and scaled to 60 FPS). Both are drawn before the gun, so the gun stays sharp, and cost nothing while they are not needed.
- **Settings > Graphics** has **Depth of field when scoped** and **Motion blur when sprinting or driving fast** (both on by default, saved in the browser, restored by Reset; not shown on phones).
- **Medium, Low and phones** draw exactly as before, apart from the sway. Switching the graphics setting (or Auto stepping down) turns all of it off and frees its buffers. If one of the new shaders cannot compile, that effect turns itself off, says so in the console and the game carries on.
- **Cost:** in the software-rendered tests (no graphics card, 960×540) the whole phase adds 0 to 5% to the time of a frame: +4.6% on a wet Metro City night, +3.8% in a Metro City park by day, +4.5% at the Desert campfire and nothing measurable at the oasis, with 0 to 13 more draw calls. Depth of field adds about 15% while you are scoped and motion blur about 6% while it runs; both cost nothing the rest of the time. The passes cost the same in every scene, so a light scene shows a bigger percentage than a heavy one.
- The F3 overlay has a `detail` line: grass clumps drawn, soft particles, decals (blood / scorch / skid), puddles, and which lens effect runs.
- Code: `src/game/renderer/detail.js`, the depth hook in `src/game/renderer/post.js`, the switches in `src/game/ui/settings.js`. `tests/detail.mjs` checks all of it.

### Real photo textures (Ruined City, High and High- on computers)

![Ruined City sidewalk before and after the photo textures](docs/photo/pavement.jpg)

- At **High** and **High-** graphics on a computer, **Ruined City** uses real photographed materials: cracked asphalt, concrete sidewalk slabs, dirty concrete (curbs, planters, parapets, balconies), the perimeter wall's concrete slabs, red and dark brick, damaged and cracked plaster, stone blocks and concrete panels on the buildings, worn roofs, weathered wood and dry mud. Each has its own colour photo, a relief map (bricks, cracks and slab joints catch the sun) and a roughness map.
- **Windows, shop fronts, signs, graffiti and hazard stripes stay as they were:** only the bare wall between them becomes photo brick, plaster or concrete.
- **No stretching:** the photos are laid by position in the world (each kind of surface has a fixed size per repeat), so a curb and a nine-metre wall have the same detail, and the relief follows the real surface on round and tilted parts (water tanks, rubble).
- **Same mood:** each photo is tinted so its average colour matches the texture it replaces. In the test views the brightness stays within 5%.
- **Download:** 13 texture sets, about 6 MB, in `assets/textures/` next to `index.html`. They load in the background the first time you play Ruined City at High; the map is playable straight away with the old textures and switches over once every set is in. After that they are kept for offline play.
- **Nothing breaks without them:** if a file is missing, the game is offline without a saved copy, or `index.html` is opened as a file, Ruined City keeps its old textures. If the shader cannot compile on a graphics card, they turn themselves off.
- **Phones, Medium and Low never download them,** and the other maps are unchanged (Rustport Docks and Metro City share Ruined City's materials and keep the old look). Dropping to Medium or leaving Ruined City frees them from the graphics card; going back does not download them again.
- **Cost:** no extra draw calls; in the software-rendered tests the frame time stays within 10% (the difference is about the size of the measuring noise).
- **Credits:** all sets are from [Poly Haven](https://polyhaven.com) (CC0). The list is in `assets/textures/CREDITS.md`.
- Code: `src/game/renderer/photo.js` (loader, materials and shader), the tags and masks in `cityInit` and `facadeHD` (`src/game/maps/city.js`), the hook in `src/game/renderer/pbr.js`. `tests/assets.mjs` checks the files, `tests/photo.mjs` the rest (screenshots in `tests/artifacts/photo-*.jpg`). To add or swap a set: `python3 tools/photo_textures.py <set>=<polyhaven_id>`, then add the set to `PHOTO_SETS`.

### Character models (all settings, phones included)

- Zombies and Metro City townsfolk are **smooth procedural humanoids** instead of stacks of boxes, cylinders and spheres: capsule-shaped arms and legs, a shaped torso (a belly on bloaters and tanks), a rounded head with a jaw, nose, ears, eye sockets and brow, hands with a thumb (and fingers on zombies on a computer), and shoes. Townsfolk have eyes, brows and lips; zombies keep their glowing eyes. Everything is built in code when the game starts: no model files.
- **The random look stays:** zombie skin tone, hair or hood, shirt pattern (plain, stripes, check, overalls, tie, badge), trousers, torn sleeves and trouser legs, the bloater's bib and helmet, the elite band, and every extra (boss horns, elite spikes and glow, the spitter's sacs, the gunner's gun). Each zombie paints its own 256 px texture (face, clothes, hair, tears and stains in one atlas) and gets a random height, width and size as before. Townsfolk keep their skin tone, hair or cap, shirt, trousers, dress, long hair, backpack and bare or short sleeves.
- **One skinned mesh per zombie** on a 12-bone rig (body, two hips and knees, spine, head, jaw, two shoulders and elbows). The bones carry the names of the old parts, so the walk, run, lunge attack, hit flinch, crippled legs, boss poses and the roguelite and ally code drive them unchanged and blend as before. Dying now goes **limp**: the knees fold, the arms trail over the head, the head lolls and the jaw drops while the body falls. A shot-off head shrinks its bone away and leaves the neck.
- **Wounds** still land where the bullet meets the body: the shot is tested against a capsule around each posed bone, and the wound sticks to that bone, so it moves with the arm or leg it is on.
- **Level of detail:** on a computer each zombie has a full body (about 1,520 vertices) and a low-poly one (about 850) that takes over past 22 m (40 m for bosses). **Phones only ever build the low-poly body.** Bodies of the same shape share their geometry; only the texture is per zombie, and it is freed when the corpse sinks.
- **Townsfolk are drawn in bulk:** one instanced mesh for everyone (two on a computer: the full body within 24 m, beyond that a low-poly body without face parts; phones use one low-poly body with a face), bent in the vertex shader from a handful of numbers per person (leg and arm swing, arm raise, head turn) and coloured from per-person colours and flags, in the colour pass and the shadow pass alike. One or two draw calls for the whole crowd.
- **Cost:** in the software-rendered tests (no graphics card, 960×540, High) against the previous build: twelve zombies in the Desert −1.6% frame time with half the draw calls (1399 → 677), the Metro City start with its townsfolk −2.1% (1010 → 916 draw calls). Repeated runs stay within about ±6%, the noise of the measurement. Phones draw only the low-poly bodies.
- Code: `src/game/enemies/bodies.js` (the body builder, the rig, the zombie texture, the townsfolk shader), `spawnZombie` in `src/game/enemies/zombies.js`, `src/game/metro/townsfolk.js`. `tests/bodies.mjs` checks all of it.

### Realism update

**Graphics**
- Filmic tone mapping: deeper shadows and highlights that roll off instead of clipping.
- Bloom on fire, muzzle flashes and glowing items, and a sun glare that buildings and cars block.
- Colour grading per map: warm desert, teal-shadowed city, cold hospital, blue-grey docks.
- At low health the screen loses colour and the edges darken.
- Soft blob shadows under zombies on phones (phones don't draw real shadows).
- New **Cinematic effects** slider in Settings. The game also turns the effects down on slow devices.

**Gunplay**
- Aim sway that grows when scoped, moving or out of breath. Hold **Shift** while scoped to steady your aim for about 4 s.
- Sprinting tires you out: panting and a shakier aim.
- Magazine rifles and pistols keep a round chambered (30+1). Reloading from empty takes 20% longer.
- Shotguns, pistols and SMGs lose damage at long range.
- Each shot tilts the camera slightly.

**Zombies**
- Varied speeds and a side-to-side weave as they approach. Walkers sometimes trip.
- Shots make them stagger back, and headshots snap the head back.
- Leg shots do 75% damage but cripple: a limp, stumbles and up to about 40% slower movement.

**Sound**
- Footsteps that change with the ground (sand, concrete, tile, metal).
- Echoes per map, from long desert echoes to tight hospital corridors.
- Zombie groans carry farther and come from their direction.
- Heartbeat and muffled hearing at low health. Ears ring after a close explosion.

Also fixes a rare bug where steering in mid-air while your speed was zero broke the player's position.

### More realism

- **Out of breath:** sprinting tires you out. After about 8 seconds of non-stop sprinting you cannot sprint until you have caught your breath (walking or standing still). This works on every map.
- **Flashlight (Metro City):** after dark a flashlight comes on by itself and lights the way ahead. It turns off when you get in your car, which has its own headlights.
- **Car sounds (Metro City):** your car now has an engine whose pitch rises with speed and drops at each gear change, and the tyres squeal when you turn hard or brake hard at speed.

### Sound

- **Five volume sliders:** Settings has Master, Music, Sound effects, plus three new ones: **Interface sounds** (hit markers, coins, pickups, wave and weapon alerts), **Ambience** (wind, birds, sea and city in the background) and **Voices** (announcer, radio and townsfolk). Each one only changes its own sound. Settings saved before this update start the three new sliders at your old Sound effects level.
- **Music ducking:** the music drops while the emergency radio broadcast before Zombie Night plays, for a few seconds when a boss arrives, while the announcer speaks and, a little, when someone in Metro City talks to you. It comes back smoothly afterwards.
- **3D sound:** zombie groans, screams, leaper warnings and deaths, gunner and boss shots, explosions, ricochets, your drone's shots and car horns come from where they happen, in front, behind, left or right (HRTF panning on computers and on phones at High graphics, simpler stereo panning on phones at Medium or Low). At most 12 of these play at once on a computer and 6 on a phone; a new sound closer to you replaces the farthest one, so loud fights no longer crackle.
- **Footsteps by surface:** sand in Desert Dusk and the Colosseum, asphalt and concrete in Ruined City, tiles in the hospital, concrete with steel plates on the docks and metal on top of containers. In Metro City: asphalt on the road and in car parks, concrete on sidewalks and paths, grass in the parks and gardens, wooden floors at home, in the café, bookshop and apartments, tiles in the shops and carpet in the casino. Crates sound wooden and your car's roof sounds metal. Landing after a jump uses the same surface.
- **Voices:** townsfolk mumble when they talk to you (the subtitles still show the words), and the Zombie Night warning comes through a radio filter with a squelch at the start and end.
- `tests/audio.mjs` checks the buses and sliders, the ducking for the radio and a boss, the 3D voice cap on a computer and a phone, footsteps on every map, and that old settings keep working. Run it with `node tests/audio.mjs`.

### Smoother on phones (performance)

- **Graphics setting:** Settings → **Graphics**: *Auto* (default), *High*, *Medium* or *Low*. Low and Medium use a lower screen resolution, smaller shadows, fewer townsfolk, cars and weather particles, and turn off glow (Low also turns off the extra screen effects). *Auto* starts on High and steps down by itself when the game stays below about 55 FPS on a computer or 40 FPS on a phone for 3 seconds.
- **Performance overlay:** press **F3**, or on a phone pause the game and tap the screen with **three fingers**, to show FPS, milliseconds per frame, the slowest frame, draw calls, triangles, textures and the current graphics level. Do the same again to hide it.
- **Far-away people, cars and zombies** now think a few times per second instead of every frame, and stop animating when they are off screen. Up close they behave exactly as before.
- **Metro City townsfolk are drawn in bulk:** all arms, legs, heads and hats of the same kind are now drawn together instead of one by one, which removes about half of Metro City's draw calls. They look and move the same.
- **Fewer hiccups in fights:** sparks, smoke, debris, glows, bullet tracers and shell casings are now reused instead of being created and thrown away every shot.

## Saves and stability

- **One save for everything:** settings, best scores, coins, guns, skins, missions and the rest now live in one save entry (`dusk.save`, with a version number). Your old progress is copied in automatically the first time you open this version, and the old entries are kept as a backup.
- **Export / Import:** Settings → **Save data**. Tap **Export** to copy your save as a text, and paste it on another device (or after clearing the browser) and tap **Import** to get your progress back. The game reloads after an import.
- **Private browsing:** if the browser blocks storage (for example Safari private mode), the game still plays; it just cannot keep progress after you close it.
- **Errors no longer freeze the game silently:** if something goes wrong, a screen says *Something went wrong. Tap to reload* with the error text. Tap it to reload.
- **Less memory when you switch maps:** the old map's textures, models and materials are now freed when you switch maps or start a new run, so going back and forth no longer slowly fills your phone's memory.
- **Metro City on desktop:** fixed a shader error that made some shiny surfaces fail to draw.

## For developers

### Code layout and build

- `index.html` is what players get: one offline file. Do not edit it by hand. It is built from `src/` by `build.mjs`.
- `src/index.html` is the page itself (markup, CSS and small inline scripts). `src/vendor/` holds three.js r128 and `src/boot/` the error overlay.
- `src/game/` holds the game code, one folder per area: `core` (balance numbers, shared state, the frame update), `save`, `renderer`, `input`, `player`, `weapons`, `enemies`, `skills`, `maps`, `metro`, `ui`, `audio` and `progress` (gacha, perks, missions).
- The game files are not separate modules. They are pieces of one script that runs inside one `{ }` block, joined in the order listed in `src/game/order.txt`, so they all see each other's variables. Order matters: a `const` must come before any code that runs at start-up and reads it.
- After changing a file in `src/`, run `npm install` once, then `npm run build`. esbuild checks the joined code and reports a syntax error with the source file and line.
- `npm run check` fails if `index.html` is not the build of `src/`. GitHub runs it on every pull request, together with the tests below.
- Bump `CACHE` in `sw.js` whenever `index.html` changes, so installed copies update.

### Tests

- `tests/smoke.mjs` opens the game in headless Chromium with software WebGL, checks that Start turns on within 10 seconds, then plays every map and mode for 8 seconds each and fails on any uncaught page error. Screenshots go to `tests/artifacts/`.
- Run it locally with `npm install`, `npx playwright install --with-deps chromium`, then `npm test`. Set `SMOKE_ONLY=metro:survival` to run one combination.
- GitHub runs the same test on every pull request (`.github/workflows/smoke.yml`). Do not merge a pull request whose smoke test fails.
- `tests/save.mjs` checks that old saves move into `dusk.save`, that Export and Import work, that the game plays when storage is blocked, and that an uncaught error shows the reload screen. Run it with `node tests/save.mjs`.
- `tests/memory.mjs` counts live WebGL textures, buffers and shader programs while switching Desert ↔ Metro City and then playing in Metro City. Run `node tests/memory.mjs` (or `node tests/memory.mjs some/folder` for another copy of the game). GitHub runs it on the base branch and on the pull request so the numbers can be compared.
- `tests/perf.mjs` plays a few seconds on every map and prints draw calls and triangles per frame, the F3 overlay numbers, and for Metro City the most repeated draws (candidates for instancing). Run `node tests/perf.mjs` (or with a folder, like the memory test). GitHub runs it before and after each change.
- `tests/pbr.mjs` checks the realistic materials: for one copy of the game it takes a screenshot of every map at High (Metro City at noon, sunset and a wet night) and records brightness, frame time and which shaders draw at High, at Medium and on a phone. `node tests/pbr.mjs <folder> <label>` saves a run; `node tests/pbr.mjs --compare <before> <after>` fails if a scene's brightness moved more than 10% or if the phone or Medium shaders changed.
- `tests/csm.mjs` checks the cascaded shadows: three cascades on the big maps at High (1024 px at High-), the near one smaller than the old shadow map and the far one reaching further, none on Desert, Medium or phones, and that switching High ↔ Medium takes them on and off with no textures left behind. It also saves before/after screenshots of the same view (old single map vs cascades) and prints the frame time and draw calls of both. Run `node tests/csm.mjs`.
- `tests/ao.mjs` checks the ambient occlusion: it runs at half size at High with a depth texture, kerbs go dark and open road stays open, the gun is not darkened, the Settings switch (on by default, saved, restored by Reset, absent on a phone), that Medium and phones have no occlusion shader and the old wall shading, that switching High ↔ Medium takes it on and off with no textures left behind, and that a shader that cannot compile falls back to the old shading. It also saves before/after screenshots and prints the frame time and draw calls with it on and off. Run `node tests/ao.mjs`.
- `tests/detail.mjs` checks the world detail: wet-night puddles with a reflection buffer that finds what is on screen, grass on the Metro City lawns and around the oasis, skid marks from real braking, soft particles, blood from hitting and killing zombies, scorch marks, the cap of every decal kind, depth of field and motion blur when asked and not when idle, the two Settings switches (on by default, saved, restored by Reset, absent on a phone), High ↔ Medium three times with no textures left behind, and that Medium and phones build no shader of this phase except the sway. It also takes before / after screenshots and times frames with the phase on and off. Run `node tests/detail.mjs`.
- `tests/bodies.mjs` checks the character models: every zombie type is one skinned mesh with 12 bones and a full and a low-poly body on a computer (within the vertex budget, the low one past 22 m), the High material keeps skinning, same-shape bodies share geometry, the walk swings the hips, a hit makes the zombie flinch, wounds stick to the bone that was hit, a death goes limp, a shot-off head shrinks away, sunk corpses free their textures, the townsfolk are two instanced meshes skinned in the vertex shader (colour and shadow pass) holding every visible person at High and Medium, and phones build only the low-poly bodies. Give it a second folder with an older build (`node tests/bodies.mjs ../old`) and it also times the same Desert and Metro City scenes on both and saves before / after screenshots.
- `tests/arms.mjs` checks Metro Arms: the store, clerk and range targets are built, buying gives the gun at once by day with full ammo, ammo refills cost the right price, a shot knocks a range target down, guns are saved for the next run, and Zombie Night adds and then takes back only the police guns. Run `node tests/arms.mjs`.

### Changelog

What changed in each phase is in [CHANGELOG.md](CHANGELOG.md).

## Contributing

Bug reports, ideas and pull requests are welcome, in English or Bahasa Indonesia. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to set up, build, test and open a pull request. Issues labelled `good first issue` are a good place to start.

## License

Dusk Arena FPS is released under the [MIT License](LICENSE). You may use, copy, change and share it, also commercially, as long as the copyright notice and the license text stay with it.

The game includes [three.js](https://threejs.org/) inside `index.html`. three.js is © 2010-2021 Three.js Authors and is also under the MIT License; its notice is kept in the file.
