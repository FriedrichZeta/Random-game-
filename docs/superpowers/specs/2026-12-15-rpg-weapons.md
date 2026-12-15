# Weapons and Garrick's Forge

A blacksmith in Emberford sells weapons. The player starts with the Iron Sword; the forge sells a Dagger and
a War Axe. Each weapon has its own model, stats, combo timing and attack clips. The E, R and F skills work
with every weapon.

## Where

The north-east house (32, 96) becomes **Garrick's Forge**: the same building shell with a sign, a red roof,
and a small yard on its west side (an anvil, a forge with glowing coals and a weapon rack). Garrick, the
smith, stands in that yard facing the road. Mira's shop stays as it is; her prompt opens the goods panel and
Garrick's opens the weapon panel. Trading needs the player within 14 studs of the shopkeeper, as at Mira's.

## The weapons (config: `src/shared/Logic/Weapons.luau`)

| | Iron Sword | Dagger | War Axe |
|---|---|---|---|
| Price / sell back | starts owned, can't be sold | 45 / 22 | 110 / 55 |
| Hit damage (x 10 x level) | 1.0, 1.0, 1.6 | 0.65, 0.65, 1.1 | 1.5, 1.5, 2.5 |
| Swing length | 0.40, 0.40, 0.60 s | 0.26, 0.26, 0.40 s | 0.62, 0.62, 0.90 s |
| Reach / arc half-angle | 7-8 / 50-60 | 5.5-6 / 40-45 | 8.5-9 / 70-80 |
| Knockback, hit-stop | medium | small, short | big, long |

Coins come from bandits (3 per grunt, 5 per archer), so the Dagger is about a dozen kills and the Axe about
thirty. Each weapon's three hits carry the same fields as the sword's (`CombatLogic.Hit`): damage
multiplier, reach, arc, active window, cancel point, chain window, knockback, reaction and hit-stop. The
third hit of every chain is the heavy one that staggers. Mira's Honed Blade (+15%) adds to any weapon.

Adding a weapon later is one entry in `Weapons.LIST` (stats, three hits, a clip prefix, its parts and trail
points), one name in `Weapons.ORDER` and three clips in `AnimData`.

## Rules (all on the server)

- **Ownership** lives in the profile: `weapons` (a set, the sword always in it) and `equipped`.
- **Buy** (`WeaponBuy`): alive, in town, near Garrick, not owned yet, enough coins.
- **Sell** (`WeaponSell`): same place checks; the sword can't be sold; selling the equipped weapon puts the
  sword back in hand. Sells for half the price, rounded down, like Mira's.
- **Equip** (`WeaponEquip`): the weapon is owned, the player is alive and not mid-swing, mid-dodge or
  mid-skill. Equipping rebuilds the held model and starts a fresh combo with that weapon's hits. It works
  anywhere, from Garrick's panel or from the HUD weapon button (T on a keyboard).
- **Damage**: `round(10 x level multiplier x hit multiplier x Honed Blade)`, from the equipped weapon's hit
  table; the hit test uses that weapon's reach and arc. Skills keep their own damage, so they work the same
  with any weapon.
- Save data doesn't exist yet (profiles are kept in memory), so ownership lasts for the session. The profile
  fields are ready for saving when it arrives.

## Look

- Models are primitive parts in the handle frame, like the sword (blade along -Z): the Dagger has 9 parts,
  the double-bit War Axe 13. The held part is still called `SwordHandle` with `TrailBase` and `TrailTip`,
  so the trail keeps working; it is rebuilt on every equip.
- Clips: `DaggerAttack1-3` are quick wrist slashes and a forward stab; `AxeAttack1-3` are two wide,
  wound-up chops and an overhead slam with a step in. Clip lengths match the hit durations. The trail turns
  on and off with each hit's active window.
- Replicated attributes: `EquippedWeapon` and `OwnedWeapons` (a comma list) on the player, `WeaponId` on the
  character, so every client can time other players' trails.

## UI

- Garrick's panel lists every weapon with its price and a one-line feel, and a button per row: Buy, Equip,
  Equipped, and Sell for owned weapons other than the sword. Coins show at the top. All buttons are at least
  64 px tall on touch.
- HUD: a 64 px weapon button below the bars shows the equipped weapon's name; a tap (or T) equips the next
  owned weapon. It hides while only the sword is owned.

## Tests

`Weapons.spec` checks buy, sell, equip and their refusals, the price and sell rules, damage, that the sword's
hits match `CombatLogic.HITS`, that each weapon's hits are well formed and feel as described (Dagger faster
and shorter, Axe slower, wider and harder), that every clip exists with the right length, the part budget of
each model, and action-name parsing. `CombatLogic.spec` adds a combo with custom hits. `TownLayout.spec`
covers the forge, Garrick and both shopkeepers.
