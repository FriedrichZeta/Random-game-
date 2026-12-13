# Grand Casino prop models: design

## Intent

The user finds the Metro City item models boring. Casino first. Today every casino prop (slot machines, roulette, blackjack, bars, Wheel of Fortune, sofas, cashier) is a handful of flat coloured boxes built with `cb()` in `src/game/metro/build.js`. The goal is a casino that looks rich and alive, with the games behaving exactly as now.

## Goals

- Real-looking, code-built models (no external model files) for:
  1. Slot machines: 16 ground-floor ones and 4 gold VIP ones. Curved cabinet, chrome trim, a glowing reel window whose reels spin while you play, buttons, a lever and a blinking top light.
  2. Roulette: a wheel with numbered pockets that spins during a game, and a felt table with a number grid and chip stacks.
  3. Blackjack: half-moon felt tables with a padded rail, cards and chip racks.
  4. Bars (the Casino Bar and the VIP bar): lit bottle shelves, beer taps and stools.
  5. VIP lounge: a Wheel of Fortune with bulbs around the rim, and sofas with cushions.
  6. Cashier: a counter with glass and a grille.
- Work in that order. Each item gets a screenshot review before the next one starts. Everything ships in one PR at the end.

## Non-goals

- No changes to game rules, payouts, menus, prices or interaction spots (`CAS.spots`, `INT` NPCs).
- No other buildings yet: the house TV, arcade and shops come later.

## Anti-goals

- A frame-rate drop on phones.
- Leaked geometry or materials when leaving the map.
- Collision changes that trap the player or block an interaction spot.

## Constraints

- three.js r128. Source files in `src/game/` are joined in the order of `src/game/order.txt`. Edit `src/` only, then run `npm run build` and `npm run check`. Bump `CACHE` in `sw.js`, and update the README and CHANGELOG.
- Keep the existing collision boxes (`{solid:1}`) and positions. The new visuals replace the plain boxes.
- Repeated props share their geometry and materials, using merged or instanced meshes. Phones (`TOUCH`) get a simpler version with fewer parts and no fine detail.
- Animated parts (reels, roulette wheel, bulbs) run only near the player or in view.
- Dispose all new geometry and materials when the world is cleared.

## Approaches

1. **New procedural prop models (chosen).** Build a detailed model kit and replace the box props. This gives the most visible gain. The risk is draw calls and triangles, which shared meshes and simpler phone versions manage.
2. **Paint job only.** Textures, shine and animated screens on the existing boxes. Cheap, but it stays boxy.
3. **Redo every interior at once.** Too large, and harder to review.

The user agreed to approach 1, casino first.

## Team

Three agents run in sequence, with the leader's review between items:

- **Leader:** keeps scope and order and reviews screenshots.
- **Designer:** writes each prop's look spec (shapes, colours, materials, animation, phone version).
- **Coder:** builds the props.

## Left to the builder

- Exact geometry, materials and file layout. Suggested: a new `src/game/metro/casino-props.js` placed after `metro/build.js`.
- How each animation hooks into the existing casino game code in `src/game/metro/casino.js`.
