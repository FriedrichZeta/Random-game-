# RPG: weapons in hand, people, a bigger world and more to do

Status: built, not yet played in Studio. Asked after the first play test: too little content, the map looks bad and is small, the
NPCs look bad, and weapons don't show in the hand.

## Weapons in hand

- The place asks for R15 avatars (`StarterPlayer.GameSettingsAvatar = R15` in the project file).
- The kit is held with `Weld`s that carry their offset in C0, instead of WeldConstraints made before the parts
  reach the workspace.
- The server rebuilds the kit when the avatar's body parts arrive or are swapped after spawn (appearance
  loading, bundles) and once the appearance has loaded, so the weapon can't be left behind on a replaced hand.
- An R6 avatar (if the game setting is ever R6 or player's choice) gets its weapon at the bottom of the right arm.

## People

Townsfolk are real R15 rigs (`Logic/NpcRig.luau`, built by `RigBuilder.npc`): HumanoidRootPart (anchored, it
blocks players), the 15 R15 body parts on the R15 Motor6Ds, a Humanoid with RigType R15, and a name tag with
their name and title. Clothing is colour on the body parts (shirt on the torso and arms, trousers on the legs,
shoes, skin on head and hands) plus parts welded on: a face (eyes, brows, mouth), one of five hair styles, and
extras such as aprons, beards, hats, helmets, hoods, capes, tabards, robes and held props (staff, hammer, mug,
spear, bow, scroll, basket). Each has an idle (`NpcRig.idlePose`): wiping the counter, hammering, polishing a
mug, leaning on a staff, standing guard, reading, fidgeting, all with breathing; the head and a little of the
waist still turn to look at you. Every character stays under 40 parts. Idles stop past 140 studs.

## The world

The land is Terrain, written once at server start from `Logic/WorldLayout.luau` (pure, seeded, tested). It runs
from x −480 to 480 and z −720 to 400: the yard in the middle, Emberford to the south, and **Thornwood** to the
north, through a new north gate in the yard's wall. Height comes from layered value noise: low rolling ground
by the yard and town, hills up to about 30 studs in Thornwood, a mountain rim at the edges, and flat ground
under the road, the camps and the fort. A lake sits east of the road. The material follows height and slope
(grass, leafy grass, mud and sand by the water, cobbles on the road, rock on steep ground, snow on the peaks).
`BuildArena` writes the voxels in 32 by 32 column chunks, then places 170 Terrain rocks.

Parts on top: lanterns along the road (every 72 studs, they share the six-light torch pool), two signposts,
three camps (palisade, tents, a fire, crates, logs, a banner), the fort (walls and keep, four braziers), ruins,
about 200 trees and bushes up to the budget. Thornwood is about 1,230 parts, the whole place stays under 4,000,
and no model has more than 40. Invisible walls close the edges.

## Enemies and the boss

New kinds in `EnemyAi.KINDS`, with their looks in `RigData.VARIANTS` (built on the Grunt and Archer rigs):

- **Bandit** (75 hp): quick melee, at the Hollow and Wolfden camps.
- **Hunter** (55 hp): an archer that hits harder, at the camps and the Ridge.
- **Brute** (190 hp, 1.35× size): long reach, only a combo finisher staggers it.
- **The Warden** (900 hp, 1.9× size): the boss in the fort's keep. Every third attack is a ground slam with a
  growing red ring (15 studs, 30 damage, knockback); it never staggers; under half health it enrages (faster,
  shorter cooldown, glowing visor). Comes back 90 s after death.

A boss bar shows at the top within 90 studs. A banner names the place you walk into.

## Quests

Six quests in `Logic/Quests.luau`, given by the townsfolk: Bram (5 Grunts), Hale (6 Bandits, then 3 Brutes),
Mira (4 Hunters), Garrick (2 Brutes), Oswin (the Warden, after the Brutes). Rewards are coins, EXP and some
potions. A "!" over a head means a quest to take, "?" means one to hand in. Talking opens the quest page first;
the server checks the distance, the state and the order. Kills count for everyone who earned the kill, a toast
shows the progress, and a tracker sits at the top right. Quest state is saved with the profile (an optional
`quests` field, so older saves load without a version bump).

## Loot

`Logic/Loot.luau` rolls drops per kind: potions, coin pouches, and from the Warden two potions, a big pouch
and the next weapon you don't own (150 coins when you own them all). Pickups are server models that glow; the
first earner to walk within 5 studs takes each one. They vanish after 45 s.

## Not checked in Studio

Nothing here has run in Roblox yet: the voxel writing, enemies walking on hills, the scaled rigs' animation
(the Warden uses the Grunt's clips), the boss slam's timing and whether the weapon fix holds on every avatar.
