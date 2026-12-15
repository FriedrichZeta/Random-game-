# Town hub ("Emberford") design note

The second area of the RPG slice: a small walled medieval town south of the Training Yard. It is the hub. Players
spawn and respawn here, talk to townsfolk and spend coins in a shop. No combat happens in the town.

Same hard constraints as the combat spec: the server owns every number that matters (coins, items, health,
damage), animation is procedural, no uploaded assets or audio, nothing is created during play, fewer than 4,000
parts in the world, at most 6 dynamic lights, readable lighting, touch targets at least 64 px.

## Layout (world studs; the floor top is y = 0; +Z is south)

| Item | Where | Notes |
|---|---|---|
| Connection | the Training Yard's **south gate** (0, 76) | The gate opens: no door, bars or core behind it. A stone sill bridges the 0.5 step. The yard's safe zone sits right inside it, so the walk is town, gate, safe zone, yard. |
| Town rectangle | x -48..48, z 80..176 | Walls 32 tall (west, east, south), 4 thick, no footholds. The yard's south wall closes the north side. |
| Ground | Terrain | Grass everywhere, Cobblestone for the main street (x -8..8, z 80..104) and the plaza (x -20..20, z 104..144). Costs no parts. |
| Plaza | centre (0, 124) | Fountain (basin, water, column, bowl) and 4 spawn pads around it at (+/-12, 116) and (+/-12, 132). These are the only enabled SpawnLocations; the yard's pads become plain stone pads. |
| Buildings (7, closed) | shop (-34, 124), inn (35, 124), elder's hall (0, 160), houses (+/-32, 96) and (+/-32, 156) | Stone plinth, plaster ground floor, timber-framed upper floor, 45-degree roof with gable wedges, chimney, door, lit windows. Eaves at 12. |
| Market | stall in front of the shop, a table and benches by the inn | Every collidable prop is at most 4.6 high, so a jump (7.2) never reaches an eave (12). |
| Lamps (8) | around the plaza and along the street | They join the torch light pool (still 6 lights, nearest first), with a warm lamp glow and no fire. |
| Trees (6) | along the side walls | Trunk collides, canopy does not. |

## People (procedural rigs, about 14 parts each)

| NPC | Where | What they do |
|---|---|---|
| Mira, the merchant | behind the stall at (-25, 124) | Opens the shop. |
| Bram, the innkeeper | by the inn door (24, 129) | Tips about combat (combo, dodge, potions). |
| Elder Oswin | before the hall (6, 148) | The story so far and where to go. |
| Captain Hale | by the gate (10, 84) | Warns about the yard: Grunts' red slam disc, Archers' red line. |

Each NPC is a Model with an anchored root and Motor6D waist and neck. A ProximityPrompt ("Talk" or "Shop", key E,
10 studs) starts a dialog. Dialog is a few lines with Next and Close, all on the client. The client also turns an
NPC's head toward a nearby player and gives it a slow breathing sway.

## Shop (all checks on the server)

| Item | Price | Sells for | Effect |
|---|---|---|---|
| Health Potion | 15 | 7 | Heals 50. Up to 5 carried. 8 s between drinks. Drink with G (R before the skills note) or the POTION button. |
| Honed Blade | 60 | 30 | Weapon slot: +15% sword damage. One. |
| Padded Armour | 80 | 40 | Armour slot: +25 max health. One. |

The client sends ShopBuy(item) or ShopSell(item). The server checks the rate (5 per second), that the player is
alive, inside the town and within 14 studs of Mira, that the item exists, the slot or stack limit and the coins,
then answers ShopResult(ok, message) and publishes coins and items as player attributes. UsePotion is checked the
same way (count, cooldown, alive, not at full health).

## No combat in the town

Attacks from inside the town rectangle are rejected. Enemies treat the town like the safe zone: they drop a
target that is there and never damage anyone there. The yard's own safe zone stays as it is.

## Budget

About 400 parts for the town (yard 1,892 and live enemies about 710, so about 3,000 in total).

## Rulings

- The town takes the south gate because the yard's safe zone already sits inside it.
- Profiles are still not saved, so coins and items reset when a player rejoins.
- Dialog text is English, like the rest of the game's UI.
- Roof gables use WedgeParts. Their orientation needs a look in Studio.

## Later: Garrick's Forge

The north-east house became Garrick's Forge, a weapon shop with its own smith. See
`2026-12-15-rpg-weapons.md`.
